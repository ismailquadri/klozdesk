const fs = require('fs');

const ALLOWED_ORIGINS = new Set([
  'https://www.klozdesk.com',
  'https://klozdesk.com',
  'http://localhost:3000',
  'http://localhost:8000',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:8000'
]);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function sanitizeField(value, maxLen) {
  return String(value || '').replace(/[\r\n]+/g, ' ').trim().slice(0, maxLen);
}

module.exports = async function handler(req, res) {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method === 'GET') {
    return res.status(200).json({
      ok: true,
      service: 'klozdesk-design-partner-intake',
      status: 'active'
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});

    // Silent honeypot for automated form spam
    if (body.website && String(body.website).trim() !== '') {
      return res.status(200).json({ ok: true, id: 'kdp_ok' });
    }

    const fullName = sanitizeField(body.fullName, 120);
    const workEmail = sanitizeField(body.workEmail, 254).toLowerCase();
    const company = sanitizeField(body.company, 160);
    const role = sanitizeField(body.role, 120);
    const industry = sanitizeField(body.industry, 120);
    const teamSize = sanitizeField(body.teamSize, 60);
    const workflow = String(body.workflow || '').trim().slice(0, 2000);
    const consent = Boolean(body.consent);

    if (!fullName || !workEmail || !company || !consent) {
      return res.status(400).json({
        ok: false,
        error: 'Please enter your name, work email, company name, and acknowledge the privacy notice.'
      });
    }

    if (!EMAIL_RE.test(workEmail)) {
      return res.status(400).json({
        ok: false,
        error: 'Please enter a valid work email address.'
      });
    }

    const submissionId = 'kdp_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
    const record = {
      id: submissionId,
      fullName,
      workEmail,
      company,
      role,
      industry,
      teamSize,
      workflow,
      consent,
      receivedAt: new Date().toISOString(),
      userAgent: sanitizeField(req.headers['user-agent'], 300)
    };

    // Structured log in Vercel runtime logs for durable retrieval
    console.info('KLOZDESK_DESIGN_PARTNER_SUBMISSION', JSON.stringify(record));

    // Persist to /tmp in serverless environment (ephemeral backup only)
    try {
      fs.appendFileSync('/tmp/klozdesk_design_partners.jsonl', JSON.stringify(record) + '\n', 'utf8');
    } catch (e) {}

    // Optional webhook forwarding if DESIGN_PARTNER_WEBHOOK_URL is configured
    const hasWebhook = Boolean(process.env.DESIGN_PARTNER_WEBHOOK_URL && typeof fetch === 'function');
    if (hasWebhook) {
      try {
        await fetch(process.env.DESIGN_PARTNER_WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(8000),
          body: JSON.stringify(record)
        });
      } catch (e) {
        console.warn('Webhook forwarding warning:', e.message);
      }
    }

    const bookingBaseUrl = (process.env.CAL_BOOKING_URL || 'https://cal.com/quadri-ismail-5hjzbh/klozdesk-workflow-review').trim();
    const bookingParams = new URLSearchParams();
    bookingParams.set('name', fullName);
    bookingParams.set('email', workEmail);
    const noteParts = [
      company ? 'Company: ' + company : '',
      role ? 'Role: ' + role : '',
      industry ? 'Industry: ' + industry : '',
      teamSize ? 'Team size: ' + teamSize : '',
      workflow ? 'Current workflow: ' + workflow : ''
    ].filter(Boolean);
    if (noteParts.length) {
      bookingParams.set('notes', noteParts.join(' | '));
    }
    const bookingUrl = bookingBaseUrl + (bookingBaseUrl.includes('?') ? '&' : '?') + bookingParams.toString();

    const { RESEND_API_KEY, DESIGN_PARTNER_INBOX, DESIGN_PARTNER_FROM } = process.env;
    const hasEmailConfig = Boolean(RESEND_API_KEY || DESIGN_PARTNER_INBOX || DESIGN_PARTNER_FROM);
    if (!hasEmailConfig && !hasWebhook) {
      console.warn('KLOZDESK_DELIVERY_WARNING: Neither Resend email nor DESIGN_PARTNER_WEBHOOK_URL is configured; lead saved to logs only.');
    }

    let prospectEmailSent = false;
    if (hasEmailConfig) {
      if (!RESEND_API_KEY || !DESIGN_PARTNER_INBOX || !DESIGN_PARTNER_FROM) {
        console.error('Design partner email configuration is incomplete.');
        return res.status(503).json({ ok: false, error: 'Unable to deliver your enquiry right now.' });
      }

      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + RESEND_API_KEY,
          'Content-Type': 'application/json'
        },
        signal: AbortSignal.timeout(8000),
        body: JSON.stringify({
          from: DESIGN_PARTNER_FROM,
          to: [DESIGN_PARTNER_INBOX],
          reply_to: workEmail,
          subject: 'Klozdesk workflow review enquiry · ' + company + ' (' + submissionId + ')',
          text: [
            'Name: ' + fullName,
            'Email: ' + workEmail,
            'Company: ' + company,
            'Received: ' + record.receivedAt,
            ...Object.entries({ role, industry, teamSize, workflow })
              .filter(([, value]) => value)
              .map(([label, value]) => label + ': ' + value),
            '',
            'Pre-filled booking link: ' + bookingUrl
          ].join('\n')
        })
      });

      if (!response.ok) {
        console.error('Design partner email rejected with status', response.status);
        return res.status(502).json({ ok: false, error: 'Unable to deliver your enquiry right now.' });
      }

      // Best-effort confirmation email to the prospect with their direct booking link
      try {
        const firstName = fullName.split(/\s+/)[0] || 'there';
        const prospectRes = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: 'Bearer ' + RESEND_API_KEY,
            'Content-Type': 'application/json'
          },
          signal: AbortSignal.timeout(8000),
          body: JSON.stringify({
            from: DESIGN_PARTNER_FROM,
            to: [workEmail],
            reply_to: DESIGN_PARTNER_INBOX,
            subject: 'Book your 20-minute Klozdesk workflow review',
            text: [
              'Hi ' + firstName + ',',
              '',
              'Thanks for requesting a 20-minute Klozdesk workflow review for ' + company + '.',
              '',
              'If you have not picked a time yet, you can choose a slot directly here:',
              bookingUrl,
              '',
              'Once you select a time, you will automatically receive a calendar invite and Google Meet link.',
              '',
              'Best,',
              'Quadri Ismail',
              'Co-founder, Klozdesk'
            ].join('\n')
          })
        });
        if (prospectRes.ok) {
          prospectEmailSent = true;
        } else {
          console.warn('Prospect confirmation email skipped with status', prospectRes.status);
        }
      } catch (e) {
        console.warn('Prospect confirmation email warning:', e.message);
      }
    }

    return res.status(200).json({
      ok: true,
      id: submissionId,
      receivedAt: record.receivedAt,
      bookingUrl,
      prospectEmailSent
    });
  } catch (err) {
    console.error('Design partner submission error:', err);
    return res.status(500).json({ ok: false, error: 'Unable to process submission right now.' });
  }
};

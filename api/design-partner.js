const fs = require('fs');
const path = require('path');

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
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
    const fullName = String(body.fullName || '').trim();
    const workEmail = String(body.workEmail || '').trim();
    const company = String(body.company || '').trim();
    const role = String(body.role || '').trim();
    const industry = String(body.industry || '').trim();
    const teamSize = String(body.teamSize || '').trim();
    const workflow = String(body.workflow || '').trim();
    const consent = Boolean(body.consent);

    if (!fullName || !workEmail || !company || !consent) {
      return res.status(400).json({
        ok: false,
        error: 'Please enter your name, work email, company name, and acknowledge the privacy notice.'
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
      userAgent: req.headers['user-agent'] || ''
    };

    // Structured log in Vercel runtime logs for durable retrieval
    console.info('KLOZDESK_DESIGN_PARTNER_SUBMISSION', JSON.stringify(record));

    // Persist to /tmp in serverless environment
    try {
      fs.appendFileSync('/tmp/klozdesk_design_partners.jsonl', JSON.stringify(record) + '\n', 'utf8');
    } catch (e) {}

    // Optional webhook forwarding if DESIGN_PARTNER_WEBHOOK_URL is configured
    if (process.env.DESIGN_PARTNER_WEBHOOK_URL && typeof fetch === 'function') {
      try {
        await fetch(process.env.DESIGN_PARTNER_WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(record)
        });
      } catch (e) {
        console.warn('Webhook forwarding warning:', e.message);
      }
    }

    const { RESEND_API_KEY, DESIGN_PARTNER_INBOX, DESIGN_PARTNER_FROM } = process.env;
    if (RESEND_API_KEY || DESIGN_PARTNER_INBOX || DESIGN_PARTNER_FROM) {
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
          subject: 'Klozdesk workflow review enquiry · ' + submissionId,
          text: [
            'Name: ' + fullName,
            'Email: ' + workEmail,
            'Company: ' + company,
            'Received: ' + record.receivedAt,
            ...Object.entries({ role, industry, teamSize, workflow })
              .filter(([, value]) => value)
              .map(([label, value]) => label + ': ' + value)
          ].join('\n')
        })
      });

      if (!response.ok) {
        console.error('Design partner email rejected with status', response.status);
        return res.status(502).json({ ok: false, error: 'Unable to deliver your enquiry right now.' });
      }
    }

    return res.status(200).json({
      ok: true,
      id: submissionId,
      receivedAt: record.receivedAt
    });
  } catch (err) {
    console.error('Design partner submission error:', err);
    return res.status(500).json({ ok: false, error: 'Unable to process submission right now.' });
  }
};

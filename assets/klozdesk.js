/* Klozdesk 2.0 — Clean Zero-Third-Party Interactive Runtime */
(function () {
  'use strict';

  // Mobile Menu Toggle
  const toggleBtn = document.querySelector('[data-kz-mobile-toggle]');
  const mobileMenu = document.querySelector('[data-kz-mobile-menu]');
  if (toggleBtn && mobileMenu) {
    toggleBtn.addEventListener('click', function () {
      const open = mobileMenu.classList.toggle('is-open');
      toggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // FAQ Accordions
  document.querySelectorAll('[data-kz-faq-btn]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const item = btn.closest('.kz-faq-item');
      if (!item) return;
      const isOpen = item.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
  });

  // Tabbed Working Areas (/product)
  document.querySelectorAll('[data-kz-tabs]').forEach(function (group) {
    const tabs = group.querySelectorAll('[data-kz-tab]');
    const panels = group.querySelectorAll('[data-kz-panel]');
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        const target = tab.getAttribute('data-kz-tab');
        tabs.forEach(function (t) {
          const active = t === tab;
          t.classList.toggle('is-active', active);
          t.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        panels.forEach(function (p) {
          p.classList.toggle('is-active', p.getAttribute('data-kz-panel') === target);
        });
      });
    });
  });

  // Interactive Human-Approval Demo (Lekki Cold Chain 30 kW -> 40 kW)
  const approveBtn = document.querySelector('[data-kz-approve-demo]');
  const resetBtn = document.querySelector('[data-kz-reset-demo]');
  const statusEl = document.querySelector('[data-kz-demo-status]');
  const followupEl = document.querySelector('[data-kz-demo-followup]');
  if (approveBtn && statusEl) {
    approveBtn.addEventListener('click', function () {
      statusEl.textContent = 'Approved by Commercial Lead · Logged to Deal History';
      statusEl.className = 'kz-badge kz-badge-green';
      approveBtn.textContent = 'Update Approved ✓';
      approveBtn.disabled = true;
      if (followupEl) {
        followupEl.textContent = 'Ready for rep to review and send — still requires explicit send action.';
      }
      if (resetBtn) resetBtn.style.display = 'inline-flex';
    });
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        statusEl.textContent = 'Awaiting human review';
        statusEl.className = 'kz-badge kz-badge-amber';
        approveBtn.textContent = 'Approve proposed update';
        approveBtn.disabled = false;
        if (followupEl) {
          followupEl.textContent = 'Awaiting approval; nothing sent automatically.';
        }
        resetBtn.style.display = 'none';
      });
    }
  }

  // Design Partner Application Form (Klozdesk-owned safe handler, zero Dreamteam endpoints)
  const dpForm = document.querySelector('[data-kz-design-partner-form]');
  if (dpForm) {
    dpForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const fullName = dpForm.querySelector('#dp-name')?.value?.trim() || '';
      const email = dpForm.querySelector('#dp-email')?.value?.trim() || '';
      const company = dpForm.querySelector('#dp-company')?.value?.trim() || '';
      const role = dpForm.querySelector('#dp-role')?.value || '';
      const industry = dpForm.querySelector('#dp-industry')?.value || '';
      const teamSize = dpForm.querySelector('#dp-size')?.value || '';
      const workflow = dpForm.querySelector('#dp-workflow')?.value?.trim() || '';
      const consent = dpForm.querySelector('#dp-consent')?.checked;
      const errBox = dpForm.querySelector('[data-kz-form-error]');
      const okBox = dpForm.querySelector('[data-kz-form-success]');

      if (!fullName || !email || !company || !role || !industry || !teamSize || !consent) {
        if (errBox) {
          errBox.textContent = 'Please complete all required fields and confirm the privacy notice consent.';
          errBox.style.display = 'block';
        }
        return;
      }

      if (errBox) errBox.style.display = 'none';

      // Persist locally for verification and prepare direct mailto backup
      try {
        localStorage.setItem('klozdesk_dp_application', JSON.stringify({
          fullName, email, company, role, industry, teamSize, workflow,
          submittedAt: new Date().toISOString()
        }));
      } catch (_) {}

      const fieldsWrap = dpForm.querySelector('[data-kz-form-fields]');
      if (fieldsWrap) fieldsWrap.style.display = 'none';
      if (okBox) {
        okBox.style.display = 'block';
        const mailtoLink = okBox.querySelector('[data-kz-mailto-backup]');
        if (mailtoLink) {
          const subject = encodeURIComponent('Klozdesk Design Partner Application — ' + company);
          const body = encodeURIComponent(
            'Full name: ' + fullName + '\n' +
            'Work email: ' + email + '\n' +
            'Company: ' + company + '\n' +
            'Role: ' + role + '\n' +
            'Industry: ' + industry + '\n' +
            'Customer-facing team size: ' + teamSize + '\n' +
            'Current workflow: ' + (workflow || 'Not specified') + '\n'
          );
          mailtoLink.setAttribute('href', 'mailto:hello@useklozdesk.com?subject=' + subject + '&body=' + body);
        }
      }
    });
  }
})();

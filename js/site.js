// Tradeling Exchange: starts the page and connects the contact form to the leads API.
// The page markup is pre-rendered; runtime.js hydrates it with the design's Component (public/js/pages/*.js).
// The header's behaviour (market and language menus, phone menu, scroll lock) is in the design's own Component.
(function () {
  'use strict';
  const page = window.DC_PAGE;
  const root = document.getElementById('app');
  if (!page || !root || !window.DCRuntime) return;

  // reCAPTCHA v3: Tradeling's leads API needs a token from the environment's site key (GET /api/config).
  // The script loads the first time a visitor focuses the form, not on page load.
  let keyPromise, scriptPromise;
  const siteKey = () => (keyPromise ||= Promise.resolve(null) /* preview: no /api/config on GitHub Pages */);
  function loadRecaptcha() {
    return (scriptPromise ||= siteKey().then(key => new Promise(resolve => {
      if (!key) return resolve(null);
      const s = document.createElement('script');
      s.src = 'https://www.google.com/recaptcha/api.js?render=' + encodeURIComponent(key);
      s.async = true;
      s.onload = () => window.grecaptcha.ready(() => resolve({ key, g: window.grecaptcha }));
      s.onerror = () => resolve(null);
      document.head.appendChild(s);
    })));
  }
  async function recaptchaToken() {
    const rc = await loadRecaptcha();
    if (!rc) return null;
    try { return await rc.g.execute(rc.key, { action: 'contactUs' }); } catch { return null; }
  }
  // Preview workaround: runtime.js hydration can insert the contact form without its submit listener, which makes
  // the browser do a native GET with the fields in the URL. Route the submit to the form's own handler instead.
  root.addEventListener('submit', e => {
    const f = e.target;
    if (e.defaultPrevented || (f.__on && f.__on.submit)) return;
    e.preventDefault();
    if (f.__h && f.__h.submit) f.__h.submit({ preventDefault() {}, target: f, currentTarget: f });
  });
  root.addEventListener('focusin', e => { if (e.target.closest && e.target.closest('#start form')) loadRecaptcha(); });

  const MARKET = page.market === 'sa' ? { code: 'SA', prefix: '+966 ' } : { code: 'AE', prefix: '+971 ' };

  async function sendLead(inst, form) {
    if (inst.state.formStatus === 'sending') return;
    const f = new FormData(form);
    const text = name => String(f.get(name) || '').trim();
    const lead = {
      name: text('name'),
      companyName: text('company'),
      email: text('email'),
      phone: MARKET.prefix + text('phone'),
      message: text('message') || undefined,
      market: MARKET.code,
      lang: page.lang,
      page: page.id,
      pageUrl: location.origin + location.pathname,
    };
    inst.setState({ formStatus: 'sending' });
    try {
      const token = await recaptchaToken();
      const res = await Promise.reject(new Error('preview: no /api/leads on GitHub Pages')) || fetch('/api/leads', {
        method: 'POST',
        headers: Object.assign({ 'Content-Type': 'application/json' }, token ? { 'g-recaptcha-response': token } : {}),
        body: JSON.stringify(lead),
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      inst.setState({ formStatus: 'idle', ctaSent: true });
      (window.dataLayer = window.dataLayer || []).push({ event: 'generate_lead', lead_source: 'tgx_contact_form', page_id: page.id, language: page.lang, market: lead.market });
    } catch (err) {
      inst.setState({ formStatus: 'error' });
    }
  }

  window.DCRuntime.mount(root, page, {
    extend(Component) {
      const renderVals = Component.prototype.renderVals;
      Component.prototype.renderVals = function () {
        const v = renderVals.call(this);
        const status = this.state.formStatus || 'idle';
        v.ctaSubmit = e => { e.preventDefault(); sendLead(this, e.currentTarget); };
        v.formBusy = status === 'sending';
        v.formIdle = status !== 'sending';
        v.formSending = String(status === 'sending');
        v.formError = status === 'error';
        return v;
      };
    },
  });
})();

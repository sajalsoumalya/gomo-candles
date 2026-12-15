/* botb.cloud — GoMo Candles analytics: Google Analytics 4 (G-3GKGG6K2F9, loaded directly) and Google Tag Manager
   (GTM-TZQQX9Z2) with Consent Mode v2. Analytics and ads cookies stay "denied" until the visitor presses "Sweet!";
   until then GA4 only receives anonymous, cookieless pings. Shop events (view_item, add_to_cart, begin_checkout,
   purchase, whatsapp_click, phone_click, email_click) go to GA4 directly and to the GTM dataLayer. */
(function () {
  var GTM_ID = 'GTM-TZQQX9Z2';
  var GA4_ID = 'G-3GKGG6K2F9'; // GA4 is loaded directly (gtag.js). Do NOT also add this ID as a tag inside GTM, or visits count twice.
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = window.gtag || gtag;
  var choice = null;
  try { var c = JSON.parse(localStorage.getItem('gomo_cookie_consent_v1') || 'null'); choice = c && c.choice; } catch (e) { /* storage blocked */ }
  var granted = choice === 'all';
  gtag('consent', 'default', {
    ad_storage: granted ? 'granted' : 'denied', ad_user_data: granted ? 'granted' : 'denied', ad_personalization: granted ? 'granted' : 'denied',
    analytics_storage: granted ? 'granted' : 'denied', functionality_storage: 'granted', security_storage: 'granted',
    wait_for_update: 500,
  });
  gtag('js', new Date());
  gtag('config', GA4_ID, { send_page_view: true });
  window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  var load = function () {
    if (load.done) return; load.done = 1;
    var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtm.js?id=' + GTM_ID;
    document.head.appendChild(s);
    var g = document.createElement('script'); g.async = true; g.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA4_ID;
    document.head.appendChild(g);
  };
  // GTM loads after the page is shown, so it never slows the first paint.
  if (document.readyState === 'complete') setTimeout(load, 300); else addEventListener('load', function () { setTimeout(load, 300); });
  setTimeout(load, 3500);
  // the cookie notice's choice updates consent straight away
  document.addEventListener('gomo-consent', function (e) {
    var ok = e.detail === 'all';
    gtag('consent', 'update', { ad_storage: ok ? 'granted' : 'denied', ad_user_data: ok ? 'granted' : 'denied', ad_personalization: ok ? 'granted' : 'denied', analytics_storage: ok ? 'granted' : 'denied' });
    window.dataLayer.push({ event: 'consent_update', consent: ok ? 'granted' : 'denied' });
  });
  /** GomoTrack('add_to_cart', { ecommerce: {...} }) — used by shop.js */
  window.GomoTrack = function (event, data) {
    try {
      if (data && data.ecommerce) window.dataLayer.push({ ecommerce: null }); // GA4: clear the previous ecommerce object
      window.dataLayer.push(Object.assign({ event: event }, data || {}));     // for GTM triggers
      gtag('event', event, Object.assign({}, (data && data.ecommerce) || {}, data && !data.ecommerce ? data : {})); // straight to GA4
    } catch (e) { /* never break the shop */ }
  };
  // contact clicks (WhatsApp, phone, email) anywhere on the site
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var h = a.getAttribute('href') || '';
    var kind = /wa\.me|whatsapp/i.test(h) ? 'whatsapp_click' : /^tel:/i.test(h) ? 'phone_click' : /^mailto:/i.test(h) ? 'email_click' : null;
    if (kind) window.GomoTrack(kind, { link_url: h, link_text: (a.textContent || '').trim().slice(0, 60), page_path: location.pathname });
  }, true);
})();

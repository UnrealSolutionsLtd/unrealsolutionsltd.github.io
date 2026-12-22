/**
 * Standardized GA4 Funnel Instrumentation
 * One shared layer that fires GA4-recommended funnel events consistently on
 * every page, regardless of per-page markup or legacy event handlers.
 *
 * Funnel:
 *   Land     -> session_start            (automatic, GA4)
 *   Engage   -> view_item / select_content (pricing in view, demo video)
 *   Intent   -> begin_checkout           (any Stripe buy link, with value+currency)
 *   Lead     -> generate_lead            (Perpetual Tally form + business@ mailto)
 *
 * Usage:  <script src="/assets/js/funnel-analytics.js" defer></script>
 * Self-contained, no dependencies. Sends NEW standard event names, so it does
 * not collide with the existing legacy events (buy_license_click, etc.).
 */

(function () {
  'use strict';

  if (window.__usFunnelLoaded) return;
  window.__usFunnelLoaded = true;

  // --- Product catalog, keyed by the Stripe Payment Link id ----------------
  var CHECKOUTS = [
    { match: 'dRmbJ2a7Q5CP7LT1kLdIA0h', item_id: 'rvr_standard',     item_name: 'RVR Standard License', price: 99,    plan: 'one_time' },
    // Old $299 link (until 2026-12-22), still hit from cached pages.
    { match: '28E00keo69T54zHe7xdIA0d', item_id: 'rvr_standard',     item_name: 'RVR Standard License', price: 299,   plan: 'one_time' }
  ];
  var STRIPE_HOST = 'buy.stripe.com'; // any other Stripe link is still tracked, as rvr_unknown
  var LEAD_MAILTO = 'mailto:business@unrealsolutions.com'; // sales/quote email (incl. Perpetual)
  // business@ mailto subjects that are support, not sales: no generate_lead.
  var NON_LEAD_SUBJECT = /refund|invoice|receipt|support|bug/i;
  var CURRENCY = 'USD';
  // -------------------------------------------------------------------------

  function ga() {
    if (typeof window.gtag === 'function') return window.gtag.apply(null, arguments);
    (window.dataLayer = window.dataLayer || []).push(arguments);
  }

  // Clicks that leave the page must be sent with sendBeacon or they get lost.
  function beacon(params) { params.transport_type = 'beacon'; return params; }

  // One attribute name everywhere; data-cta-position kept for old markup.
  function ctaOf(el, fallback) {
    return (el && (el.getAttribute('data-cta-location') || el.getAttribute('data-cta-position'))) || fallback;
  }

  // Pull attribution set up by the page's UTM block, if present.
  function attribution() {
    try {
      var u = (typeof window.getRVRUtmData === 'function') ? window.getRVRUtmData() : null;
      if (u) return { traffic_source: u.utm_source, traffic_medium: u.utm_medium, traffic_campaign: u.utm_campaign };
    } catch (e) { /* ignore */ }
    return {};
  }

  function merge(base, extra) {
    for (var k in extra) if (extra[k] != null) base[k] = extra[k];
    return base;
  }

  function fireBeginCheckout(cfg, el) {
    ga('event', 'begin_checkout', beacon(merge({
      currency: CURRENCY,
      value: cfg.price,
      items: [{ item_id: cfg.item_id, item_name: cfg.item_name, price: cfg.price, quantity: 1, item_category: cfg.plan }],
      plan_type: cfg.plan,
      cta_location: ctaOf(el, 'pricing')
    }, attribution())));
  }

  function fireLead(leadType, el) {
    ga('event', 'generate_lead', beacon(merge({
      currency: CURRENCY,
      value: 0,
      lead_type: leadType,
      cta_location: ctaOf(el, (el && (el.textContent || '').trim().slice(0, 40)) || leadType)
    }, attribution())));
  }

  // Generic handler for any element declaring data-funnel-event (e.g. injected CTAs).
  function fireDataFunnel(eventName, el) {
    var params = beacon(merge({ cta_location: ctaOf(el, 'content') }, attribution()));
    var leadType = el.getAttribute('data-lead-type');
    if (leadType) params.lead_type = leadType;
    var promo = el.getAttribute('data-promotion');
    if (promo) params.promotion_name = promo;
    if (eventName === 'generate_lead' || eventName === 'begin_checkout' || eventName === 'purchase') {
      params.currency = CURRENCY;
      params.value = parseFloat(el.getAttribute('data-value')) || 0;
    }
    ga('event', eventName, params);
  }

  // Single capture-phase listener handles every current and future link.
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var href = a.getAttribute('href') || '';

    var dataEvent = a.getAttribute('data-funnel-event');
    if (dataEvent) { fireDataFunnel(dataEvent, a); return; }

    for (var i = 0; i < CHECKOUTS.length; i++) {
      if (href.indexOf(CHECKOUTS[i].match) > -1) { fireBeginCheckout(CHECKOUTS[i], a); return; }
    }
    if (href.indexOf(STRIPE_HOST) > -1) {
      fireBeginCheckout({ item_id: 'rvr_unknown', item_name: 'RVR (unmapped Stripe link)', price: 0, plan: 'unknown' }, a);
      return;
    }
    var low = href.toLowerCase();
    if (low.indexOf(LEAD_MAILTO) === 0) {
      var subject = '';
      try { subject = decodeURIComponent((low.split('subject=')[1] || '').split('&')[0]); } catch (err) { /* ignore */ }
      if (NON_LEAD_SUBJECT.test(subject)) {
        ga('event', 'contact_support', beacon(merge({ topic: subject.slice(0, 40) }, attribution())));
      } else {
        fireLead(subject.indexOf('upgrade') > -1 ? 'upgrade_perpetual' : (subject ? 'sales_email' : 'contact_email'), a);
      }
      return;
    }
    if (href.indexOf('youtu.be') > -1 || href.indexOf('youtube.com/watch') > -1) {
      ga('event', 'select_content', merge({ content_type: 'video', item_id: 'demo_video' }, attribution()));
      return;
    }
  }, true);

  // view_item once the pricing/licensing section scrolls into view.
  function watchPricing() {
    var el = document.getElementById('licensing') || document.querySelector('[data-pricing]') || document.getElementById('pricing');
    if (!el || !('IntersectionObserver' in window)) return;
    var fired = false;
    var io = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].isIntersecting && !fired) {
          fired = true;
          io.disconnect();
          ga('event', 'view_item', merge({
            currency: CURRENCY,
            value: 99,
            items: [
              { item_id: 'rvr_standard',     item_name: 'RVR Standard License', price: 99,    item_category: 'one_time' },
              { item_id: 'rvr_perpetual',    item_name: 'RVR Perpetual License', price: 0,     item_category: 'enterprise' }
            ]
          }, attribution()));
        }
      }
    }, { threshold: 0.15 });
    io.observe(el);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', watchPricing);
  } else {
    watchPricing();
  }
})();

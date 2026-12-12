/**
 * Shared Google Analytics loader for every page (site + docs).
 *
 * Load synchronously in <head>, before any script that calls gtag():
 *   <script src="/assets/js/ga.js?v=1"></script>
 *
 * - One config for all pages (same privacy settings everywhere).
 * - Sends nothing from localhost / preview hosts, automated browsers
 *   (navigator.webdriver, HeadlessChrome) or self-declared bots/crawlers.
 *   gtag() still exists there, it just queues into dataLayer and goes nowhere.
 * - Captures traffic source once per session (UTM params, else referrer;
 *   internal navigation is not treated as a referral) and exposes
 *   window.getRVRUtmData() for funnel-analytics.js.
 */
(function () {
  'use strict';
  if (window.__usGaLoaded) return;
  window.__usGaLoaded = true;

  var ID = 'G-39LZYGQJL9';
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function () { window.dataLayer.push(arguments); };
  }

  // ---- Who should not be measured ----------------------------------------
  var host = location.hostname;
  var ua = navigator.userAgent || '';
  var isProdHost = /(^|\.)unrealsolutions\.com$/i.test(host);
  var isAutomated = navigator.webdriver === true || /HeadlessChrome|PhantomJS|Electron\/|Lighthouse|PageSpeed|GTmetrix/i.test(ua);
  var isBotUa = /\bbot\b|bot\/|crawl|spider|slurp|scrape|fetch|preview|GPTBot|ChatGPT-User|OAI-SearchBot|ClaudeBot|Claude-User|anthropic|PerplexityBot|Bytespider|Amazonbot|Applebot|CCBot|DataForSeo|Semrush|Ahrefs|facebookexternalhit/i.test(ua);

  if (!isProdHost || isAutomated || isBotUa) {
    window.__usGaDisabled = !isProdHost ? 'host' : (isAutomated ? 'automated' : 'bot_ua');
  } else {
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    document.head.appendChild(s);
  }

  window.gtag('js', new Date());
  window.gtag('config', ID, {
    anonymize_ip: true,
    allow_google_signals: true,
    allow_ad_personalization_signals: false
  });

  // ---- Traffic source, once per session ----------------------------------
  function store(get, set) {
    try { return get ? sessionStorage.getItem('rvr_utm_data') : sessionStorage.setItem('rvr_utm_data', set); }
    catch (e) { return null; }
  }

  function fromReferrer(ref) {
    if (!ref) return { source: 'direct', medium: 'none' };
    var h;
    try { h = new URL(ref).hostname.toLowerCase().replace(/^www\./, ''); } catch (e) { return { source: 'referral', medium: 'referral' }; }
    if (/(^|\.)unrealsolutions\.com$/.test(h) || h === host) return null; // internal navigation
    var rules = [
      [/(^|\.)google\./, 'google', 'organic'], [/(^|\.)bing\./, 'bing', 'organic'],
      [/duckduckgo\./, 'duckduckgo', 'organic'], [/yahoo\./, 'yahoo', 'organic'],
      [/baidu\./, 'baidu', 'organic'], [/yandex\./, 'yandex', 'organic'],
      [/chatgpt\.com|openai\.com/, 'chatgpt', 'ai'], [/perplexity\./, 'perplexity', 'ai'],
      [/claude\.ai/, 'claude', 'ai'], [/gemini\.google/, 'gemini', 'ai'],
      [/copilot\.microsoft/, 'copilot', 'ai'], [/doubao\.com/, 'doubao', 'ai'],
      [/reddit\.com/, 'reddit', 'social'], [/(^|\.)(twitter|x)\.com$/, 'twitter', 'social'],
      [/linkedin\./, 'linkedin', 'social'], [/facebook\./, 'facebook', 'social'],
      [/discord\./, 'discord', 'social'], [/unrealengine\.com|epicgames\.com/, 'unreal_forums', 'referral'],
      [/fab\.com/, 'fab', 'marketplace'], [/youtube\.com|youtu\.be/, 'youtube', 'video']
    ];
    for (var i = 0; i < rules.length; i++) if (rules[i][0].test(h)) return { source: rules[i][1], medium: rules[i][2] };
    return { source: h, medium: 'referral' };
  }

  var params = new URLSearchParams(location.search);
  var hasUtm = !!params.get('utm_source');
  var refData = fromReferrer(document.referrer);
  var existing = store(true);

  if (hasUtm || (!existing && refData)) {
    var r = refData || { source: 'direct', medium: 'none' };
    store(false, JSON.stringify({
      utm_source: params.get('utm_source') || r.source,
      utm_medium: params.get('utm_medium') || r.medium,
      utm_campaign: params.get('utm_campaign') || 'none',
      utm_content: params.get('utm_content') || 'none',
      referrer: document.referrer || 'direct'
    }));
  }

  window.getRVRUtmData = function () {
    try { var v = store(true); if (v) return JSON.parse(v); } catch (e) { /* ignore */ }
    return { utm_source: 'direct', utm_medium: 'none', utm_campaign: 'none', utm_content: 'none', referrer: 'direct' };
  };

  var u = window.getRVRUtmData();
  window.gtag('set', 'user_properties', {
    traffic_source: u.utm_source,
    traffic_medium: u.utm_medium,
    traffic_campaign: u.utm_campaign
  });
})();

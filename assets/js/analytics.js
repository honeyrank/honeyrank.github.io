/* Explicit browser-level exclusion for owner and QA visits. Runs before GA loads. */
(function () {
  'use strict';
  var key = 'hny_internal_traffic';
  var id = 'G-4E1HQTNWCD';
  var page = new URL(window.location.href);
  var choice = page.searchParams.get('hny_traffic');
  var saved = false;
  try { saved = window.localStorage.getItem(key) === '1'; } catch (_) {}
  var cookie = document.cookie.split(';').some(function (part) { return part.trim() === key + '=1'; });
  var internal = saved || cookie;
  if (choice === 'internal' || choice === 'external') {
    internal = choice === 'internal';
    try {
      if (internal) window.localStorage.setItem(key, '1');
      else window.localStorage.removeItem(key);
    } catch (_) {}
    document.cookie = key + '=' + (internal ? '1' : '') + '; Path=/; Max-Age=' + (internal ? '31536000' : '0') + '; SameSite=Lax; Secure';
    page.searchParams.delete('hny_traffic');
    window.history.replaceState(null, '', page.pathname + page.search + page.hash);
  }
  var production = page.hostname === 'honeyranking.com' || page.hostname === 'www.honeyranking.com';
  var settings = page.pathname === '/ops/traffic/' || page.pathname === '/ops/traffic/index.html';
  var enabled = production && !internal && !settings;
  window['ga-disable-' + id] = !enabled;
  window.hnyAnalytics = { enabled: enabled, internal: internal };
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { if (enabled) window.dataLayer.push(arguments); };
  if (enabled) {
    window.gtag('js', new Date());
    window.gtag('config', id, {page_location: page.origin + page.pathname + page.search});
    var tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.appendChild(tag);
  }
  // Only names and categorical values are accepted; never send calculator inputs.
  window.hnyTrack = function (name, values) {
    if (!enabled || !['tool_result', 'tool_save', 'tool_share'].includes(name)) return;
    var tool = values && values.tool_name;
    if (!['camping_fit', 'unit_price'].includes(tool)) return;
    window.gtag('event', name, {tool_name: tool, page_path: page.pathname, content_version: 'ux-20261105'});
  };
  function attr(node, name) { return node && node.getAttribute ? node.getAttribute(name) || '' : ''; }
  function ancestor(node, selector) { return node && node.closest ? node.closest(selector) : null; }
  // Only explicitly marked comparison pilots participate. IDs are editorial metadata,
  // not calculator inputs, link query strings, or user-entered text.
  function identifier(value) { return /^[a-z][a-z0-9_-]{0,63}$/.test(value) ? value : ''; }
  function comparison(node) {
    var section = ancestor(node, '[data-comparison-id]');
    var name = attr(section, 'data-comparison-id');
    if (!['shampoo', 'tissue', 'ramen', 'car_tent', 'coffee', 'cleanser', 'seller_prices', 'article_purchase_options'].includes(name)) return null;
    return { node: section, id: name, version: identifier(attr(section, 'data-content-version')) || 'ux-20261105' };
  }
  function trackComparisons() {
    if (!enabled || !window.IntersectionObserver) return;
    var observed = [], reported = {};
    var observer = new window.IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var record = observed.find(function (item) { return item.node === entry.target; });
        if (!record) return;
        record.visible = entry.isIntersecting && entry.intersectionRatio >= 0.25;
        schedule(record);
      });
    }, { threshold: [0, 0.25] });
    function schedule(record) {
      if (record.timer) window.clearTimeout(record.timer);
      record.timer = null;
      if (!record.visible || document.visibilityState !== 'visible' || reported[record.id]) return;
      record.timer = window.setTimeout(function () {
        record.timer = null;
        if (!record.visible || document.visibilityState !== 'visible' || reported[record.id]) return;
        reported[record.id] = true;
        window.gtag('event', 'comparison_view', {
          comparison_id: record.id, page_path: page.pathname, content_version: record.version
        });
        observed.filter(function (item) { return item.id === record.id; }).forEach(function (item) {
          if (item.timer) window.clearTimeout(item.timer);
          item.timer = null;
          observer.unobserve(item.node);
        });
      }, 1000);
    }
    // A compact heading/sentinel stays measurable on mobile even when the table
    // is taller than the viewport. A section alone does not imply a viewed table.
    document.querySelectorAll('[data-comparison-observer]').forEach(function (node) {
      var context = comparison(node);
      if (!context) return;
      observed.push({ node: node, id: context.id, version: context.version, visible: false, timer: null });
      observer.observe(node);
    });
    document.addEventListener('visibilitychange', function () { observed.forEach(schedule); });
  }
  document.addEventListener('DOMContentLoaded', function () {
    trackComparisons();
    var status = document.getElementById('traffic-mode-status');
    if (status) status.textContent = internal ? '운영·점검 모드가 켜져 있습니다. 이 브라우저의 방문과 제휴 클릭은 GA4로 전송하지 않습니다.' : '일반 방문 모드입니다. 이 설정 페이지 자체는 집계하지 않습니다.';
    if (!internal) return;
    var note = document.createElement('aside');
    note.setAttribute('role', 'status');
    note.style.cssText = 'position:fixed;bottom:12px;left:12px;z-index:9999;max-width:calc(100% - 24px);padding:10px 14px;background:#17243b;color:#fff;border-radius:8px;font-size:13px;';
    note.textContent = '운영·점검 모드 · 방문 집계 제외 ';
    var link = document.createElement('a');
    link.href = '/ops/traffic/';
    link.textContent = '설정';
    link.style.color = '#fff';
    note.appendChild(link);
    document.body.appendChild(note);
  });
  document.addEventListener('click', function (e) {
    if (!enabled) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var url;
    try { url = new URL(a.href); } catch (_) { return; }
    var context = ancestor(a, '[data-placement]');
    var pilot = comparison(a);
    var placement = attr(a, 'data-placement') || attr(context, 'data-placement') ||
      (ancestor(a, '.hny-comparison') ? 'comparison_table' : ancestor(a, '.hny-card') ? 'product_card' : 'article_link');
    if (url.origin === page.origin && /^\/(guides|tools)\//.test(url.pathname)) {
      window.gtag('event', 'guide_click', {destination_path: url.pathname, placement: placement, content_version: 'ux-20261105'});
      return;
    }
    var affiliateLink = url.origin === 'https://link.coupang.com' && !url.username && !url.password &&
      (url.pathname === '/re/AFFSDP' || /^\/a\/[A-Za-z0-9]+$/.test(url.pathname));
    if (!affiliateLink) {
      var merchant = identifier(attr(a, 'data-merchant-id'));
      if (pilot && merchant && url.protocol === 'https:' && url.origin !== page.origin) {
        window.gtag('event', 'merchant_click', {
          merchant_id: merchant, merchant_domain: url.hostname,
          option_id: identifier(attr(a, 'data-option-id')),
          comparison_id: pilot.id, page_path: page.pathname,
          placement: placement,
          content_version: pilot.version
        });
      }
      return;
    }
    var affiliate = {
      link_url: a.href,
      product_id: url.searchParams.get('pageKey') || '',
      page_path: window.location.pathname,
      page_title: document.title,
      placement: placement,
      campaign_id: attr(a, 'data-campaign-id'),
      content_version: pilot ? pilot.version : 'ux-20261105'
    };
    if (pilot) {
      affiliate.comparison_id = pilot.id;
      affiliate.option_id = identifier(attr(a, 'data-option-id'));
    }
    window.gtag('event', 'affiliate_click', affiliate);
  }, true);
}());

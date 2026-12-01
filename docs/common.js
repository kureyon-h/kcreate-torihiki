// お客様ページ共通: 中継への問い合わせ・控えめな動き（Motion）
(function () {
  var q = new URLSearchParams(location.search);
  var API = q.get('api') && /^http:\/\/(localhost|127\.0\.0\.1):\d+\//.test(q.get('api')) ? q.get('api') : window.TR_API;
  window.trApi = function (action, body) {
    return fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.assign({ action: action }, body || {})) })
      .then(function (r) { return r.json(); })
      .catch(function () { return { error: '通信できませんでした。電波の良いところでもう一度お試しください。' }; });
  };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.trReveal = function (el, delay) {
    if (reduce || !window.Motion || !el) return;
    Motion.animate(el, { opacity: [0, 1], transform: ['translateY(8px)', 'translateY(0)'] }, { duration: 0.32, delay: delay || 0, ease: [0.22, 1, 0.36, 1] });
  };
  window.trShow = function (view) {
    document.querySelectorAll('[data-view]').forEach(function (v) { v.hidden = v.getAttribute('data-view') !== view; });
    var el = document.querySelector('[data-view="' + view + '"]');
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    if (el) Array.prototype.forEach.call(el.children, function (c, i) { window.trReveal(c, i * 0.05); });
  };
  window.trParam = function (k) { return q.get(k) || ''; };
})();

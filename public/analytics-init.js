// Inicialização de GA, Clarity e GTM. Fica em arquivo próprio para a CSP não precisar de script inline.
// Páginas com link secreto na URL (primeiro acesso, definir senha) não carregam analytics: o token não pode vazar para terceiros.
(function () {
  if (/^\/(primeiro-acesso|definir-senha)(\/|$)/.test(location.pathname)) return;
window.dataLayer = window.dataLayer || [];
function gtag() { window.dataLayer.push(arguments); }
window.gtag = gtag;
gtag('js', new Date());
gtag('config', 'G-RD157QZHM5');

(function (c, l, a, r, i, t, y) {
  c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
  t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
  y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
})(window, document, 'clarity', 'script', 'yt873eayk5');

(function (w, d, s, l, i) {
  w[l] = w[l] || []; w[l].push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
  var f = d.getElementsByTagName(s)[0], j = d.createElement(s);
  j.async = true; j.src = 'https://www.googletagmanager.com/gtm.js?id=' + i;
  f.parentNode.insertBefore(j, f);
})(window, document, 'script', 'dataLayer', 'GTM-TZ3FJT5D');

// Rastreio de comportamento em todas as páginas públicas: cliques em links e botões, e profundidade de rolagem.
// Não envia dados digitados (campos de formulário ficam de fora) nem a query string dos links.
if (!/^\/(cmpmembers|conteudo)(\/|$)/.test(location.pathname)) {
  var textOf = function (el) {
    var t = (el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent || '').replace(/\s+/g, ' ').trim();
    return t.slice(0, 80) || '(sem texto)';
  };
  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('a,button,[role="button"]') : null;
    if (!el) return;
    var href = '', outbound = false;
    if (el.tagName === 'A' && el.href) {
      try {
        var u = new URL(el.href, location.href);
        outbound = u.hostname !== location.hostname;
        href = u.protocol === 'http:' || u.protocol === 'https:' ? u.hostname + u.pathname : u.protocol;
      } catch (_) {}
    }
    gtag('event', 'click_elemento', {
      element_text: textOf(el),
      element_type: el.tagName === 'A' ? 'link' : 'botao',
      link_destino: href,
      link_externo: outbound,
      page_path: location.pathname
    });
  }, true);

  var depths = [25, 50, 75, 100], sent = {};
  var onScroll = function () {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    if (h <= 0) return;
    var pct = Math.round((window.scrollY / h) * 100);
    depths.forEach(function (d) {
      if (pct >= d && !sent[d]) { sent[d] = 1; gtag('event', 'rolagem_pagina', { percentual: d, page_path: location.pathname }); }
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
}
})();

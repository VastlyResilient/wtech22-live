// Only Google Ads can assign a forwarding number. A tap is never a conversion.
(function () {
  'use strict';
  if (typeof window.gtag !== 'function') return;
  function setOfficeNumber(formatted, mobile) {
    var digits = String(mobile || '').replace(/[+() .-]/g, '');
    if (!/^1?[2-9]\d{9}$/.test(digits) ||
        String(formatted || '').replace(/\D/g, '').replace(/^1/, '') !== digits.replace(/^1/, '')) return;
    var tel = 'tel:+1' + digits.slice(-10);
    var replace = function (s) { return s.replace(/\(475\) 422-4628/g, formatted); };
    function updateLinks(root) {
      root.querySelectorAll('a[href="tel:+14754224628"]').forEach(function (link) {
        link.setAttribute('href', tel);
        ['aria-label', 'title'].forEach(function (attr) {
          if (link.hasAttribute(attr)) link.setAttribute(attr, replace(link.getAttribute(attr)));
        });
        var walker = document.createTreeWalker(link, NodeFilter.SHOW_TEXT), node;
        while ((node = walker.nextNode())) node.nodeValue = replace(node.nodeValue);
      });
    }
    updateLinks(document);
    // The assistant creates call links after page load. Never inspect message text.
    var log = document.querySelector('.assist-log');
    if (log && window.MutationObserver) {
      new MutationObserver(function () { updateLinks(log); }).observe(log, {childList: true, subtree: true});
    }
  }
  window.gtag('config', 'AW-11211076849/cBg4COzSgMMZEPHp7eEp', {
    phone_conversion_number: '(475) 422-4628',
    phone_conversion_callback: setOfficeNumber
  });
})();

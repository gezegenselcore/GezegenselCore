/*
 * Çerez / ölçüm rızası (KVKK Çerez Uygulamaları Rehberi, GDPR/ePrivacy).
 * Google Ads etiketi (gtag.js) YALNIZCA ziyaretçi "Kabul et" derse yüklenir.
 * Seçim bu tarayıcıda (localStorage) saklanır; "Çerez tercihleri" bağlantısından değiştirilebilir.
 */
(function () {
  var KEY = 'gc_consent_v1';
  var TAG = 'AW-18302657879';
  var CONVERSION = 'AW-18302657879/RsCVCOjIhPkcENfKsZdE';
  var TXT = {
    tr: ['Reklamlarımızın sonucunu ölçmek için Google Ads etiketi kullanmak istiyoruz. Kabul edersen Google çerez yerleştirir ve IP adresi, tarayıcı ve sayfa ziyareti bilgilerini işler. Reddedersen hiçbir şey yüklenmez; site aynen çalışır.', 'Kabul et', 'Reddet', 'Gizlilik', 'Çerez tercihleri'],
    en: ['We would like to use the Google Ads tag to measure how our ads perform. If you accept, Google sets cookies and processes your IP address, browser and page-visit data. If you decline, nothing is loaded and the site works the same.', 'Accept', 'Decline', 'Privacy', 'Cookie preferences'],
    de: ['Wir möchten das Google-Ads-Tag nutzen, um die Wirkung unserer Anzeigen zu messen. Bei Zustimmung setzt Google Cookies und verarbeitet IP-Adresse, Browser- und Seitenaufrufdaten. Bei Ablehnung wird nichts geladen.', 'Akzeptieren', 'Ablehnen', 'Datenschutz', 'Cookie-Einstellungen'],
    es: ['Queremos usar la etiqueta de Google Ads para medir el rendimiento de nuestros anuncios. Si aceptas, Google instala cookies y trata tu IP, navegador y visitas de página. Si rechazas, no se carga nada.', 'Aceptar', 'Rechazar', 'Privacidad', 'Preferencias de cookies'],
    fr: ['Nous souhaitons utiliser la balise Google Ads pour mesurer l\'efficacité de nos publicités. Si tu acceptes, Google dépose des cookies et traite ton IP, ton navigateur et les pages visitées. Si tu refuses, rien n\'est chargé.', 'Accepter', 'Refuser', 'Confidentialité', 'Préférences cookies'],
    pt: ['Queremos usar a tag do Google Ads para medir o desempenho dos nossos anúncios. Se você aceitar, o Google define cookies e processa IP, navegador e visitas de página. Se recusar, nada é carregado.', 'Aceitar', 'Recusar', 'Privacidade', 'Preferências de cookies'],
    ar: ['نود استخدام وسم Google Ads لقياس أداء إعلاناتنا. عند الموافقة تضع Google ملفات تعريف ارتباط وتعالج عنوان IP والمتصفح وزيارات الصفحات. عند الرفض لا يتم تحميل شيء.', 'قبول', 'رفض', 'الخصوصية', 'تفضيلات ملفات تعريف الارتباط']
  };
  var lang = (document.documentElement.lang || 'en').toLowerCase().slice(0, 2);
  var t = TXT[lang] || TXT.en;

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };

  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  var loaded = false;
  function loadTag() {
    if (loaded) return;
    loaded = true;
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + TAG;
    document.head.appendChild(s);
    window.gtag('js', new Date());
    window.gtag('config', TAG);
  }

  function clearCookies() {
    var host = location.hostname, parts = host.split('.'), doms = [host, '.' + host];
    if (parts.length >= 2) doms.push('.' + parts.slice(-2).join('.'));
    document.cookie.split(';').forEach(function (c) {
      var n = c.split('=')[0].trim();
      if (/^(_ga|_gcl|_gac|_gid|IDE|test_cookie)/.test(n)) {
        doms.forEach(function (d) {
          document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=' + d;
        });
        document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
      }
    });
  }

  // Dönüşüm yalnızca rıza varsa gönderilir; yönlendirme her durumda çalışır.
  window.gtag_report_conversion = function (url) {
    try {
      if (get() === 'granted' && loaded) window.gtag('event', 'conversion', { send_to: CONVERSION });
    } catch (e) {}
    if (typeof url !== 'undefined' && url) window.location.href = url;
    return false;
  };

  var bar, pref;
  function el(tag, css, txt) {
    var n = document.createElement(tag);
    n.style.cssText = css;
    if (txt) n.textContent = txt;
    return n;
  }
  function privacyHref() { return '/' + (lang === 'pt' ? 'pt-br' : (TXT[lang] ? lang : 'en')) + '/privacy.html'; }

  function closeBar() { if (bar) { bar.remove(); bar = null; } }
  function decide(v) {
    set(v);
    closeBar();
    if (v === 'granted') loadTag(); else clearCookies();
    showPref();
  }
  function openBar() {
    if (bar) return;
    bar = el('div', 'position:fixed;left:0;right:0;bottom:0;z-index:2147483000;background:#14142b;color:#f2f2f7;padding:14px 16px;font:14px/1.5 system-ui,sans-serif;box-shadow:0 -4px 24px rgba(0,0,0,.4)');
    bar.setAttribute('role', 'dialog');
    bar.setAttribute('aria-label', t[4]);
    var inner = el('div', 'max-width:960px;margin:0 auto;display:flex;flex-wrap:wrap;gap:12px;align-items:center');
    var p = el('p', 'flex:1 1 320px;margin:0', t[0] + ' ');
    var a = el('a', 'color:#9ecbff;text-decoration:underline', t[3]);
    a.href = privacyHref();
    p.appendChild(a);
    var btnCss = 'border:1px solid #9ecbff;border-radius:8px;padding:10px 18px;font:600 14px system-ui,sans-serif;cursor:pointer;min-width:110px;';
    // İki düğme eşit görünürlükte: "Reddet" "Kabul et" kadar kolay.
    var no = el('button', btnCss + 'background:#9ecbff;color:#14142b', t[2]);
    var yes = el('button', btnCss + 'background:#9ecbff;color:#14142b', t[1]);
    no.onclick = function () { decide('denied'); };
    yes.onclick = function () { decide('granted'); };
    inner.appendChild(p); inner.appendChild(no); inner.appendChild(yes);
    bar.appendChild(inner);
    document.body.appendChild(bar);
  }
  function showPref() {
    if (pref) return;
    pref = el('button', 'position:fixed;left:8px;bottom:8px;z-index:2147482000;background:rgba(20,20,43,.85);color:#cfd3ff;border:1px solid rgba(255,255,255,.2);border-radius:6px;padding:4px 8px;font:12px system-ui,sans-serif;cursor:pointer', t[4]);
    pref.onclick = function () { openBar(); };
    document.body.appendChild(pref);
  }
  window.gcOpenConsent = openBar;

  function init() {
    var c = get();
    if (c === 'granted') { loadTag(); showPref(); }
    else if (c === 'denied') { showPref(); }
    else { openBar(); }
  }
  if (document.body) init(); else document.addEventListener('DOMContentLoaded', init);
})();

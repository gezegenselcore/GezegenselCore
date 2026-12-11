/**
 * GezegenselCore — path tabanlı dil.
 *  - Tüm sayfalar 12 dilde yayında (tools/site-locales.mjs):
 *    ReFollow sayfaları her dilde gerçek çeviri; hub/Anima/Night Swarm tr/en dışında gövde İngilizce.
 * Listede olmayan dil öneki (eski /it/ gibi) EN'e düşer.
 * Depolama: localStorage "gezegensel-lang" (son dil), "gezegensel-lang-explicit" (kullanıcı elle seçti).
 */
(function (global) {
  function runtimeOrigin() {
    var loc = global.location;
    if (!loc || !loc.hostname) return "https://gezegenselcore.com";
    var h = String(loc.hostname).toLowerCase();
    if (h === "gezegenselcore.com" || h === "www.gezegenselcore.com") {
      return loc.protocol + "//" + loc.host;
    }
    if (h === "localhost" || h === "127.0.0.1" || /\.github\.io$/i.test(h)) {
      return loc.origin;
    }
    return "https://gezegenselcore.com";
  }
  var ORIGIN = runtimeOrigin();
  /* tools/refollow-locales.mjs ile aynı sıra */
  var REFOLLOW_LOCALES = ["tr", "en", "pt-br", "es", "de", "fr", "ar", "hi", "bn", "fa", "ne", "ur"];
  /* Hub, Anima, Night Swarm, site gizlilik/destek: aynı 12 dil (tools/build-site-locales.mjs) */
  var SITE_LOCALES = REFOLLOW_LOCALES.slice();
  /** Artık yayınlanmayan eski önekler — yalnızca yönlendirme. */
  var LEGACY_LOCALE_PREFIXES = ["it"];
  var STORAGE_KEY = "gezegensel-lang";
  var EXPLICIT_KEY = "gezegensel-lang-explicit";
  var DEFAULT_SEGMENT = "en";
  var BCP47 = { "pt-br": "pt-BR" };

  function isRefollowLogicalPath(logical) {
    return /^\/(?:refollow(?:\/|$)|pages\/refollow\/)/i.test(String(logical || ""));
  }

  function localesForLogicalPath(logical) {
    return isRefollowLogicalPath(logical) ? REFOLLOW_LOCALES : SITE_LOCALES;
  }

  function isLocaleSegment(seg) {
    return REFOLLOW_LOCALES.indexOf(String(seg || "").toLowerCase()) >= 0;
  }

  function isPathLocalePrefix(seg) {
    var s = String(seg || "").toLowerCase();
    return isLocaleSegment(s) || LEGACY_LOCALE_PREFIXES.indexOf(s) >= 0;
  }

  /** "pt_BR", "pt-PT", "de-AT", "fa-IR" … → desteklenen segment ya da null. */
  function normalizeStorageToSegment(v) {
    if (!v || typeof v !== "string") return null;
    var low = v.trim().toLowerCase().replace(/_/g, "-");
    if (!low) return null;
    if (low === "pt-br" || low.indexOf("pt") === 0) return "pt-br";
    var primary = low.split("-")[0];
    if (primary === "pt") return "pt-br";
    return REFOLLOW_LOCALES.indexOf(primary) >= 0 ? primary : null;
  }

  function segmentToBcp47(seg) {
    var s = normalizeStorageToSegment(seg) || DEFAULT_SEGMENT;
    return BCP47[s] || s;
  }

  function pathnameNoQuery() {
    return (global.location && global.location.pathname) || "/";
  }

  function getLocaleSegmentFromPathname(pathname) {
    var first = String(pathname || "")
      .replace(/^\/+/, "")
      .split("/")[0];
    first = String(first || "").toLowerCase();
    return isLocaleSegment(first) ? first : null;
  }

  /** /de/refollow/ → /refollow/ ; /tr/index.html → /index.html */
  function getLogicalPath(pathname) {
    var raw = String(pathname || pathnameNoQuery()).split("?")[0];
    var trailing = /\/$/.test(raw);
    var path = raw.replace(/\/+$/, "") || "/";
    if (path === "/") return "/index.html";
    var parts = path.replace(/^\/+/, "").split("/").filter(Boolean);
    if (!parts.length) return "/index.html";
    if (isPathLocalePrefix(parts[0].toLowerCase())) {
      var rest = parts.slice(1);
      if (!rest.length) return "/index.html";
      return "/" + rest.join("/") + (trailing ? "/" : "");
    }
    return "/" + parts.join("/") + (trailing ? "/" : "");
  }

  function supportedSegment(seg, logical) {
    var s = normalizeStorageToSegment(seg) || DEFAULT_SEGMENT;
    return localesForLogicalPath(logical).indexOf(s) >= 0 ? s : DEFAULT_SEGMENT;
  }

  function buildAbsoluteUrl(localeSeg, logicalPath) {
    var log = logicalPath || "/index.html";
    if (log.charAt(0) !== "/") log = "/" + log;
    return ORIGIN + "/" + supportedSegment(localeSeg, log) + log;
  }

  function persistSegment(seg) {
    var s = normalizeStorageToSegment(seg) || DEFAULT_SEGMENT;
    try {
      global.localStorage.setItem(STORAGE_KEY, s);
    } catch (e) {}
    return s;
  }

  function storedSegment() {
    try {
      return normalizeStorageToSegment(global.localStorage.getItem(STORAGE_KEY));
    } catch (e) {
      return null;
    }
  }

  function navigatorSegment() {
    if (typeof navigator === "undefined") return null;
    var list = navigator.languages || [navigator.language || navigator.userLanguage || ""];
    for (var i = 0; i < list.length; i++) {
      var s = normalizeStorageToSegment(String(list[i]));
      if (s) return s;
    }
    return null;
  }

  function preferredSegmentFromStorageOrNavigator() {
    return storedSegment() || navigatorSegment() || DEFAULT_SEGMENT;
  }

  function navigateToLocaleSegment(newSeg) {
    var seg = persistSegment(newSeg);
    try {
      global.localStorage.setItem(EXPLICIT_KEY, "1");
    } catch (e) {}
    var url = buildAbsoluteUrl(seg, getLogicalPath(pathnameNoQuery()));
    var cur = global.location ? global.location.href.split("#")[0] : "";
    if (global.location && cur !== url.split("#")[0]) {
      global.location.href = url;
    }
  }

  /** /it/… veya /de/index.html gibi o dilde olmayan sayfalar → desteklenen dile. */
  function redirectUnsupportedLocalePathIfNeeded() {
    try {
      var path = pathnameNoQuery();
      var first = String(path.replace(/^\/+/, "").split("/")[0] || "").toLowerCase();
      if (!isPathLocalePrefix(first)) return;
      var logical = getLogicalPath(path);
      if (localesForLogicalPath(logical).indexOf(first) >= 0) return;
      var target = buildAbsoluteUrl(first, logical);
      if (global.location.href.split("#")[0] !== target.split("#")[0]) {
        global.location.replace(target);
      }
    } catch (e) {}
  }

  /** URL dili kaynak; kayıtlı tercih o sayfanın dillerinden biriyse güncellenir. */
  function rememberPathLocale() {
    try {
      var pathSeg = getLocaleSegmentFromPathname(pathnameNoQuery());
      if (!pathSeg) return;
      var stored = storedSegment();
      var logical = getLogicalPath(pathnameNoQuery());
      if (!stored || localesForLogicalPath(logical).indexOf(stored) >= 0) {
        persistSegment(pathSeg);
      }
    } catch (e) {}
  }

  function localeFromHref(href) {
    try {
      var u = new URL(href, global.location.href);
      return getLocaleSegmentFromPathname(u.pathname);
    } catch (e) {
      return null;
    }
  }

  function wireLanguageControls() {
    if (typeof document === "undefined") return;
    document.querySelectorAll(".gc-lang-switch a[href]").forEach(function (a) {
      if (a.dataset.gcLangWired === "1") return;
      a.dataset.gcLangWired = "1";
      a.addEventListener("click", function (ev) {
        var seg = localeFromHref(a.getAttribute("href") || "");
        if (!seg) seg = normalizeStorageToSegment((a.textContent || "").trim());
        if (seg) {
          ev.preventDefault();
          navigateToLocaleSegment(seg);
        }
      });
    });
    document.querySelectorAll("select[data-gc-lang-select]").forEach(function (sel) {
      if (sel.dataset.gcLangWired === "1") return;
      sel.dataset.gcLangWired = "1";
      sel.addEventListener("change", function () {
        if (sel.value) navigateToLocaleSegment(sel.value);
      });
      try {
        enhanceLanguageSelect(sel);
      } catch (e) {}
    });
  }

  /* ——— Modern dil menüsü: <select> yerine özel açılır liste (select yedek olarak DOM'da kalır) ——— */
  var GC_LANG_SVG_GLOBE =
    '<svg class="gc-lang-btn__globe" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false">' +
    '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/>' +
    '<path d="M3 12h18M12 3c2.6 2.8 3.9 5.8 3.9 9s-1.3 6.2-3.9 9c-2.6-2.8-3.9-5.8-3.9-9S9.4 5.8 12 3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  var GC_LANG_SVG_CHEVRON =
    '<svg class="gc-lang-btn__chev" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false">' +
    '<path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var gcLangUid = 0;
  var gcLangOpenMenu = null;

  function langShortCode(value) {
    var v = String(value || "").toLowerCase();
    if (v === "pt-br") return "PT";
    return v.split("-")[0].toUpperCase();
  }

  function enhanceLanguageSelect(sel) {
    var wrap = sel.closest(".gc-lang-select-wrap");
    var host = sel.closest(".gc-lang-switch") || (wrap && wrap.parentNode);
    if (!wrap || !host || host.querySelector(".gc-lang-btn")) return;
    var uid = "gc-lang-" + ++gcLangUid;
    var label = sel.getAttribute("aria-label") || wrap.getAttribute("title") || "Language";
    var current = sel.value;

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "gc-lang-btn";
    btn.id = uid + "-btn";
    btn.setAttribute("aria-haspopup", "listbox");
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-controls", uid + "-list");
    btn.setAttribute("title", label);
    var curOpt = sel.options[sel.selectedIndex];
    btn.setAttribute("aria-label", label + ": " + (curOpt ? curOpt.textContent : current));
    btn.innerHTML =
      GC_LANG_SVG_GLOBE + '<span class="gc-lang-btn__code">' + langShortCode(current) + "</span>" + GC_LANG_SVG_CHEVRON;

    var menu = document.createElement("div");
    menu.className = "gc-lang-menu";
    menu.id = uid + "-list";
    menu.setAttribute("role", "listbox");
    menu.setAttribute("aria-label", label);
    menu.setAttribute("tabindex", "-1");
    menu.hidden = true;
    var docDir = document.documentElement.getAttribute("dir");
    if (docDir) menu.setAttribute("dir", docDir);

    var head = document.createElement("div");
    head.className = "gc-lang-menu__head";
    head.setAttribute("aria-hidden", "true");
    head.innerHTML = GC_LANG_SVG_GLOBE + "<span></span>";
    head.querySelector("span").textContent = label;
    menu.appendChild(head);

    var grid = document.createElement("div");
    grid.className = "gc-lang-menu__grid";
    menu.appendChild(grid);

    var items = [];
    Array.prototype.forEach.call(sel.options, function (o) {
      if (!o.value) return;
      var it = document.createElement("div");
      it.className = "gc-lang-opt";
      it.id = uid + "-" + o.value;
      it.setAttribute("role", "option");
      it.setAttribute("tabindex", "-1");
      it.dataset.value = o.value;
      var isCur = o.value === current;
      it.setAttribute("aria-selected", isCur ? "true" : "false");
      if (isCur) it.classList.add("is-current");
      var name = document.createElement("span");
      name.className = "gc-lang-opt__name";
      name.textContent = o.textContent;
      var ol = o.getAttribute("lang");
      if (ol) {
        name.setAttribute("lang", ol);
      }
      var code = document.createElement("span");
      code.className = "gc-lang-opt__code";
      code.setAttribute("aria-hidden", "true");
      code.textContent = langShortCode(o.value);
      it.appendChild(name);
      it.appendChild(code);
      grid.appendChild(it);
      items.push(it);
    });

    host.classList.add("gc-lang--enhanced");
    host.insertBefore(btn, wrap);
    document.body.appendChild(menu);

    function place() {
      var r = btn.getBoundingClientRect();
      var vw = document.documentElement.clientWidth || global.innerWidth;
      var vh = global.innerHeight;
      var w = Math.min(menu.offsetWidth || 340, vw - 16);
      var rtl = (docDir || "").toLowerCase() === "rtl";
      var left = rtl ? r.left : r.right - w;
      left = Math.max(8, Math.min(left, vw - w - 8));
      menu.style.left = left + "px";
      menu.style.top = Math.round(r.bottom + 8) + "px";
      menu.style.maxHeight = Math.max(160, vh - r.bottom - 16) + "px";
      var origin = r.left + r.width / 2 - left;
      menu.style.setProperty("--gc-lang-origin", Math.round(origin) + "px");
    }

    function focusItem(i) {
      if (!items.length) return;
      i = (i + items.length) % items.length;
      items[i].focus();
      menu.setAttribute("aria-activedescendant", items[i].id);
    }

    function open() {
      if (gcLangOpenMenu && gcLangOpenMenu !== api) gcLangOpenMenu.close(false);
      menu.hidden = false;
      place();
      btn.setAttribute("aria-expanded", "true");
      host.classList.add("is-open");
      requestAnimationFrame(function () {
        menu.classList.add("is-open");
      });
      gcLangOpenMenu = api;
      var ci = 0;
      items.forEach(function (it, i) {
        if (it.dataset.value === current) ci = i;
      });
      focusItem(ci);
    }

    function close(returnFocus) {
      if (menu.hidden) return;
      menu.classList.remove("is-open");
      menu.hidden = true;
      btn.setAttribute("aria-expanded", "false");
      host.classList.remove("is-open");
      if (gcLangOpenMenu === api) gcLangOpenMenu = null;
      if (returnFocus) btn.focus();
    }

    function choose(it) {
      var v = it && it.dataset.value;
      close(true);
      if (!v || v === current) return;
      sel.value = v;
      navigateToLocaleSegment(v);
    }

    var api = { close: close };

    btn.addEventListener("click", function (e) {
      e.preventDefault();
      if (menu.hidden) open();
      else close(true);
    });
    btn.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        open();
      }
    });
    menu.addEventListener("click", function (e) {
      var it = e.target.closest(".gc-lang-opt");
      if (it) choose(it);
    });
    menu.addEventListener("keydown", function (e) {
      var i = items.indexOf(document.activeElement);
      var cols = global.getComputedStyle(grid).gridTemplateColumns.split(" ").length || 1;
      var rtl = global.getComputedStyle(menu).direction === "rtl";
      switch (e.key) {
        case "ArrowDown":
          e.preventDefault();
          focusItem(i + cols);
          break;
        case "ArrowUp":
          e.preventDefault();
          focusItem(i - cols);
          break;
        case "ArrowRight":
          e.preventDefault();
          focusItem(i + (rtl ? -1 : 1));
          break;
        case "ArrowLeft":
          e.preventDefault();
          focusItem(i + (rtl ? 1 : -1));
          break;
        case "Home":
          e.preventDefault();
          focusItem(0);
          break;
        case "End":
          e.preventDefault();
          focusItem(items.length - 1);
          break;
        case "Enter":
        case " ":
          e.preventDefault();
          if (i >= 0) choose(items[i]);
          break;
        case "Escape":
          e.preventDefault();
          close(true);
          break;
        case "Tab":
          close(false);
          break;
        default:
          if (e.key.length === 1 && /\S/.test(e.key)) {
            var k = e.key.toLowerCase();
            for (var n = 1; n <= items.length; n++) {
              var j = (i + n) % items.length;
              var t = (items[j].textContent || "").trim().toLowerCase();
              if (t.charAt(0) === k || (items[j].dataset.value || "").charAt(0) === k) {
                focusItem(j);
                break;
              }
            }
          }
      }
    });
    document.addEventListener("pointerdown", function (e) {
      if (menu.hidden) return;
      if (menu.contains(e.target) || btn.contains(e.target)) return;
      close(false);
    });
    global.addEventListener("resize", function () {
      if (!menu.hidden) place();
    });
    global.addEventListener(
      "scroll",
      function () {
        if (!menu.hidden) place();
      },
      { passive: true }
    );
  }

  redirectUnsupportedLocalePathIfNeeded();
  rememberPathLocale();

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", wireLanguageControls);
    } else {
      wireLanguageControls();
    }
  }

  global.GezegenselSitePath = {
    ORIGIN: ORIGIN,
    /** @deprecated Eski kod uyumu — site geneli diller */
    LOCALE_SEGMENTS: SITE_LOCALES.slice(),
    SITE_LOCALES: SITE_LOCALES.slice(),
    REFOLLOW_LOCALES: REFOLLOW_LOCALES.slice(),
    DEFAULT_SEGMENT: DEFAULT_SEGMENT,
    STORAGE_KEY: STORAGE_KEY,
    isLocaleSegment: isLocaleSegment,
    isRefollowLogicalPath: isRefollowLogicalPath,
    localesForLogicalPath: localesForLogicalPath,
    normalizeStorageToSegment: normalizeStorageToSegment,
    segmentToBcp47: segmentToBcp47,
    getLocaleSegmentFromPathname: getLocaleSegmentFromPathname,
    getLogicalPath: getLogicalPath,
    buildAbsoluteUrl: buildAbsoluteUrl,
    persistSegment: persistSegment,
    navigatorSegment: navigatorSegment,
    preferredSegmentFromStorageOrNavigator: preferredSegmentFromStorageOrNavigator,
    navigateToLocaleSegment: navigateToLocaleSegment,
  };
})(typeof window !== "undefined" ? window : this);

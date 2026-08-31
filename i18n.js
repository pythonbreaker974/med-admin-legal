(function () {
  "use strict";

  const catalog = window.MED_ADMIN_LEGAL_TRANSLATIONS || { locales: [], translations: {} };
  const english = { code: "en", name: "English", englishName: "English", dir: "ltr" };
  const locales = [english, ...(catalog.locales || [])];

  function normalizeLocale(value) {
    const requested = String(value || "").replaceAll("_", "-").toLowerCase();
    const exact = locales.find((locale) => locale.code.toLowerCase() === requested);
    if (exact) return exact.code;
    const base = requested.split("-")[0];
    return locales.find((locale) => locale.code.toLowerCase().split("-")[0] === base)?.code || "en";
  }

  function detectLocale() {
    for (const language of navigator.languages || [navigator.language]) {
      const matched = normalizeLocale(language);
      if (matched !== "en" || String(language || "").toLowerCase().startsWith("en")) return matched;
    }
    return "en";
  }

  const requestedLocale = new URLSearchParams(location.search).get("lang");
  const locale = normalizeLocale(requestedLocale || localStorage.getItem("med-admin-legal-locale") || detectLocale());
  const info = locales.find((item) => item.code === locale) || english;
  const dictionary = catalog.translations?.[locale] || {};

  function t(source) {
    return locale === "en" ? source : (dictionary[source] || source);
  }

  function shouldSkip(element) {
    return !element || Boolean(element.closest("[data-no-i18n], script, style"));
  }

  function translatePage() {
    document.documentElement.lang = locale;
    document.documentElement.dir = info.dir;
    document.documentElement.dataset.locale = locale;
    if (locale === "en") return;

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (shouldSkip(node.parentElement)) continue;
      const raw = node.nodeValue || "";
      const source = raw.trim();
      if (!source || !dictionary[source]) continue;
      const leading = raw.match(/^\s*/)?.[0] || "";
      const trailing = raw.match(/\s*$/)?.[0] || "";
      node.nodeValue = `${leading}${dictionary[source]}${trailing}`;
    }

    document.querySelectorAll("[aria-label], [title]").forEach((element) => {
      for (const attribute of ["aria-label", "title"]) {
        const source = element.getAttribute(attribute);
        if (source && dictionary[source]) element.setAttribute(attribute, dictionary[source]);
      }
    });
    document.title = t(document.title);
    const description = document.querySelector('meta[name="description"]');
    if (description) description.content = t(description.content);
  }

  function preserveLanguageLinks() {
    document.querySelectorAll('a[href$=".html"], a[href*=".html#"]').forEach((link) => {
      const url = new URL(link.getAttribute("href"), location.href);
      if (url.origin !== location.origin) return;
      url.searchParams.set("lang", locale);
      link.href = url.toString();
    });
  }

  function addLanguageSelector() {
    const header = document.querySelector(".site-header");
    if (!header) return;
    const control = document.createElement("label");
    control.className = "language-control";
    control.dataset.noI18n = "true";
    control.innerHTML = `<span>${t("Language")}</span><select aria-label="${t("Language")}">${locales.map((item) => `<option value="${item.code}"${item.code === locale ? " selected" : ""}>${item.name}</option>`).join("")}</select>`;
    control.querySelector("select").addEventListener("change", (event) => {
      const selected = normalizeLocale(event.target.value);
      localStorage.setItem("med-admin-legal-locale", selected);
      const url = new URL(location.href);
      url.searchParams.set("lang", selected);
      location.href = url.toString();
    });
    header.insertBefore(control, header.querySelector("nav"));
  }

  function addTranslationNotice() {
    if (locale === "en") return;
    const article = document.querySelector("article");
    const articleHeader = article?.querySelector(".article-header");
    if (!article || !articleHeader) return;
    const notice = document.createElement("aside");
    notice.className = "translation-notice";
    notice.dataset.noI18n = "true";
    const englishUrl = new URL(location.href);
    englishUrl.searchParams.set("lang", "en");
    notice.innerHTML = `<p>${t("This translation is provided for convenience. The English version is the legal source. If mandatory local law requires otherwise, that law applies.")}</p><a href="${englishUrl}">${t("Read the English version")}</a>`;
    articleHeader.insertAdjacentElement("afterend", notice);
  }

  document.addEventListener("DOMContentLoaded", () => {
    translatePage();
    preserveLanguageLinks();
    addLanguageSelector();
    addTranslationNotice();
  });
})();

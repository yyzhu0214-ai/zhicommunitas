/* ==========================================================
   所有活动页面共用的脚本：按 window.EVENT 里的内容生成页面，
   并处理 中 / EN / DE 切换。每个活动页面只需要填写 EVENT 数据。
   ========================================================== */
(function () {
  const E = window.EVENT;
  const LANGS = ["zh", "en", "de"];
  const UI = {
    zh: { back: "← 返回首页", poster: "活动海报" },
    en: { back: "← Back to home", poster: "Event poster" },
    de: { back: "← Zur Startseite", poster: "Veranstaltungsplakat" },
  };

  // 语言：网址里的 ?lang=en / ?lang=de 优先，其次是访客在首页选过的语言
  let lang = "de";   // 默认语言：德语
  try { const saved = localStorage.getItem("zhi-lang"); if (LANGS.includes(saved)) lang = saved; } catch (e) {}
  const urlLang = new URLSearchParams(location.search).get("lang");
  if (LANGS.includes(urlLang)) lang = urlLang;

  let posterIndex = null;   // 访客手动切换过海报后就不再跟着语言变
  const main = document.getElementById("event");

  function render() {
    const t = E.text[lang] || E.text.en || E.text.zh;
    const ui = UI[lang];
    const pi = posterIndex ?? ((E.posterFor && E.posterFor[lang]) || 0);
    const poster = E.posters[pi];
    document.documentElement.lang = { en: "en", de: "de" }[lang] || "zh-CN";
    document.title = t.pageTitle;
    main.innerHTML = `
      <a class="back" href="/#projects">${ui.back}</a>
      <div class="ev-grid">
        <div>
          <img class="ev-poster" src="${poster.src}" alt="${t.posterAlt || ui.poster}">
          ${E.posters.length > 1 ? `<div class="ev-thumbs">${E.posters.map((p, k) =>
            `<button class="${k === pi ? "active" : ""}" data-poster="${k}"><img src="${p.src}" alt="">${p.label}</button>`).join("")}</div>` : ""}
        </div>
        <div class="ev-info">
          <div class="ev-kicker">${t.kicker}</div>
          <h1>${t.title}</h1>
          ${t.quote ? `<blockquote>${t.quote}</blockquote>` : ""}
          ${t.paras.map(x => `<p>${x}</p>`).join("")}
          <dl class="ev-facts">${t.facts.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl>
          ${t.film ? `<div class="ev-film">${t.film}</div>` : ""}
          ${t.host ? `<div class="ev-host">${t.host}</div>` : ""}
          ${t.cta ? `<a class="btn" href="${t.cta.href}">${t.cta.text} <span class="arrow">→</span></a>` : ""}
        </div>
      </div>
      ${E.stills && E.stills.length ? `<div class="ev-stills n${E.stills.length}">${E.stills.map(src =>
        `<img src="${src}" alt="" loading="lazy">`).join("")}</div>` : ""}`;
    document.querySelectorAll(".lang button").forEach(b => b.classList.toggle("active", b.dataset.lang === lang));
  }

  document.querySelectorAll(".lang button").forEach(b => b.addEventListener("click", () => {
    lang = b.dataset.lang;
    try { localStorage.setItem("zhi-lang", lang); } catch (e) {}
    render();
  }));
  main.addEventListener("click", e => {
    const pb = e.target.closest("[data-poster]");
    if (pb) { posterIndex = +pb.dataset.poster; render(); }
  });
  render();
})();

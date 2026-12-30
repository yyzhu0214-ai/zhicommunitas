/* ==========================================================
   所有文章页面共用的脚本：按 window.STORY 的内容生成页面，
   并处理 DE / EN / 中 切换。每篇文章只需要填写 STORY 数据。

   正文 body 里每一项是一个段落或一组图片：
     { p: "段落文字" }                      普通段落（可用 <strong>、<a>）
     { h: "小标题" }
     { quote: "引用的一句话" }
     { btn: { text: "按钮文字", href: "mailto:…" } }   居中按钮
     { img: "/images/xx.jpg", caption: "图注", credit: "摄影师" }        单张横图
     { pair: ["/images/a.jpg", "/images/b.jpg"], caption, credit }       两张竖图并排
       加 stack: true → 手机上改为上下排列（照片主体太小时用）
     { tall: "/images/xx.jpg", caption, credit }                          单张竖图，缩窄居中
   图注和摄影署名都可以不填；都为空时，图注区域和分隔线自动隐藏。
   导语 lead（可选）显示在正文最前面，字号稍大。
   文字可以只写中文，也可以写成 { zh: "…", en: "…", de: "…" }。
   ========================================================== */
(function () {
  const S = window.STORY;
  const LIST = window.STORY_LIST || [];
  const LANGS = ["zh", "en", "de"];
  const UI = {
    zh: { related: "相关文章", photo: "摄影", by: "文 / ", draft: "试排样稿 · 正文与图注为示例文字" },
    en: { related: "Related Stories", photo: "Photo", by: "Text by ", draft: "Layout draft · sample text" },
    de: { related: "Weitere Geschichten", photo: "Foto", by: "Text: ", draft: "Layout-Entwurf · Beispieltext" },
  };

  // 语言：网址里的 ?lang= 优先，其次是访客在首页选过的语言，默认德语
  let lang = "de";
  try { const saved = localStorage.getItem("zhi-lang"); if (LANGS.includes(saved)) lang = saved; } catch (e) {}
  const urlLang = new URLSearchParams(location.search).get("lang");
  if (LANGS.includes(urlLang)) lang = urlLang;

  const T = v => v == null ? "" : typeof v === "object" ? (v[lang] ?? v.en ?? v.zh ?? "") : String(v);
  const plain = s => s.replace(/<[^>]*>/g, "").replace(/"/g, "&quot;");
  const root = document.getElementById("story");

  function caption(b) {
    const c = T(b.caption), p = T(b.credit);
    if (!c && !p) return "";
    return `<figcaption>${c}${p ? `<span class="credit">${UI[lang].photo}${lang === "zh" ? "：" : ": "}${p}</span>` : ""}</figcaption>`;
  }
  const im = (src, alt) => `<img src="${src}" alt="${plain(alt)}" loading="lazy">`;

  function block(b) {
    if (b.p != null) return `<p>${T(b.p)}</p>`;
    if (b.h != null) return `<h2>${T(b.h)}</h2>`;
    if (b.quote != null) return `<blockquote>${T(b.quote)}</blockquote>`;
    if (b.btn) return `<div class="st-btn"><a class="btn" href="${b.btn.href}">${T(b.btn.text)} <span class="arrow">→</span></a></div>`;
    const alt = T(b.alt) || T(b.caption);
    if (b.img) return `<figure class="fig wide">${im(b.img, alt)}${caption(b)}</figure>`;
    if (b.tall) return `<figure class="fig tall"><div class="frame">${im(b.tall, alt)}</div>${caption(b)}</figure>`;
    if (b.pair) return `<figure class="fig pair-fig${b.stack ? " stack" : ""}"><div class="pair">${
      b.pair.map(src => `<div>${im(src, alt)}</div>`).join("")}</div>${caption(b)}</figure>`;
    return "";
  }

  // 相关文章：同地区 > 同主题 > 其他，排除当前文章，最多 4 篇
  function related() {
    const me = LIST.find(d => d.slug === S.slug) || { tags: [] };
    const score = d => (d.place === me.place ? 2 : 0) + ((d.tags || []).some(t => (me.tags || []).includes(t)) ? 1 : 0);
    const picks = (S.related ? S.related.map(s => LIST.find(d => d.slug === s)).filter(Boolean)
      : LIST.filter(d => d.slug !== S.slug).map((d, i) => [d, score(d), i]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map(x => x[0])
    ).slice(0, 4);
    if (!picks.length) return "";
    const L = (d, k) => (lang === "de" && d[k + "De"]) || (lang !== "zh" && d[k + "En"]) || d[k];
    return `<section class="st-related"><h2>${UI[lang].related}</h2><div class="rel-grid">${picks.map(d => {
      const href = d.url || "/#stories";
      return `<a class="rel-card" href="${href}"><img src="${d.img}" alt="" loading="lazy">
        <span class="r-region">${L(d, "place")}</span><div class="r-title">${L(d, "title")}</div></a>`;
    }).join("")}</div></section>`;
  }

  function render() {
    const ui = UI[lang];
    const title = T(S.title);
    document.documentElement.lang = { en: "en", de: "de" }[lang] || "zh-CN";
    document.title = `${plain(title)} | 知域 ZHI Communitas`;
    root.innerHTML = `
      <div class="st-cover"><img src="${S.cover.src}" alt="${plain(T(S.cover.alt) || title)}" style="object-position:${S.cover.pos || "50% 50%"}"></div>
      <div class="st-head">
        <span class="st-region">${T(S.region)}</span>
        <h1>${title}</h1>
        ${S.author ? `<div class="st-author">${ui.by}${T(S.author)}</div>` : ""}
        ${S.date ? `<div class="st-date">${T(S.date)}</div>` : ""}
        ${S.draft ? `<div class="st-draft">${ui.draft}</div>` : ""}
      </div>
      <div class="st-body">${S.lead ? `<p class="st-lead">${T(S.lead)}</p>` : ""}${S.body.map(block).join("")}</div>
      ${related()}`;
    // 双竖图按各自原始比例分配宽度，保证两张等高
    root.querySelectorAll(".pair img").forEach(img => {
      const set = () => img.naturalWidth && img.parentElement.style.setProperty("--r", img.naturalWidth / img.naturalHeight);
      img.complete ? set() : img.addEventListener("load", set);
    });
    document.querySelectorAll(".lang button").forEach(b => b.classList.toggle("active", b.dataset.lang === lang));
  }

  document.querySelectorAll(".lang button").forEach(b => b.addEventListener("click", () => {
    lang = b.dataset.lang;
    try { localStorage.setItem("zhi-lang", lang); } catch (e) {}
    render();
  }));
  render();
})();

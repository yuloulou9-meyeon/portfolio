import PhotoSwipeLightbox from "./vendor/photoswipe/photoswipe-lightbox.esm.min.js";

const works = window.portfolioWorks;
const dialog = document.querySelector("#viewer");
const content = document.querySelector("#viewer-content");
const title = document.querySelector("#viewer-title");
const source = document.querySelector("#source");

const videoDetails = {
  "CBA摄像录像.mp4": ["CBA 赛事转播摄像", "篮下肩扛机位"],
  "杨舒予个人介绍视频.mp4": ["杨舒予个人介绍视频", "人物视频"],
  "抖音小视频.mp4": ["抖音短视频", "短视频作品"],
  "欧洲杯节目短视频.MP4": ["欧洲杯节目短视频", "节目短视频 · 竖屏"]
};

const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

function nameOf(work) {
  return videoDetails[work.title]?.[0] ?? work.title.replace(/\(1\)(?=\.)/g, "").replace(/\.(xlsx|docx|jpe?g|mp4)$/i, "");
}

/* ---------- 文档 / 表格预览 ---------- */
function planningPreview(preview) {
  if (preview.kind === "document") {
    return el("article", { className: "document-preview" }, ...preview.paragraphs.map(text => el("p", { textContent: text })));
  }
  const table = el("table");
  table.createCaption().textContent = preview.caption;
  const head = table.createTHead().insertRow();
  for (const label of preview.headers) head.append(el("th", { scope: "col", textContent: label }));
  const body = table.createTBody();
  for (const values of preview.rows) {
    const row = body.insertRow();
    for (const value of values) row.insertCell().textContent = value;
  }
  const region = el("div", { className: "table-preview", tabIndex: 0 }, table);
  region.setAttribute("role", "region");
  region.setAttribute("aria-label", "直播串联单表格，可横向滚动");
  return region;
}

function openDialog(work, kind) {
  title.textContent = nameOf(work);
  const isPlanning = kind === "planning";
  dialog.classList.toggle("document-viewer", isPlanning);
  source.parentElement.hidden = isPlanning;
  let media;
  if (isPlanning) {
    media = planningPreview(work.preview);
  } else {
    source.href = work.url;
    media = el("video", { controls: true, playsInline: true, preload: "metadata", src: work.asset, poster: work.posterWeb ?? work.poster });
    if (work.vertical) media.classList.add("vertical");
  }
  content.replaceChildren(media);
  dialog.showModal();
  if (media.tagName === "VIDEO") media.play().catch(() => {});
}
dialog.addEventListener("close", () => content.replaceChildren());
dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });

/* ---------- 视频创作（首屏第一板块，前两张封面优先加载） ---------- */
document.querySelector("#video-items").replaceChildren(...works.video.map((work, i) => {
  const imgProps = {
    src: work.posterWeb ?? work.poster,
    width: work.pw,
    height: work.ph,
    alt: "",
    decoding: "async"
  };
  if (i === 0) imgProps.fetchPriority = "high";
  else if (i >= 2) imgProps.loading = "lazy";
  const button = el("button", { type: "button", className: "video-card" },
    el("span", { className: "poster" }, el("img", imgProps)),
    el("span", {}, el("strong", { textContent: nameOf(work) }), el("small", { textContent: videoDetails[work.title]?.[1] ?? "视频作品" })));
  button.addEventListener("click", () => openDialog(work, "video"));
  return button;
}));

/* ---------- 摄影（PhotoSwipe） ---------- */
const photoItems = document.querySelector("#photo-items");
const filters = [...document.querySelectorAll("[data-filter]")];

function renderPhotos(category) {
  for (const filter of filters) filter.setAttribute("aria-pressed", String(filter.dataset.filter === category));
  const list = works.photo.filter(work => work.type === category);
  photoItems.replaceChildren(...list.map((work, i) => {
    const label = `${category} ${i + 1}`;
    const link = el("a", { href: work.full },
      el("img", { src: work.thumb, width: work.tw, height: work.th, alt: label, loading: "lazy", decoding: "async" }));
    link.dataset.pswpWidth = work.w;
    link.dataset.pswpHeight = work.h;
    return link;
  }));
}
for (const filter of filters) filter.addEventListener("click", () => renderPhotos(filter.dataset.filter));
renderPhotos("体育摄影");

const pswpCommon = {
  pswpModule: () => import("./vendor/photoswipe/photoswipe.esm.min.js"),
  bgOpacity: 0.96,
  closeTitle: "关闭",
  zoomTitle: "缩放",
  arrowPrevTitle: "上一张",
  arrowNextTitle: "下一张",
  errorMsg: "图片加载失败"
};

new PhotoSwipeLightbox({
  ...pswpCommon,
  gallery: "#photo-items",
  children: "a",
  showHideAnimationType: "zoom"
}).init();

/* ---------- 内容策划 ---------- */
document.querySelector("#planning-items").replaceChildren(...works.planning.map(work => {
  const button = el("button", { type: "button", className: "row" },
    el("small", { textContent: work.type }),
    el("strong", { textContent: nameOf(work) }),
    el("span", { className: "go", textContent: "查看 →" }));
  button.addEventListener("click", () => openDialog(work, "planning"));
  return el("li", {}, button);
}));

/* ---------- AI 探索工作台（标签切换 + PhotoSwipe 全屏放大） ---------- */
const aiTabs = [...document.querySelectorAll("[data-ai-tab]")];
const aiSlides = [...document.querySelectorAll("#ai-gallery-football [data-slide]")];
function setAiTab(index) {
  for (const tab of aiTabs) tab.setAttribute("aria-pressed", String(tab.dataset.aiTab === index));
  for (const slide of aiSlides) slide.hidden = slide.dataset.slide !== index;
}
for (const tab of aiTabs) tab.addEventListener("click", () => setAiTab(tab.dataset.aiTab));

for (const selector of ["#ai-gallery-football", "#ai-gallery-offerpilot"]) {
  const lb = new PhotoSwipeLightbox({
    ...pswpCommon,
    gallery: selector,
    children: "a",
    showHideAnimationType: "fade"
  });
  if (selector === "#ai-gallery-football") {
    lb.on("change", () => setAiTab(String(lb.pswp.currIndex)));
  }
  lb.init();
}

/* ---------- 一键复制（微信 / 小红书） ---------- */
for (const button of document.querySelectorAll("[data-copy]")) {
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
      button.textContent = "已复制";
    } catch {
      button.textContent = "请手动复制";
    }
    setTimeout(() => { button.textContent = "复制"; }, 1800);
  });
}

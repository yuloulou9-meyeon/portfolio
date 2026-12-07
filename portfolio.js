"use strict";

const works = window.portfolioWorks;
const dialog = document.querySelector("#viewer");
const content = document.querySelector("#viewer-content");
const title = document.querySelector("#viewer-title");
const source = document.querySelector("#source");
const viewerNote = document.querySelector("#viewer-note");

const videoDetails = {
  "CBA摄像录像.mp4": ["CBA 赛事转播摄像", "篮下肩扛机位"],
  "杨舒予个人介绍视频.mp4": ["杨舒予个人介绍视频", "人物视频"],
  "抖音小视频.mp4": ["抖音短视频", "短视频作品"]
};

function nameOf(work) {
  return videoDetails[work.title]?.[0] ?? work.title.replace(/\(1\)(?=\.)|\.(xlsx|docx|jpe?g)$/gi, "");
}

function planningPreview(preview) {
  if (preview.kind === "document") {
    const article = document.createElement("article");
    article.className = "document-preview";
    for (const text of preview.paragraphs) {
      const paragraph = document.createElement("p");
      paragraph.textContent = text;
      article.append(paragraph);
    }
    return article;
  }

  const region = document.createElement("div");
  region.className = "table-preview";
  region.tabIndex = 0;
  region.setAttribute("role", "region");
  region.setAttribute("aria-label", "直播串联单表格，可横向滚动");
  const table = document.createElement("table");
  const caption = table.createCaption();
  caption.textContent = preview.caption;
  const header = table.createTHead().insertRow();
  for (const label of preview.headers) {
    const cell = document.createElement("th");
    cell.scope = "col";
    cell.textContent = label;
    header.append(cell);
  }
  const body = table.createTBody();
  for (const values of preview.rows) {
    const row = body.insertRow();
    for (const value of values) row.insertCell().textContent = value;
  }
  region.append(table);
  return region;
}

function openWork(work, kind) {
  title.textContent = nameOf(work);
  const isPlanning = kind === "planning";
  dialog.classList.toggle("document-viewer", isPlanning);
  source.parentElement.hidden = isPlanning;
  viewerNote.textContent = "";
  if (!isPlanning) source.href = work.url;
  let media;
  if (isPlanning) {
    media = planningPreview(work.preview);
  } else if (work.asset && kind === "photo") {
    media = document.createElement("img");
    media.className = "expanded-photo";
    media.alt = title.textContent;
    media.src = work.asset;
  } else if (work.asset && kind === "video") {
    media = document.createElement("video");
    media.controls = true;
    media.playsInline = true;
    media.src = work.asset;
    if (work.poster) media.poster = work.poster;
  } else {
    media = document.createElement("iframe");
    media.title = title.textContent + " · Drive 预览";
    media.src = "https://drive.google.com/file/d/" + encodeURIComponent(work.id) + "/preview";
    if (kind === "video") media.allowFullscreen = true;
  }
  content.replaceChildren(media);
  dialog.showModal();
}

function workButton(work, kind, index) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "work-button";
  const label = document.createElement("small");
  const heading = document.createElement("strong");
  heading.textContent = nameOf(work);
  if (kind === "planning") {
    label.textContent = work.type;
    button.append(label, heading);
  } else {
    const thumb = document.createElement("span");
    thumb.className = "thumb" + (kind === "video" ? " video" : "");
    thumb.setAttribute("aria-hidden", "true");
    if ((kind === "photo" && work.asset) || work.poster) {
      const img = document.createElement("img");
      img.src = work.poster ?? work.asset;
      img.alt = "";
      img.loading = "lazy";
      thumb.append(img);
    } else {
      thumb.textContent = kind === "photo" ? "查看图片" : "播放视频";
    }
    label.textContent = kind === "video" ? videoDetails[work.title]?.[1] ?? "视频作品" : work.type + " " + (index + 1);
    button.append(thumb, heading, label);
  }
  button.addEventListener("click", () => openWork(work, kind));
  return button;
}

const photoItems = document.querySelector("#photo-items");
const filters = [...document.querySelectorAll("[data-filter]")];
function renderPhotos(category) {
  for (const filter of filters) filter.setAttribute("aria-pressed", String(filter.dataset.filter === category));
  photoItems.replaceChildren(...works.photo.filter(work => work.type === category).map((work, i) => workButton(work, "photo", i)));
}
for (const filter of filters) filter.addEventListener("click", () => renderPhotos(filter.dataset.filter));

document.querySelector("#planning-items").replaceChildren(...works.planning.map(work => workButton(work, "planning")));
document.querySelector("#video-items").replaceChildren(...works.video.map(work => workButton(work, "video")));
renderPhotos("体育摄影");
dialog.addEventListener("close", () => content.replaceChildren());

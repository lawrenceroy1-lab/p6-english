// Unit page: loads content/unitXX.json. Each tab is one book lesson; each lesson has its own activities.

const params = new URLSearchParams(location.search);
const requestedUnit = params.get("u") || "05";
const normalUnit = /^\d{1,2}$/.test(requestedUnit) ? requestedUnit.padStart(2, "0") : requestedUnit;
const UNIT_ID = ["05","06","07","08","review","verbs"].includes(normalUnit) ? normalUnit : "05";
let DATA = null;
let secIdx = 0;
let act = "learn";
let mode = "";               // "" = a lesson, "practice", "test" or "battle" = whole-unit modes
let cleanup = null;          // stops timers when leaving an activity
let PRINTED = null;
let PRINTED_PAGE = null;
let PATH = [];               // the unit, start to end: Start, Words, Student Book, Workbook (see buildPath)

const ACTS = [
  { id: "learn", e: "📘", name: "Learn", th: "เรียนรู้", has: s => s.learn && s.learn.length },
  { id: "words", e: "🖼️", name: "Word Cards", th: "บัตรคำศัพท์", has: s => s.words && s.words.length },
  { id: "book",  e: "📖", name: "Student Book", th: "หนังสือเรียน", has: s => s.book && s.book.length },
  { id: "wb",    e: "📒", name: "Workbook", th: "แบบฝึกหัด", has: s => s.wb && s.wb.length },
  { id: "speak", e: "🗣️", name: "Speak", th: "ฝึกพูด", has: s => s.speak },
  { id: "spell", e: "🎧", name: "Listen and Spell", th: "ฟังแล้วสะกด", has: s => s.spell && s.spell.length },
  { id: "flash", e: "🃏", name: "Flashcards", th: "บัตรคำ", has: s => flashCards(s).length },
  { id: "match", e: "🧩", name: "Match Game", th: "เกมจับคู่", has: s => s.match && s.match.length },
  { id: "sort",  e: "🪣", name: "Sort It", th: "เกมแยกกลุ่ม", has: s => s.sort },
  { id: "build", e: "🧱", name: "Sentence Builder", th: "เกมเรียงประโยค", has: s => s.build && s.build.length },
  { id: "quiz",  e: "⚡", name: "Speed Quiz", th: "ตอบเร็ว", has: s => s.quiz && s.quiz.length },
  { id: "battle", e: "🏆", name: "Class Battle", th: "แข่งขันในห้อง", has: s => s.quiz && s.quiz.length && isTeacher() }
];

const view = () => document.getElementById("view");
// Units 5 to 8 have numbers; Review and Irregular Verbs do not.
const unitNo = () => isNaN(+DATA.unit) ? DATA.unit : Number(DATA.unit);
const unitName = d => isNaN(+d.unit) ? d.title : `Unit ${Number(d.unit)}: ${d.title}`;
const fig = () => "";                       // (maths diagrams: not used on the English site)
function img(src, alt, cls) {
  if (!src) return "";
  const key = String(src).replace(/^\.\//, "").split(/[?#]/)[0];
  const [w,h] = (typeof EN_PICTURE_SIZES !== "undefined" && EN_PICTURE_SIZES[key]) || [1200,800];
  const extra = cls === "gallery-thumb";
  return `<img class="${cls || "wimg"} lesson-picture" width="${w}" height="${h}" loading="${extra ? "lazy" : "eager"}" fetchpriority="${extra ? "low" : "high"}" decoding="async" alt="${esc(alt || "")}" src="${esc(src)}">`;
}
// Retry transient failures once, then offer an explicit, accessible retry.
// Capture non-bubbling image error/load events before any cards are rendered.
document.addEventListener("error", e => {
  const pic = e.target;
  if (!(pic instanceof HTMLImageElement) || !pic.classList.contains("lesson-picture")) return;
  if (!pic.dataset.retried) {
    pic.dataset.retried = "1";
    pic.dataset.originalSrc = pic.getAttribute("src");
    const url = new URL(pic.dataset.originalSrc, document.baseURI);
    url.searchParams.set("picture_retry", Date.now());
    pic.src = url.href;
    return;
  }
  if (pic._retryButton?.isConnected) return;
  pic.classList.add("picture-unavailable");
  const button = document.createElement("button");
  button.type = "button"; button.className = "picture-retry";
  button.textContent = thaiOn() ? "Picture did not load. Tap to try again. / โหลดภาพไม่สำเร็จ แตะเพื่อลองอีกครั้ง" : "Picture did not load. Tap to try again.";
  button.addEventListener("click", event => {
    event.preventDefault(); event.stopPropagation();
    button.remove(); pic.classList.remove("picture-unavailable"); delete pic.dataset.retried;
    pic.src = pic.dataset.originalSrc;
  });
  (pic.closest("a, button") || pic).after(button);
  pic._retryButton = button;
}, true);
document.addEventListener("load", e => {
  const pic = e.target;
  if (!(pic instanceof HTMLImageElement) || !pic.classList.contains("lesson-picture")) return;
  pic._retryButton?.remove(); pic.classList.remove("picture-unavailable");
  if (pic.naturalWidth && pic.naturalHeight) { pic.width = pic.naturalWidth; pic.height = pic.naturalHeight; }
}, true);

// One gallery per illustrated card. The existing primary image remains the hero;
// only genuine extra image references, if supplied, appear as small tiles.
function cardGallery(item, alt, cls) {
  const images = [item.img, ...(Array.isArray(item.gallery) ? item.gallery : []), ...(Array.isArray(item.imageVariants) ? item.imageVariants : [])]
    .filter(Boolean).map(x => typeof x === "string" ? {src:x, alt} : {src:x.src || x.img, alt:x.alt || alt}).filter(x => x.src);
  const unique = images.filter((x,i) => images.findIndex(y => y.src === x.src) === i);
  if (!unique.length) return "";
  const [hero,...tiles] = unique;
  return `<figure class="picture-gallery"><a class="picture-hero" href="${esc(hero.src)}" target="_blank" rel="noopener" aria-label="${esc(thaiOn() ? "Open full-size picture / เปิดภาพขนาดเต็ม" : "Open full-size picture")}">${img(hero.src, hero.alt, cls)}</a>${cls === "limg" ? `<span class="picture-zoom-note">${U("Tap picture to enlarge", "แตะภาพเพื่อขยาย")}</span>` : ""}${item.aiIllustration ? `<figcaption class="picture-zoom-note">${U("Illustrative scene made with AI", "ภาพประกอบสร้างด้วย AI")}</figcaption>` : ""}${item.imageCaption ? `<figcaption class="picture-zoom-note">${U(esc(item.imageCaption),esc(item.imageCaptionTh || ""))}</figcaption>` : ""}${item.imageCredit && item.imageCreditUrl && item.imageLicenseUrl ? `<figcaption class="picture-zoom-note"><a href="${esc(item.imageCreditUrl)}" target="_blank" rel="noopener noreferrer">${esc(item.imageCredit)}</a> · <a href="${esc(item.imageLicenseUrl)}" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a> · ${U("Resized for the lesson", "ปรับขนาดสำหรับบทเรียน")}</figcaption>` : ""}${tiles.length ? `<div class="picture-tiles">${tiles.map(t => `<a href="${esc(t.src)}" target="_blank" rel="noopener">${img(t.src, t.alt, "gallery-thumb")}</a>`).join("")}</div>` : ""}</figure>`;
}

function referenceChart(item) {
  if (Array.isArray(item.referenceTable)) return `<section class="reference-chart" aria-label="${esc(U("Printed blank chart", "ตารางว่างจากหนังสือ"))}"><h3>${U("Printed blank chart", "ตารางว่างจากหนังสือ")}</h3><p class="reference-swipe">${U("Swipe sideways to see all columns.", "เลื่อนไปด้านข้างเพื่อดูทุกคอลัมน์")}</p><div class="tscroll reference-table-scroll" tabindex="0"><table class="t reference-table">${item.referenceTable.map((row,i)=>`<tr>${row.map((cell,j)=>i===0?`<th scope="col">${tb(esc(cell))}</th>`:j===0?`<th scope="row">${esc(cell)}</th>`:`<td>${cell?tb(esc(cell)):'<span class="blank-cell" aria-label="Blank"></span>'}</td>`).join("")}</tr>`).join("")}</table></div></section>`;
  if (!Array.isArray(item.referenceGroups)) return "";
  return `<section class="reference-chart" aria-label="${esc(U("Reference chart", "ตารางอ้างอิง"))}"><h3>${U("Reference chart", "ตารางอ้างอิง")}</h3><div class="reference-chart-grid">${item.referenceGroups.map(g=>`<div class="reference-group"><h4>${tb(esc(g[0]))}</h4><ul>${g.slice(1).map(p=>`<li>${tb(esc(p))}</li>`).join("")}</ul></div>`).join("")}</div></section>`;
}

// ---------- Load ----------
fetch(`content/unit${UNIT_ID}.json`, { cache: "no-cache" })
  .then(r => { if (!r.ok) throw new Error(); return r.json(); })
  .then(async d => {
    await loadThai(UNIT_ID);
    DATA = d;
    PATH = buildPath();
    PRINTED = printedIndex();
    document.title = `${unitName(d)} | P.6 English with T. Roy`;
    document.getElementById("unitTitle").innerHTML = `${esc(unitName(d))} <span class="small">📖 ${esc(d.pages)}</span>`;
    readHash();
    renderTabs();
    go(true);
  })
  .catch(() => { document.getElementById("unitTitle").textContent = "This unit is coming soon 🙂"; });
askName(false);

function readHash() {
  const h = new URLSearchParams(location.hash.slice(1));
  START_Q = null;
  PRINTED_PAGE = null;
  const s = parseInt(h.get("s"), 10);
  if (!isNaN(s) && DATA.sections[s]) secIdx = s;
  if (ACTS.some(a => a.id === h.get("a"))) act = h.get("a");
  mode = ["practice", "test", "battle"].includes(h.get("m")) ? h.get("m") : "";
  // printed-page links: #b=sb&p=59&k=0 (Student Book) or #b=wb&p=42 (Workbook) open that page's exercise
  const b = h.get("b"), pg = parseInt(h.get("p"), 10);
  if ((b === "sb" || b === "wb") && !isNaN(pg)) {
    const key = b === "wb" ? "wb" : "book", k = Math.max(0, parseInt(h.get("k"), 10) || 0);
    const hits = [];
    DATA.sections.forEach((x, si) => (x[key] || []).forEach((q, qi) => { if (+q.page === pg) hits.push({ si, qi }); }));
    const learns = (PRINTED[b].get(pg) || []).filter(x => x.activity === "learn");
    if (learns.length && (h.get("a") === "learn" || !h.has("k"))) {
      const c = Math.max(0, parseInt(h.get("c"), 10) || 0);
      const item = learns[Math.min(c, learns.length - 1)];
      mode = ""; secIdx = item.section; act = "learn"; START_Q = item.card; PRINTED_PAGE = pg;
      return;
    }
    const hit = hits[Math.min(k, hits.length - 1)];
    if (hit) { mode = ""; secIdx = hit.si; act = key; START_Q = hit.qi; PRINTED_PAGE = pg; return; }
  }
  // Older section/activity links use a one-based card (Health and Maths use this
  // convention too). Printed-page links above keep their zero-based c or k.
  if (!mode && h.has("s") && ["learn", "words", "book", "wb", "speak", "flash"].includes(act)) {
    const c = parseInt(h.get("c"), 10);
    if (c > 0) START_Q = c - 1;
  }
}
let START_Q = null;   // card or exercise to open first, from either link format
function takeStart(n) {
  const i = Math.max(0, Math.min(START_Q === null ? 0 : START_Q, n - 1));
  START_Q = null;
  return i;
}
function writeCardHash(i) {
  history.replaceState(null, "", `#s=${secIdx}&a=${act}${i ? `&c=${i + 1}` : ""}`);
}
window.addEventListener("hashchange", () => { if (DATA && !window.TEST_RUNNING) { readHash(); renderTabs(); go(); } });
function writeHash() { history.replaceState(null, "", mode ? `#m=${mode}` : `#s=${secIdx}&a=${act}`); }

// ---------- One clear path through the unit (T. Roy, 14 Dec) ----------
// 1 Start (what the unit is about) · 2 Words (word cards) · 3 Student Book (lessons in book order: Learn, then exercises)
// · 4 Workbook (last, kept apart: homework or free time) · then Games and tests (optional).
const GROUPS = {
  start: { e: "🚀", en: "Start", th: "เริ่ม" },
  words: { e: "🖼️", en: "Words", th: "คำศัพท์" },
  book:  { e: "📖", en: "Student Book", th: "หนังสือเรียน" },
  wb:    { e: "📒", en: "Workbook", th: "แบบฝึกหัด" }
};
const GAME_ACTS = ["speak", "spell", "flash", "match", "sort", "build", "quiz", "battle"];
function buildPath() {
  const S = DATA.sections, P = [];
  const op = S.findIndex(x => x.id === "opener");
  if (op >= 0 && S[op].learn && S[op].learn.length) P.push({ g: "start", s: op, a: "learn" });
  S.forEach((x, i) => { if (x.words && x.words.length) P.push({ g: "words", s: i, a: "words" }); });
  S.forEach((x, i) => {
    const learnHere = i !== op && x.learn && x.learn.length && !(x.wb && x.wb.length && !(x.book && x.book.length));
    if (learnHere) P.push({ g: "book", s: i, a: "learn" });
    if (x.book && x.book.length) P.push({ g: "book", s: i, a: "book" });
  });
  S.forEach((x, i) => {
    if (!(x.wb && x.wb.length)) return;
    if (i !== op && x.learn && x.learn.length && !(x.book && x.book.length)) P.push({ g: "wb", s: i, a: "learn" });
    P.push({ g: "wb", s: i, a: "wb" });
  });
  return P;
}
const stepNow = () => mode ? -1 : PATH.findIndex(p => p.s === secIdx && p.a === act);
function groupLabel(g) {
  if (g === "book" && !DATA.sections.some(x => x.book && x.book.length)) return { e: "📘", en: "Lessons", th: "บทเรียน" };
  return GROUPS[g];
}
// "Book p.52 to 53 · Workbook p.40 to 41" -> book "p.52-53", wb "p.40-41"
function pagesOf(sec, which) {
  const m = String(sec.pages || "").match(which === "wb" ? /Workbook (p\.[^·]+)/ : /(?:^|·\s*)Book (p\.[^·]+)/);
  return m ? m[1].trim().replace(/ to /g, "-") : "";
}
function pageNumbers(label) {
  const m = String(label || "").match(/\b(?:p\.?\s*)?(\d{1,3})(?:\s*(?:to|[–-])\s*(\d{1,3}))?/i);
  if (!m) return [];
  const a = Number(m[1]), z = Number(m[2] || m[1]);
  return Array.from({ length: Math.max(0, Math.min(30, z - a + 1)) }, (_, i) => a + i);
}
function printedIndex() {
  const maps = { sb: new Map(), wb: new Map() };
  const add = (book, page, slot) => {
    if (!Number.isInteger(page)) return;
    if (!maps[book].has(page)) maps[book].set(page, []);
    maps[book].get(page).push(slot);
  };
  DATA.sections.forEach((s, section) => {
    (s.learn || []).forEach((card, i) => {
      const book = /📒|Workbook/i.test(String(card.page || "")) || (!card.page && (s.wb || []).length && !(s.book || []).length) ? "wb" : "sb";
      const nums = pageNumbers(card.page);
      const pages = nums.length ? nums : pageNumbers(pagesOf(s, book === "wb" ? "wb" : "book")).slice(0, 1);
      pages.forEach(p => add(book, p, { section, activity: "learn", card: i }));
    });
    for (const [book, activity] of [["sb", "book"], ["wb", "wb"]]) {
      (s[activity] || []).forEach((q, i) => add(book, Number(q.page), { section, activity, card: i }));
    }
  });
  return maps;
}
function printedLink(book, page) {
  const slots = PRINTED[book].get(page) || [];
  const teach = slots.some(x => x.activity === "learn");
  return "#b=" + book + "&p=" + page + (teach ? "&a=learn&c=0" : "&k=0");
}
function printedControls(book, page) {
  renderBackBars();
  document.querySelectorAll("#tabs .menu-page").forEach(row => {
    row.setAttribute("aria-current", row.dataset.book === book && +row.dataset.page === page ? "page" : "false");
  });
  const pages = [...PRINTED[book].keys()].sort((a, b) => a - b);
  const i = pages.indexOf(page);
  if (i < 0) return "";
  const link = (p, name, thai) => p ? '<a class="backbtn" href="' + esc(printedLink(book, p)) + '">' + U(name + " " + p, thai + " " + p) + '</a>' : "";
  const title = book === "wb" ? U("Workbook", "แบบฝึกหัด") : U("Student Book", "หนังสือเรียน");
  return '<nav class="backbar no-print" aria-label="Printed pages">' + link(pages[i - 1], "← Page", "← หน้า") + '<span class="small">' + title + " · p." + page + '</span>' + link(pages[i + 1], "Page", "หน้า") + '</nav>';
}
function learnPage(i) {
  for (const book of ["sb", "wb"]) {
    const hits = [...PRINTED[book]].filter(([p, slots]) => slots.some(x => x.activity === "learn" && x.section === secIdx && x.card === i));
    if (hits.length) {
      const [page, slots] = hits.find(([p]) => p === PRINTED_PAGE) || hits[0];
      const k = slots.filter(x => x.activity === "learn").findIndex(x => x.section === secIdx && x.card === i);
      PRINTED_PAGE = page;
      history.replaceState(null, "", "#b=" + book + "&p=" + page + "&a=learn&c=" + k);
      return printedControls(book, page);
    }
  }
  writeCardHash(i);
  return "";
}
function goStep(k) {
  const p = PATH[k]; if (!p) return;
  START_Q = null; PRINTED_PAGE = null;
  mode = ""; secIdx = p.s; act = p.a; renderTabs(); go();
}

// Small, theme-neutral sidebar icons; decorative only (text carries the accessible name).
function menuIcon(name) {
  const paths = {
    start: '<path d="m4 11 6 6 10-10"/><path d="M4 4h16v16H4z"/>',
    words: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="m4 16 5-5 4 4 3-3 4 4"/><circle cx="15" cy="8" r="1.5"/>',
    book: '<path d="M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1v15"/>',
    wb: '<rect x="5" y="3" width="15" height="18" rx="2"/><path d="M3 7h4M3 12h4M3 17h4M10 8h7M10 12h7M10 16h4"/>',
    games: '<rect x="3" y="7" width="18" height="10" rx="4"/><path d="M7 12h4M9 10v4M16 11h.01M18 13h.01"/>',
    learn: '<path d="M3 5h8a3 3 0 0 1 3 3v12H6a3 3 0 0 1-3-3zM14 8h7v12h-7M7 9h3M7 13h3"/>',
    lesson: '<path d="M5 5h14v14H5zM9 9h6M9 13h6"/>'
  };
  return `<svg class="menu-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${paths[name] || paths.lesson}</svg>`;
}

function renderTabs() {
  const leaveOk = () => !window.TEST_RUNNING || confirm("Leave the Unit Test? Your answers will be lost.");
  document.getElementById("unitBar").innerHTML = (window.drawitLink ? drawitLink(UNIT_ID) : "") + thaiSwitch();
  document.getElementById("thSw").onclick = () => {
    if (window.TEST_RUNNING) return alert("Please finish the Unit Test first.");
    store.set("thai", !thaiOn()); BANK = null; readHash(); renderTabs(); go();
  };
  const cur = stepNow();
  const printedBook = PRINTED_PAGE !== null ? new URLSearchParams(location.hash.slice(1)).get("b") : null;
  const curG = cur >= 0 && printedBook === "wb" && PATH.some(p => p.g === "wb" && p.s === secIdx) ? "wb" : cur >= 0 ? PATH[cur].g : "";
  const groups = ["start", "words", "book", "wb"].filter(g => PATH.some(p => p.g === g));
  const sec = DATA.sections[secIdx];
  const games = ACTS.filter(a => GAME_ACTS.includes(a.id) && a.has(sec));
  const inGames = !!mode || GAME_ACTS.includes(act) || (cur < 0);
  let html = groups.map((g, n) => {
    const L = groupLabel(g);
    // one button per lesson in this group (Learn + exercises of the same lesson share one button)
    const items = [];
    PATH.forEach((p, k) => { if (p.g === g && !items.some(x => x.s === p.s)) items.push({ s: p.s, k }); });
    const rows = items.map(({ s: si, k }) => {
      const x = DATA.sections[si];
      const pg = g === "wb" ? pagesOf(x, "wb") : g === "words" ? "" : pagesOf(x, "book");
      const name = g === "start" ? (x.title.replace(/^Unit Opener:\s*/i, "") || x.short) : g === "words" ? `${x.short || x.title}` : (x.short || x.title);
      const extra = g === "words" ? `${x.words.length} ${thaiOn() ? "คำ" : "words"}` : pg;
      const on = curG === g && secIdx === si;
      const book = g === "book" || g === "start" ? "sb" : g === "wb" ? "wb" : "";
      const pageRows = on && book ? [...PRINTED[book].entries()]
        .filter(([, slots]) => slots.some(slot => slot.section === si))
        .sort(([a], [b]) => a - b)
        .map(([p, slots]) => {
          // Use the actual slot in this topic, including pages shared with other topics.
          const target = slots.find(slot => slot.section === si && slot.activity === "learn") || slots.find(slot => slot.section === si);
          const peers = slots.filter(slot => slot.activity === target.activity);
          const index = peers.findIndex(slot => slot.section === si && slot.card === target.card);
          const link = `#b=${book}&p=${p}` + (target.activity === "learn" ? `&a=learn&c=${Math.max(index, 0)}` : `&k=${Math.max(index, 0)}`);
          return `<a class="menu-page" href="${link}" data-page="${p}" data-book="${book}" aria-current="false">${U("Page " + p, "หน้า " + p)}</a>`;
        }).join("") : "";
      const topicSteps = PATH.map((part, index) => ({part, index})).filter(({part}) => part.g === g && part.s === si);
      const activities = on && topicSteps.length > 1 ? topicSteps.map(({part, index}) => {
        const selected = part.a === act;
        const label = part.a === "learn" ? U("Learn", "เรียนรู้") : U("Exercises", "แบบฝึกหัด");
        return `<button type="button" class="pactivity ${selected ? "on" : ""}" data-k="${index}" aria-current="${selected ? "step" : "false"}">${label}</button>`;
      }).join("") : "";
      return `<div class="menu-topic"><button class="pstep ${on ? "on" : ""}" data-k="${k}" aria-current="${on ? "step" : "false"}"><span class="pname">${esc(name)}</span>${extra ? `<span class="ppg">${esc(extra)}</span>` : ""}</button>${activities ? `<div class="menu-activities" aria-label="${esc(thaiOn() ? "Lesson activities / กิจกรรมบทเรียน" : "Lesson activities")}">${activities}</div>` : ""}${pageRows ? `<div class="menu-pages">${pageRows}</div>` : ""}</div>`;
    }).join("");
    const open = curG === g || (!curG && n === 0);
    return `<details class="pgroup g-${g}" ${open ? "open" : ""}><summary>${menuIcon(g)}<span class="pgname">${U(L.en, L.th)}</span></summary><div class="pitems">${rows}</div></details>`;
  }).join("");
  html += `<details class="pgroup g-games" ${inGames ? "open" : ""}><summary>${menuIcon("games")}<span class="pgname">${U("Games and tests", "เกมและแบบทดสอบ")}</span></summary><div class="pitems">
    <div class="pgrid">
      <button class="pgame ${mode === "practice" ? "on" : ""}" data-m="practice">${U("✏️ Practice", "ฝึกทำ")}</button>
      <button class="pgame ${mode === "test" ? "on" : ""}" data-m="test">${U("📝 Unit Test", "แบบทดสอบ")}</button>
      ${isTeacher() ? `<button class="pgame ${mode === "battle" ? "on" : ""}" data-m="battle">🏆 Class Battle</button>` : ""}
      <a class="pgame" href="leaderboard.html?u=${UNIT_ID}">${U("🏅 Leaderboard", "อันดับคะแนน")}</a>
      <a class="pgame" href="arcade.html?u=${UNIT_ID}">${U("🎮 Game Arcade", "เกมสะสมคะแนน")}</a>
    </div>
    ${games.length ? `<div class="pgsub">${U(`Games: ${esc(sec.short || sec.title)}`, "เกมของบทนี้")}</div>
    <div class="pgrid">${games.map(a => `<button class="pgame ${!mode && a.id === act ? "on" : ""}" data-a="${a.id}">${a.e} ${U(a.name, a.th)}</button>`).join("")}</div>` : ""}
  </div></details>`;
  const nav = document.getElementById("tabs");
  nav.innerHTML = html;
  nav.querySelectorAll(".menu-page").forEach(a => a.onclick = e => { if (!leaveOk()) e.preventDefault(); });
  nav.querySelectorAll(".pstep, .pactivity").forEach(b => b.onclick = () => { if (!leaveOk()) return; goStep(+b.dataset.k); });
  nav.querySelectorAll(".pgame[data-m]").forEach(b => b.onclick = () => { if (!leaveOk()) return; mode = b.dataset.m; renderTabs(); go(); });
  nav.querySelectorAll(".pgame[data-a]").forEach(b => b.onclick = () => { if (!leaveOk()) return; mode = ""; act = b.dataset.a; renderTabs(); go(); });
  const acts = document.getElementById("acts");
  acts.innerHTML = ""; acts.style.display = "none";
  renderBackBars();
}
// The same two back buttons as every T. Roy site, at the top and the bottom of the page:
// "Back to all units" (home page) always, "Back to unit" (first activity of the first lesson) when you are inside the unit.
function renderBackBars() {
  const printedHash = new URLSearchParams(location.hash.slice(1));
  const firstPage = [...PRINTED.sb.keys()].sort((a,b)=>a-b)[0];
  const insidePage = printedHash.has("b") && (printedHash.get("b") !== "sb" || Number(printedHash.get("p")) !== firstPage || +printedHash.get("c") > 0 || +printedHash.get("k") > 0);
  const inside = !!mode || insidePage || (PATH.length ? stepNow() !== 0 : (secIdx !== 0 || act !== firstAct()));
  const bar = bottom => `<div class="backbar no-print${bottom ? " bottom" : ""}"><a class="backbtn" href="index.html#all-units" data-main>⬅ ${U("Back to all units", "กลับไปทุกหน่วย")}</a>${inside ? `<button class="backbtn unit" data-unit>⬅ ${U("Back to unit", "กลับหน้าบทเรียน")}</button>` : ""}</div>`;
  document.getElementById("backTop").innerHTML = bar(false);
  document.getElementById("backBottom").innerHTML = bar(true);
  const leaveOk = () => !window.TEST_RUNNING || confirm("Leave the Unit Test? Your answers will be lost.");
  document.querySelectorAll("[data-main]").forEach(a => a.onclick = e => { if (!leaveOk()) e.preventDefault(); });
  document.querySelectorAll("[data-unit]").forEach(b => b.onclick = () => { if (!leaveOk()) return; if (PATH.length) goStep(0); else { mode = ""; secIdx = 0; act = firstAct(); renderTabs(); go(); } window.scrollTo({ top: 0, behavior: "smooth" }); });
}
function firstAct() { const p = PATH.find(x => x.s === secIdx); return p ? p.a : ACTS.find(a => a.has(DATA.sections[secIdx])).id; }
function actList() { return ACTS.filter(a => a.has(DATA.sections[secIdx])); }

// The old offset belonged to a sidebar tool button, not the content.
function revealActiveCard() {
  const main = view(), bar = document.querySelector(".topbar");
  const card = main.querySelector(".learn-card, .word-card, .q-card, .flash-area") || main.querySelector(".panel:has(.quiz-picture), .panel:has(.match-grid)");
  if (!card) return;
  const place = () => {
    if (!card.isConnected) return;
    const barHeight = bar?.getBoundingClientRect().height || 0;
    const rect = card.getBoundingClientRect();
    // Image cards start with the visual; text-only navigation must also recover a clipped heading.
    if (!card.querySelector(".lesson-picture, .q-pic svg") && rect.top >= barHeight && rect.top < innerHeight - 120) return;
    const top = Math.max(0, rect.top + scrollY - barHeight - 12);
    window.scrollTo({top, behavior:"instant"});
  };
  place(); requestAnimationFrame(place);
}


// Menu clicks can retain a previous scroll position. Align only activity entry screens,
// not quiz/test responses, so the title and first prompt or Start button are immediately visible.
function revealGameEntry() {
  const entry = mode === "practice" ? "#pStart" : mode === "test" ? "#tStart" :
    !mode ? {speak:".speak-card", spell:"#spS", sort:"#soS", build:"#bSt", quiz:"#qs"}[act] : null;
  if (!entry) return;
  const panel = view().querySelector(".panel"), bar = document.querySelector(".topbar");
  const title = panel?.querySelector(".panel-title");
  const control = panel?.querySelector(entry);
  if (!panel || !title || !control) return;
  const place = () => {
    if (!panel.isConnected || !control.isConnected) return;
    const top = bar?.getBoundingClientRect().bottom || 0;
    const t = title.getBoundingClientRect(), r = control.getBoundingClientRect();
    if (t.top >= top && r.top >= top && r.bottom <= innerHeight + 1) return;
    window.scrollTo({top: Math.max(0, panel.getBoundingClientRect().top + scrollY - top - 12), behavior:"instant"});
  };
  place(); requestAnimationFrame(() => requestAnimationFrame(place));
}

function go(first) {
  if (cleanup) { cleanup(); cleanup = null; }
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  writeHash();
  if (mode === "practice") Practice();
  else if (mode === "test") UnitTest();
  else if (mode === "battle") Battle({ title: "Whole unit", quiz: null }, true);
  else {
    const sec = DATA.sections[secIdx];
    const seen = new Set(store.get(`seen_${UNIT_ID}`, [])); seen.add(sec.id + ":" + act); store.set(`seen_${UNIT_ID}`, [...seen]);
    ({ learn: Learn, words: Words, book: s => Exercises(s, "book"), wb: s => Exercises(s, "wb"), speak: Speak, spell: Spell,
       flash: Flash, match: Match, sort: Sort, build: Build, quiz: Quiz, battle: Battle })[act](sec);
  }
  revealActiveCard();
  revealGameEntry();
}

// "Next activity" button at the end of an activity (and "Next lesson" at the end of a lesson)
function nextActBtn() {
  const k = stepNow();
  if (k >= 0) {
    const p = PATH[k + 1];
    if (!p) return `<button class="bigbtn dark" id="nextAct">${U("🎮 Games and tests ➡", "เกมและแบบทดสอบ")}</button>`;
    const L = groupLabel(p.g), x = DATA.sections[p.s];
    const what = p.g === "words" ? `${L.e} Words: ${x.short || x.title}` : p.a === "learn" ? `📘 Learn: ${x.short || x.title}` : `${L.e} ${L.en}: ${x.short || x.title}`;
    const newPart = p.g !== PATH[k].g;
    return `<button class="bigbtn dark" id="nextAct">${U(`${newPart ? "Next part: " : "Next: "}${esc(what)} ➡`, newPart ? "ไปส่วนต่อไป" : "ถัดไป")}</button>`;
  }
  const list = actList(), j = list.findIndex(a => a.id === act);
  if (j >= 0 && j < list.length - 1 && GAME_ACTS.includes(list[j + 1].id)) return `<button class="bigbtn dark" id="nextAct">${U(`Next game: ${list[j + 1].e} ${list[j + 1].name} ➡`, "เกมถัดไป")}</button>`;
  return `<button class="bigbtn dark" id="nextAct">${U("✏️ Go to Practice ➡", "ไปฝึกทำ")}</button>`;
}
function wireNextAct() {
  const b = document.getElementById("nextAct");
  if (!b) return;
  b.onclick = () => {
    const k = stepNow();
    if (k >= 0) {
      if (PATH[k + 1]) return goStep(k + 1);
      mode = "practice"; renderTabs(); go(); return;
    }
    const list = actList(), j = list.findIndex(a => a.id === act);
    if (j >= 0 && j < list.length - 1 && GAME_ACTS.includes(list[j + 1].id)) act = list[j + 1].id;
    else mode = "practice";
    renderTabs(); go();
  };
}

function header(sec, title, extra) {
  const k = stepNow();
  if (k < 0) return `<div class="panel-title"><h2>${title}</h2>${extra || ""}</div>
          <p class="small" style="margin-top:-6px">${tb(sec.title)} · 📖 ${esc(sec.pages)}</p>`;
  const p = PATH[k], L = groupLabel(p.g);
  const pg = p.g === "wb" ? pagesOf(sec, "wb") : p.g === "words" ? "" : pagesOf(sec, "book");
  const book = p.g === "wb" ? "📒 Workbook" : p.g === "words" ? "" : DATA.sections.some(x => x.book && x.book.length) ? "📖 Student Book" : "";
  return `<div class="pathbar no-print">
      <span class="pb-group g-${p.g}">${L.e} ${U(L.en, L.th)}</span>
      <span class="pb-step">${U(`Step ${k + 1} of ${PATH.length}`, `ขั้นที่ ${k + 1} จาก ${PATH.length}`)}</span>
      <span class="pb-bar" aria-hidden="true"><i style="width:${Math.round((k + 1) / PATH.length * 100)}%"></i></span>
    </div>
    <div class="panel-title"><h2>${title}</h2>${extra || ""}</div>
    <p class="small pb-where">${tb(sec.title)}${pg && book ? ` · <b class="pb-book g-${p.g}">${book} ${esc(pg)}</b>` : ""}</p>`;
}

// A numbered list of every card / question, on the right (below on phones). Tap one to jump to it.
const plain = h => String(h || "").replace(/<span class="th">.*?<\/span>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const short = (h, n = 46) => { const t = plain(h); return t.length > n ? t.slice(0, n - 1) + "…" : t; };
function sideList(title, names, cur, marks) {
  return `<div class="card-navigation no-print">
    <label class="card-select"><span>${title}</span><select class="jump-select">${names.map((nm, k) =>
      `<option value="${k}"${k === cur ? " selected" : ""}>${k + 1}. ${esc(nm)}${marks && marks[k] ? " " + marks[k] : ""}</option>`).join("")}</select></label>
    <nav class="sidelist" aria-label="${esc(plain(title))}"><h3>${title}</h3>${names.map((nm, k) =>
    `<button class="${k === cur ? "on" : ""}" data-j="${k}"${k === cur ? ' aria-current="true"' : ""}><span class="n">${k + 1}</span><span>${esc(nm)}${marks && marks[k] ? " " + marks[k] : ""}</span></button>`).join("")}</nav></div>`;
}
function withSide(main, side) { return `<div class="with-side">${side}<div class="side-main">${main}</div></div>`; }
function onJump(f) {
  view().querySelectorAll(".sidelist button").forEach(b => b.onclick = () => { f(+b.dataset.j); });
  const select = view().querySelector(".jump-select");
  if (select) select.onchange = () => {
    f(+select.value);
    view().querySelector(".jump-select")?.focus({ preventScroll: true });
  };
  const on = view().querySelector(".sidelist button.on");
  if (on && on.parentElement.scrollHeight > on.parentElement.clientHeight) on.parentElement.scrollTop = Math.max(0, on.offsetTop - 80);
}
function backNext(i, n, ids, kind) {
  const back = kind === "card" ? U("⬅ Previous card", "บัตรก่อนหน้า") : kind === "question" ? U("⬅ Previous question", "ข้อก่อนหน้า") : U("⬅ Back", "ย้อนกลับ");
  const next = kind === "card" ? U("Next card ➡", "บัตรถัดไป") : kind === "question" ? U("Next question ➡", "ข้อถัดไป") : U("Next ➡", "ถัดไป");
  return `<div class="btnrow">
    <button class="bigbtn grey" id="${ids[0]}" ${i === 0 ? "disabled" : ""}>${back}</button>
    ${i < n - 1 ? `<button class="bigbtn" id="${ids[1]}">${next}</button>` : nextActBtn()}</div>`;
}
const on = (id, f) => { const el = document.getElementById(id); if (el) el.onclick = f; };

// =============== LEARN (teaching cards: blue) ===============
function Learn(sec) {
  const cards = sec.learn;
  let i = takeStart(cards.length);
  function draw() {
    const c = cards[i];
    view().innerHTML = `<div class="panel">${header(sec, U("📘 Learn", "เรียนรู้"))}${learnPage(i)}${withSide(`
      <div class="learn-card">
        <span class="tag ${c.tag === "Example" ? "ex" : ""}">${esc(c.tag || "Learn")}</span>
        ${c.page ? `<span class="badge pg">${c.page}</span>` : ""}
        <h3>${tb(c.title)}</h3>
        ${cardGallery(c, c.imageAlt || c.title, "limg")}
        ${(c.lines || []).map(l => `<p>${tb(l)}</p>`).join("")}
        ${c.table ? `<div class="tscroll"><table class="t">${c.table.map((r, k) => `<tr>${r.map(x => k === 0 ? `<th>${x}</th>` : `<td>${x}</td>`).join("")}</tr>`).join("")}</table></div>` : ""}
        ${referenceChart(c)}
        ${c.examples ? `<div class="exlist">${c.examples.map(x => `<div class="exline">${sayBtns(x)}<span>${tb(x)}</span></div>`).join("")}</div>` : ""}
        ${c.note ? `<div class="hint-box">💡 ${tb(c.note)}</div>` : ""}
      </div>
      ${backNext(i, cards.length, ["lp", "ln"], "card")}
      <div class="dots">Card ${i + 1} of ${cards.length}</div>`, sideList(U("📘 All cards", "ทุกบัตร"), cards.map(c => plain(c.title)), i))}</div>`;
    onJump(k => { i = k; draw(); revealActiveCard(); });
    on("lp", () => { i--; draw(); revealActiveCard(); });
    on("ln", () => { i++; draw(); revealActiveCard(); });
    wireNextAct();
  }
  draw();
}

// =============== WORD CARDS (picture, word, Thai, meaning, example, listen) ===============
function Words(sec) {
  const ws = sec.words;
  let i = takeStart(ws.length);
  function draw() {
    const w = ws[i];
    writeCardHash(i);
    view().innerHTML = `<div class="panel">${header(sec, U("🖼️ Word Cards", "บัตรคำศัพท์"))}${withSide(`
      <div class="word-card">
        <div class="wpic">${w.img ? cardGallery(w, w.imageAlt || w.w) : `<div class="wemoji">${w.emoji || "📝"}</div>`}</div>
        <div class="wtext">
          <div class="wword">${esc(w.w)} ${sayBtns(w.w)}</div>
          <div class="wpos">${esc(w.pos)}</div>
          ${thaiOn() ? `<div class="wth">🇹🇭 ${esc(w.th)}</div>` : ""}
          <div class="wdef">${tb(w.def)}</div>
          <div class="wex">${sayBtns(w.ex)} <span>${tb(w.ex, w.ex.replace(new RegExp(`\\b(${w.hl || w.w})\\b`, "i"), "<b>$1</b>"))}</span></div>
        </div>
      </div>
      ${backNext(i, ws.length, ["wp", "wn"])}
      <div class="dots">Word ${i + 1} of ${ws.length}</div>`, sideList(U("🖼️ All words", "คำศัพท์ทั้งหมด"), ws.map(x => x.w + (thaiOn() ? " · " + x.th : "")), i))}</div>`;
    onJump(k => { i = k; draw(); revealActiveCard(); });
    on("wp", () => { i--; draw(); revealActiveCard(); });
    on("wn", () => { i++; draw(); revealActiveCard(); });
    wireNextAct();
  }
  draw();
}

// =============== BOOK AND WORKBOOK EXERCISES (orange question, yellow hint, green answer) ===============
function Exercises(sec, which) {
  const qs = sec[which];
  const isWB = which === "wb";
  let i = takeStart(qs.length), hint = false, shown = 0, ans = false, picked = -1;
  const title = isWB ? U("📒 Workbook", "แบบฝึกหัด") : U("📖 Student Book", "หนังสือเรียน");
  function draw() {
    const q = qs[i];
    const cls = q.kind === "class";
    const steps = (q.steps || []).slice(0, shown).map((s, k) => `<div class="step${k === shown - 1 ? " new" : ""}"><b class="n">Step ${k + 1}${thaiOn() ? ` (ขั้นที่ ${k + 1})` : ""}:</b> ${tb(s)}</div>`).join("");
    let btns = "";
    if (q.hint && !hint) btns += `<button class="bigbtn yellow" id="gh">${U("💡 Hint", "คำใบ้")}</button>`;
    if (q.steps && shown < q.steps.length) btns += `<button class="bigbtn" id="gs">${shown === 0 ? U("Show Step 1", "ดูขั้นที่ 1") : U("Show next step", "ดูขั้นต่อไป")}</button>`;
    if (!cls && q.answer) btns += `<button class="bigbtn ansbtn ${ans ? "grey" : "green"}" id="ga">${ans ? U("🙈 Hide answer", "ซ่อนคำตอบ") : U("👀 Show answer", "ดูคำตอบ")}</button>`;
    const choices = q.choices ? `<div class="chrow${q.choices.some(c => String(c).length > 18) ? " long" : ""}">${q.choices.map((c, k) => {
      const st = picked < 0 ? "" : k === q.right ? "right" : k === picked ? "wrong" : "dim";
      return `<button class="chbtn ${st}" data-k="${k}" ${picked >= 0 ? "disabled" : ""}><span class="chl" aria-hidden="true">${"ABCDEFGH"[k]}</span><span>${esc(c)}</span></button>`; }).join("")}</div>
      ${picked >= 0 ? `<div class="feedback ${picked === q.right ? "good" : "bad"}">${picked === q.right ? U("✅ Correct!", "ถูกต้อง") : U("❌ Not quite. Look at the green one.", "ยังไม่ถูก ดูคำตอบสีเขียว")}</div>` : ""}` : "";
    {   // a stable link for this printed page
      const all = []; DATA.sections.forEach(x => (x[which] || []).forEach(y => { if (+y.page === +q.page) all.push(y); }));
      if (Number.isInteger(Number(q.page)) && all.includes(q)) history.replaceState(null, "", `#b=${isWB ? "wb" : "sb"}&p=${q.page}&k=${all.indexOf(q)}`);
      else writeCardHash(i); }
    view().innerHTML = `<div class="panel">${header(sec, title)}${printedControls(isWB ? "wb" : "sb", Number(q.page))}${withSide(`
      <div class="q-card">
        <div class="q-head"><span>${tb(q.ex)}</span><span class="badge">${isWB ? "📒 Workbook" : "📖 Book"} p.${q.page}</span></div>
        <div class="q-body">
          ${q.inst ? `<div class="q-inst">${tb(q.inst)}</div>` : ""}
          ${q.pic ? `<div class="q-pic">${q.pic}</div>` : ""}
          ${q.img ? cardGallery(q, q.imageAlt || "", "limg") : ""}
          ${Array.isArray(q.imageChoices) ? `<ol type="a" class="image-choice-list" aria-label="${esc(U("Sentence choices", "ตัวเลือกประโยค"))}">${q.imageChoices.map(t => `<li>${tb(t)}</li>`).join("")}</ol>` : ""}
          ${q.box ? `<div class="wordbox"><b class="wb-label">${U("Word box", "กล่องคำ")}</b>${q.box.map(w => `<span>${esc(w)}</span>`).join("")}</div>` : ""}
          <div class="q-ask"><div class="q-text">${q.say !== false ? sayBtns(q.q) : ""} ${tb(q.q)}</div></div>
          ${referenceChart(q)}
          ${q.referenceNote ? `<div class="reference-note">${tb(q.referenceNote)}</div>` : ""}
          ${choices}
          ${cls ? `<div class="class-box">🎧 ${tb(q.classNote || "Do this in class with the audio and T. Roy.")}</div>` : ""}
          ${hint && q.hint ? `<div class="hint-box">💡 ${tb(q.hint)}</div>` : ""}
          ${steps}
          ${btns ? `<div class="btnrow q-tools">${btns}</div>` : ""}
          ${ans ? `<div class="answer-box"><div>${q.kind === "open" ? U("Example answer:", "ตัวอย่างคำตอบ") : U("Answer:", "คำตอบ")} <span class="final">${tb(q.answer)}</span></div>
            ${q.why ? `<div class="why">✅ ${U("WHY", "เพราะอะไร")}: ${tb(q.why)}</div>` : ""}
            ${q.kind === "open" ? `<div class="small">${U("Your answer can be different. That's OK!", "คำตอบของนักเรียนอาจต่างได้ ไม่เป็นไร")}</div>` : ""}</div>` : ""}
        </div>
      </div>
      ${backNext(i, qs.length, ["gp", "gn"], "question")}
      <div class="dots">Question ${i + 1} of ${qs.length}</div>`,
      sideList(isWB ? U("📒 All questions", "ทุกข้อ") : U("📖 All questions", "ทุกข้อ"), qs.map(x => `${plain(x.ex).replace(/:.*/, "")} · ${short(x.q, 30)}`), i))}</div>`;
    on("gh", () => { hint = true; draw(); });
    on("gs", () => { shown++; draw(); });
    on("ga", () => { ans = !ans; draw(); });
    on("gp", () => { i--; reset(); });
    on("gn", () => { i++; reset(); });
    view().querySelectorAll(".chbtn").forEach(b => b.onclick = () => { picked = +b.dataset.k; draw(); });
    onJump(k => { i = k; reset(); });
    wireNextAct();
  }
  function reset() { shown = 0; hint = false; ans = false; picked = -1; if (window.DrawPad) DrawPad.clear(); draw(); revealActiveCard(); }
  draw();
}

// =============== SPEAK (listen, repeat and practice with a partner) ===============
function Speak(sec) {
  const sp = sec.speak;
  const items = sp.models.map(m => ({ t: "model", s: m })).concat(sp.turns.map(t => ({ t: "turn", ...t })));
  let i = takeStart(items.length), ex = false;
  function draw() {
    const it = items[i];
    writeCardHash(i);
    const body = it.t === "model"
      ? `<div class="speak-card model"><div class="tag">🔊 ${U("Listen and repeat", "ฟังแล้วพูดตาม")}</div>
           <div class="speak-line">${tb(it.s)}</div>
           <div class="btnrow"><button class="bigbtn say" data-say="${esc(plain(it.s))}">🔊 ${U("Listen", "ฟัง")}</button><button class="bigbtn say grey" data-slow="1" data-say="${esc(plain(it.s))}">🐢 ${U("Slow", "ช้า")}</button></div></div>`
      : `<div class="speak-card turn"><div class="tag">🙋 ${U("Your turn", "ตาของนักเรียน")}</div>
           <div class="speak-line">${sayBtns(it.q)} ${tb(it.q)}</div>
           ${it.starter ? `<div class="starter">✏️ ${tb(it.starter)}</div>` : ""}
           ${ex ? `<div class="answer-box">${U("Example answer:", "ตัวอย่างคำตอบ")} <b>${tb(it.example)}</b> ${sayBtns(it.example)}</div>` : ""}
           <div class="btnrow"><button class="bigbtn ${ex ? "grey" : "green"}" id="exb">${ex ? U("🙈 Hide example", "ซ่อนตัวอย่าง") : U("👀 Example answer", "ดูตัวอย่างคำตอบ")}</button></div></div>`;
    view().innerHTML = `<div class="panel">${header(sec, U("🗣️ Speak", "ฝึกพูด"))}${withSide(`
      ${sp.tip && i === 0 ? `<div class="hint-box">💡 ${tb(sp.tip)}</div>` : ""}
      ${body}
      <p class="small">💬 ${U("Say the sentence aloud, then practise with a partner.", "พูดประโยคออกเสียง แล้วฝึกกับเพื่อน")}</p>
      ${backNext(i, items.length, ["sp", "sn"])}`,
      sideList(U("🗣️ All sentences", "ทุกประโยค"), items.map(x => (x.t === "model" ? "🔊 " : "🙋 ") + short(x.t === "model" ? x.s : x.q, 36)), i))}</div>`;
    on("exb", () => { ex = !ex; draw(); });
    on("sp", () => { i--; ex = false; draw(); revealGameEntry(); });
    on("sn", () => { i++; ex = false; draw(); revealGameEntry(); });
    onJump(k => { i = k; ex = false; draw(); revealGameEntry(); });
    wireNextAct();
  }
  draw();
}

// =============== LISTEN AND SPELL ===============
function Spell(sec) {
  const all = sec.spell;
  let list, i, right, tries, t0, done;
  function start() { list = shuffle(all).slice(0, Math.min(10, all.length)); i = 0; right = 0; t0 = Date.now(); ask(); }
  const norm = s => s.toLowerCase().replace(/[^a-z]/g, "");
  function ask() {
    const w = list[i]; tries = 0; done = false;
    view().innerHTML = `<div class="panel">${header(sec, U("🎧 Listen and Spell", "ฟังแล้วสะกด"))}
      <div class="quiz-top"><span>${i + 1} / ${list.length}</span><span>✅ ${right}</span></div>
      <div class="spell-box">
        <div class="btnrow"><button class="bigbtn say big" data-say="${esc(w.w)}">🔊 ${U("Listen", "ฟัง")}</button><button class="bigbtn say grey big" data-slow="1" data-say="${esc(w.w)}">🐢 ${U("Slow", "ช้า")}</button></div>
        <div class="spell-dash">${w.w.split("").map(ch => ch === " " ? "&nbsp;&nbsp;" : ch === "-" ? "-" : "_").join(" ")}</div>
        <input id="spIn" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${U("Type the word", "พิมพ์คำที่ได้ยิน").replace(/<[^>]+>/g, " ")}">
        <div class="btnrow"><button class="bigbtn green" id="spGo">${U("Check ✔", "ตรวจ")}</button><button class="bigbtn yellow" id="spHint">${U("💡 Hint", "คำใบ้")}</button></div>
        <div id="spFb"></div></div></div>`;
    say(w.w);
    const inp = document.getElementById("spIn");
    inp.focus();
    inp.onkeydown = e => { if (e.key === "Enter") check(); };
    on("spGo", check);
    on("spHint", () => { document.getElementById("spFb").innerHTML = `<div class="hint-box">💡 ${U(`It starts with <b>${esc(w.w[0])}</b>.`, `ขึ้นต้นด้วย <b>${esc(w.w[0])}</b>`)}${w.th && thaiOn() ? ` · 🇹🇭 ${esc(w.th)}` : ""}</div>`; });
    function check() {
      if (done) return;
      const ok = norm(inp.value) === norm(w.w);
      tries++;
      const fb = document.getElementById("spFb");
      if (ok || tries >= 2) {
        done = true;
        if (ok && tries === 1) right++;
        fb.innerHTML = `<div class="fb-box ${ok ? "good" : "bad"}">${ok ? U("✅ Correct!", "ถูกต้อง") : U("The word is:", "คำที่ถูกคือ")} <b class="bigword">${esc(w.w)}</b>${w.th && thaiOn() ? ` · ${esc(w.th)}` : ""}</div>
          <div class="btnrow"><button class="bigbtn" id="spN">${i < list.length - 1 ? U("Next word ➡", "คำถัดไป") : U("See my score 🏁", "ดูคะแนน")}</button></div>`;
        on("spN", () => { i++; i < list.length ? ask() : end(); });
      } else fb.innerHTML = `<div class="fb-box bad">❌ ${U("Not quite. Listen again and try once more.", "ยังไม่ถูก ฟังอีกครั้งแล้วลองใหม่")}</div>`;
    }
  }
  function end() {
    const time = Math.round((Date.now() - t0) / 1000);
    saveScore({ unit: unitNo(), section: sec.title, activity: "Listen and Spell", score: right, total: list.length, time });
    view().innerHTML = `<div class="panel">${header(sec, U("🎧 Listen and Spell", "ฟังแล้วสะกด"))}
      <div class="bigscore">${right} / ${list.length}</div><p style="text-align:center">${U("Right on the first try", "ถูกตั้งแต่ครั้งแรก")}</p>
      <div class="btnrow"><button class="bigbtn green" id="spA">${U("Play again", "เล่นอีกครั้ง")}</button>${nextActBtn()}</div></div>`;
    on("spA", start); wireNextAct();
  }
  view().innerHTML = `<div class="panel">${header(sec, U("🎧 Listen and Spell", "ฟังแล้วสะกด"))}
    <p style="text-align:center">${U("Listen to the word. Type it. You have 2 tries.", "ฟังคำศัพท์ แล้วพิมพ์ให้ถูก มีโอกาส 2 ครั้ง")}<br>🔊 ${U("Turn on the sound!", "เปิดเสียงด้วย")}</p>
    <div class="btnrow"><button class="bigbtn green" id="spS">${U("Start ▶", "เริ่ม")}</button></div></div>`;
  on("spS", start);
}

// =============== FLASHCARDS (in order, Back/Next, list on the right) ===============
function flashCards(sec) {
  const fromWords = (sec.words || []).map(w => ({
    front: `${w.img ? img(w.img, w.w, "fimg") : `<div class="wemoji">${w.emoji || "📝"}</div>`}<div>${esc(w.w)}</div>`,
    back: `${thaiOn() ? `<div class="wth">${esc(w.th)}</div>` : ""}<div>${tb(w.def)}</div>`, say: w.w, name: w.w }));
  return fromWords.concat((sec.flash || []).map(f => ({ front: tb(f.front), back: tb(f.back), say: f.front, name: plain(f.front) })));
}
function Flash(sec) {
  const cards = flashCards(sec);
  let order = cards.map((_, k) => k), pos = takeStart(cards.length), flipped = false;
  const mark = {};
  const icon = k => mark[k] === "know" ? "✅" : mark[k] === "learn" ? "🔁" : "";
  const count = m => Object.values(mark).filter(v => v === m).length;
  function draw() {
    if (pos >= order.length) {
      const learning = cards.map((_, k) => k).filter(k => mark[k] === "learn");
      view().innerHTML = `<div class="panel">${header(sec, U("🃏 Flashcards", "บัตรคำ"))}
        <div class="bigscore">🎉</div>
        <p style="text-align:center"><b class="pile-know">${U("I know it", "รู้แล้ว")}: ${count("know")}</b> · <b class="pile-learn">${U("Still learning", "ยังต้องฝึก")}: ${count("learn")}</b></p>
        <div class="btnrow"><button class="bigbtn grey" id="fb">${U("⬅ Back to the last card", "กลับไปบัตรสุดท้าย")}</button>
          ${learning.length ? `<button class="bigbtn orange" id="fl">${U(`Practise "Still learning" again (${learning.length})`, "ฝึกบัตรที่ยังไม่รู้อีกครั้ง")}</button>` : ""}
          <button class="bigbtn" id="fa">${U("Start again", "เริ่มใหม่")}</button>${nextActBtn()}</div></div>`;
      on("fb", () => { pos = order.length - 1; draw(); });
      on("fl", () => { order = learning; pos = 0; draw(); });
      on("fa", () => { order = cards.map((_, k) => k); Object.keys(mark).forEach(k => delete mark[k]); pos = 0; draw(); });
      wireNextAct();
      return;
    }
    const k = order[pos], c = cards[k];
    writeCardHash(k);
    view().innerHTML = `<div class="panel">${header(sec, U("🃏 Flashcards", "บัตรคำ"))}${withSide(`
      <div class="piles"><span>Card ${pos + 1} of ${order.length}</span><span class="pile-know">✅ ${count("know")}</span><span class="pile-learn">🔁 ${count("learn")}</span></div>
      <div class="flash-area"><div class="flash ${flipped ? "flipped" : ""}" id="card" role="button" tabindex="0" aria-pressed="${flipped}">
        <div class="face front" aria-hidden="${flipped}">${c.front}</div>
        <div class="face back" aria-hidden="${!flipped}">${c.back}</div>
      </div></div>
      <p class="tapnote">${U("Tap the card to flip it", "แตะบัตรเพื่อพลิก")} · ${sayBtns(plain(c.say))}</p>
      <div class="btnrow"><button class="bigbtn orange" id="fn">${U("🔁 Still learning", "ยังต้องฝึก")}</button><button class="bigbtn green" id="fk">${U("✅ I know it", "รู้แล้ว")}</button></div>
      <div class="btnrow"><button class="bigbtn grey" id="fp" ${pos === 0 ? "disabled" : ""}>${U("⬅ Back", "ย้อนกลับ")}</button>
        <button class="bigbtn" id="fx">${pos === order.length - 1 ? U("Finish 🏁", "จบ") : U("Next ➡", "ถัดไป")}</button></div>`,
      sideList(U("🃏 All cards", "บัตรทั้งหมด"), order.map(j => short(cards[j].name, 36) + (icon(j) ? " " + icon(j) : "")), pos))}</div>`;
    const flashCard = document.getElementById("card");
    const flipCard = () => {
      flipped = !flipped;
      flashCard.classList.toggle("flipped", flipped);
      flashCard.setAttribute("aria-pressed", String(flipped));
      flashCard.querySelector(".front").setAttribute("aria-hidden", String(flipped));
      flashCard.querySelector(".back").setAttribute("aria-hidden", String(!flipped));
    };
    flashCard.onclick = flipCard;
    flashCard.onkeydown = event => {
      if (event.key === "Enter" || event.key === " ") { event.preventDefault(); flipCard(); }
    };
    const move = p => { pos = p; flipped = false; draw(); revealActiveCard(); };
    on("fk", () => { mark[k] = "know"; move(pos + 1); });
    on("fn", () => { mark[k] = "learn"; move(pos + 1); });
    on("fp", () => move(pos - 1));
    on("fx", () => move(pos + 1));
    onJump(move);
  }
  draw();
}

// =============== MATCH GAME ===============
function Match(sec) {
  const key = `best_${DATA.unit}_${sec.id}`;
  let timer = null;
  cleanup = () => clearInterval(timer);
  const T = U("🧩 Match Game", "เกมจับคู่");
  function start() {
    const pairs = shuffle(sec.match).slice(0, 6);
    const tiles = shuffle(pairs.flatMap((p, k) => [{ k, s: p[0] }, { k, s: p[1] }]));
    let sel = null, left = pairs.length, t0 = Date.now(), penalty = 0;
    view().innerHTML = `<div class="panel">${header(sec, T)}
      <div class="timer" id="mt">0.0 s</div>
      <p class="tapnote">${U("Tap two cards that go together. A wrong match adds 1 second.", "แตะ 2 ใบที่เข้าคู่กัน ถ้าผิดจะบวกเวลา 1 วินาที")}</p>
      <div class="match-grid">${tiles.map((t, i) => `<button class="tile" data-i="${i}">${t.s.replace(/<img\s+src="([^"]+)"\s+alt="([^"]*)"[^>]*>/g, (_,src,alt) => img(src, alt, "match-picture"))}</button>`).join("")}</div></div>`;
    if (view().querySelector(".match-picture")) revealActiveCard(); // show all picture-match tiles promptly
    const mt = document.getElementById("mt");
    timer = setInterval(() => { mt.textContent = (((Date.now() - t0) / 1000) + penalty).toFixed(1) + " s"; }, 100);
    view().querySelectorAll(".tile").forEach(b => b.onclick = () => {
      const i = +b.dataset.i;
      if (b.classList.contains("gone")) return;
      if (sel === null) { sel = i; b.classList.add("sel"); return; }
      if (sel === i) { b.classList.remove("sel"); sel = null; return; }
      const a = view().querySelector(`.tile[data-i="${sel}"]`);
      if (tiles[sel].k === tiles[i].k) {
        a.classList.add("gone"); b.classList.add("gone"); left--;
        if (!left) finish(((Date.now() - t0) / 1000) + penalty, pairs.length);
      } else {
        penalty += 1;
        a.classList.add("bad"); b.classList.add("bad");
        setTimeout(() => { a.classList.remove("bad", "sel"); b.classList.remove("bad"); }, 400);
      }
      a.classList.remove("sel"); sel = null;
    });
  }
  function finish(s2, n) {
    clearInterval(timer);
    const time = Math.round(s2 * 10) / 10;
    const best = store.get(key, null);
    const isBest = best === null || time < best;
    if (isBest) store.set(key, time);
    saveScore({ unit: unitNo(), section: sec.title, activity: "Match Game", score: n, total: n, time });
    view().innerHTML = `<div class="panel">${header(sec, T)}
      <div class="bigscore">⏱️ ${time} s</div>
      <p style="text-align:center;font-weight:800">${isBest ? U("🎉 New best time!", "ทำเวลาดีที่สุดใหม่") : `${U("Your best time", "เวลาที่ดีที่สุด")}: ${best} s`}</p>
      <div class="btnrow"><button class="bigbtn green" id="ma">${U("Play again", "เล่นอีกครั้ง")}</button>${nextActBtn()}</div></div>`;
    on("ma", start); wireNextAct();
  }
  const best = store.get(key, null);
  view().innerHTML = `<div class="panel">${header(sec, T)}
    <p style="text-align:center">${U("Match each pair as fast as you can!", "จับคู่ให้เร็วที่สุด")}</p>
    ${best !== null ? `<p style="text-align:center;font-weight:800">🏅 ${U("Your best time", "เวลาที่ดีที่สุด")}: ${best} s</p>` : ""}
    <div class="btnrow"><button class="bigbtn green" id="ms">${U("Start ▶", "เริ่ม")}</button></div></div>`;
  on("ms", start);
}

// =============== SORT IT (put each card in the right group) ===============
function Sort(sec) {
  const S = sec.sort;
  const T = U("🪣 Sort It", "เกมแยกกลุ่ม");
  let items, i, right, wrongOnce, bins, t0;
  function start() { items = shuffle(S.items); i = 0; right = 0; wrongOnce = false; bins = S.bins.map(() => []); t0 = Date.now(); draw(); }
  function draw(msg) {
    const it = items[i];
    view().innerHTML = `<div class="panel">${header(sec, T)}
      <p class="q-inst" style="text-align:center">${tb(S.title)}</p>
      <div class="quiz-top"><span>${i + 1} / ${items.length}</span><span>✅ ${right}</span></div>
      <div class="sort-item">${esc(it[0])} ${sayBtns(it[0])}</div>
      <div class="sort-bins">${S.bins.map((b, k) => `<button class="sort-bin b${k}" data-k="${k}"><b>${tb(b)}</b><span class="in">${bins[k].map(esc).join(" · ")}</span></button>`).join("")}</div>
      <div id="soFb">${msg || ""}</div></div>`;
    view().querySelectorAll(".sort-bin").forEach(b => b.onclick = () => {
      const k = +b.dataset.k;
      if (k === it[1]) {
        if (!wrongOnce) right++;
        bins[k].push(it[0]); wrongOnce = false; i++;
        if (i < items.length) draw(`<div class="feedback good">✅ ${U("Yes!", "ใช่แล้ว")}</div>`); else end();
      } else {
        wrongOnce = true;
        b.classList.add("bad"); setTimeout(() => b.classList.remove("bad"), 400);
        document.getElementById("soFb").innerHTML = `<div class="feedback bad">❌ ${U("Try another group.", "ลองกลุ่มอื่น")}</div>${it[2] ? `<div class="hint-box">💡 ${tb(it[2])}</div>` : ""}`;
      }
    });
  }
  function end() {
    const time = Math.round((Date.now() - t0) / 1000);
    saveScore({ unit: unitNo(), section: sec.title, activity: "Sort It", score: right, total: items.length, time });
    view().innerHTML = `<div class="panel">${header(sec, T)}
      <div class="bigscore">${right} / ${items.length}</div>
      <div class="sort-bins">${S.bins.map((b, k) => `<div class="sort-bin b${k}"><b>${tb(b)}</b><span class="in">${bins[k].map(esc).join(" · ")}</span></div>`).join("")}</div>
      <div class="btnrow"><button class="bigbtn green" id="soA">${U("Play again", "เล่นอีกครั้ง")}</button>${nextActBtn()}</div></div>`;
    on("soA", start); wireNextAct();
  }
  view().innerHTML = `<div class="panel">${header(sec, T)}
    <p style="text-align:center">${tb(S.title)}</p>
    <p style="text-align:center">${U("Tap the right group for each card.", "แตะกลุ่มที่ถูกต้องสำหรับแต่ละบัตร")}</p>
    <div class="btnrow"><button class="bigbtn green" id="soS">${U("Start ▶", "เริ่ม")}</button></div></div>`;
  on("soS", start);
}

// =============== SENTENCE BUILDER (tap the words in the right order) ===============
function Build(sec) {
  const T = U("🧱 Sentence Builder", "เกมเรียงประโยค");
  let list, i, right, t0;
  function start() { list = shuffle(sec.build).slice(0, Math.min(8, sec.build.length)); i = 0; right = 0; t0 = Date.now(); ask(); }
  function ask() {
    const target = list[i];
    const parts = target.split("|").map(s => s.trim());
    let pool = shuffle(parts.map((p, k) => ({ p, k })));
    while (parts.length > 1 && pool.every((x, j) => x.k === j)) pool = shuffle(pool);
    const startingPool = [...pool];
    const history = [];
    let line = [], checks = 0, done = false;
    const remember = () => history.push({ pool: [...pool], line: [...line] });
    const full = parts.join(" ");
    function draw(msg) {
      view().innerHTML = `<div class="panel">${header(sec, T)}
        <div class="quiz-top"><span>${i + 1} / ${list.length}</span><span>✅ ${right}</span></div>
        <p class="tapnote">${U("Tap the cards to make a sentence. Tap a card in the line to take it back.", "แตะบัตรเพื่อเรียงประโยค แตะบัตรในแถวเพื่อนำกลับ")}</p>
        <div class="build-line ${done ? "done" : ""}">${line.map((x, j) => `<button class="btile in" data-j="${j}">${esc(x.p)}</button>`).join("") || "&nbsp;"}</div>
        <div class="build-pool">${pool.map((x, j) => `<button class="btile" data-j="${j}">${esc(x.p)}</button>`).join("")}</div>
        ${!done ? `<div class="build-controls">
          <button class="btile" id="bUndo" ${history.length ? "" : "disabled"}>${U("Undo", "ย้อนหนึ่งขั้น")}</button>
          <button class="btile" id="bReset" ${line.length ? "" : "disabled"}>${U("Reset tiles", "จัดบัตรใหม่")}</button>
        </div>` : ""}
        <div id="bFb">${msg || ""}</div>
        <div class="btnrow">${done ? `<button class="bigbtn" id="bN">${i < list.length - 1 ? U("Next ➡", "ถัดไป") : U("See my score 🏁", "ดูคะแนน")}</button>`
          : `<button class="bigbtn green" id="bC" ${pool.length ? "disabled" : ""}>${U("Check ✔", "ตรวจ")}</button>${checks ? `<button class="bigbtn grey" id="bS">${U("👀 Show answer", "ดูคำตอบ")}</button>` : ""}`}</div></div>`;
      if (!done) {
        view().querySelectorAll(".build-pool .btile").forEach(b => b.onclick = () => { remember(); line.push(pool.splice(+b.dataset.j, 1)[0]); draw(); });
        view().querySelectorAll(".build-line .btile").forEach(b => b.onclick = () => { remember(); pool.push(line.splice(+b.dataset.j, 1)[0]); draw(); });
      }
      on("bUndo", () => {
        const last = history.pop();
        if (last) { pool = last.pool; line = last.line; draw(); document.getElementById("bUndo").focus(); }
      });
      on("bReset", () => {
        remember(); pool = [...startingPool]; line = []; draw();
        document.getElementById("bUndo").focus();
      });
      on("bC", () => {
        checks++;
        const ok = line.map(x => x.p).join(" ") === full;
        if (ok) { done = true; if (checks === 1) right++; say(full); draw(`<div class="feedback good">✅ ${U("Great sentence!", "ประโยคถูกต้อง")}</div>`); }
        else draw(`<div class="feedback bad">❌ ${U("Not quite. Move some cards and check again.", "ยังไม่ถูก ลองสลับบัตรแล้วตรวจอีกครั้ง")}</div>`);
      });
      on("bS", () => { done = true; line = parts.map((p, k) => ({ p, k })); pool = []; say(full); draw(`<div class="answer-box">${U("Answer:", "คำตอบ")} <b>${tb(full)}</b></div>`); });
      on("bN", () => { i++; i < list.length ? ask() : end(); });
    }
    draw();
  }
  function end() {
    const time = Math.round((Date.now() - t0) / 1000);
    saveScore({ unit: unitNo(), section: sec.title, activity: "Sentence Builder", score: right, total: list.length, time });
    view().innerHTML = `<div class="panel">${header(sec, T)}
      <div class="bigscore">${right} / ${list.length}</div><p style="text-align:center">${U("Right on the first check", "ถูกตั้งแต่ตรวจครั้งแรก")}</p>
      <div class="btnrow"><button class="bigbtn green" id="bA">${U("Play again", "เล่นอีกครั้ง")}</button>${nextActBtn()}</div></div>`;
    on("bA", start); wireNextAct();
  }
  view().innerHTML = `<div class="panel">${header(sec, T)}
    <p style="text-align:center">${U("Put the words in the right order to make a sentence.", "เรียงคำให้ถูกต้องเป็นประโยค")}</p>
    <div class="btnrow"><button class="bigbtn green" id="bSt">${U("Start ▶", "เริ่ม")}</button></div></div>`;
  on("bSt", start);
}

// =============== SPEED QUIZ (Kahoot style) ===============
function Quiz(sec) {
  const SHAPES = ["▲", "◆", "●", "■"];
  const LIMIT = 20;
  const T = U("⚡ Speed Quiz", "ตอบเร็ว");
  let timer = null;
  cleanup = () => clearInterval(timer);
  let qs, i, points, correct, streak, t0Quiz;
  function start() {
    qs = shuffle(sec.quiz).slice(0, 10).map(q => ({ ...q, opts: shuffle(q.options.map((o, k) => ({ o, ok: k === 0 }))) }));
    i = 0; points = 0; correct = 0; streak = 0; t0Quiz = Date.now();
    ask();
  }
  function ask() {
    const q = qs[i];
    const t0 = Date.now();
    let answered = false;
    view().innerHTML = `<div class="panel">
      <div class="quiz-top"><span>${i + 1} / ${qs.length}</span><span>⭐ ${points}</span><span id="qt">${LIMIT}</span></div>
      <div class="timebar"><div id="tb" style="width:100%"></div></div>
      <div class="quiz-q">${tb(q.q)}</div>
      ${q.img ? `<div class="quiz-picture">${cardGallery(q, q.imageAlt || "", "limg")}</div>` : ""}
      <div class="opts">${q.opts.map((o, k) => `<button class="opt c${k}" data-k="${k}"><span class="shape">${SHAPES[k]}</span><span>${esc(o.o)}</span></button>`).join("")}</div>
      <div id="fb"></div></div>`;
    if (q.img) revealActiveCard(); // image-dependent question starts at the active panel
    const tbar = document.getElementById("tb"), qt = document.getElementById("qt");
    timer = setInterval(() => {
      const el = (Date.now() - t0) / 1000;
      tbar.style.width = Math.max(0, 100 - el / LIMIT * 100) + "%";
      qt.textContent = Math.max(0, Math.ceil(LIMIT - el));
      if (el >= LIMIT && !answered) answer(-1);
    }, 100);
    view().querySelectorAll(".opt").forEach(b => b.onclick = () => { if (!answered) answer(+b.dataset.k); });
    function answer(k) {
      answered = true;
      clearInterval(timer);
      const el = (Date.now() - t0) / 1000;
      const ok = k >= 0 && q.opts[k].ok;
      let gained = 0;
      if (ok) {
        streak++; correct++;
        gained = Math.round(500 + 500 * Math.max(0, (LIMIT - el) / LIMIT)) + (streak >= 2 ? Math.min(500, (streak - 1) * 100) : 0);
        points += gained;
      } else streak = 0;
      view().querySelectorAll(".opt").forEach((b, j) => { b.classList.add(q.opts[j].ok ? "right" : "dim"); b.disabled = true; });
      const right = q.opts.find(o => o.ok).o;
      document.getElementById("fb").innerHTML = `
        <div class="feedback ${ok ? "good" : "bad"}">${ok ? `✅ +${gained}${streak >= 2 ? ` 🔥 ${streak}` : ""}` : (k < 0 ? "⏰ Time's up!" : "❌ Not quite.")}</div>
        ${ok ? "" : `<p style="text-align:center">${U("The answer is", "คำตอบคือ")} <b>${esc(right)}</b></p>`}
        ${q.why ? `<div class="hint-box">💡 ${tb(q.why)}</div>` : ""}
        <div class="btnrow"><button class="bigbtn" id="qn">${i < qs.length - 1 ? U("Next ➡", "ถัดไป") : U("See my score 🏁", "ดูคะแนน")}</button></div>`;
      on("qn", () => { i++; i < qs.length ? ask() : end(); });
    }
  }
  function end() {
    const time = Math.round((Date.now() - t0Quiz) / 1000);
    saveScore({ unit: unitNo(), section: sec.title, activity: "Speed Quiz", score: correct, total: qs.length, time });
    const msg = correct === qs.length ? "Perfect! 🌟" : correct >= qs.length * 0.7 ? "Great job! 🎉" : correct >= qs.length * 0.4 ? "Good try! Keep practising 💪" : "Look at Learn and Word Cards again, then play again 💪";
    view().innerHTML = `<div class="panel">${header(sec, T)}
      <div class="bigscore">${correct} / ${qs.length}</div>
      <p style="text-align:center;font-weight:900;font-size:1.3em">⭐ ${points} points</p>
      <p style="text-align:center">${msg}</p>
      <div class="btnrow"><button class="bigbtn green" id="qa">${U("Play again", "เล่นอีกครั้ง")}</button>${nextActBtn()}</div></div>`;
    on("qa", start); wireNextAct();
  }
  view().innerHTML = `<div class="panel">${header(sec, T)}
    <p style="text-align:center">${U(`${Math.min(10, sec.quiz.length)} questions · 20 seconds each<br>Answer fast for more points. Get them right in a row for a 🔥 streak bonus!`, "ตอบเร็วได้คะแนนมาก ตอบถูกติดกันได้โบนัส")}</p>
    <div class="btnrow"><button class="bigbtn green" id="qs">${U("Start ▶", "เริ่ม")}</button></div></div>`;
  on("qs", start);
}

// =============== CLASS BATTLE (teacher, projector) ===============
async function Battle(sec, whole) {
  let pool;
  if (whole) {
    try { pool = (await loadBank()).map(q => ({ q: q.q, a: q.options[0], img: q.img, imageAlt: q.imageAlt, aiIllustration: q.aiIllustration })); } catch (e) { return noBank(); }
    sec = { title: "Whole unit", pages: DATA.pages };
  } else pool = sec.quiz.map(q => ({ q: tb(q.q), a: esc(q.options[0]), img: q.img, imageAlt: q.imageAlt, aiIllustration: q.aiIllustration }));
  const DEFAULT = ["Red Team", "Blue Team", "Yellow Team", "Green Team"];
  let n = 2, names = DEFAULT.slice(), scores, qs, i, revealed;
  function setup() {
    view().innerHTML = `<div class="panel team-setup">${header(sec, "🏆 Class Battle")}
      <p>For the projector. Teams answer, then T. Roy clicks the team that got it right.</p>
      <p><b>How many teams?</b></p>
      <div class="cls-row">${[2, 3, 4].map(k => `<button class="clsbtn ${k === n ? "on" : ""}" data-n="${k}">${k}</button>`).join("")}</div>
      <div>${names.slice(0, n).map((nm, k) => `<div><input data-k="${k}" value="${esc(nm)}" maxlength="18"></div>`).join("")}</div>
      <div class="btnrow"><button class="bigbtn green" id="bs">Start battle ▶</button></div></div>`;
    view().querySelectorAll(".clsbtn").forEach(b => b.onclick = () => { n = +b.dataset.n; setup(); });
    view().querySelectorAll("input").forEach(inp => inp.oninput = () => { names[+inp.dataset.k] = inp.value || DEFAULT[+inp.dataset.k]; });
    on("bs", () => { scores = new Array(n).fill(0); qs = shuffle(pool).slice(0, 10); i = 0; revealed = false; draw(); });
  }
  function board(clickable) {
    return `<div class="scoreboard">${scores.map((s, k) => `<div class="team t${k}"><div>${esc(names[k])}</div><div class="pts">${s}</div>
      ${clickable ? `<button data-k="${k}">+1 point</button>` : ""}</div>`).join("")}</div>`;
  }
  function draw() {
    const q = qs[i];
    view().innerHTML = `<div class="panel">
      <div class="quiz-top"><span>🏆 Question ${i + 1} / ${qs.length}</span></div>
      <div class="battle-q">${q.q}</div>
      ${q.img ? `<div class="quiz-picture">${cardGallery(q, q.imageAlt || "", "limg")}</div>` : ""}
      ${revealed ? `<div class="battle-a">✅ ${q.a}</div>` : ""}
      ${board(true)}
      <div class="btnrow">${revealed ? `<button class="bigbtn grey" id="bnone">Nobody got it ➡</button>` : `<button class="bigbtn orange" id="brev">Show answer 👀</button>`}
        <button class="bigbtn dark" id="bend">End battle 🏁</button></div></div>`;
    if (q.img) revealActiveCard(); // show visual with the active projector question
    const next = () => { i++; revealed = false; i < qs.length ? draw() : end(); };
    on("brev", () => { revealed = true; draw(); });
    on("bnone", next); on("bend", end);
    view().querySelectorAll(".team").forEach((t, k) => t.onclick = () => { scores[k]++; next(); });   // tap anywhere on a team panel = +1 point
  }
  function end() {
    const top = Math.max(...scores);
    const winners = names.slice(0, n).filter((_, k) => scores[k] === top);
    view().innerHTML = `<div class="panel"><div class="winner">🎉🏆🎉<br>${winners.length > 1 ? "It's a tie!<br>" + winners.map(esc).join(" & ") : esc(winners[0]) + " wins!"}</div>
      ${board(false)}<div class="btnrow"><button class="bigbtn green" id="bagain">New battle</button></div></div>`;
    on("bagain", setup);
  }
  setup();
}

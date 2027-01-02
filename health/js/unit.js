// Unit page: loads content/unitXX.json. Each tab is one book lesson; each lesson has its own activities.

const params = new URLSearchParams(location.search);
const requestedUnit = params.get("u") || "01";
const normalUnit = /^\d{1,2}$/.test(requestedUnit) ? requestedUnit.padStart(2, "0") : requestedUnit;
const UNIT_ID = ["01","02","03","04","05","06"].includes(normalUnit) ? normalUnit : "01";
let DATA = null;
let secIdx = 0;
let act = "learn";
let mode = "";               // "" = a lesson, "practice", "test" or "battle" = whole-unit modes
let cleanup = null;          // stops timers when leaving an activity
let cardIdx = 0, startIdx = 0;  // which card or question is open (for the book path and the Step bar)

const ACTS = [
  { id: "learn", e: "📘", name: "Learn", th: "เรียนรู้", has: s => s.learn && s.learn.length },
  { id: "words", e: "🖼️", name: "Word Cards", th: "บัตรคำศัพท์", has: s => s.words && s.words.length },
  { id: "book",  e: "📖", name: "Book Activities", th: "กิจกรรมในหนังสือ", has: s => s.book && s.book.length },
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
const fig = () => "";                       // (maths diagrams: not used on the Health site)
const img = (src, alt, cls) => src ? lessonExtra(src, alt, cls, false) : "";

// MAIN LESSON IMAGE: dimensions are measured from the existing Health image files.
// The optional third entry is a compressed WebP for display; full-size link keeps the original.
const LESSON_IMAGE_META = {"img/unit01/opener-p2-original.webp":[1056,704],"img/unit02/opener-p19-original.webp":[1056,704],"img/unit03/opener-p33-original.svg":[1056,704],"img/unit05/opener-p95-original.webp":[1200,800],"img/unit01/male-organs-realistic-labelled.svg":[1500,1000],"img/unit06/underhand-pass-realistic.webp":[1200,700],"img/unit04/opener-p55-original.svg":[1056,704],"img/unit04/opener-p69-original.svg":[1056,704],"img/unit05/opener-p77-original.svg":[1056,704],"img/unit05/opener-p84-original.svg":[1056,704],"img/unit05/opener-p101-original.webp":[1056,704],"img/unit05/opener-p107-original.webp":[1056,704],"img/unit06/opener-p114-original.svg":[1056,704],"img/unit06/opener-p133-original.webp":[1056,704],"img/unit06/opener-p140-original.svg":[1056,704],"img/unit01/female-organs-realistic-labelled.svg":[1500,1000],"img/unit03/learning-pollution-realistic.webp":[1050,700],"img/unit03/learning-effects-realistic.webp":[1050,700],"img/unit03/learning-germs-realistic.webp":[1050,700],"img/unit03/learning-prevention-realistic.webp":[1050,700],"img/unit01/body-systems-overview-realistic.webp":[1050,700],"img/unit05/makruk-detail-khun.svg":[840,526],"img/unit05/makruk-detail-met.svg":[840,526],"img/unit05/makruk-detail-khon.svg":[840,526],"img/unit05/makruk-detail-ma.svg":[840,526],"img/unit05/makruk-detail-rua.svg":[840,526],"img/unit05/makruk-detail-bia.svg":[840,526],"img/unit06/volleyball-detail-court.svg":[765,521],"img/unit06/volleyball-detail-rotation.svg":[330,521],"img/unit05/learning-gym-warmup-realistic.webp":[1050,700],"img/unit05/learning-gym-roll-realistic.webp":[1050,700],"img/unit05/learning-gym-balance-realistic.webp":[1050,700],"img/unit05/learning-gym-tower-realistic.webp":[1050,700],"img/unit01/exercise-p3-numbered-redraw.svg":[960,720],"img/unit01/exercise-p15-breathing-redraw.svg":[1000,540],"img/unit01/exercise-p15-numbered.svg":[1200,800],"img/unit05/exercise-p100-1-redrawn.webp":[718,718],"img/unit05/exercise-p100-2-redrawn.webp":[1100,733],"img/unit05/exercise-p100-3-redrawn.webp":[878,881],"img/unit05/ground-gee-la-p86-poses-redrawn.webp":[1440,1280],"img/unit05/ground-gee-la-p87-poses-redrawn.webp":[1440,1580],"img/unit05/ground-gee-la-p88-poses-redrawn.webp":[1360,1500],"img/unit05/ground-gee-la-p89-poses-redrawn.webp":[1440,666],"img/unit05/ground-gee-la-p86-start-redrawn.webp":[1440,466],"img/unit05/exercise-p82-1-redrawn.webp":[566,337],"img/unit05/exercise-p82-2-redrawn.webp":[547,337],"img/unit05/exercise-p82-3-redrawn.webp":[876,881],"img/unit05/exercise-p82-4-redrawn.webp":[681,334],"img/unit05/exercise-p82-5-redrawn.webp":[872,873],"img/unit05/exercise-p82-6-redrawn.webp":[872,873],"img/app/icon-180.png":[180,180],"img/app/icon-192.png":[192,192],"img/app/icon-512.png":[512,512],"img/drawit/health-heart.jpg":[900,600],"img/drawit/health-respiratory.jpg":[900,600],"img/projects/warmup.webp":[1000,667],"img/unit01/blood-cells.svg":[600,270],"img/unit01/blood-path.svg":[600,460],"img/unit01/blood-vessels.svg":[600,300],"img/unit01/body-systems-overview.svg":[600,260],"img/unit01/body-systems.svg":[600,260],"img/unit01/breathe-in-out.svg":[620,380],"img/unit01/breathing-organs.svg":[520,440],"img/unit01/circulatory-care-scenes.webp":[1200,800],"img/unit01/clean-healthy-shelf.webp":[1200,800],"img/unit01/cycle.svg":[600,470],"img/unit01/female-organs-outline.svg":[1200,800],"img/unit01/heart-chambers.svg":[560,470],"img/unit01/learning-alveoli-exchange.svg":[900,570],"img/unit01/learning-breathing-motion.svg":[900,470],"img/unit01/learning-heart-flow.svg":[900,570],"img/unit01/learning-respiratory-path.svg":[900,555],"img/unit01/male-organs-outline.svg":[1200,800],"img/unit01/respiratory-care-scenes.webp":[1200,800],"img/unit01/textbook-alveoli-3d.webp":[1500,1000],"img/unit01/textbook-bloodcells-3d.webp":[1500,1000],"img/unit01/textbook-breathing-3d-outward.png":[1536,1024,"img/unit01/textbook-breathing-3d-outward-fast.webp"],"img/unit01/textbook-breathing-3d.webp":[1500,1000],"img/unit01/textbook-heart-3d.webp":[1500,1000],"img/unit01/textbook-organs-3d.webp":[1500,1000],"img/unit01/textbook-respiratory-3d.webp":[1500,1000],"img/unit01/textbook-vessels-3d.webp":[1500,844],"img/unit01/tummy-window-organs.svg":[1200,800],"img/unit02/bridges-between-us.webp":[1200,800],"img/unit02/dollhouse-family-evening.webp":[1200,800],"img/unit02/four-currents-boat.webp":[1200,800],"img/unit02/friendship-scenes.webp":[1440,960],"img/unit02/group-work-scene.webp":[1200,800],"img/unit02/learning-friendship.svg":[900,883],"img/unit02/stop-go-tell.webp":[1200,800],"img/unit03/birdflu-stay-back.webp":[1200,800],"img/unit03/cholera-water-gates.webp":[1200,800],"img/unit03/environment-care-scenes.webp":[1200,800],"img/unit03/flu-catch-sneeze.webp":[1200,800],"img/unit03/hiv-friendship-safe.webp":[1200,800],"img/unit03/learning-disease-prevention-verified.svg":[900,640],"img/unit03/learning-disease-prevention.svg":[900,640],"img/unit03/learning-environment-five.svg":[900,930],"img/unit03/learning-germ-routes.svg":[900,630],"img/unit03/lepto-rubber-boots.webp":[1200,800],"img/unit03/pollution-body-map.svg":[1200,800],"img/unit03/typhoid-fly-path.webp":[1200,800],"img/unit04/go-bag-exploded.webp":[1200,800],"img/unit04/help-friend-healthy-choice.webp":[1200,800],"img/unit04/help-friend-thai-school.jpg":[1536,1024,"img/unit04/help-friend-thai-school-fast.webp"],"img/unit04/learning-disaster-safety.svg":[900,874],"img/unit04/learning-drought-storms-verified.svg":[900,884],"img/unit04/learning-drought-storms.svg":[900,884],"img/unit04/learning-quake-tsunami-label-verified.svg":[900,744],"img/unit04/learning-quake-tsunami.svg":[900,744],"img/unit04/learning-water-disasters.svg":[900,884],"img/unit04/refuse-peer-pressure-safe.webp":[1200,800],"img/unit04/refuse-peer-pressure-thai-school.jpg":[1536,1024,"img/unit04/refuse-peer-pressure-thai-school-fast.webp"],"img/unit04/shelter-three-effects.webp":[1200,800],"img/unit05/fitt-principles-labelled.svg":[1200,800],"img/unit05/fitt-principles-photo.webp":[1200,800],"img/unit05/learning-balance-safety.svg":[900,480],"img/unit05/learning-gymnastics-safety.svg":[900,650],"img/unit05/learning-makruk-moves.svg":[900,930],"img/unit05/learning-movement-types.svg":[900,884],"img/unit05/learning-relay-games-verified.svg":[900,880],"img/unit05/learning-relay-games.svg":[900,880],"img/unit05/learning-roll-safety.svg":[900,480],"img/unit05/learning-tower-safety.svg":[900,480],"img/unit05/movement-sports-realistic.webp":[1200,800],"img/unit05/movement-sports-service-zone.jpg":[1536,1024,"img/unit05/movement-sports-service-zone-fast.webp"],"img/unit05/rhythmic-exercise-photo.webp":[1200,800],"img/unit05/sports-games-rattan-relay.webp":[1200,800],"img/unit06/fitness-improvement-four-activities.webp":[1200,800],"img/unit06/fitness-tests-six-realistic.webp":[1500,1170],"img/unit06/learning-fitness-tests.svg":[900,880],"img/unit06/learning-long-jump.svg":[900,660],"img/unit06/learning-relay-baton.svg":[900,660],"img/unit06/learning-takraw-contact-verified.svg":[900,900],"img/unit06/learning-takraw-contact.svg":[900,900],"img/unit06/learning-volleyball-net-skills.svg":[900,885],"img/unit06/learning-volleyball-serve.svg":[900,610],"img/unit06/long-jump-nearest-sand-mark.webp":[1320,880],"img/unit06/relay-anticlockwise-baton-photo.webp":[1320,1110],"img/unit06/takraw-circle-court.svg":[1200,800],"img/unit06/takraw-woven-ball-practice.webp":[1320,880],"img/unit06/track-and-field-photo.webp":[1200,800],"img/unit06/underhand-pass.webp":[1200,800],"img/unit06/volleyball-court-rotation-exact.svg":[1200,800],"img/unit06/volleyball-familiarisation-photo.webp":[1320,880],"img/unit06/volleyball-set-spike-block-photo.webp":[1320,880],"img/unit03/exercise-p39-1-realistic.webp":[764,508],"img/unit03/exercise-p39-2-realistic.webp":[764,508],"img/unit03/exercise-p39-3-realistic.webp":[764,508],"img/unit03/exercise-p39-4-realistic.webp":[764,508],"img/unit04/exercise-p67-1-realistic.webp":[764,337],"img/unit04/exercise-p67-2-realistic.webp":[764,337],"img/unit04/exercise-p67-3-realistic.webp":[764,338],"img/unit04/exercise-p67-4-realistic.webp":[764,338],"img/unit04/exercise-p67-5-realistic.webp":[764,337],"img/unit04/exercise-p67-6-realistic.webp":[764,337],"img/unit05/exercise-p112-redraw.webp":[1100,733],"img/unit06/exercise-p139-1-redraw.webp":[761,505],"img/unit06/exercise-p139-2-redraw.webp":[761,505],"img/unit06/exercise-p139-3-redraw.webp":[761,505],"img/unit06/exercise-p139-4-redraw.webp":[761,505],"img/unit03/environment-p34-redraw.webp":[1100,733],"img/unit03/environment-p38-actions.webp":[1200,800],"img/unit05/jab-mue-gan-wai-formation-redrawn.svg":[1000,700],"img/unit05/jab-mue-gan-wai-p90-poses-redrawn.webp":[1440,1112],"img/unit05/jab-mue-gan-wai-p91-poses-redrawn.webp":[1440,1480],"img/unit05/jab-mue-gan-wai-p92-poses-redrawn.webp":[1440,1848],"img/unit05/jab-mue-gan-wai-p93-poses-redrawn.webp":[1440,1112],"img/unit06/relay-exchange-zone-p118-source.svg":[1200,560],"img/unit06/situps-p142-redraw.webp":[1100,733],"img/unit06/shuttle-p143-context.webp":[479,478],"img/unit06/grip-p143-context.webp":[478,478],"img/unit01/exercise-p15-breathing-3d-numbered.webp":[1320,880],"img/unit01/exercise-p15-numbered-realistic.webp":[1350,900],"img/unit04/learning-drought-storms-realistic.webp":[1100,733],"img/unit04/learning-water-disasters-realistic.webp":[1100,733],"img/unit04/learning-quake-tsunami-realistic.webp":[1100,733],"img/unit04/learning-disaster-safety-realistic.webp":[1100,733],"img/unit05/learning-relay-games-realistic.webp":[1100,733],"img/unit06/learning-long-jump-realistic.webp":[1100,733],"img/unit05/exercise-p82-1-two-hands.webp":[1000,595],"img/unit06/exercise-p139-3-toe-contact.webp":[1000,663],"img/unit05/learning-movement-types-realistic.webp":[1050,700],"img/unit06/learning-volleyball-serve-realistic.webp":[1050,700],"img/unit06/takraw-head-supervised.webp":[1050,700]};
function lessonHero(src,alt,cls) {
  const [w,h,fast] = LESSON_IMAGE_META[src] || [1200,900];
  const display = fast || src;
  return `<div class="lesson-image-frame" data-state="loading" style="--hero-ratio:${w} / ${h};--hero-width:${w}px"><a class="picture-hero" href="${esc(src)}" target="_blank" rel="noopener" aria-label="${esc(thaiOn() ? "Open full-size picture / เปิดภาพขนาดเต็ม" : "Open full-size picture")}"><img class="${esc(cls || "limg")} lesson-hero-image managed-health-image" src="${esc(display)}" width="${w}" height="${h}" alt="${esc(alt || "")}" loading="eager" fetchpriority="high" decoding="async" data-full-src="${esc(src)}" data-display-src="${esc(display)}" data-retries="0"></a><span class="lesson-image-status" role="status">${U("Loading lesson picture…", "กำลังโหลดภาพบทเรียน…")}</span><button type="button" class="lesson-image-retry" hidden>${U("Picture did not load. Tap to retry.", "โหลดภาพไม่สำเร็จ แตะเพื่อลองอีกครั้ง")}</button></div>`;
}
// Supplementary tiles keep their full-size link only while the image is readable.
// The retry button is a sibling of that link, never nested inside it.
function lessonExtra(src,alt,cls,linked,detail) {
  const [w,h,fast] = LESSON_IMAGE_META[src] || [1200,900];
  const display = fast || src;
  const r = detail?.rect;
  const hasDetail = linked && Array.isArray(r) && r.length === 4 && r.every(Number.isFinite) && r[0]>=0 && r[1]>=0 && r[2]>0 && r[3]>0 && r[0]+r[2]<=w && r[1]+r[3]<=h;
  const viewStyle = hasDetail ? `--extra-ratio:${r[2]} / ${r[3]};--detail-width:${100*w/r[2]}%;--detail-height:${100*h/r[3]}%;--detail-left:${-100*r[0]/r[2]}%;--detail-top:${-100*r[1]/r[3]}%` : `--extra-ratio:${w} / ${h}`;
  const viewLabel = hasDetail ? `<span class="health-detail-caption">${esc(detail.label || alt || "")}</span>` : "";
  const picture = `<img class="${esc(cls || "wimg")} managed-health-image" src="${esc(display)}" width="${w}" height="${h}" alt="${esc(alt || "")}" loading="lazy" fetchpriority="low" decoding="async" data-full-src="${esc(src)}" data-display-src="${esc(display)}" data-retries="0">`;
  return `<div class="health-extra-frame ${linked ? "health-gallery-tile" : "health-flash-picture"}" data-state="loading" ${hasDetail ? "data-detail-view" : ""} style="${viewStyle}">${viewLabel}${linked ? `<a class="health-extra-picture" href="${esc(src)}" target="_blank" rel="noopener" aria-label="${esc(thaiOn() ? "Open full-size picture / เปิดภาพขนาดเต็ม" : "Open full-size picture")}">${picture}</a>` : `<div class="health-extra-picture">${picture}</div>`}<span class="lesson-image-status" role="status">${U("Loading picture…", "กำลังโหลดภาพ…")}</span><button type="button" class="lesson-image-retry" hidden>${U("Retry picture", "ลองโหลดภาพอีกครั้ง")}</button></div>`;
}
function imageState(el,state) {
  const frame = el.closest(".lesson-image-frame,.health-extra-frame");
  if (!frame) return;
  frame.dataset.state = state;
  frame.querySelector(".lesson-image-retry").hidden = state !== "error";
}
function retryLessonHero(el, manual) {
  if (!el.isConnected) return;
  imageState(el,"loading");
  el.dataset.retries = manual ? "0" : "1";
  const original = el.dataset.fullSrc, display = el.dataset.displaySrc;
  const path = manual ? display : original;
  const url = new URL(path,location.href);
  url.searchParams.set("imageRetry",Date.now().toString());
  el.src = url.href;
}
document.addEventListener("load", e => {
  if (e.target.matches?.(".managed-health-image")) imageState(e.target,"ready");
}, true);
document.addEventListener("error", e => {
  const el = e.target;
  if (!el.matches?.(".managed-health-image")) return;
  if (el.dataset.retries === "0") retryLessonHero(el,false);
  else imageState(el,"error");
}, true);
document.addEventListener("click", e => {
  const btn = e.target.closest?.(".lesson-image-retry");
  if (!btn) return;
  const el = btn.closest(".lesson-image-frame,.health-extra-frame")?.querySelector(".managed-health-image");
  if (el) retryLessonHero(el,true);
});
function syncLessonBarHeight() {
  const top = document.querySelector("header.topbar");
  const bar = document.querySelector("#bookBar .bookbar");
  const topHeight = Math.ceil(top?.getBoundingClientRect().height || 60);
  const bookHeight = matchMedia("(max-width: 600px)").matches ? Math.ceil(bar?.getBoundingClientRect().height || 0) : 0;
  document.documentElement.style.setProperty("--lesson-topbar", topHeight + "px");
  document.documentElement.style.setProperty("--lesson-bookbar", bookHeight + "px");
  return topHeight + bookHeight;
}
window.addEventListener("resize",syncLessonBarHeight);
if ("ResizeObserver" in window) {
  const top = document.querySelector("header.topbar");
  if (top) new ResizeObserver(syncLessonBarHeight).observe(top);
}
// After the mobile contents menu closes, keep the heading and primary illustration in view.
// Do not scroll a laptop that already shows the picture; use the measured bar height, not 70px.
function revealLessonEntry(first) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const offset = syncLessonBarHeight() + 8;
    const frame = view().querySelector(".lesson-image-frame");
    if (frame) {
      frame.style.removeProperty("max-height");
      const card = frame.closest(".learn-card,.q-body") || frame;
      let c = card.getBoundingClientRect();
      let r = frame.getBoundingClientRect();
      const room = Math.floor(window.innerHeight - offset - Math.max(0,r.top-c.top) - 10);
      // Keep the actual prompt above its picture, rather than scrolling the prompt under the sticky bar.
      if (room >= 160 && r.height > room) {
        frame.style.maxHeight = room + "px";
        c = card.getBoundingClientRect();
        r = frame.getBoundingClientRect();
      }
      if (c.top >= offset && r.top >= offset && r.bottom <= window.innerHeight && (c.top <= offset + 120 || r.bottom <= window.innerHeight - 110)) return;
      const target = room >= 160 && r.bottom - c.top <= window.innerHeight - offset ? c : r;
      window.scrollTo({top:Math.max(0,target.top + window.scrollY - offset),behavior:"instant"});
    } else if (!first) {
      const v = document.getElementById("bookBar") || view();
      window.scrollTo({top:Math.max(0,v.getBoundingClientRect().top + window.scrollY - offset),behavior:"instant"});
    }
  }));
}

// One gallery per illustrated card. The existing primary image remains the hero;
// only genuine extra image references, if supplied, appear as small tiles.
function cardGallery(item, alt, cls) {
  const images = [item.img, ...(Array.isArray(item.gallery) ? item.gallery : []), ...(Array.isArray(item.imageVariants) ? item.imageVariants : [])]
    .filter(Boolean).map(x => typeof x === "string" ? {src:x, alt} : {src:x.src || x.img, alt:x.alt || alt, detail:x.detail}).filter(x => x.src);
  const unique = images.filter((x,i) => images.findIndex(y => y.src === x.src && JSON.stringify(y.detail?.rect || null) === JSON.stringify(x.detail?.rect || null)) === i);
  if (!unique.length) return "";
  const [hero,...tiles] = unique;
  return `<figure class="picture-gallery">${lessonHero(hero.src,hero.alt,cls)}${cls === "limg" ? `<span class="picture-zoom-note">${U("Tap picture to enlarge", "แตะภาพเพื่อขยาย")}</span>` : ""}${item.sourceRedraw ? `<figcaption class="picture-zoom-note">${U("Redrawn from the textbook, p."+item.sourcePage,"วาดใหม่จากหนังสือ หน้า "+item.sourcePage)}</figcaption>` : ""}${item.sourceBookPicture ? `<figcaption class="picture-zoom-note">${U("Textbook picture, p."+item.sourcePage,"ภาพจากหนังสือ หน้า "+item.sourcePage)} · Aksorn</figcaption>` : ""}${item.pictureSafety ? `<figcaption class="picture-zoom-note">${U("Observe with your PE teacher. Do not attempt alone.","สังเกตกับครูพละ ไม่ควรฝึกคนเดียว")}</figcaption>` : ""}${item.aiIllustration ? `<figcaption class="picture-zoom-note">${U("Illustrative scene made with AI", "ภาพประกอบสร้างด้วย AI")}</figcaption>` : ""}${tiles.length ? `<div class="picture-tiles">${tiles.map(t => lessonExtra(t.src, t.alt, "gallery-thumb", true, t.detail)).join("")}</div>` : ""}</figure>`;
}

// ---------- Load ----------
fetch(`content/unit${UNIT_ID}.json`, { cache: "no-cache" })
  .then(r => { if (!r.ok) throw new Error(); return r.json(); })
  .then(async d => {
    await loadThai(UNIT_ID);
    DATA = applyHealthLessonSafety(d, TH_DICT);
    document.title = `${unitName(d)} | P.6 Health and PE with T. Roy`;
    document.getElementById("unitTitle").innerHTML = `${esc(unitName(d))} <span class="small">📖 ${esc(d.pages)}</span>`;
    readHash();
    renderTabs();
    go(true);
  })
  .catch(() => { document.getElementById("unitTitle").textContent = "This unit is coming soon 🙂"; });
askName(false);

function readHash() {
  const h = new URLSearchParams(location.hash.slice(1));
  const s = parseInt(h.get("s"), 10);
  if (!isNaN(s) && DATA.sections[s]) secIdx = s;
  if (ACTS.some(a => a.id === h.get("a"))) act = h.get("a");
  mode = ["practice", "test", "battle"].includes(h.get("m")) ? h.get("m") : "";
  const c = parseInt(h.get("c"), 10); startIdx = cardIdx = c > 0 ? c - 1 : 0;
}
window.addEventListener("hashchange", () => { if (DATA && !window.TEST_RUNNING) { readHash(); renderTabs(); go(); } });
function writeHash() { history.replaceState(null, "", mode ? `#m=${mode}` : `#s=${secIdx}&a=${act}${cardIdx ? `&c=${cardIdx + 1}` : ""}`); }
function takeStart(n) { const v = Math.max(0, Math.min(startIdx, n - 1)); startIdx = 0; return v; }
function keepCard(i) { cardIdx = i; writeHash(); renderBackBars(); }   // word cards and flashcards: remember the card in the address
function noteCard(i) { cardIdx = i; writeHash(); markBook(); renderBackBars(); }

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
  document.getElementById("unitBar").innerHTML = `
    <details class="bp-group" ${mode === "practice" || mode === "test" ? "open" : ""}><summary class="bp-h">${menuIcon("wb")}<span class="menu-label">${U("Practice and tests", "ฝึกทำและแบบทดสอบ")}</span></summary><div class="bp-body">
      <button class="ubtn practice ${mode === "practice" ? "on" : ""}" data-m="practice">${U("✏️ Practice", "ฝึกทำ")}</button>
      <button class="ubtn test ${mode === "test" ? "on" : ""}" data-m="test">${U("📝 Unit Test", "แบบทดสอบ")}</button>
      <a class="ubtn board" href="leaderboard.html?u=${UNIT_ID}">${U("🏅 Leaderboard", "อันดับคะแนน")}</a>
    </div></details>
    <details class="bp-group" ${mode === "battle" ? "open" : ""}><summary class="bp-h">${menuIcon("games")}<span class="menu-label">${U("Games and tools", "เกมและเครื่องมือ")}</span></summary><div class="bp-body">
      ${isTeacher() ? `<button class="ubtn battle ${mode === "battle" ? "on" : ""}" data-m="battle">🏆 Class Battle</button>` : ""}
      <a class="ubtn arcade" href="arcade.html?u=${UNIT_ID}">🎮 ${U("Game Arcade", "เกมสะสมคะแนน")}</a>
      ${window.drawitLink ? drawitLink(UNIT_ID) : ""}
    </div></details>${thaiSwitch()}`;
  document.getElementById("thSw").onclick = () => {
    if (window.TEST_RUNNING) return alert("Please finish the Unit Test first.");
    store.set("thai", !thaiOn()); BANK = null; startIdx = cardIdx; renderTabs(); go();
  };
  const leaveOk = () => !window.TEST_RUNNING || confirm("Leave the Unit Test? Your answers will be lost.");
  document.querySelectorAll(".ubtn[data-m]").forEach(b => b.onclick = () => { if (!leaveOk()) return; mode = b.dataset.m; renderTabs(); go(); });
  const lessons = document.getElementById("tabs");
  lessons.innerHTML = `<label class="lesson-select"><span>${U("Choose a lesson", "เลือกบทเรียน")}</span>
    <select id="lessonSelect">${DATA.sections.map((s, i) => {
      const title = s.short || s.title, thai = thOf(title);
      return `<option value="${i}"${!mode && i === secIdx ? " selected" : ""}>${i + 1}. ${esc(title)}${thai ? " · " + esc(thai) : ""}</option>`;
    }).join("")}${mode ? `<option value="" selected disabled>${thaiOn() ? "เลือกบทเรียน" : "Choose a lesson"}</option>` : ""}</select></label>
    <div class="lesson-buttons">${DATA.sections.map((s, i) =>
      `<button class="tab ${!mode && i === secIdx ? "on" : ""}" aria-pressed="${!mode && i === secIdx}" data-i="${i}">${menuIcon("lesson")}<span class="menu-label">${esc(s.short || s.title)}${thOf(s.short || s.title) ? `<span class="th" lang="th">${thOf(s.short || s.title)}</span>` : ""}</span></button>`).join("")}</div>`;
  const select = document.getElementById("lessonSelect");
  function openLesson(i, mobile) {
    if (!leaveOk()) { select.value = mode ? "" : secIdx; return; }
    mode = ""; secIdx = i; const first = bookSteps(DATA.sections[i])[0]; act = first ? first.a : firstAct(); cardIdx = startIdx = first ? first.i : 0; renderTabs(); go();
    (mobile ? document.getElementById("lessonSelect") : lessons.querySelector(".tab.on")).focus({ preventScroll: true });
  }
  select.onchange = () => openLesson(+select.value, true);
  lessons.querySelectorAll(".tab").forEach(b => b.onclick = () => openLesson(+b.dataset.i, false));
  const acts = document.getElementById("acts");
  acts.style.display = mode ? "none" : "";
  const sec = DATA.sections[secIdx];
  const list = ACTS.filter(a => a.has(sec));
  if (!list.some(a => a.id === act)) act = list[0].id;
  const seen = new Set(store.get(`seen_${UNIT_ID}`, []));
  acts.innerHTML = bookPath(sec, list, seen);   // the book path: Learn cards, book activities by page, then practise and play
  acts.querySelectorAll("[data-bp]").forEach(b => b.onclick = () => { mode = ""; act = b.dataset.bp; cardIdx = startIdx = +b.dataset.c; renderTabs(); go(); });
  acts.querySelectorAll(".act").forEach(b => b.onclick = () => { act = b.dataset.a; cardIdx = startIdx = 0; renderTabs(); go(); });
  renderBackBars();
}
// The same two back buttons as every T. Roy site, at the top and the bottom of the page:
// "Back to all units" (home page) always, "Back to unit" (first activity of the first lesson) when you are inside the unit.
function renderBackBars() {
  const inside = !!mode || secIdx !== 0 || act !== firstAct() || cardIdx !== 0;
  const bar = bottom => `<div class="backbar no-print${bottom ? " bottom" : ""}"><a class="backbtn" href="index.html#all-units" data-main>⬅ ${U("Back to all units", "กลับไปทุกหน่วย")}</a>${inside ? `<button class="backbtn unit" data-unit>⬅ ${U("Back to unit", "กลับหน้าบทเรียน")}</button>` : ""}</div>`;
  document.getElementById("backTop").innerHTML = bar(false);
  document.getElementById("backBottom").innerHTML = bar(true);
  const leaveOk = () => !window.TEST_RUNNING || confirm("Leave the Unit Test? Your answers will be lost.");
  document.querySelectorAll("[data-main]").forEach(a => a.onclick = e => { if (!leaveOk()) e.preventDefault(); });
  document.querySelectorAll("[data-unit]").forEach(b => b.onclick = () => { if (!leaveOk()) return; mode = ""; secIdx = 0; act = firstAct(); cardIdx = startIdx = 0; renderTabs(); go(); window.scrollTo({ top: 0, behavior: "smooth" }); });
}
function firstAct() { return ACTS.find(a => a.has(DATA.sections[secIdx])).id; }
function actList() { return ACTS.filter(a => a.has(DATA.sections[secIdx])); }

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
  renderBookBar();
  revealLessonEntry(first);
}

// "Next activity" button at the end of an activity (and "Next lesson" at the end of a lesson)
function nextActBtn() {
  const list = actList(), k = list.findIndex(a => a.id === act);
  if (k >= 0 && k < list.length - 1) return `<button class="bigbtn dark" id="nextAct">${U(`Next: ${list[k + 1].e} ${list[k + 1].name} ➡`, "กิจกรรมถัดไป")}</button>`;
  if (secIdx < DATA.sections.length - 1) return `<button class="bigbtn dark" id="nextAct">${U(`Next lesson: ${DATA.sections[secIdx + 1].short} ➡`, "บทเรียนถัดไป")}</button>`;
  return `<button class="bigbtn dark" id="nextAct">${U("✏️ Go to Practice ➡", "ไปฝึกทำ")}</button>`;
}
function wireNextAct() {
  const b = document.getElementById("nextAct");
  if (!b) return;
  b.onclick = () => {
    const list = actList(), k = list.findIndex(a => a.id === act);
    if (k >= 0 && k < list.length - 1) act = list[k + 1].id;
    else if (secIdx < DATA.sections.length - 1) { secIdx++; act = firstAct(); }
    else mode = "practice";
    cardIdx = startIdx = 0; renderTabs(); go();
  };
}

// ---------- Book path: the lesson in book order, with page numbers (left side), and the Step bar above the lesson ----------
const BOOK_ACTS = ["learn", "book", "wb"];
const pgText = p => String(p || "").replace(/📖\s*/, "").replace(/^Book\s+/i, "").trim();
const pgNums = arr => arr.flatMap(x => String(x || "").match(/\d+/g) || []).map(Number);
function pgRange(arr) { const n = pgNums(arr); if (!n.length) return ""; const a = Math.min(...n), b = Math.max(...n); return a === b ? `p.${a}` : `p.${a} to ${b}`; }
const exBase = e => plain(e).split(":")[0].trim();
const exChip = (e, k) => { const t = plain(e).split(":").slice(1).join(":").trim(); if (!t) return String(k + 1); const m = t.match(/(\d+)\s*$/); return m ? m[1] : (t.length > 9 ? t.slice(0, 8) + "…" : t); };
function bookSteps(sec) {
  const out = [];
  (sec.learn || []).forEach((c, i) => out.push({ a: "learn", i, p: pgText(c.page) }));
  (sec.book || []).forEach((q, i) => out.push({ a: "book", i, p: q.page ? "p." + q.page : "" }));
  (sec.wb || []).forEach((q, i) => out.push({ a: "wb", i, p: q.page ? "Workbook p." + q.page : "" }));
  return out.sort((a, b) => {
    const page = x => pgNums([x.p])[0] ?? Number.MAX_SAFE_INTEGER;
    // Workbook is a different book, so it always follows Student Book.
    return (a.a === "wb") - (b.a === "wb") || page(a) - page(b);
  });
}
function bookPath(sec, list, seen) {
  const L = sec.learn || [];
  const on = (a, i) => !mode && act === a && cardIdx === i ? " on" : "";
  const learn = L.map((c, i) => ({c, i})).sort((a,b) => (pgNums([a.c.page])[0] ?? Infinity) - (pgNums([b.c.page])[0] ?? Infinity)).map(({c,i}) => `<button class="bp-item${on("learn", i)}" data-bp="learn" data-c="${i}"><span class="bp-n">${i + 1}</span><span class="bp-t">${esc(short(c.title, 42))}</span>${c.page ? `<span class="bp-p">${esc(pgText(c.page))}</span>` : ""}</button>`).join("");
  const exRows = which => {
    const Q = sec[which] || [], rows = [];
    Q.forEach((q, i) => { const key = q.page + "|" + exBase(q.ex); let r = rows.find(x => x.key === key); if (!r) { r = { key, page: q.page, name: exBase(q.ex) || "Activity", items: [] }; rows.push(r); } r.items.push(i); });
    return rows.sort((a,b) => (+a.page || Infinity)-(+b.page || Infinity)).map(r => `<div class="bp-ex${r.items.some(i => on(which, i)) ? " on" : ""}"><button class="bp-item${r.items.length === 1 ? on(which, r.items[0]) : ""}" data-bp="${which}" data-c="${r.items[0]}"><span class="bp-t">${esc(short(r.name, 40))}</span>${r.page ? `<span class="bp-p">p.${r.page}</span>` : ""}</button>${r.items.length > 1 ? `<div class="bp-chips">${r.items.map((i, k) => `<button class="bp-chip${on(which, i)}" data-bp="${which}" data-c="${i}" aria-label="${esc(plain(Q[i].ex))}">${esc(exChip(Q[i].ex, k))}</button>`).join("")}</div>` : ""}</div>`).join("");
  };
  const games = list.filter(a => !BOOK_ACTS.includes(a.id)).map(a =>
    `<button class="act ${!mode && a.id === act ? "on" : ""} ${seen.has(sec.id + ":" + a.id) ? "seen" : ""}" data-a="${a.id}"><span class="e" aria-hidden="true">${a.e}</span>${U(a.name, a.th)}</button>`).join("");
  const grp = (key, title, sub, body) => `<details class="bp-group" data-g="${key}"${(key === "play" ? !BOOK_ACTS.includes(act) : act === key) ? " open" : ""}><summary class="bp-h">${menuIcon(key === "play" ? "games" : key)}<span class="menu-label">${title}</span>${sub ? ` <small>${sub}</small>` : ""}</summary><div class="bp-body">${body}</div></details>`;
  return `<div class="bpath">
    ${L.length ? grp("learn", U("Learn", "เรียนรู้"), pgRange(L.map(c => c.page)), learn) : ""}
    ${(sec.book || []).length ? grp("book", U("Book activities", "กิจกรรมในหนังสือ"), pgRange(sec.book.map(q => q.page)), exRows("book")) : ""}
    ${(sec.wb || []).length ? grp("wb", U("Workbook", "แบบฝึกหัด"), pgRange(sec.wb.map(q => q.page)), exRows("wb")) : ""}
    ${games ? grp("play", U("Practise and play", "ฝึกและเล่น"), "", `<div class="bp-games">${games}</div>`) : ""}</div>`;
}
function markBook() {
  document.querySelectorAll("#acts [data-bp]").forEach(b => b.classList.toggle("on", !mode && b.dataset.bp === act && +b.dataset.c === cardIdx && !(b.classList.contains("bp-item") && b.nextElementSibling?.classList.contains("bp-chips"))));
  document.querySelectorAll("#acts [data-bp]").forEach(b => b.setAttribute("aria-current", b.classList.contains("on") ? "step" : "false"));
  document.querySelectorAll("#acts .bp-ex").forEach(r => r.classList.toggle("on", !!r.querySelector(".bp-chip.on, .bp-item.on")));
  renderBookBar();
}
function bookNeighbor(a, i, delta) {
  const steps = bookSteps(DATA.sections[secIdx]);
  const k = steps.findIndex(x => x.a === a && x.i === i);
  if (k < 0) return null;
  const local = steps[k + delta];
  if (local) return { ...local, s: secIdx };
  for (let s = secIdx + delta; s >= 0 && s < DATA.sections.length; s += delta) {
    const list = bookSteps(DATA.sections[s]);
    const hit = delta > 0 ? list[0] : list[list.length - 1];
    if (hit) return { ...hit, s };
  }
  return null;
}
function bookJump(hit) {
  if (!hit) return;
  secIdx = hit.s; act = hit.a; cardIdx = startIdx = hit.i; mode = ""; renderTabs(); go();
}
function bookBottom(a, i, ids) {
  const prev = bookNeighbor(a, i, -1), next = bookNeighbor(a, i, 1);
  return `<div class="btnrow">
    <button class="bigbtn grey" id="${ids[0]}" ${prev ? "" : "disabled"}>${U("⬅ Back", "ย้อนกลับ")}</button>
    <button class="bigbtn" id="${ids[1]}">${next ? U("Next ➡", "ถัดไป") : U("✏️ Go to Practice ➡", "ไปฝึกทำ")}</button></div>`;
}
function wireBookBottom(a, i, ids) {
  on(ids[0], () => bookJump(bookNeighbor(a, i, -1)));
  on(ids[1], () => { const next = bookNeighbor(a, i, 1); if (next) bookJump(next); else { mode = "practice"; renderTabs(); go(); } });
}
function renderBookBar() {
  let bar = document.getElementById("bookBar");
  if (!bar) { bar = document.createElement("div"); bar.id = "bookBar"; bar.className = "no-print"; view().parentNode.insertBefore(bar, view()); }
  const sec = DATA && DATA.sections[secIdx];
  const steps = sec ? bookSteps(sec) : [];
  const k = steps.findIndex(x => x.a === act && x.i === cardIdx);
  if (mode || k < 0) { bar.innerHTML = ""; return; }
  const st = steps[k], next = bookNeighbor(act, cardIdx, 1), prev = bookNeighbor(act, cardIdx, -1);
  const nextLbl = next ? U(next.s === secIdx ? "Next" : "Next lesson", next.s === secIdx ? "ถัดไป" : "บทถัดไป") + " ➡" : "";
  const backLbl = prev ? "⬅ " + U(prev.s === secIdx ? "Back" : "Last lesson", prev.s === secIdx ? "ย้อนกลับ" : "บทก่อน") : "";
  bar.innerHTML = `<div class="bookbar"><button class="bb-btn" id="bbBack" ${backLbl ? "" : "disabled"}>${backLbl || "⬅"}</button>
    <div class="bb-mid"><b>📖 ${esc(st.p || pgText(sec.pages))}</b> · ${U(`Step ${k + 1} of ${steps.length}`, `ขั้นที่ ${k + 1} จาก ${steps.length}`)}<span class="bb-track"><i style="width:${Math.round((k + 1) / steps.length * 100)}%"></i></span></div>
    <button class="bb-btn next" id="bbNext" ${nextLbl ? "" : "disabled"}>${nextLbl || "➡"}</button></div>`;
  document.getElementById("bbNext").onclick = () => bookJump(next);
  document.getElementById("bbBack").onclick = () => bookJump(prev);
}

function header(sec, title, extra) {
  return `<div class="panel-title"><h2>${title}</h2>${extra || ""}</div>
          <p class="small" style="margin-top:-6px">${tb(sec.title)} · 📖 ${esc(sec.pages)}</p>`;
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
function backNext(i, n, ids) {
  return `<div class="btnrow">
    <button class="bigbtn grey" id="${ids[0]}" ${i === 0 ? "disabled" : ""}>${U("⬅ Back", "ย้อนกลับ")}</button>
    ${i < n - 1 ? `<button class="bigbtn" id="${ids[1]}">${U("Next ➡", "ถัดไป")}</button>` : nextActBtn()}</div>`;
}
const on = (id, f) => { const el = document.getElementById(id); if (el) el.onclick = f; };

// =============== LEARN (teaching cards: blue) ===============
function Learn(sec) {
  const cards = sec.learn;
  let i = takeStart(cards.length);
  function draw() {
    const c = cards[i];
    view().innerHTML = `<div class="panel">${header(sec, U("📘 Learn", "เรียนรู้"))}${withSide(`
      <div class="learn-card">
        <span class="tag ${c.tag === "Example" ? "ex" : ""}">${esc(c.tag || "Learn")}</span>
        ${c.page ? `<span class="badge pg">${c.page}</span>` : ""}
        <h3>${tb(c.title)}</h3>
        ${cardGallery(c, c.imageAlt || c.title, "limg")}
        ${c.imageCaption ? `<p class="small">${tb(c.imageCaption)}</p>` : ""}
        ${(c.lines || []).map(l => `<p>${tb(l)}</p>`).join("")}
        ${c.table ? `<div class="tscroll"><table class="t">${c.table.map((r, k) => `<tr>${r.map(x => k === 0 ? `<th>${x}</th>` : `<td>${x}</td>`).join("")}</tr>`).join("")}</table></div>` : ""}
        ${c.examples ? `<div class="exlist">${c.examples.map(x => `<div class="exline">${sayBtns(x)}<span>${tb(x)}</span></div>`).join("")}</div>` : ""}
        ${c.note ? `<div class="hint-box">💡 ${tb(c.note)}</div>` : ""}
        ${c.goodToKnow ? `<div class="hint-box"><strong>${U("Good to know", "เรื่องน่ารู้")}</strong><div>${U(esc(c.goodToKnow.en),esc(c.goodToKnow.th))}</div><a href="${esc(c.goodToKnow.source)}" target="_blank" rel="noopener">CDC · Standard Days Method</a></div>` : ""}
      </div>
      ${bookBottom("learn", i, ["lp", "ln"])}
      <div class="dots">Card ${i + 1} of ${cards.length}</div>`, sideList(U("📘 All cards", "ทุกบัตร"), cards.map(c => plain(c.title)), i))}</div>`;
    onJump(k => { i = k; draw(); renderBookBar(); revealLessonEntry(false); });
    wireBookBottom("learn", i, ["lp", "ln"]);
    noteCard(i);
    wireNextAct();
  }
  draw();
}

// =============== WORD CARDS (picture, word, Thai, meaning, example, listen) ===============
function Words(sec) {
  const ws = sec.words;
  let i = takeStart(ws.length);   // reopen on the same card after a reload
  function draw() {
    const w = ws[i];
    keepCard(i);
    view().innerHTML = `<div class="panel">${header(sec, U("🖼️ Word Cards", "บัตรคำศัพท์"))}${withSide(`
      <div class="word-card">
        <div class="wpic">${w.img ? cardGallery(w, w.w) : `<div class="wemoji">${w.emoji || "📝"}</div>`}</div>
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
    onJump(k => { i = k; draw(); });
    on("wp", () => { i--; draw(); });
    on("wn", () => { i++; draw(); });
    wireNextAct();
  }
  draw();
}

// =============== BOOK AND WORKBOOK EXERCISES (orange question, yellow hint, green answer) ===============
function Exercises(sec, which) {
  const qs = sec[which];
  const isWB = which === "wb";
  let i = takeStart(qs.length), hint = false, shown = 0, ans = false, picked = -1;
  const title = isWB ? U("📒 Workbook", "แบบฝึกหัด") : U("📖 Book Activities", "กิจกรรมในหนังสือ");
  function draw() {
    const q = qs[i];
    const cls = q.kind === "class";
    const steps = (q.steps || []).slice(0, shown).map((s, k) => `<div class="step${k === shown - 1 ? " new" : ""}"><b class="n">Step ${k + 1}${thaiOn() ? ` (ขั้นที่ ${k + 1})` : ""}:</b> ${tb(s)}</div>`).join("");
    let btns = "";
    if (q.hint && !hint) btns += `<button class="bigbtn yellow" id="gh">${U("💡 Hint", "คำใบ้")}</button>`;
    if (q.steps && shown < q.steps.length) btns += `<button class="bigbtn" id="gs">${shown === 0 ? U("Show Step 1", "ดูขั้นที่ 1") : U("Show next step", "ดูขั้นต่อไป")}</button>`;
    if (!cls && q.answer) btns += `<button class="bigbtn ansbtn ${ans ? "grey" : "green"}" id="ga">${ans ? U("🙈 Hide answer", "ซ่อนคำตอบ") : U("👀 Show answer", "ดูคำตอบ")}</button>`;
    const choices = q.choices ? `<div class="chrow">${q.choices.map((c, k) => {
      const st = picked < 0 ? "" : k === q.right ? "right" : k === picked ? "wrong" : "dim";
      return `<button class="chbtn ${st}" data-k="${k}" ${picked >= 0 ? "disabled" : ""}>${esc(c)}</button>`; }).join("")}</div>
      ${picked >= 0 ? `<div class="feedback ${picked === q.right ? "good" : "bad"}">${picked === q.right ? U("✅ Correct!", "ถูกต้อง") : U("❌ Not quite. Look at the green one.", "ยังไม่ถูก ดูคำตอบสีเขียว")}</div>` : ""}` : "";
    view().innerHTML = `<div class="panel">${header(sec, title)}${withSide(`
      <div class="q-card">
        <div class="q-head"><span>${tb(q.ex)}</span><span class="badge">${isWB ? "📒 Workbook" : "📖 Book"} p.${q.page}</span></div>
        <div class="q-body">
          ${q.inst ? `<div class="q-inst">${tb(q.inst)}</div>` : ""}
          ${q.box ? `<div class="wordbox">${q.box.map(w => `<span>${esc(w)}</span>`).join("")}</div>` : ""}
          ${q.safetyReference ? `<div class="small health-safety-compact"><strong>${U("Safety first: Observe with your PE teacher. Do not attempt alone.", "ความปลอดภัยมาก่อน: สังเกตกับครูพละ ไม่ควรฝึกคนเดียว")}</strong></div>` : ""}
          <div class="q-text">${q.say !== false ? sayBtns(q.q) : ""} ${tb(q.q)}</div>
          ${cardGallery(q, q.imageAlt || "Reference picture", "limg")}
          ${q.safetyReference ? `<div class="hint-box"><strong>${U("Safety first", "ความปลอดภัยมาก่อน")}</strong><br>${tb(q.safetyReference)}</div><div class="small">${U("Reference wording", "ข้อความอ้างอิง")}</div>` : ""}
          ${choices}
          ${cls ? `<div class="class-box">👥 ${tb(q.classNote || "Do this in class with the audio and T. Roy.")}</div>` : ""}
          ${hint && q.hint ? `<div class="hint-box">💡 ${tb(q.hint)}</div>` : ""}
          ${steps}
          ${ans ? `<div class="answer-box"><div>${q.kind === "open" ? U("Example answer:", "ตัวอย่างคำตอบ") : U("Answer:", "คำตอบ")} <span class="final">${tb(q.answer)}</span></div>
            ${q.why ? `<div class="why">✅ ${U("WHY", "เพราะอะไร")}: ${tb(q.why)}</div>` : ""}
            ${q.kind === "open" ? `<div class="small">${U("Your answer can be different. That's OK!", "คำตอบของนักเรียนอาจต่างได้ ไม่เป็นไร")}</div>` : ""}</div>` : ""}
          <div class="btnrow">${btns}</div>
        </div>
      </div>
      ${bookBottom(which, i, ["gp", "gn"])}
      <div class="dots">Question ${i + 1} of ${qs.length}</div>`,
      sideList(isWB ? U("📒 All questions", "ทุกข้อ") : U("📖 All questions", "ทุกข้อ"), qs.map(x => `${plain(x.ex).replace(/:.*/, "")} · ${short(x.safetyReference ? U("Reference only", "อ้างอิงเท่านั้น") : x.q, 30)}`), i))}</div>`;
    on("gh", () => { hint = true; draw(); });
    on("gs", () => { shown++; draw(); });
    on("ga", () => { ans = !ans; draw(); });
    wireBookBottom(which, i, ["gp", "gn"]);
    view().querySelectorAll(".chbtn").forEach(b => b.onclick = () => { picked = +b.dataset.k; draw(); });
    onJump(k => { i = k; reset(); renderBookBar(); revealLessonEntry(false); });
    wireNextAct();
    noteCard(i);
  }
  function reset() { shown = 0; hint = false; ans = false; picked = -1; if (window.DrawPad) DrawPad.clear(); draw(); }
  draw();
}

// =============== SPEAK (listen, repeat and practice with a partner) ===============
function Speak(sec) {
  const sp = sec.speak;
  const items = sp.models.map(m => ({ t: "model", s: m })).concat(sp.turns.map(t => ({ t: "turn", ...t })));
  let i = 0, ex = false;
  function draw() {
    const it = items[i];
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
    on("sp", () => { i--; ex = false; draw(); });
    on("sn", () => { i++; ex = false; draw(); });
    onJump(k => { i = k; ex = false; draw(); });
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
    keepCard(k);
    view().innerHTML = `<div class="panel">${header(sec, U("🃏 Flashcards", "บัตรคำ"))}${withSide(`
      <div class="piles"><span>Card ${pos + 1} of ${order.length}</span><span class="pile-know">✅ ${count("know")}</span><span class="pile-learn">🔁 ${count("learn")}</span></div>
      <div class="flash-area"><div class="flash ${flipped ? "flipped" : ""}" id="card">
        <div class="face front">${c.front}</div>
        <div class="face back">${c.back}</div>
      </div></div>
      <p class="tapnote">${U("Tap the card to flip it", "แตะบัตรเพื่อพลิก")} · ${sayBtns(plain(c.say))}</p>
      <div class="btnrow"><button class="bigbtn orange" id="fn">${U("🔁 Still learning", "ยังต้องฝึก")}</button><button class="bigbtn green" id="fk">${U("✅ I know it", "รู้แล้ว")}</button></div>
      <div class="btnrow"><button class="bigbtn grey" id="fp" ${pos === 0 ? "disabled" : ""}>${U("⬅ Back", "ย้อนกลับ")}</button>
        <button class="bigbtn" id="fx">${pos === order.length - 1 ? U("Finish 🏁", "จบ") : U("Next ➡", "ถัดไป")}</button></div>`,
      sideList(U("🃏 All cards", "บัตรทั้งหมด"), order.map(j => short(cards[j].name, 36) + (icon(j) ? " " + icon(j) : "")), pos))}</div>`;
    document.getElementById("card").onclick = e => { if (e.target.closest(".lesson-image-retry")) return; flipped = !flipped; document.getElementById("card").classList.toggle("flipped", flipped); };
    const move = p => { pos = p; flipped = false; draw(); };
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
      <div class="match-grid">${tiles.map((t, i) => `<button class="tile" data-i="${i}">${tb(t.s)}</button>`).join("")}</div></div>`;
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
      <div class="sort-item">${tb(it[0], esc(it[0]))} ${sayBtns(it[0])}</div>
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
    let line = [], checks = 0, done = false;
    const full = parts.join(" ");
    function draw(msg) {
      view().innerHTML = `<div class="panel">${header(sec, T)}
        <div class="quiz-top"><span>${i + 1} / ${list.length}</span><span>✅ ${right}</span></div>
        <p class="tapnote">${U("Tap the cards to make a sentence. Tap a card in the line to take it back.", "แตะบัตรเพื่อเรียงประโยค แตะบัตรในแถวเพื่อนำกลับ")}</p>
        <div class="build-line ${done ? "done" : ""}">${line.map((x, j) => `<button class="btile in" data-j="${j}">${esc(x.p)}</button>`).join("") || "&nbsp;"}</div>
        <div class="build-pool">${pool.map((x, j) => `<button class="btile" data-j="${j}">${esc(x.p)}</button>`).join("")}</div>
        <div id="bFb">${msg || ""}</div>
        <div class="btnrow">${done ? `<button class="bigbtn" id="bN">${i < list.length - 1 ? U("Next ➡", "ถัดไป") : U("See my score 🏁", "ดูคะแนน")}</button>`
          : `<button class="bigbtn green" id="bC" ${pool.length ? "disabled" : ""}>${U("Check ✔", "ตรวจ")}</button>${checks ? `<button class="bigbtn grey" id="bS">${U("👀 Show answer", "ดูคำตอบ")}</button>` : ""}`}</div></div>`;
      if (!done) {
        view().querySelectorAll(".build-pool .btile").forEach(b => b.onclick = () => { line.push(pool.splice(+b.dataset.j, 1)[0]); draw(); });
        view().querySelectorAll(".build-line .btile").forEach(b => b.onclick = () => { pool.push(line.splice(+b.dataset.j, 1)[0]); draw(); });
      }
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
      <div class="opts">${q.opts.map((o, k) => `<button class="opt c${k}" data-k="${k}"><span class="shape">${SHAPES[k]}</span><span>${tb(o.o, esc(o.o))}</span></button>`).join("")}</div>
      <div id="fb"></div></div>`;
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
        ${ok ? "" : `<p style="text-align:center">${U("The answer is", "คำตอบคือ")} <b>${tb(right, esc(right))}</b></p>`}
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
    try { pool = (await loadBank()).map(q => ({ q: q.q, a: q.options[0] })); } catch (e) { return noBank(); }
    sec = { title: "Whole unit", pages: DATA.pages };
  } else pool = sec.quiz.map(q => ({ q: tb(q.q), a: esc(q.options[0]) }));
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
      ${revealed ? `<div class="battle-a">✅ ${q.a}</div>` : ""}
      ${board(true)}
      <div class="btnrow">${revealed ? `<button class="bigbtn grey" id="bnone">Nobody got it ➡</button>` : `<button class="bigbtn orange" id="brev">Show answer 👀</button>`}
        <button class="bigbtn dark" id="bend">End battle 🏁</button></div></div>`;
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

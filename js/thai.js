// Thai under the English. The Thai text comes from content/thXX.json (made by tools/build_unit05.py and checked there).
// The English is never changed: only an extra Thai line is added under it.

let TH_DICT = {};
// Workbook p.66, Exercise 1: Thai meaning for the seven existing prompts.
// English choices and answer forms remain the task; do not translate them.
const WB_66_THAI_GLOSS = {
  "If I went / would go on a photo safari, I took / would take photos of zebras.": "ถ้าฉันไปซาฟารีถ่ายภาพ ฉันจะถ่ายรูปม้าลาย",
  "If we saw / would see lions, I don't want / wouldn't want to get too close.": "ถ้าเราเห็นสิงโต เราคงไม่อยากเข้าไปใกล้เกินไป",
  "If the lions came / would come near the car, I was / would be afraid.": "ถ้าสิงโตเข้ามาใกล้รถ ฉันคงกลัว",
  "I liked / would like it better if they were / would be giraffes.": "ฉันคงชอบมากกว่าถ้าพวกมันเป็นยีราฟ",
  "If I saw / would see a giraffe, I took / would take lots of photos.": "ถ้าฉันเห็นยีราฟ ฉันจะถ่ายรูปเยอะ ๆ",
  "I showed / would show them to you if you came / would come to my house.": "ถ้าคุณมาบ้านฉัน ฉันจะให้คุณดูรูปพวกนั้น",
  "If you wanted / would want to take one home with you, I was / would be happy to give one to you!": "ถ้าคุณอยากเอารูปกลับบ้านสักใบ ฉันก็ยินดีให้คุณ"
};
const thaiOn = () => store.get("thai", true);

async function loadThai(uid) {
  try {
    const r = await fetch(`content/th${uid}.json`, { cache: "no-cache" });
    TH_DICT = r.ok ? await r.json() : {};
  } catch (e) { TH_DICT = {}; }
  if (uid === "08") {
    for (const [en, th] of Object.entries(WB_66_THAI_GLOSS)) {
      if (!TH_DICT[en] || TH_DICT[en] === en) TH_DICT[en] = th;
    }
  }
}

function thOf(s) { const t = thaiOn() && s ? (TH_DICT[s] || "") : ""; return t === s ? "" : t; }   // no repeat when Thai = English
function tb(s, display = s) { if (!s) return ""; const t = thOf(s); return t ? `${display}<span class="th" lang="th">${t}</span>` : display; }   // text + Thai line
function U(en, th) { return thaiOn() ? `${en}<span class="th" lang="th">${th}</span>` : en; }                        // buttons and headings

function thaiSwitch() {
  return `<button class="ubtn thsw ${thaiOn() ? "on" : ""}" id="thSw" aria-pressed="${thaiOn()}" title="Thai on or off">🇹🇭 ไทย ${thaiOn() ? "✓" : "✗"}</button>`;
}

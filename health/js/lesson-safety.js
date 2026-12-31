// Keep the Unit 5 p.99 material observation-only on this pupil-facing site.
function applyHealthLessonSafety(unit, thai) {
  if (unit?.unit === "06") return applyForearmPassVisual(unit, thai);
  if (unit?.unit === "04") return applyDisasterLessonSafety(unit, thai);
  if (unit?.unit !== "05") return unit;
  const section = unit.sections?.find(s => s.id === "ch10");
  if (!section) return unit;

  const observe = "Observe a demonstration only if your PE teacher approves it.";
  const noStack = "Do not climb onto, kneel on, or stand on another person. Do not try this at home or with friends.";
  const teamwork = "Watch how the demonstrators use balance and teamwork.";
  const question = "How should you study a human tower?";
  const wrongs = ["Try it at home", "Practice with friends", "Climb onto a classmate"];
  const ex = "Our PE teacher can explain how a human tower uses balance and teamwork.";
  const option = "Observe a PE teacher-approved demonstration";
  Object.assign(thai, {
    [observe]: "ดูการสาธิตเท่านั้น และต้องได้รับอนุญาตจากครูพละก่อน",
    [noStack]: "ห้ามปีน คุกเข่า หรือยืนบนตัวผู้อื่น ห้ามลองทำที่บ้านหรือกับเพื่อน",
    [teamwork]: "สังเกตว่าผู้สาธิตทรงตัวและทำงานร่วมกันอย่างไร",
    [question]: "นักเรียนควรเรียนรู้เรื่องการต่อตัวอย่างไร",
    [wrongs[0]]: "ลองทำที่บ้าน",
    [wrongs[1]]: "ฝึกกับเพื่อน",
    [wrongs[2]]: "ปีนขึ้นไปบนตัวเพื่อนในห้อง",
    [ex]: "ครูพละอธิบายได้ว่าการต่อตัวใช้การทรงตัวและการทำงานร่วมกันอย่างไร",
    [option]: "ดูการสาธิตที่ครูพละอนุญาต"
  });

  section.learn = (section.learn || []).map(card => (
    card.title === "Human tower" && /(?:^|\s)p\.\s*99(?:\s|$)/i.test(card.page || "")
      ? { ...card, lines: [observe, teamwork], note: noStack, img: null }
      : card
  ));
  section.words = (section.words || []).map(word => word.w === "human tower" ? { ...word, ex } : word);
  section.quiz = (section.quiz || []).map(q => q.q === "Who should be at the bottom of a human tower?"
    ? { ...q, q: question, options: [option, ...wrongs], why: noStack } : q);
  // The old match pair asked pupils to remember where to place a classmate.
  section.match = (section.match || []).map(pair => pair[0] === "human tower" ? [pair[0], option] : pair);
  return unit;
}

// Classroom summary, not a replacement for current local emergency instructions.
// CDC: https://www.cdc.gov/water-emergency/about/index.html
// NWS: https://www.weather.gov/safety/flood-during
// USGS: https://www.usgs.gov/faqs/what-should-i-do-during-earthquake
// NOAA/NWS: https://www.tsunami.gov/?lang=en&page=tsunamiFAQ
const healthSafeWater = "Use sealed bottled water or water local officials say is safe. Never drink floodwater, even after boiling it.";
const healthSafeWaterTH = "ดื่มน้ำบรรจุขวดที่ยังปิดผนึก หรือน้ำที่หน่วยงานในพื้นที่ประกาศว่าปลอดภัย ห้ามดื่มน้ำท่วม แม้จะต้มแล้ว";

function applyDisasterLessonSafety(unit, thai) {
  const s = unit.sections?.find(x => x.id === "ch6");
  if (!s) return unit;
  const quake = "If indoors, drop, cover and hold on under a sturdy table. If there is no table nearby, crouch by an inside wall and protect your head and neck.";
  const quakeTH = "ถ้าอยู่ในอาคาร ให้หมอบ หลบใต้โต๊ะที่แข็งแรง และยึดโต๊ะไว้ ถ้าไม่มีโต๊ะใกล้ ๆ ให้หมอบชิดผนังด้านในและใช้แขนป้องกันศีรษะกับต้นคอ";
  const tsunami = "Near the coast, if you feel an earthquake or the sea suddenly pulls back, move inland or to high ground as soon as it is safe to move. Stay away until officials say it is safe to return.";
  const tsunamiTH = "เมื่ออยู่ใกล้ชายฝั่ง หากรู้สึกแผ่นดินไหวหรือเห็นน้ำทะเลลดลงอย่างรวดเร็ว ให้รีบไปทางแผ่นดินด้านในหรือขึ้นที่สูงทันทีที่เคลื่อนตัวได้อย่างปลอดภัย รอให้เจ้าหน้าที่ประกาศว่ากลับได้";
  const avoid = "Go to higher ground. Do not walk, swim or drive into floodwater.";
  const avoidTH = "ขึ้นไปยังที่สูง ห้ามเดินลุย ว่ายน้ำ หรือขับรถเข้าไปในน้ำท่วม";
  const floodAnswer = avoid + " " + healthSafeWater;
  const floodAnswerTH = avoidTH + " " + healthSafeWaterTH;
  const bottled = "sealed bottled water";
  const bottledTH = "น้ำบรรจุขวดที่ยังปิดผนึก";
  const safeSort = "Drinking sealed bottled water during a flood";
  const quakeSort = "Dropping, covering and holding on under a sturdy table in an earthquake";
  const quakeEx = "Drop, cover and hold on when an earthquake shakes your classroom.";
  Object.assign(thai, {
    [healthSafeWater]: healthSafeWaterTH, [floodAnswer]: floodAnswerTH, [tsunami]: tsunamiTH,
    [bottled]: bottledTH,
    [safeSort]: "ดื่มน้ำบรรจุขวดที่ยังปิดผนึกขณะเกิดน้ำท่วม",
    [quakeSort]: "หมอบ หลบใต้โต๊ะที่แข็งแรง และยึดโต๊ะไว้ขณะเกิดแผ่นดินไหว",
    [quake]: quakeTH,
    [quakeEx]: "เมื่อเกิดแผ่นดินไหวในห้องเรียน ให้หมอบ หาที่กำบัง และยึดไว้"
  });
  s.learn = (s.learn || []).map(card => card.title !== "How to stay safe in each disaster" ? card : {
    ...card,
    table: (card.table || []).map(([label, explanation]) => {
      if (/Tsunami/.test(label)) return [label, tsunami + "<br>" + tsunamiTH];
      if (/Flood/.test(label)) return [label, floodAnswer + "<br>" + floodAnswerTH];
      if (/Earthquake/.test(label)) return [label, quake + " If outdoors, stay away from buildings, poles and trees. Never use a lift while the ground is shaking.<br>" + quakeTH + " ถ้าอยู่กลางแจ้ง ให้อยู่ห่างจากอาคาร เสาไฟ และต้นไม้ ห้ามใช้ลิฟต์ขณะพื้นยังสั่น"];
      return [label, explanation];
    })
  });
  s.book = (s.book || []).map(q => q.ex === "Activity 3: Flood" ? { ...q, answer: floodAnswer }
    : q.ex === "Activity 3: Tsunami" ? { ...q, answer: tsunami } : q);
  s.words = (s.words || []).map(w => w.w === "earthquake" ? { ...w, ex: quakeEx } : w);
  s.quiz = (s.quiz || []).map(q => q.q === "During a flood, which water is safe to drink?"
    ? { ...q, options: [bottled, ...q.options.slice(1)], why: healthSafeWater } : q);
  if (s.sort?.items) s.sort = { ...s.sort, items: s.sort.items.map(item => item[0] === "Drinking boiled water during a flood"
    ? [safeSort, 0, healthSafeWater] : item[0] === "Hiding under a table in an earthquake" ? [quakeSort, 0, quake] : item) };
  return unit;
}

function applyHealthBankSafety(questions, unit, thai) {
  if (unit !== "04") return questions;
  const safe = "drink sealed bottled water";
  const why = "Do not enter floodwater. Move to higher ground without crossing it.";
  Object.assign(thai, { [safe]: "ดื่มน้ำบรรจุขวดที่ยังปิดผนึก", [why]: "ห้ามลงไปในน้ำท่วม ให้ไปยังที่สูงโดยไม่ข้ามน้ำท่วม" });
  return questions.map(q => q.q === "During a flood you should NOT…"
    ? { ...q, options: q.options.map(o => o === "drink boiled water" ? safe : o), why }
    : q);
}

function applyForearmPassVisual(unit, thai) {
  const s = unit.sections?.find(x => x.id === "ch14");
  if (!s) return unit;
  const cue = "1. Get ready. 2. Join your hands and make a flat forearm platform. 3. Let the ball touch the middle of your forearms.";
  thai[cue] = "1. เตรียมพร้อม 2. ประสานมือและเหยียดท่อนแขนให้เสมอกัน 3. ให้ลูกบอลสัมผัสกลางท่อนแขน";
  s.learn = (s.learn || []).map(card => card.title === "Ready position and underhand pass"
    ? { ...card, img: card.img || "img/unit06/underhand-pass.webp", imageCaption: cue,
        imageAlt: card.imageAlt || "Three drawings of a volleyball forearm pass: ready stance, hands joined with forearms flat, and the ball meeting the middle of the forearms." }
    : card);
  return unit;
}

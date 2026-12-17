// Keep the Unit 5 p.99 material observation-only on this pupil-facing site.
function applyHealthLessonSafety(unit, thai) {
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

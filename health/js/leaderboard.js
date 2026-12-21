// Leaderboards (21 Dec 2026, Lawrence: "no unfair advantage for anyone").
// All the rules live once in /p6-maths/games/fair.js, the same for all 7 sites:
//   📚 Academic: 10 points the first time each question is right, best try only for quizzes and Unit Tests.
//   🎮 Games: about 100 a new right answer, about 10 a repeat, 1,000 a day in full, then 1 a right answer.
//   Both boards start again at 0 every Monday (This week), with Last week and All time for the teacher.
// Teacher login: both boards, every subject and class. Pupils: their own points, the rules, and the
// Unit Test board (best try each, as before), which every pupil can open.
askName(false);
FairPoints.page({
  subject: "Health",
  pupilRows: async () => {
    if (!SHEET_URL) return [];
    const r = await fetch(`${SHEET_URL}?action=leaderboard&subject=${SUBJECT}`, { cache: "no-cache" });
    const rows = ((await r.json()).rows || []).map(x => Object.assign({ activity: "Unit Test", section: "Whole unit" }, x));
    return rows.filter(x => UNITS.some(u => String(u.id).padStart(2, "0") === String(x.unit).padStart(2, "0")));
  }
});
function onTeacherLogin() { location.reload(); }

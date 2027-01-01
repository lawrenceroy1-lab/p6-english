// Game Arcade adapter for the English and Health sites (same code base): turns each unit's own
// test bank, quizzes, match pairs and word cards into game items. Thai lines come from content/thXX.json.
(() => {
  const plain = h => AnswerCheck.plain(h);
  const uniq = (list, key) => { const seen = new Set(); return list.filter(x => { const k = key(x); if (seen.has(k)) return false; seen.add(k); return true; }); };
  const altsOf = a => { const p = plain(a); return /^[a-z' -]+(\/[a-z' -]+)+$/i.test(p) ? p.split("/").map(s => s.trim()) : []; };
  // Optional original clue image: same question key and options, no answer text in visual metadata.
  const visual = q => {
    if (!q || typeof q.img !== "string" || !/^img\/[a-z0-9_./-]+\.(?:webp|png|jpe?g|svg)$/i.test(q.img) || q.img.includes("..")) return "";
    const [w,h] = (typeof EN_PICTURE_SIZES !== "undefined" && EN_PICTURE_SIZES[q.img]) || [1200,800];
    return `<figure class="ar-fig english-arcade-clue"><img src="${esc(q.img)}" alt="${esc(q.imageAlt || "Question illustration")}" width="${w}" height="${h}" loading="eager" fetchpriority="high" decoding="async">${q.aiIllustration ? `<figcaption>${U("Illustrative scene made with AI", "ภาพประกอบสร้างด้วย AI")}</figcaption>` : ""}</figure>`;
  };
  const item = (q, options, why, source) => ({
    q: tb(q), opts: options.map(o => tb(o, esc(o))), a: options[0], aShow: tb(options[0], esc(options[0])),
    alts: altsOf(options[0]), why: why ? tb(why) : "", typeable: AnswerCheck.typeable(q, options[0]), fig: visual(source)
  });
  async function load(uid) {
    await loadThai(uid);
    const [bank, unit] = await Promise.all([
      fetch(`content/bank${uid}.json`, { cache: "no-cache" }).then(r => r.ok ? r.json() : { questions: [] }).catch(() => ({ questions: [] })),
      fetch(`content/unit${uid}.json`, { cache: "no-cache" }).then(r => r.json())
    ]);
    const items = [], pairs = [];
    (bank.questions || []).forEach(q => items.push(item(q.q, q.options, q.why, q)));
    const words = [], flashes = [];
    (unit.sections || []).forEach(s => {
      (s.quiz || []).forEach(q => items.push(item(q.q, q.options, undefined, q)));
      (s.match || []).forEach(p => pairs.push([tb(p[0], p[0]), tb(p[1], p[1])]));
      (s.words || []).forEach(w => w.def && words.push(w));
      (s.flash || []).forEach(f => { const m = String(f.front).match(/^(.+?)\s*→\s*\?$/), parts = String(f.back).split("·").map(x => x.trim()); if (m && parts.length === 3) flashes.push(parts); });
    });
    // irregular verbs: type the simple past and the past participle
    const pick3 = (list, not) => [...new Set(list)].filter(x => x !== not).sort(() => Math.random() - 0.5).slice(0, 3);
    flashes.forEach(f => {
      items.push({ q: `${U("Type the simple past of", "พิมพ์รูปอดีตของ")} <b>${esc(f[0])}</b>`, opts: [f[1], ...pick3(flashes.map(x => x[1]), f[1])].map(esc), a: f[1], aShow: esc(f[1]), alts: altsOf(f[1]), why: esc(f.join(" · ")), typeable: true });
      items.push({ q: `${U("Type the past participle of", "พิมพ์กริยาช่อง 3 ของ")} <b>${esc(f[0])}</b>`, opts: [f[2], ...pick3(flashes.map(x => x[2]), f[2])].map(esc), a: f[2], aShow: esc(f[2]), alts: altsOf(f[2]), why: esc(f.join(" · ")), typeable: true });
    });
    // word cards: read the meaning, type the word
    words.forEach(w => {
      const others = words.filter(x => x.w !== w.w).map(x => x.w);
      for (let i = others.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [others[i], others[j]] = [others[j], others[i]]; }
      const opts = [w.w, ...others.slice(0, 3)];
      if (opts.length < 2) return;
      items.push({ q: `${U("Which word means", "คำไหนแปลว่า")}: <i>${esc(w.def)}</i>${w.th && thaiOn() ? ` <span class="th" lang="th">(${esc(w.th)})</span>` : ""}`,
        opts: opts.map(esc), a: w.w, aShow: esc(w.w), alts: [], why: w.ex ? esc(w.ex) : "", typeable: plain(w.w).length <= 24 });
      pairs.push([esc(w.w), esc(w.def)]);
    });
    const cfg = UNITS.concat(typeof EXTRAS !== "undefined" ? EXTRAS : []).find(u => u.id === uid) || {};
    return {
      title: `${cfg.icon || ""} ${isNaN(+uid) ? "" : "Unit " + Number(uid) + ": "}${unit.title || cfg.title || ""}`,
      items: uniq(items.filter(i => i.opts.filter(Boolean).length >= 2), i => plain(i.q).toLowerCase() + "|" + plain(i.a).toLowerCase()),
      pairs: uniq(pairs, p => plain(p[0]) + "|" + plain(p[1]))
    };
  }
  window.ARCADE_SITE = {
    name: SECTION_TAG, tag: "Arcade", strict: !!window.ANSWER_STRICT,
    units: UNITS.concat(typeof EXTRAS !== "undefined" ? EXTRAS : []).filter(u => u.ready).map(u => ({ id: u.id, label: isNaN(+u.id) ? u.title : "Unit " + Number(u.id), icon: u.icon })),
    unitNo: uid => isNaN(+uid) ? uid : Number(uid),
    load
  };
})();

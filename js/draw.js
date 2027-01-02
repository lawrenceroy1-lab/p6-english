// Draw on the page (for the smart board): pen, colours, eraser, clear. Works with mouse, finger and pen.
(() => {
  const css = `
  .dp-btn { background: transparent; color: #fff; border: 2px solid #95a8d3; border-radius: 999px; padding: 6px 12px; min-height: 44px; font: inherit; font-weight: 900; font-size: 16px; cursor: pointer; }
  .dp-canvas { position: fixed; inset: 0; z-index: 70; touch-action: none; cursor: crosshair; display: none; }
  .dp-bar { position: fixed; left: 50%; transform: translateX(-50%); bottom: 12px; z-index: 81; display: none; gap: 6px; background: #fff; border: 3px solid #0D2B6B; border-radius: 16px; padding: 6px 8px; box-shadow: 0 4px 14px rgba(0,0,0,.25); flex-wrap: wrap; justify-content: center; max-width: calc(100vw - 24px); }
  .dp-bar button { border: 2px solid #dfe5ef; background: #fff; border-radius: 10px; min-width: 40px; height: 40px; font: inherit; font-weight: 900; font-size: 16px; cursor: pointer; }
  .dp-bar button.on { outline: 3px solid #FFB300; outline-offset: -2px; }
  .dp-bar button:focus-visible { outline: 3px solid #1365aa; outline-offset: 2px; }
  /* Full-width compact controls keep the drawing surface usable on short screens. */
  .dp-bar { width: max-content; padding: 6px 8px; }
  .dp-bar button { min-width: 44px; height: 44px; padding: 2px 7px; color: #172b4d; }
  .dp-bar button[data-c] { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; font-size: 11px; line-height: 1.05; }
  .dp-bar button[data-c] .dp-dot { width: 18px; height: 18px; }
  @media (max-width: 699px) {
    .dp-bar { width: calc(100vw - 24px); box-sizing: border-box; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 4px; bottom: max(10px, env(safe-area-inset-bottom)); padding: 6px; }
    body.dp-on .dp-bar { display: grid !important; }
    .dp-bar button { min-width: 0; width: 100%; height: 44px; padding: 2px; font-size: 11px; line-height: 1.15; }
    .dp-bar button[data-pass] { grid-column: span 2; }
    .dp-bar button[data-c] .dp-dot { width: 16px; height: 16px; }
  }
  @media (min-width: 700px) and (max-width: 899px) {
    .dp-bar { gap: 4px; }
    .dp-bar button { padding-inline: 5px; font-size: 14px; }
    .dp-bar button[data-c] { font-size: 11px; }
  }
  @media (max-width: 350px) {
    .dp-bar { grid-template-columns: repeat(5, minmax(0, 1fr)); }
    .dp-bar button[data-clear], .dp-bar button[data-close] { grid-column: span 2; }
  }
  .dp-dot { display: inline-block; width: 20px; height: 20px; border-radius: 50%; vertical-align: middle; }
  body.dp-on .dp-canvas, body.dp-on .dp-bar { display: flex; }
  body.dp-on .dp-canvas { display: block; }
  body.dp-on .dp-btn { display: none; }
  body.dp-pass .dp-canvas { pointer-events: none; }
  @media print { .dp-btn, .dp-bar, .dp-canvas { display: none !important; } }`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  const btn = document.createElement("button");
  btn.className = "dp-btn no-print"; btn.textContent = "✏️ Draw / วาด"; btn.title = "Write on the page";
  const cv = document.createElement("canvas"); cv.className = "dp-canvas";
  const bar = document.createElement("div"); bar.className = "dp-bar";
  bar.id = "dp-tools"; bar.setAttribute("role", "group"); bar.setAttribute("aria-label", "Drawing tools / เครื่องมือวาด");
  btn.setAttribute("aria-controls", bar.id); btn.setAttribute("aria-expanded", "false");
  const COLORS = ["#E53935", "#1E88E5", "#1f2a44", "#2E7D32", "#FB8C00"];
  const NAMES = ["Red", "Blue", "Navy", "Green", "Orange"];
  const THAI = ["สีแดง", "สีน้ำเงิน", "สีกรมท่า", "สีเขียว", "สีส้ม"];
  bar.innerHTML = COLORS.map((c, i) => `<button type="button" data-c="${c}" class="${i === 0 ? "on" : ""}" title="${NAMES[i]} pen" aria-label="${NAMES[i]} pen / ${THAI[i]}" aria-pressed="${i === 0}"><span class="dp-dot" style="background:${c}" aria-hidden="true"></span><span>${NAMES[i]}</span></button>`).join("")
    + `<button type="button" data-e="1" title="Eraser" aria-label="Eraser / ยางลบ" aria-pressed="false">🧽 Erase</button>`
    + `<button type="button" data-w="4" title="Thin pen" aria-label="Thin pen / เส้นบาง" aria-pressed="false">✒️ Thin</button><button type="button" data-w="9" class="on" title="Thick pen" aria-label="Thick pen / เส้นหนา" aria-pressed="true">🖍️ Thick</button>`
    + `<button type="button" data-pass="1" title="Click buttons on the page, keep the writing" aria-label="Click page / แตะหน้าเว็บ" aria-pressed="false">👆 Click page</button><button type="button" data-clear="1" title="Clear all" aria-label="Clear drawing / ล้างภาพ">🧹 Clear</button><button type="button" data-close="1" title="Stop drawing" aria-label="Close drawing / ปิดการวาด">✖ Close</button>`;
  const launch = document.createElement("div");
  launch.className = "dp-launch no-print";
  launch.append(btn);
  const practice = document.getElementById("view");
  if (practice) practice.before(launch);
  else document.body.append(launch);
  document.body.append(cv, bar);

  const ctx = cv.getContext("2d");
  let color = COLORS[0], width = 9, erase = false, down = false, last = null;
  function size() {
    const r = window.devicePixelRatio || 1, img = cv.width ? ctx.getImageData(0, 0, cv.width, cv.height) : null;
    cv.width = innerWidth * r; cv.height = innerHeight * r;
    cv.style.width = innerWidth + "px"; cv.style.height = innerHeight + "px";
    ctx.setTransform(r, 0, 0, r, 0, 0);
    if (img) ctx.putImageData(img, 0, 0);
  }
  size(); addEventListener("resize", size);

  const pos = e => [e.clientX, e.clientY];
  cv.addEventListener("pointerdown", e => { down = true; last = pos(e); cv.setPointerCapture(e.pointerId); dot(last); });
  cv.addEventListener("pointermove", e => { if (!down) return; const p = pos(e); line(last, p); last = p; });
  ["pointerup", "pointercancel", "pointerleave"].forEach(t => cv.addEventListener(t, () => { down = false; }));
  function style() {
    ctx.globalCompositeOperation = erase ? "destination-out" : "source-over";
    ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = erase ? 34 : width; ctx.lineCap = ctx.lineJoin = "round";
  }
  function line(a, b) { style(); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
  function dot(p) { style(); ctx.beginPath(); ctx.arc(p[0], p[1], (erase ? 34 : width) / 2, 0, Math.PI * 2); ctx.fill(); }
  function clear() { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.restore(); }

  function syncTools() {
    const pass = document.body.classList.contains("dp-pass");
    bar.querySelectorAll("[data-c],[data-e],[data-w],[data-pass]").forEach(b => {
      const selected = b.dataset.c ? !erase && b.dataset.c === color : b.dataset.e ? erase : b.dataset.w ? +b.dataset.w === width : pass;
      b.classList.toggle("on", selected);
      b.setAttribute("aria-pressed", String(selected));
      if (b.dataset.pass) {
        b.textContent = pass ? "✏️ Write again" : "👆 Click page";
        b.setAttribute("aria-label", pass ? "Write again / วาดต่อ" : "Click page / แตะหน้าเว็บ");
      }
    });
    btn.setAttribute("aria-expanded", String(document.body.classList.contains("dp-on")));
  }
  btn.onclick = () => { document.body.classList.add("dp-on"); syncTools(); bar.querySelector("[data-c].on,[data-e].on")?.focus({preventScroll: true}); };
  bar.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.c || b.dataset.w || b.dataset.e) document.body.classList.remove("dp-pass");
    if (b.dataset.c) { color = b.dataset.c; erase = false; }
    if (b.dataset.w) { width = +b.dataset.w; erase = false; }
    if (b.dataset.e) erase = true;
    if (b.dataset.pass) document.body.classList.toggle("dp-pass");
    if (b.dataset.clear) clear();
    if (b.dataset.close) { document.body.classList.remove("dp-on", "dp-pass"); clear(); }
    syncTools();
    if (b.dataset.close) btn.focus({preventScroll: true});
  });
  window.DrawPad = { clear };
})();

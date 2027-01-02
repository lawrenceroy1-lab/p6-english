(() => {
  const button = document.getElementById("unitContentsToggle");
  const menu = document.getElementById("unitContents");
  if (!button || !menu) return;
  const narrow = matchMedia("(max-width: 899px)");
  const show = open => {
    menu.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
  };
  const adapt = () => show(!narrow.matches);
  adapt();
  if (narrow.addEventListener) narrow.addEventListener("change", adapt);
  else if (narrow.addListener) narrow.addListener(adapt);
  button.addEventListener("click", () => show(menu.hidden));
  menu.addEventListener("click", e => {
    if (!narrow.matches || !e.target.closest) return;
    const target = e.target.closest(".pstep,.pactivity,.menu-page,.tab,[data-bp],.act,.pgame[data-m],.pgame[data-a],.ubtn[data-m]");
    // Close only when a lesson/question is chosen, not when opening groups or toggling Thai.
    if (target) show(false);
  });
  menu.addEventListener("change", e => {
    if (narrow.matches && e.target.id === "lessonSelect") show(false);
  });
})();

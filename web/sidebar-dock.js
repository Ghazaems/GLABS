(() => {
  const sidebar = document.querySelector(".sidebar");
  if (!sidebar) return;

  const buttons = [...sidebar.querySelectorAll(".icon-btn")];
  const motion = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  let frame = 0;
  let pointerY;

  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    for (const button of buttons) button.style.removeProperty("--dock-scale");
  }

  function updateScale() {
    frame = 0;
    if (!motion.matches) return;

    // Measure the stable button boxes before changing any icon styles.
    const boxes = buttons.map(button => button.getBoundingClientRect());
    buttons.forEach((button, index) => {
      const box = boxes[index];
      const distance = Math.abs(pointerY - (box.top + box.height / 2));
      const proximity = Math.max(0, 1 - distance / (box.height * 2));
      const scale = 1 + 0.42 * proximity ** 2;
      button.style.setProperty("--dock-scale", scale.toFixed(3));
    });
  }

  sidebar.addEventListener("pointermove", event => {
    if (!motion.matches || event.pointerType !== "mouse") return;
    pointerY = event.clientY;
    if (!frame) frame = requestAnimationFrame(updateScale);
  });
  sidebar.addEventListener("pointerleave", reset);
  sidebar.addEventListener("pointercancel", reset);
  motion.addEventListener("change", reset);
})();

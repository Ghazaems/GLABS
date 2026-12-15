(() => {
  const section = document.querySelector('.gate-second-screen');
  const portrait = section.querySelector('img');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context || !('IntersectionObserver' in window)) return;

  canvas.className = portrait.className;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.hidden = true;
  portrait.after(canvas);

  let visible = false;
  let ready = false;
  let frame = 0;
  let pointerY = 0;
  let lastInput = -900;

  function draw(time) {
    const { width, height } = canvas;
    const strength = Math.max(0, 1 - (time - lastInput) / 900);
    context.clearRect(0, 0, width, height);
    for (let y = 0; y < height; y += 8) {
      const band = Math.min(8, height - y);
      const distance = Math.abs(y - pointerY);
      const flow = 3 * Math.sin(y / 46 - time / 650);
      const ripple = 13 * strength * Math.max(0, 1 - distance / 95) *
        Math.sin(distance / 14 - (time - lastInput) / 60);
      context.drawImage(portrait, 0, y * 2, portrait.naturalWidth, band * 2,
        Math.round(flow + ripple), y, width, band);
    }
    frame = requestAnimationFrame(draw);
  }

  function update() {
    if (!ready) return;
    const active = visible && !document.hidden && !motion.matches;
    if (active && !frame) {
      portrait.style.visibility = 'hidden';
      canvas.hidden = false;
      draw(performance.now());
    } else if (!active && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
      canvas.hidden = true;
      portrait.style.visibility = '';
    }
  }

  function rippleAt(event) {
    if (!frame) return;
    const bounds = canvas.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) return;
    pointerY = (event.clientY - bounds.top) * canvas.height / bounds.height;
    lastInput = performance.now();
  }

  section.addEventListener('pointermove', rippleAt, { passive: true });
  section.addEventListener('pointerdown', rippleAt, { passive: true });
  document.addEventListener('visibilitychange', update);
  motion.addEventListener('change', update);

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !ready) {
      portrait.decode().then(() => {
        canvas.width = portrait.naturalWidth / 2;
        canvas.height = portrait.naturalHeight / 2;
        ready = true;
        update();
      }).catch(() => {});
    }
    update();
  }).observe(portrait);
})();

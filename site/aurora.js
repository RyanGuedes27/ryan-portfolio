(() => {
  const canvas = document.querySelector('.aura canvas');
  const ctx = canvas?.getContext('2d', { alpha: true });
  if (!ctx) return;

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const { sin, cos, PI } = Math;
  const tau = 2 * PI;
  let width, height, compact, ink, frame, last, time = 0;
  let visible = !('IntersectionObserver' in window);
  let seed = 6743;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const stars = Array.from({ length: 1350 }, () => ({
    u: random(), phase: random() * tau, drift: random(), size: .35 + random() ** 3 * 1.35
  }));

  // Keep the center below the actions and let the outside edges rise independently.
  function render(t) {
    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'lighter';
    const steps = compact ? 112 : 256;
    const strands = compact ? 38 : 72;
    const ridge = [], twist = [], curl = [], spread = [];
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const side = Math.abs(2 * u - 1);
      const lift = side ** 2 * (compact ? .088 : .55);
      const sweep = sin(u * 15 - t * .54) * .12 + cos(u * 22 + t * .38) * .07;
      ridge[i] = height * (.875 + .015 * cos(u * 10 + t * .5) - lift * (.92 + sweep));
      spread[i] = height * (compact ? .029 + .041 * side : .032 + .225 * side ** 2);
      twist[i] = u * 16 - t * .65 + .9 * sin(u * 12 + t * .41);
      curl[i] = u * 23 + t * .47;
    }
    const y = (i, p) => ridge[i] + spread[i] * (
      .5 * sin(twist[i] + p) + .31 * sin(curl[i] - p) + .23 * cos(2 * p - twist[i] * .64)
    );

    ctx.strokeStyle = ink;
    ctx.lineJoin = 'round';
    for (let n = 0; n < strands; n++) {
      const p = n * tau / strands;
      const shine = (.5 + .5 * cos(p * 3 + t * .72)) ** 8;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) ctx.lineTo(i * width / steps, y(i, p));
      if (n % 5 === 0) {
        ctx.lineWidth = compact ? 9 : 24;
        ctx.globalAlpha = .036;
        ctx.stroke();
        ctx.lineWidth = 5;
        ctx.globalAlpha = .06;
        ctx.stroke();
      }
      ctx.lineWidth = .62 + .73 * shine;
      ctx.globalAlpha = .16 + .35 * shine;
      ctx.stroke();
    }

    // Specks follow the same surface as the ribbons, with a few drifting higher.
    ctx.fillStyle = ink;
    const count = compact ? 440 : stars.length;
    for (let n = 0; n < count; n++) {
      const { u, phase, drift, size } = stars[n];
      const x = (u + t * .008) % 1;
      const i = Math.floor(x * steps);
      const f = x * steps - i;
      const offset = (drift - .63) * spread[i] * (n % 4 ? 1.1 : 3.6);
      const py = y(i, phase) * (1 - f) + y(i + 1, phase) * f + offset;
      ctx.globalAlpha = .22 + .76 * (.5 + .5 * sin(phase + t * 1.6)) ** 2;
      ctx.fillRect(x * width, py, size, size);
      if (size > 1.54) {
        ctx.globalAlpha *= .23;
        ctx.fillRect(x * width - 2, py - 2, size + 4, size + 4);
      }
    }
    ctx.globalAlpha = 1;
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    compact = width <= 700;
    const scale = Math.min(window.devicePixelRatio || 1, 2, 2560 / width);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ink = ctx.createLinearGradient(0, 0, width, 0);
    ink.addColorStop(0, '#295bff');
    ink.addColorStop(.115, '#33d5ff');
    ink.addColorStop(.26, '#2880ff9c');
    ink.addColorStop(.48, '#275aff38');
    ink.addColorStop(.69, '#4959ff8c');
    ink.addColorStop(.86, '#8763ff');
    ink.addColorStop(1, '#348cff');
    render(time);
  }

  function tick(now) {
    if (!last || now - last >= 32) {
      if (last) time += Math.min(90, now - last) / 1000;
      last = now;
      if (width && height) render(time);
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    if (visible && !document.hidden && !motion.matches) frame = requestAnimationFrame(tick);
  }
  resize();
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener('resize', resize);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(canvas);
  }
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener('change', sync);
  sync();
})();

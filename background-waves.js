(() => {
  const canvas = document.querySelector(".background-waves");
  const context = canvas.getContext("2d");
  if (!context) return;

  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const palettes = [
    { wash: "#70d6b52e", front: "#84d8be", top: "#dcfff0", side: "#54a793" },
    { wash: "#7cbfe933", front: "#91c9ef", top: "#e4f6ff", side: "#619bc2" },
    { wash: "#b59ce433", front: "#beade5", top: "#f3edff", side: "#9480bd" },
  ];
  const interval = 22000;
  const travel = 4800;
  const crest = 840;
  const rowDelays = [];
  let frame = 0;
  let timer = 0;
  let dirty = true;
  let width, height, size, front, depth, columns, columnDelay;
  let tint;
  let wave;
  let nextPalette = 0;

  function measure() {
    dirty = false;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    const pixelsWide = Math.round(width * scale);
    const pixelsHigh = Math.round(height * scale);
    if (canvas.width !== pixelsWide) canvas.width = pixelsWide;
    if (canvas.height !== pixelsHigh) canvas.height = pixelsHigh;
    context.setTransform(scale, 0, 0, scale, 0, 0);

    size = width < 600 ? 12 : 20;
    depth = Math.round(size * .2);
    front = size - depth - 1;
    columns = Math.ceil(width / size);
    const range = width + .48 * height + 4 * size;
    columnDelay = travel * size / range;
    rowDelays.length = Math.ceil(height / size);
    for (let row = 0; row < rowDelays.length; row++) {
      const y = row * size;
      const shift = .48 * y + 2 * size * (1 + Math.sin(y / 105));
      rowDelays[row] = travel * shift / range;
    }
  }

  function cube(x, y, colors, age) {
    const right = x + front;
    const back = y + depth;
    context.globalAlpha = .8 * Math.min(age / 200, 1, (crest - age) / 300);
    context.fillStyle = colors.front;
    context.fillRect(x, back, front, front);

    context.beginPath();
    context.moveTo(x, back);
    context.lineTo(x + depth, y);
    context.lineTo(right + depth, y);
    context.lineTo(right, back);
    context.fillStyle = colors.top;
    context.fill();

    context.beginPath();
    context.moveTo(right, back);
    context.lineTo(right + depth, y);
    context.lineTo(right + depth, y + front);
    context.lineTo(right, back + front);
    context.fillStyle = colors.side;
    context.fill();
    context.globalAlpha = 1;
  }

  function render(now) {
    frame = 0;
    if (dirty) measure();
    const elapsed = wave ? now - wave.start : 0;
    if (wave && elapsed >= travel + crest) {
      tint = wave.colors;
      wave = undefined;
      timer = window.setTimeout(startWave, interval - travel - crest);
    }

    context.clearRect(0, 0, width + 1, height + 1);
    if (tint) {
      context.fillStyle = tint.wash;
      context.fillRect(0, 0, width + 1, height + 1);
    }
    if (!wave) return;

    const { colors } = wave;
    for (let row = 0; row < rowDelays.length; row++) {
      const age = elapsed - rowDelays[row];
      if (age < 0) continue;
      const y = row * size;
      const passed = Math.min(columns, Math.floor(age / columnDelay) + 1);
      if (tint) context.clearRect(0, y, passed * size, size);
      context.fillStyle = colors.wash;
      context.fillRect(0, y, passed * size, size);

      const firstCube = Math.max(0, Math.floor((age - crest) / columnDelay) + 1);
      for (let col = firstCube; col < passed; col++) {
        cube(col * size, y, colors, age - col * columnDelay);
      }
    }
    requestFrame();
  }

  function requestFrame() {
    if (!frame && !canvas.hidden) frame = requestAnimationFrame(render);
  }

  function startWave() {
    const colors = palettes[nextPalette];
    nextPalette = (nextPalette + 1) % palettes.length;
    wave = { start: performance.now(), colors };
    canvas.hidden = false;
    requestFrame();
  }

  function invalidateLayout() {
    dirty = true;
    requestFrame();
  }

  function syncMotion() {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    frame = 0;
    wave = undefined;
    tint = undefined;
    canvas.hidden = true;
    if (!motion.matches && !document.hidden) timer = window.setTimeout(startWave, 4500);
  }

  window.addEventListener("resize", invalidateLayout);
  document.addEventListener("visibilitychange", syncMotion);
  motion.addEventListener("change", syncMotion);
  syncMotion();
})();

/* =========================================================
   메인 화면 그림: 밴드갭 메타물질 (파동이 통과하지 못하는 벽)

   왼쪽 위의 파원(주황색 원)에서 원형 파동이 모든 방향으로 똑같이 퍼져 나감.
   오른쪽 세로 띠(작은 원 격자)가 메타물질. 이 주파수는 밴드갭 안이라
   파동이 벽 안으로 들어가지 못하고 거울처럼 반사됨 → 왼쪽 아래로 튕겨 나감.
   벽 안에서는 몇 칸 만에 사라지고, 벽 뒤는 조용함.

   반사파는 '벽에 대칭인 거울상 파원'으로 계산 (영상법).
   장면은 고정이고, 파면만 천천히 흘러감.

   이 파일은 건드리지 않아도 사이트 내용 수정에는 지장 없어요.
   ========================================================= */
(() => {
  const root = document.documentElement;
  const canvas = document.getElementById('field');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const frame = document.getElementById('frame');
  const $ = (id) => document.getElementById(id);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- 파라미터 ---- */
  const LAMBDA = 54;                    // 파장 (px)
  const K = (2 * Math.PI) / LAMBDA;
  const OMEGA = 1.8;                    // 위상 회전 속도 (rad/s)
  const SRC = [0.16, 0.24];             // 파원 위치 (프레임 대비 비율)
  const WALL = 0.62;                    // 메타물질 벽이 시작하는 위치 (가로 비율)
  const PITCH = 20;                     // 메타물질 기둥 간격 (px)
  const LAYERS = 6;                     // 메타물질 두께 (기둥 열)
  const KAPPA = 0.08;                   // 벽 안 감쇠율 (1/px)
  const R_PHASE = 2.4;                  // 반사 위상 (벽 표면에 살짝 스며드는 감쇠파가 보이게)

  let W = 0, H = 0, dpr = 1, LW = 1, t = 0;
  let inkRGB = '236,236,234', accent = '#ff4f00';
  const ink = (a) => `rgba(${inkRGB},${a})`;
  const readInk = () => {
    const cs = getComputedStyle(root);
    inkRGB = cs.getPropertyValue('--ink-rgb').trim() || '236,236,234';
    accent = cs.getPropertyValue('--accent').trim() || '#ff4f00';
  };

  /* ---- 격자 ---- */
  let g = 3, cols = 0, rows = 0, N = 0, x0 = 0, x1 = 0, iWall = 0, xs = 0, ys = 0;
  let re, im, amp, val, rods = [];
  const off = document.createElement('canvas');
  let img = null, rgbKey = '';

  function layout() {
    g = W * H > 520000 ? 4 : 3;
    cols = Math.ceil(W / g) + 2;
    rows = Math.ceil(H / g) + 2;
    N = cols * rows;
    x0 = Math.round(W * WALL);
    x1 = x0 + (LAYERS - 1) * PITCH;
    iWall = Math.ceil(x0 / g);
    xs = W * SRC[0]; ys = H * SRC[1];
    re = new Float32Array(N); im = new Float32Array(N);
    amp = new Float32Array(N); val = new Float32Array(N);
    rods = [];
    const n = Math.floor((H - 16) / PITCH), y0 = (H - (n - 1) * PITCH) / 2;
    for (let L = 0; L < LAYERS; L++) for (let i = 0; i < n; i++) rods.push([x0 + L * PITCH, y0 + i * PITCH]);
    off.width = cols; off.height = rows;
    img = off.getContext('2d').createImageData(cols, rows);
    rgbKey = '';
    solve();
  }

  /* ---- 복소 진폭 (장면이 고정이라 크기가 바뀔 때 한 번만 계산) ---- */
  function solve() {
    const xm = 2 * x0 - xs;                                  // 거울상 파원 (반사파)
    const rc = Math.cos(R_PHASE), rs = Math.sin(R_PHASE);
    for (let j = 0; j < rows; j++) {
      const y = j * g;
      for (let i = 0; i < iWall && i < cols; i++) {
        const x = i * g, n = j * cols + i;
        const dx1 = x - xs, dy1 = y - ys, r1 = Math.hypot(dx1, dy1) || 1;
        const dx2 = x - xm, dy2 = y - ys, r2 = Math.hypot(dx2, dy2) || 1;
        const m1 = (1 / Math.sqrt(1 + 0.3 * K * r1)) * (r1 / (r1 + 12));
        const m2 = 1 / Math.sqrt(1 + 0.3 * K * r2);
        const c2 = Math.cos(K * r2), s2 = Math.sin(K * r2);
        re[n] = m1 * Math.cos(K * r1) + m2 * (c2 * rc - s2 * rs);
        im[n] = m1 * Math.sin(K * r1) + m2 * (c2 * rs + s2 * rc);
      }
    }
    // 벽 안: 벽 표면 값에서 지수적으로 감쇠, 벽 뒤는 0
    for (let j = 0; j < rows; j++) {
      const nb = j * cols + Math.max(0, Math.min(iWall - 1, cols - 1));
      const br = re[nb], bi = im[nb];
      for (let i = iWall; i < cols; i++) {
        const n = j * cols + i, d = Math.exp(-KAPPA * (i * g - x0));
        re[n] = br * d; im[n] = bi * d;
      }
    }
    for (let n = 0; n < N; n++) amp[n] = Math.hypot(re[n], im[n]);
    // 밝기 맞추기: 파원 근처를 뺀 가장 센 곳이 1 이 되도록
    let mx = 1e-6;
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < iWall && i < cols; i++)
        if (Math.hypot(i * g - xs, j * g - ys) > 90) mx = Math.max(mx, amp[j * cols + i]);
    const sc = 1 / mx;
    for (let n = 0; n < N; n++) { re[n] *= sc; im[n] *= sc; amp[n] *= sc; }
  }

  /* ---- 그리기 ---- */
  const Q = new Float32Array(8);
  function seg(p, x, y, a, b, c, e) {
    let n = 0;
    if ((a < 0) !== (b < 0)) { Q[n++] = x + (g * a) / (a - b); Q[n++] = y; }
    if ((b < 0) !== (c < 0)) { Q[n++] = x + g; Q[n++] = y + (g * b) / (b - c); }
    if ((e < 0) !== (c < 0)) { Q[n++] = x + (g * e) / (e - c); Q[n++] = y + g; }
    if ((a < 0) !== (e < 0)) { Q[n++] = x; Q[n++] = y + (g * a) / (a - e); }
    if (n >= 4) { p.moveTo(Q[0], Q[1]); p.lineTo(Q[2], Q[3]); }
    if (n === 8) { p.moveTo(Q[4], Q[5]); p.lineTo(Q[6], Q[7]); }
  }
  function crosshair(x, y, r, a) {
    ctx.strokeStyle = ink(a);
    ctx.beginPath();
    ctx.moveTo(x - r, y); ctx.lineTo(x + r, y);
    ctx.moveTo(x, y - r); ctx.lineTo(x, y + r);
    ctx.stroke();
  }

  function draw() {
    const d = img.data;
    if (rgbKey !== inkRGB) {
      const [R, G2, B] = inkRGB.split(',').map(Number);
      for (let n = 0; n < N; n++) { d[n * 4] = R; d[n * 4 + 1] = G2; d[n * 4 + 2] = B; }
      rgbKey = inkRGB;
    }
    const c = Math.cos(OMEGA * t), s = Math.sin(OMEGA * t);
    const fade = reduce ? 1 : Math.min(1, t / 1.2);          // 처음 1초 동안 서서히 나타남
    for (let n = 0; n < N; n++) {
      const v = (re[n] * c + im[n] * s) * fade;
      val[n] = v;
      d[n * 4 + 3] = v > 0 ? 255 * 0.32 * Math.pow(Math.min(1, v / 0.8), 1.3) : 0;
    }
    off.getContext('2d').putImageData(img, 0, 0);

    ctx.clearRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(off, -g / 2, -g / 2, cols * g, rows * g);

    // 파면 (u = 0), 세기에 따라 3단계
    const P = [new Path2D(), new Path2D(), new Path2D()];
    for (let j = 0; j < rows - 1; j++) {
      for (let i = 0; i < cols - 1; i++) {
        const n = j * cols + i;
        const a = val[n], b = val[n + 1], cc = val[n + cols + 1], e = val[n + cols];
        const neg = a < 0;
        if (neg === (b < 0) && neg === (cc < 0) && neg === (e < 0)) continue;
        const m = amp[n] * fade;
        if (m < 0.1) continue;
        seg(P[m < 0.35 ? 0 : m < 0.65 ? 1 : 2], i * g, j * g, a, b, cc, e);
      }
    }
    ctx.lineWidth = LW;
    [0.14, 0.32, 0.6].forEach((al, q) => { ctx.strokeStyle = ink(al); ctx.stroke(P[q]); });

    // 메타물질 기둥: 파동이 닿는 만큼 밝아짐
    ctx.lineWidth = 1;
    for (const [x, y] of rods) {
      const i = Math.min(cols - 1, Math.round(x / g)), j = Math.min(rows - 1, Math.round(y / g));
      const hit = Math.min(1, amp[j * cols + i] * fade * 1.5);
      ctx.strokeStyle = ink(0.2 + 0.7 * hit);
      ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.stroke();
    }

    // 파원
    ctx.strokeStyle = ink(0.85); ctx.lineWidth = 1.2;   // 무채색 (주황은 시선을 너무 끌어서 뺌)
    ctx.beginPath(); ctx.arc(xs, ys, 7, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = LW;
    crosshair(xs, ys, 3, 0.9);

    ctx.fillStyle = ink(0.5);
    ctx.font = '10px "Geist Mono", ui-monospace, monospace';
    const label = '← METAMATERIAL', lw = ctx.measureText(label).width;
    if (x1 + 22 + lw < W - 10) ctx.fillText(label, x1 + 22, H - 18);   // 화면이 좁으면 생략
  }

  /* ---- 크기, 루프 ---- */
  function resize() {
    const r = canvas.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    LW = dpr > 1 ? 0.75 : 1;
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    layout();
    if (reduce || !raf) draw();
  }

  let last = 0, raf = 0;
  function loop(now) {
    t += Math.min(0.05, (now - last) / 1000);
    last = now;
    draw();
    raf = requestAnimationFrame(loop);
  }
  function start() { if (reduce || raf || !W) return; last = performance.now(); raf = requestAnimationFrame(loop); }
  function stop() { cancelAnimationFrame(raf); raf = 0; }
  new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop())).observe(frame);

  /* ---- 테마: site.js 가 바꾸면 색을 다시 읽음 ---- */
  document.addEventListener('themechange', () => { readInk(); if (reduce || !raf) draw(); });

  readInk();
  new ResizeObserver(() => { resize(); start(); }).observe(frame);
})();

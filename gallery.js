/* =========================================================
   전시 페이지: 세로 스크롤 → 벽이 옆으로 흐름
   - 큰 화면에서만 동작 (휴대폰은 그냥 세로로 내려감)
   - 사진이 화면에 들어오면 천천히 나타남
   - 오른쪽 아래 번호(03 / 15)와 진행 막대
   - 키보드 ← → 로 한 점씩 이동
   ========================================================= */
(() => {
  const scroll = document.getElementById('gscroll');
  const track = document.getElementById('gtrack');
  if (!scroll || !track) return;
  const counter = document.getElementById('gcount');
  const bar = document.getElementById('gbar');
  const plates = [...track.querySelectorAll('.g-plate')];
  const wide = matchMedia('(min-width: 821px)');
  const pad = (n) => String(n).padStart(2, '0');
  let maxX = 0;

  function measure() {
    if (!wide.matches) { scroll.style.height = ''; track.style.transform = ''; return; }
    maxX = Math.max(0, track.scrollWidth - window.innerWidth);
    scroll.style.height = maxX + window.innerHeight + 'px';   // 가로 길이만큼 세로 스크롤 공간
    update();
  }

  function update() {
    if (!wide.matches) return;
    const p = maxX ? Math.min(1, Math.max(0, -scroll.getBoundingClientRect().top / maxX)) : 0;
    track.style.transform = `translate3d(${-p * maxX}px, 0, 0)`;
    if (bar) bar.style.transform = `scaleX(${p})`;
    if (counter) {
      const mid = window.innerWidth / 2;
      let idx = 0;
      plates.forEach((pl, i) => { if (pl.getBoundingClientRect().left < mid) idx = i; });
      counter.textContent = `${pad(idx + 1)} / ${pad(plates.length)}`;
    }
  }

  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', measure);
  window.addEventListener('load', measure);
  wide.addEventListener('change', measure);
  measure();

  // 사진이 들어오면 천천히 나타남
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } });
  }, { threshold: 0.3 });
  plates.forEach((p) => io.observe(p));

  // ← → 키로 한 점씩
  window.addEventListener('keydown', (e) => {
    if (!wide.matches || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    e.preventDefault();
    const w = plates[0].getBoundingClientRect().width;
    window.scrollBy({ top: (e.key === 'ArrowRight' ? 1 : -1) * w, behavior: 'smooth' });
  });
})();

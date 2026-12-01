/* =========================================================
   모든 페이지 공용 스크립트
   - 밝게/어둡게 전환 (기본은 다크, 고른 테마는 기억)
   - BibTeX 복사 버튼  (data-bib="..." 가 붙은 버튼)
   - 논문 필터         (data-filter / data-type)
   - 인쇄 버튼         (data-print)
   ========================================================= */
(() => {
  const root = document.documentElement;

  /* ---- 테마 ---- */
  const btn = document.getElementById('theme');
  const label = document.getElementById('theme-label');
  const isDark = () => root.dataset.theme !== 'light';
  const sync = () => { if (label) label.textContent = isDark() ? 'Dark' : 'Light'; };
  if (btn) {
    btn.addEventListener('click', () => {
      const next = isDark() ? 'light' : 'dark';
      root.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch (e) {}
      sync();
      document.dispatchEvent(new CustomEvent('themechange'));   // 표지 그림이 색을 다시 읽음
    });
  }
  sync();

  /* ---- BibTeX 복사 ---- */
  document.querySelectorAll('[data-bib]').forEach((b) => {
    b.addEventListener('click', async () => {
      const text = b.dataset.bib;
      try {
        await navigator.clipboard.writeText(text);
        const old = b.textContent;
        b.textContent = 'Copied';
        setTimeout(() => { b.textContent = old; }, 1400);
      } catch (e) {
        window.prompt('Copy BibTeX', text);
      }
    });
  });

  /* ---- 논문 필터 ---- */
  const filters = document.querySelectorAll('[data-filter]');
  filters.forEach((f) => {
    f.addEventListener('click', () => {
      const v = f.dataset.filter;
      filters.forEach((x) => x.setAttribute('aria-pressed', String(x === f)));
      document.querySelectorAll('[data-type]').forEach((r) => {
        r.hidden = !(v === 'all' || r.dataset.type === v);
      });
    });
  });

  /* ---- 커서 불빛 (data-glow 가 붙은 요소) ---- */
  document.querySelectorAll('[data-glow]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  /* ---- 인쇄 ---- */
  document.querySelectorAll('[data-print]').forEach((b) => b.addEventListener('click', () => window.print()));
})();

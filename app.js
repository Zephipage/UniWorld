/* UniWorld paper video */
(() => {
  'use strict';
  const video = document.getElementById('paper-demo-video');
  const chapters = [...document.querySelectorAll('.paper-chapters button[data-start]')];
  if (!video || !chapters.length) return;

  const starts = chapters.map(button => Number(button.dataset.start));
  let active = chapters[0];
  function syncChapter() {
    const time = video.currentTime;
    const next = chapters[starts.findLastIndex(start => start <= time)];
    if (!next || next === active) return;
    active.removeAttribute('aria-current');
    next.setAttribute('aria-current', 'true');
    active = next;
  }

  chapters.forEach((button, index) => {
    button.addEventListener('click', () => {
      video.currentTime = starts[index];
      syncChapter();
      video.play().catch(syncChapter);
    });
  });
  video.addEventListener('loadedmetadata', syncChapter);
  video.addEventListener('seeking', syncChapter);
  video.addEventListener('timeupdate', syncChapter);
})();

/* UniWorld theme and synchronized Generated RGB / Depth comparison gallery */
(() => {
  'use strict';
  const payload = window.UNIWORLD_DEMOS;
  if (!payload || !Array.isArray(payload.items)) return;

  const allItems = payload.items;
  const byId = new Map(allItems.map(it => [it.id, it]));
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const CAT_LABELS = {
    driving: 'Driving',
    human: 'Human',
    simulation: 'Simulation',
    synthetic: 'Synthetic',
  };

  let activeCard = null;
  const icon = (name) => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const fmtClock = (sec) => {
    const s = Math.max(0, Math.round(Number(sec) || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${String(r).padStart(2, '0')}`;
  };

  // --- Sticky Header Theme & Mobile Nav ---
  const header = $('#site-header');
  const menuToggle = $('#menu-toggle');
  const navigation = $('#navigation');
  const navLinks = $$('a', navigation);

  function closeMenu() {
    navigation.classList.remove('is-open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Open navigation');
  }
  menuToggle?.addEventListener('click', () => {
    const open = menuToggle.getAttribute('aria-expanded') !== 'true';
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    navigation.classList.toggle('is-open', open);
  });
  navLinks.forEach(a => a.addEventListener('click', closeMenu));
  document.addEventListener('click', e => { if (header && !header.contains(e.target)) closeMenu(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

  const sectionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      navLinks.forEach(link => {
        const active = link.hash === '#' + entry.target.id;
        link.classList.toggle('active', active);
        if (active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-20% 0px -65% 0px', threshold: 0 });
  navLinks.forEach(link => { const sec = $(link.hash); if (sec) sectionObserver.observe(sec); });

  let ticking = false;
  function updateHeaderTheme() {
    const hero = $('.hero');
    header?.classList.toggle('is-dark', hero ? window.scrollY < hero.offsetHeight - 70 : false);
    ticking = false;
  }
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(updateHeaderTheme); }
  }, { passive: true });
  updateHeaderTheme();

  // --- Hero Mosaic (always playing continuously, built strictly from the new demos) ---
  const heroIds = (payload.heroIds || []).filter(id => byId.has(id));
  const heroVideoIds = new Set(payload.heroVideoIds || []);
  const mosaic = $('#hero-mosaic');
  if (mosaic && heroIds.length >= 4) {
    const rows = [
      [heroIds[0], heroIds[1], heroIds[2], heroIds[3], heroIds[4 % heroIds.length]],
      [heroIds[2], heroIds[5 % heroIds.length], heroIds[6 % heroIds.length], heroIds[0], heroIds[7 % heroIds.length]],
      [heroIds[4 % heroIds.length], heroIds[7 % heroIds.length], heroIds[1], heroIds[6 % heroIds.length], heroIds[3]],
    ];
    rows.forEach((rowIds) => {
      const row = el('div', 'mosaic-row');
      [...rowIds, ...rowIds].forEach((id) => {
        const it = byId.get(id);
        const tile = el('div', 'mosaic-tile');
        const img = new Image();
        img.src = it.poster;
        img.alt = '';
        img.decoding = 'async';
        tile.append(img);
        if (heroVideoIds.has(id) && it.heroSrc) {
          const video = el('video');
          video.muted = true;
          video.loop = true;
          video.autoplay = true;
          video.playsInline = true;
          video.preload = 'auto';
          video.src = it.heroSrc;
          video.setAttribute('tabindex', '-1');
          video.addEventListener('playing', () => video.classList.add('is-playing'));
          tile.append(video);
        }
        row.append(tile);
      });
      mosaic.append(row);
    });
  }

  function keepHeroPlaying() {
    if (document.hidden) return;
    $$('video', mosaic).forEach(video => {
      if (video.paused) video.play().catch(() => {});
    });
  }
  keepHeroPlaying();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      activeCard?.release();
    } else {
      keepHeroPlaying();
    }
  });

  // Auto-release offscreen playing card to keep memory minimal across 200 demos
  const cardVisibility = 'IntersectionObserver' in window
    ? new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting && activeCard?.stage === entry.target) {
            activeCard.release();
          }
        }
      }, { threshold: 0.02 })
    : null;

  // --- Inline Scene Card: Video Timeline Scrubber + On-Stage Depth <-> Generated RGB Drag ---
  class SceneCard {
    constructor(item) {
      this.item = item;
      this.playing = false;
      this.scrubbing = false;
      this.genVideo = null;
      this.depthVideo = null;
      this.rafId = null;
      this.duration = Math.max(0.1, Number(item.duration) || 1);

      this.root = el('article', 'scene-card');
      this.root.dataset.fullGenerated = '';

      const catName = CAT_LABELS[item.category] || item.category;
      const title = `${catName} #${String(item.index).padStart(2, '0')}`;

      // Header row: category & index only
      const heading = el('div', 'scene-heading');
      const h3 = el('h3', '', title);
      heading.append(h3);

      // Stage: bottom layer = Conditioning Depth (poster + synced video), top clipped layer = Generated RGB (poster + synced video)
      this.stage = el('div', 'scene-stage');

      this.depthLayer = el('div', 'card-depth-layer');
      const depthPoster = new Image();
      depthPoster.className = 'card-poster';
      depthPoster.src = item.depthPoster || item.poster;
      depthPoster.alt = `Conditioning depth for ${title}`;
      depthPoster.loading = 'lazy';
      depthPoster.decoding = 'async';
      this.depthLayer.append(depthPoster);

      this.genLayer = el('div', 'card-gen-layer');
      const rgbPoster = new Image();
      rgbPoster.className = 'card-poster';
      rgbPoster.src = item.poster;
      rgbPoster.alt = `Generated video preview for ${title}`;
      rgbPoster.loading = 'lazy';
      rgbPoster.decoding = 'async';
      this.genLayer.append(rgbPoster);

      const divider = el('div', 'compare-divider');
      const labels = el('div', 'stage-labels');
      labels.append(el('span', 'lbl-depth', 'Depth'), el('span', 'lbl-gen', 'Generated RGB'));

      this.launch = el('button', 'scene-launch');
      this.launch.type = 'button';
      this.launch.setAttribute('aria-label', `Play ${title}`);
      this.glyph = el('span', 'play-glyph', '▶');
      this.glyph.setAttribute('aria-hidden', 'true');
      this.launch.append(this.glyph);

      // Click toggles play/pause; horizontal drag sweeps the Depth <-> Generated divider directly!
      let dragStartX = 0;
      let dragging = false;
      let moved = false;
      const updateFromClientX = (clientX) => {
        const rect = this.stage.getBoundingClientRect();
        if (!rect.width) return;
        const pct = ((clientX - rect.left) / rect.width) * 100;
        this.setSplit(pct);
      };
      this.launch.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        dragging = true;
        moved = false;
        dragStartX = e.clientX;
        this.launch.setPointerCapture(e.pointerId);
      });
      this.launch.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        if (!moved && Math.abs(e.clientX - dragStartX) > 5) moved = true;
        if (moved) updateFromClientX(e.clientX);
      });
      const finishDrag = (e) => {
        if (!dragging) return;
        dragging = false;
        if (this.launch.hasPointerCapture(e.pointerId)) {
          this.launch.releasePointerCapture(e.pointerId);
        }
      };
      this.launch.addEventListener('pointerup', finishDrag);
      this.launch.addEventListener('pointercancel', finishDrag);
      this.launch.addEventListener('click', () => {
        if (moved) { moved = false; return; }
        this.toggle();
      });

      this.stage.append(this.depthLayer, this.genLayer, divider, labels, this.launch);

      // Bottom control bar: Play/Pause + current time + Duration timeline scrubber + total duration
      const controls = el('div', 'scene-controls');
      this.playBtn = el('button', 'ctrl-play', '▶');
      this.playBtn.type = 'button';
      this.playBtn.setAttribute('aria-label', `Play ${title}`);
      this.playBtn.addEventListener('click', () => this.toggle());

      this.curTimeEl = el('span', 'ctrl-time', '0:00');
      this.durTimeEl = el('span', 'ctrl-time', fmtClock(this.duration));

      this.range = el('input');
      this.range.type = 'range';
      this.range.min = '0';
      this.range.max = String(this.duration);
      this.range.step = '0.04';
      this.range.value = '0';
      this.range.setAttribute('aria-label', `Seek ${title}`);

      const startScrub = () => { this.scrubbing = true; };
      const endScrub = () => {
        if (!this.scrubbing) return;
        this.scrubbing = false;
        this.seekTo(Number(this.range.value));
      };
      this.range.addEventListener('pointerdown', startScrub);
      this.range.addEventListener('pointerup', endScrub);
      this.range.addEventListener('pointercancel', endScrub);
      this.range.addEventListener('change', endScrub);
      this.range.addEventListener('input', () => {
        this.seekTo(Number(this.range.value));
      });

      controls.append(this.playBtn, this.curTimeEl, this.range, this.durTimeEl);

      this.root.append(heading, this.stage, controls);
      this.setSplit(0);
    }

    setSplit(value) {
      const depthPct = Math.max(0, Math.min(100, Number(value)));
      this.root.style.setProperty('--split', `${depthPct}%`);
      this.root.toggleAttribute('data-full-generated', depthPct <= 0.2);
      this.root.toggleAttribute('data-full-depth', depthPct >= 99.8);
    }

    ensureVideos() {
      if (activeCard && activeCard !== this) activeCard.release();
      activeCard = this;
      if (this.genVideo) return;

      const gv = el('video', 'card-video');
      gv.muted = true;
      gv.loop = true;
      gv.playsInline = true;
      gv.preload = 'auto';
      gv.src = this.item.src;
      gv.addEventListener('loadedmetadata', () => {
        if (Number.isFinite(gv.duration) && gv.duration > 0) {
          this.duration = gv.duration;
          this.range.max = String(gv.duration);
          this.durTimeEl.textContent = fmtClock(gv.duration);
        }
      });
      const showGv = () => gv.classList.add('is-playing');
      gv.addEventListener('loadeddata', showGv);
      gv.addEventListener('playing', showGv);
      this.genLayer.append(gv);
      this.genVideo = gv;

      if (this.item.depth) {
        const dv = el('video', 'card-video');
        dv.muted = true;
        dv.loop = true;
        dv.playsInline = true;
        dv.preload = 'auto';
        dv.src = this.item.depth;
        const showDv = () => dv.classList.add('is-playing');
        dv.addEventListener('loadeddata', showDv);
        dv.addEventListener('playing', showDv);
        this.depthLayer.append(dv);
        this.depthVideo = dv;
      }
      cardVisibility?.observe(this.stage);
    }

    seekTo(seconds) {
      this.ensureVideos();
      const target = Math.max(0, Math.min(seconds, this.duration));
      this.curTimeEl.textContent = fmtClock(target);
      if (!this.scrubbing) this.range.value = String(target);
      for (const v of [this.genVideo, this.depthVideo]) {
        if (!v) continue;
        const apply = () => {
          const cap = Number.isFinite(v.duration) && v.duration > 0 ? Math.max(0, v.duration - 0.02) : target;
          v.currentTime = Math.min(target, cap);
        };
        if (v.readyState >= 1) apply();
        else v.addEventListener('loadedmetadata', apply, { once: true });
      }
    }

    syncLoop() {
      if (!this.playing || !this.genVideo) return;
      const t = this.genVideo.currentTime || 0;
      if (!this.scrubbing) {
        this.range.value = String(Math.min(t, this.duration));
        this.curTimeEl.textContent = fmtClock(t);
      }
      if (this.depthVideo && this.depthVideo.readyState >= 2 && !this.depthVideo.seeking) {
        if (Math.abs(this.depthVideo.currentTime - t) > 0.06) {
          this.depthVideo.currentTime = t;
        }
      }
      this.rafId = requestAnimationFrame(() => this.syncLoop());
    }

    async toggle() {
      if (this.playing) {
        this.pause();
        return;
      }
      this.ensureVideos();

      this.playing = true;
      this.root.setAttribute('data-playing', '');
      this.glyph.textContent = '❚❚';
      this.playBtn.textContent = '❚❚';
      this.launch.setAttribute('aria-label', `Pause ${this.item.id}`);
      this.playBtn.setAttribute('aria-label', `Pause ${this.item.id}`);

      try {
        const tasks = [this.genVideo.play()];
        if (this.depthVideo) {
          if (this.genVideo.readyState >= 1) this.depthVideo.currentTime = this.genVideo.currentTime;
          tasks.push(this.depthVideo.play());
        }
        await Promise.allSettled(tasks);
        if (this.playing) this.syncLoop();
      } catch {
        this.pause();
      }
    }

    pause() {
      this.playing = false;
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.genVideo?.pause();
      this.depthVideo?.pause();
      this.root.removeAttribute('data-playing');
      this.glyph.textContent = '▶';
      this.playBtn.textContent = '▶';
      this.launch.setAttribute('aria-label', `Play ${this.item.id}`);
      this.playBtn.setAttribute('aria-label', `Play ${this.item.id}`);
    }

    release() {
      this.pause();
      this.scrubbing = false;
      if (this.genVideo || this.depthVideo) {
        cardVisibility?.unobserve(this.stage);
      }
      for (const v of [this.genVideo, this.depthVideo]) {
        if (!v) continue;
        v.removeAttribute('src');
        v.load();
        v.remove();
      }
      this.genVideo = null;
      this.depthVideo = null;
      this.range.value = '0';
      this.curTimeEl.textContent = '0:00';
      if (activeCard === this) activeCard = null;
    }
  }

  // --- Paginated Collection Controller (12 cards/page = 4 rows x 3 cols) ---
  function mountCollection(sectionEl, entries, pageSize = 12) {
    const grid = sectionEl.querySelector('.video-grid');
    const nav = sectionEl.querySelector('.collection-pagination');
    const statusEl = sectionEl.querySelector('.collection-status');
    const toolbar = sectionEl.querySelector('.collection-toolbar');
    const searchInput = toolbar?.querySelector('.toolbar-search');
    const chips = toolbar ? [...toolbar.querySelectorAll('.filter-chip')] : [];

    const matchesDur = (it, durKey) => {
      if (durKey === 'all') return true;
      if (durKey === '6to10') return it.duration <= 10.0;
      if (durKey === '10to15') return it.duration > 10.0 && it.duration < 29.0;
      if (durKey === '30s') return it.duration >= 29.0 && it.duration < 40.0;
      if (durKey === '45to60') return it.duration >= 40.0 && it.duration <= 65.0;
      if (durKey === '90to120') return it.duration > 65.0;
      return true;
    };

    chips.forEach(chip => {
      const sp = chip.querySelector('span');
      if (!sp) return;
      if (chip.dataset.dur) {
        const count = entries.filter(x => matchesDur(x, chip.dataset.dur)).length;
        sp.textContent = String(count);
      } else if (chip.dataset.cat) {
        const cat = chip.dataset.cat;
        const count = cat === 'all' ? entries.length : entries.filter(x => x.category === cat).length;
        sp.textContent = String(count);
      }
    });

    const state = { cat: 'all', dur: 'all', search: '', page: 0 };
    let activeCards = [];

    function filtered() {
      const q = state.search.trim().toLowerCase();
      return entries.filter(it => {
        if (state.cat !== 'all' && it.category !== state.cat) return false;
        if (state.dur !== 'all' && !matchesDur(it, state.dur)) return false;
        if (q) {
          const hay = `${it.id} ${it.dataset} ${it.category}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    }

    function render(scrollTop = false) {
      if (activeCard && activeCards.includes(activeCard)) activeCard.release();
      activeCards.forEach(c => c.release());
      activeCards = [];

      const list = filtered();
      const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
      state.page = Math.max(0, Math.min(totalPages - 1, state.page));

      const start = state.page * pageSize;
      const slice = list.slice(start, start + pageSize);

      const frag = document.createDocumentFragment();
      activeCards = slice.map(it => new SceneCard(it));
      activeCards.forEach(c => frag.append(c.root));
      grid.replaceChildren(frag);
      grid.setAttribute('aria-busy', 'false');

      if (!list.length) {
        statusEl.textContent = 'No scenes match your filter.';
        statusEl.hidden = false;
        nav.hidden = true;
        return;
      }
      statusEl.hidden = true;

      if (totalPages <= 1) {
        nav.hidden = true;
      } else {
        const prev = el('button', 'pagination-arrow', '←');
        prev.type = 'button';
        prev.disabled = state.page === 0;
        prev.setAttribute('aria-label', 'Previous page');
        prev.addEventListener('click', () => { state.page--; render(true); });

        const pagesWrap = el('div', 'pagination-pages');
        for (let p = 0; p < totalPages; p++) {
          const btn = el('button', 'pagination-page', String(p + 1));
          btn.type = 'button';
          btn.setAttribute('aria-label', `Page ${p + 1}`);
          btn.setAttribute('aria-current', p === state.page ? 'page' : 'false');
          btn.addEventListener('click', () => { state.page = p; render(true); });
          pagesWrap.append(btn);
        }

        const next = el('button', 'pagination-arrow', '→');
        next.type = 'button';
        next.disabled = state.page === totalPages - 1;
        next.setAttribute('aria-label', 'Next page');
        next.addEventListener('click', () => { state.page++; render(true); });

        const status = el('span', 'pagination-status', `Page ${state.page + 1} of ${totalPages}`);
        status.setAttribute('aria-live', 'polite');

        nav.replaceChildren(prev, pagesWrap, next, status);
        nav.hidden = false;
      }

      if (scrollTop) {
        sectionEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }

    chips.forEach(chip => {
      chip.addEventListener('click', () => {
        if (chip.dataset.dur) state.dur = chip.dataset.dur;
        else if (chip.dataset.cat) state.cat = chip.dataset.cat;
        state.page = 0;
        chips.forEach(c => {
          const on = c === chip;
          c.classList.toggle('active', on);
          c.setAttribute('aria-pressed', String(on));
        });
        render(false);
      });
    });

    searchInput?.addEventListener('input', e => {
      state.search = e.target.value;
      state.page = 0;
      render(false);
    });

    render(false);
  }

  const gallerySection = document.querySelector('[data-collection="all"]');
  if (gallerySection) mountCollection(gallerySection, allItems, 12);
})();

/* Showcase chapters */
(() => {
  'use strict';
  const video = document.getElementById('paper-demo-video');
  const chapters = [...document.querySelectorAll('.paper-chapters button[data-start]')];
  if (!video || !chapters.length) return;

  const starts = chapters.map(button => Number(button.dataset.start));
  let active = chapters[0];
  function syncChapter() {
    const time = video.currentTime;
    const index = starts.findLastIndex(start => start <= time);
    const next = chapters[index];
    if (!next) return;
    if (next !== active) {
      active.removeAttribute('aria-current');
      active.style.removeProperty('--played');
      next.setAttribute('aria-current', 'true');
      active = next;
    }
    const end = starts[index + 1] ?? video.duration;
    const fraction = (time - starts[index]) / (end - starts[index]);
    active.style.setProperty('--played', Math.min(1, fraction || 0));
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

/* The abstract's decorative contours sample a rolling surface in perspective. */
(() => {
  const field = document.querySelector('.depth-field');
  if (!field) return;
  const hill = x => Math.exp(-x * x);
  const height = (x, z) => 126 + z * 138
    - 111 * hill((x - 336 + 64 * z) / 83) * hill((z - .28) / .38)
    - 74 * hill((x - 91 - 64 * z) / 94) * hill((z - .57) / .43)
    + 12 * Math.sin(x / 32 + z * 5) + 7 * Math.cos(x / 21 - z * 4);

  let drawing = '';
  for (let row = 0; row <= 36; row++) {
    let path = '';
    for (let x = 0; x <= 480; x += 4) {
      path += `${x},${height(x, row / 36).toFixed(1)} `;
    }
    const opacity = (.24 + .53 * Math.sin(row * Math.PI / 36)).toFixed(2);
    drawing += `<polyline points="${path}" opacity="${opacity}"/>`;
  }
  for (const [x, row] of [[84, 12], [204, 25], [312, 9], [400, 28]]) {
    const y = height(x, row / 36);
    drawing += `<path d="M${x} ${y}V282" stroke-dasharray="2 5" opacity=".45"/>
      <circle cx="${x}" cy="${y}" r="5" fill="#c7a45b" stroke="white" stroke-width="2"/>
      <path d="M${x - 4} 282h8m-4 -4v8" opacity=".6"/>`;
  }
  field.innerHTML = drawing;
})();

/* UniWorld theme and synchronized Generated RGB / Depth comparison gallery */
(() => {
  'use strict';
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const CAT_LABELS = {
    driving: 'Driving',
    human: 'Human',
    simulation: 'Simulation',
    synthetic: 'Synthetic',
  };
  const categoryOf = it => CAT_LABELS[it.category] || it.category;
  const indexOfScene = it => `#${String(it.index).padStart(2, '0')}`;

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

  // Header, drawer and reading position
  const header = $('#site-header');
  const hero = $('.hero');
  const menuToggle = $('#menu-toggle');
  const navigation = $('#navigation');
  const navLinks = $$('a', navigation);
  const sections = navLinks.map(link => $(link.hash));

  function setMenu(open) {
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    navigation.classList.toggle('is-open', open);
  }
  menuToggle.addEventListener('click', () => setMenu(!navigation.classList.contains('is-open')));
  document.addEventListener('click', event => {
    if (navigation.classList.contains('is-open') && !menuToggle.contains(event.target)) setMenu(false);
  });
  header.addEventListener('focusout', event => {
    if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && navigation.classList.contains('is-open')) {
      setMenu(false);
      menuToggle.focus();
    }
  });
  matchMedia('(max-width: 800px)').addEventListener('change', () => setMenu(false));

  // Observe a narrow band below the header. Pixel margins keep it in the
  // same place on portrait and landscape screens.
  let sectionObserver;
  function observeLocation() {
    sectionObserver?.disconnect();
    const y = Math.round(Math.max(header.offsetHeight + 10, innerHeight * .26));
    sectionObserver = new IntersectionObserver(() => {
      const current = sections.findLastIndex(section => section.getBoundingClientRect().top <= y + 1);
      navLinks.forEach((link, i) => {
        if (i === current) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }, { rootMargin: `-${y}px 0px ${y + 1 - innerHeight}px 0px` });
    sections.forEach(section => sectionObserver.observe(section));
  }
  if ('IntersectionObserver' in window) {
    observeLocation();
    window.addEventListener('resize', observeLocation);
  }

  let frame = 0;
  function updateHeader() {
    frame = 0;
    const scrollable = document.documentElement.scrollHeight - innerHeight;
    const progress = scrollable > 0 ? scrollY / scrollable : 0;
    header.style.setProperty('--progress', Math.max(0, Math.min(1, progress)));
    header.classList.toggle('is-dark', hero.getBoundingClientRect().bottom > header.offsetHeight + 1);
  }
  function scheduleHeaderUpdate() {
    if (!frame) frame = requestAnimationFrame(updateHeader);
  }
  window.addEventListener('scroll', scheduleHeaderUpdate, { passive: true });
  window.addEventListener('resize', scheduleHeaderUpdate);
  if ('ResizeObserver' in window) new ResizeObserver(scheduleHeaderUpdate).observe(document.body);
  updateHeader();

  const entrance = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
    entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return;
      entrance.unobserve(target);
      if (!reducedMotion.matches) target.classList.add('entering');
    });
  });
  if (entrance) {
    $$('.section-heading, .abstract-card, .paper-theater, .collection-toolbar').forEach(el => entrance.observe(el));
  }

  const payload = window.UNIWORLD_DEMOS;
  if (!payload || !Array.isArray(payload.items)) return;
  const allItems = payload.items;
  const byId = new Map(allItems.map(it => [it.id, it]));

  // Each row repeats once for a seamless half-width translation.
  const heroIds = (payload.heroIds || []).filter(id => byId.has(id));
  const heroVideoIds = new Set(payload.heroVideoIds || []);
  const mosaic = $('#hero-mosaic');
  if (mosaic && heroIds.length >= 8) {
    const still = (category, index) => allItems.find(it => it.category === category && it.index === index)?.id;
    const [street, bus, car, robot, arctic, ruins, lake, road] = heroIds;
    const city = still('driving', 38);
    const pagoda = still('human', 1);
    const mountain = still('synthetic', 14);
    const lanterns = still('human', 15);
    const rows = [
      [bus, still('synthetic', 16), mountain, arctic, city, car],
      [arctic, pagoda, robot, lake, lanterns, bus],
      [street, ruins, bus, car, mountain, pagoda],
      [lanterns, lake, road, city, still('driving', 33), street],
      [mountain, car, pagoda, arctic, bus, road],
    ];
    rows.forEach((rowIds) => {
      const row = el('div', 'mosaic-row');
      [...rowIds, ...rowIds].forEach((id) => {
        const it = byId.get(id);
        if (!it) return;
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

  // Only keep a pair of decoders for the active, visible card.
  const cardVisibility = 'IntersectionObserver' in window
    ? new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting && activeCard?.stage === entry.target) {
            activeCard.release();
          }
        }
      }, { threshold: 0.02 })
    : null;

  // Synchronized RGB and depth comparison
  class SceneCard {
    constructor(item) {
      this.item = item;
      this.scrubbing = false;
      this.genVideo = null;
      this.depthVideo = null;
      this.rafId = null;
      this.duration = Math.max(0.1, Number(item.duration) || 1);

      this.root = el('article', 'scene-card');
      this.title = `${categoryOf(item)} ${indexOfScene(item)}`;
      const heading = el('div', 'scene-heading');
      const h3 = el('h3', '', categoryOf(item));
      h3.append(' ', el('span', '', indexOfScene(item)));
      heading.append(h3);

      // Stage: bottom layer = Conditioning Depth (poster + synced video), top clipped layer = Generated RGB (poster + synced video)
      this.stage = el('div', 'scene-stage');

      this.depthLayer = el('div', 'card-depth-layer');
      const depthPoster = new Image();
      depthPoster.className = 'card-poster';
      depthPoster.src = item.depthPoster || item.poster;
      depthPoster.alt = `Conditioning depth for ${this.title}`;
      depthPoster.loading = 'lazy';
      depthPoster.decoding = 'async';
      this.depthLayer.append(depthPoster);

      this.genLayer = el('div', 'card-gen-layer');
      const rgbPoster = new Image();
      rgbPoster.className = 'card-poster';
      rgbPoster.src = item.poster;
      rgbPoster.alt = `Generated video preview for ${this.title}`;
      rgbPoster.loading = 'lazy';
      rgbPoster.decoding = 'async';
      this.genLayer.append(rgbPoster);

      const divider = el('div', 'compare-divider');
      divider.setAttribute('aria-hidden', 'true');
      const labels = el('div', 'stage-labels');
      labels.append(el('span', 'lbl-depth', 'Depth'), el('span', 'lbl-gen', 'Generated RGB'));

      this.launch = el('button', 'scene-launch');
      this.launch.type = 'button';
      this.launch.setAttribute('aria-description', 'Drag horizontally or use left and right arrows to compare depth and generated RGB.');
      this.launch.addEventListener('keydown', event => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        this.setSplit(this.split + (event.key === 'ArrowRight' ? 5 : -5));
      });

      // Keep taps distinct from horizontal drags and let vertical swipes scroll.
      let dragStartX = 0;
      let moved = false;
      this.launch.addEventListener('pointerdown', (e) => {
        if (!e.isPrimary || e.button !== 0) return;
        moved = false;
        dragStartX = e.clientX;
        this.launch.setPointerCapture(e.pointerId);
      });
      this.launch.addEventListener('pointermove', (e) => {
        if (!e.isPrimary || !this.launch.hasPointerCapture(e.pointerId)) return;
        if (!moved && Math.abs(e.clientX - dragStartX) <= 5) return;
        moved = true;
        this.root.toggleAttribute('data-dragging', true);
        const rect = this.stage.getBoundingClientRect();
        this.setSplit(100 * (e.clientX - rect.left) / rect.width);
      });
      this.launch.addEventListener('lostpointercapture', () => this.root.removeAttribute('data-dragging'));
      this.launch.addEventListener('click', event => {
        if (moved && event.detail) return;
        this.toggle();
      });

      this.stage.append(this.depthLayer, this.genLayer, divider, labels, this.launch);

      const controls = el('div', 'scene-controls');
      this.playBtn = el('button', 'ctrl-play');
      this.playBtn.type = 'button';
      this.setPlaying(false);
      this.playBtn.addEventListener('click', () => this.toggle());

      this.curTimeEl = el('span', 'ctrl-time', '0:00');
      this.durTimeEl = el('span', 'ctrl-time', fmtClock(this.duration));

      this.range = el('input');
      this.range.type = 'range';
      this.range.min = '0';
      this.range.max = String(this.duration);
      this.range.step = '0.04';
      this.range.value = '0';
      this.range.setAttribute('aria-label', `Seek ${this.title}`);

      const startScrub = () => {
        this.scrubbing = true;
        if (this.playing) {
          this.genVideo.pause();
          this.depthVideo?.pause();
        }
      };
      const endScrub = () => {
        if (!this.scrubbing) return;
        this.scrubbing = false;
        this.seekTo(Number(this.range.value));
        if (this.playing) this.playPair();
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
      this.setSplit(32);
    }

    setSplit(value) {
      this.split = Math.max(0, Math.min(100, value));
      const width = this.stage.clientWidth || 300;
      this.root.style.setProperty('--split', `${this.split}%`);
      this.root.toggleAttribute('data-full-generated', this.split === 0);
      this.root.toggleAttribute('data-full-depth', this.split === 100);
      this.root.toggleAttribute('data-hide-depth', width * this.split / 100 < 70);
      this.root.toggleAttribute('data-hide-gen', width * (100 - this.split) / 100 < 118);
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

    updateTimeline(seconds) {
      const clock = fmtClock(seconds);
      if (this.curTimeEl.textContent !== clock) this.curTimeEl.textContent = clock;
      if (!this.scrubbing) this.range.value = String(seconds);
      this.range.style.setProperty('--position', `${100 * seconds / this.duration}%`);
    }

    seekTo(seconds) {
      this.ensureVideos();
      const target = Math.max(0, Math.min(seconds, this.duration));
      this.updateTimeline(target);
      for (const v of [this.genVideo, this.depthVideo]) {
        if (!v) continue;
        // Assigning currentTime before metadata sets the initial playback position.
        const duration = Number.isFinite(v.duration) ? v.duration : this.duration;
        v.currentTime = Math.min(target, duration - .02);
      }
    }

    syncLoop() {
      if (!this.playing || this.scrubbing || !this.genVideo) return;
      const t = this.genVideo.currentTime || 0;
      this.updateTimeline(t);
      if (this.depthVideo && this.depthVideo.readyState >= 2 && !this.depthVideo.seeking) {
        if (Math.abs(this.depthVideo.currentTime - t) > 0.06) {
          this.depthVideo.currentTime = t;
        }
      }
      this.rafId = requestAnimationFrame(() => this.syncLoop());
    }

    setPlaying(playing) {
      this.playing = playing;
      this.root.toggleAttribute('data-playing', playing);
      const label = `${playing ? 'Pause' : 'Play'} ${this.title}`;
      this.playBtn.innerHTML = icon(playing ? 'pause' : 'play');
      this.launch.setAttribute('aria-label', label);
      this.playBtn.setAttribute('aria-label', label);
    }

    toggle() {
      if (this.playing) {
        this.pause();
        return;
      }
      this.ensureVideos();

      this.setPlaying(true);
      this.playPair();
    }

    async playPair() {
      const request = Promise.all([this.genVideo.play(), this.depthVideo?.play()]);
      this.playRequest = request;
      try {
        await request;
        if (request !== this.playRequest) return;
        cancelAnimationFrame(this.rafId);
        this.syncLoop();
      } catch {
        if (request === this.playRequest && !this.scrubbing) this.pause();
      }
    }

    pause() {
      this.playRequest = null;
      this.setPlaying(false);
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.genVideo?.pause();
      this.depthVideo?.pause();
      if (this.genVideo && this.depthVideo) this.depthVideo.currentTime = this.genVideo.currentTime;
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
      this.updateTimeline(0);
      if (activeCard === this) activeCard = null;
    }
  }

  // Duration, scene search and pagination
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

    const state = { dur: 'all', search: '', page: 0 };

    function filtered() {
      const q = state.search.trim().toLowerCase();
      return entries.filter(it => {
        if (!matchesDur(it, state.dur)) return false;
        if (q) {
          const hay = `${categoryOf(it)} ${indexOfScene(it)} ${it.id} ${it.dataset}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    }

    function render(scrollTop = false) {
      activeCard?.release();
      if (entrance) for (const card of grid.children) entrance.unobserve(card);

      const list = filtered();
      const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
      state.page = Math.max(0, Math.min(totalPages - 1, state.page));

      const start = state.page * pageSize;
      const slice = list.slice(start, start + pageSize);

      const cards = slice.map(it => new SceneCard(it).root);
      grid.replaceChildren(...cards);
      if (entrance) cards.forEach(card => entrance.observe(card));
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
        const prev = el('button', 'pagination-arrow');
        prev.innerHTML = icon('next');
        prev.type = 'button';
        prev.disabled = state.page === 0;
        prev.setAttribute('aria-label', 'Previous page');
        prev.addEventListener('click', () => { state.page--; render(true); });

        const pagesWrap = el('div', 'pagination-pages');
        // Keep both ends and a moving window around the selected page.
        const first = Math.max(1, Math.min(state.page - 1, totalPages - 4));
        const last = first + 2;
        for (let p = 0; p < totalPages; p++) {
          if (p !== 0 && p !== totalPages - 1 && (p < first || p > last)) {
            if (p === 1 || p === last + 1) {
              const dots = el('span', '', '…');
              dots.setAttribute('aria-hidden', 'true');
              pagesWrap.append(dots);
            }
            continue;
          }
          const btn = el('button', 'pagination-page', String(p + 1));
          btn.type = 'button';
          btn.setAttribute('aria-label', `Page ${p + 1}`);
          if (p === state.page) btn.setAttribute('aria-current', 'page');
          btn.addEventListener('click', () => { state.page = p; render(true); });
          pagesWrap.append(btn);
        }

        const next = el('button', 'pagination-arrow');
        next.innerHTML = icon('next');
        next.type = 'button';
        next.disabled = state.page === totalPages - 1;
        next.setAttribute('aria-label', 'Next page');
        next.addEventListener('click', () => { state.page++; render(true); });

        nav.replaceChildren(prev, pagesWrap, next);
        nav.hidden = false;
      }

      if (scrollTop) {
        sectionEl.scrollIntoView({ block: 'start' });
      }
    }

    chips.forEach(chip => {
      chip.addEventListener('click', () => {
        state.dur = chip.dataset.dur;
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

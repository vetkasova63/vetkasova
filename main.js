(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const canHover = matchMedia('(hover:hover)').matches;

  /* nav: mobile menu, dark over streetlight, active link */
  const nav = $('#nav'), burger = $('#burger');
  burger.addEventListener('click', () => {
    const open = nav.classList.toggle('is-open');
    burger.setAttribute('aria-expanded', open);
  });
  $$('#menu a').forEach(a => a.addEventListener('click', () => nav.classList.remove('is-open')));

  const sl = $('#streetlight');
  const sections = ['projects', 'about', 'events', 'contacts'].map(id => document.getElementById(id));
  const links = $$('#menu a');
  const onScroll = () => {
    const y = 90;
    const r = sl.getBoundingClientRect();
    nav.classList.toggle('is-dark', r.top < y && r.bottom > y);
    let cur = null;
    const mid = innerHeight * 0.35;
    // "projects" covers index through the last project section
    const projEnd = document.getElementById('about').getBoundingClientRect().top;
    sections.forEach(s => { if (s.getBoundingClientRect().top < mid) cur = s.id; });
    if (cur === 'projects' && projEnd < mid) cur = 'about';
    links.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + cur));
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* reveal on scroll */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }), { threshold: 0.15 });
  $$('.reveal').forEach(el => io.observe(el));

  /* skills bars */
  const skillIO = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    $$('li', e.target).forEach((li, i) => {
      setTimeout(() => li.querySelector('i').style.setProperty('--w', li.dataset.v * 20 + '%'), i * 120);
    });
    skillIO.unobserve(e.target);
  }), { threshold: 0.3 });
  skillIO.observe($('.skills'));

  /* streetlight: day / night */
  const setMode = mode => {
    sl.classList.toggle('is-night', mode === 'night');
    sl.classList.toggle('is-day', mode === 'day');
    $$('.toggle__btn', sl).forEach(b => {
      const on = b.dataset.mode === mode;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on);
    });
  };
  // frame takes the exact proportions of the photo being shown, so nothing is cut and nothing shows behind it
  const fitSl = () => $$('.looks--sl .look').forEach(l => {
    const [day, night] = $$('.look__img img', l);
    const alt = sl.classList.contains('is-night') !== (!canHover && l.classList.contains('is-peek'));
    const im = alt ? night : day;
    if (im.naturalWidth) $('.look__img', l).style.aspectRatio = im.naturalWidth + ' / ' + im.naturalHeight;
  });
  $$('.looks--sl img').forEach(im => im.complete ? fitSl() : im.addEventListener('load', fitSl));
  new MutationObserver(fitSl).observe(sl, { attributes: true, attributeFilter: ['class'] });
  $$('.looks--sl .look').forEach(l => new MutationObserver(fitSl).observe(l, { attributes: true, attributeFilter: ['class'] }));
  $$('.toggle__btn', sl).forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
  $$('.looks--sl .look').forEach(l => {
    if (canHover) {
      l.addEventListener('mouseenter', () => l.classList.add('is-peek'));
      l.addEventListener('mouseleave', () => l.classList.remove('is-peek'));
    } else {
      l.addEventListener('click', () => l.classList.toggle('is-peek'));
    }
  });

  /* front / back flip on touch */
  if (!canHover) $$('.flip').forEach(f => f.addEventListener('click', () => f.classList.toggle('is-flipped')));

  /* tabbed viewers */
  $$('[data-viewer]').forEach(v => {
    const tabs = $$('.viewer__tabs button', v);
    const img = $('.viewer__frame img', v);
    const count = $('.viewer__count b', v);
    let i = 0;
    const show = n => {
      i = (n + tabs.length) % tabs.length;
      tabs.forEach((t, k) => t.classList.toggle('is-active', k === i));
      count.textContent = String(i + 1).padStart(2, '0');
      const nm = $('.viewer__name', v); if (nm) nm.textContent = tabs[i].textContent;
      img.classList.add('is-fading');
      const src = tabs[i].dataset.src, alt = tabs[i].textContent;
      const pre = new Image();
      pre.onload = pre.onerror = () => { img.src = src; img.alt = alt; img.classList.remove('is-fading'); };
      pre.src = src;
    };
    tabs.forEach((t, k) => t.addEventListener('click', () => show(k)));
    $$('.arrow', v).forEach(a => a.addEventListener('click', () => show(i + +a.dataset.dir)));
    img.src = tabs[0].dataset.src; img.alt = tabs[0].textContent;
    tabs[0].classList.add('is-active'); { const nm = $('.viewer__name', v); if (nm) nm.textContent = tabs[0].textContent; }
    img.dataset.viewerSet = '1';
    img._viewer = { tabs, get i() { return i; } };
  });

  /* events rail arrows */
  const rail = $('#rail');
  const step = () => rail.clientWidth * 0.6;
  $('#evPrev').addEventListener('click', () => rail.scrollBy({ left: -step(), behavior: 'smooth' }));
  $('#evNext').addEventListener('click', () => rail.scrollBy({ left: step(), behavior: 'smooth' }));

  /* lightbox */
  const lb = $('#lb'), lbImg = $('.lb__img', lb), lbCap = $('.lb__cap', lb);
  let list = [], idx = 0;
  const render = () => { const it = list[idx]; lbImg.src = it.src; lbImg.alt = it.alt; lbCap.textContent = it.alt + (list.length > 1 ? `  ·  ${idx + 1} / ${list.length}` : ''); };
  const open = (items, k) => {
    list = items; idx = k; render();
    lb.hidden = false; document.body.style.overflow = 'hidden';
    $$('.lb__nav', lb).forEach(b => b.style.display = list.length > 1 ? '' : 'none');
  };
  const close = () => { lb.hidden = true; document.body.style.overflow = ''; };
  const go = d => { idx = (idx + d + list.length) % list.length; render(); };

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-zoom]');
    if (!el) return;
    if (el.closest('.viewer__frame') || el.closest('.viewer')) {
      const vimg = el.closest('.viewer').querySelector('.viewer__frame img');
      const { tabs, i } = vimg._viewer;
      return open(tabs.map(t => ({ src: t.dataset.src, alt: t.textContent })), i);
    }
    const g = el.dataset.group;
    const items = g ? $$(`[data-zoom][data-group="${g}"]`) : [el];
    open(items.map(x => ({ src: x.currentSrc || x.src, alt: x.alt })), items.indexOf(el));
  });
  $$('.viewer__frame').forEach(f => f.addEventListener('click', e => { if (e.target === f) $('img', f).click(); }));
  $('.lb__close', lb).addEventListener('click', close);
  $('.lb__prev', lb).addEventListener('click', () => go(-1));
  $('.lb__next', lb).addEventListener('click', () => go(1));
  lb.addEventListener('click', e => { if (e.target === lb) close(); });
  addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') go(-1);
    if (e.key === 'ArrowRight') go(1);
  });
  let tx = null;
  lb.addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', e => {
    if (tx === null) return;
    const dx = e.changedTouches[0].clientX - tx;
    if (Math.abs(dx) > 50 && list.length > 1) go(dx < 0 ? 1 : -1);
    tx = null;
  });

  /* copy e-mail */
  const toast = $('#toast');
  $$('[data-copy]').forEach(a => a.addEventListener('click', e => {
    if (!navigator.clipboard) return;
    e.preventDefault();
    navigator.clipboard.writeText(a.dataset.copy).then(() => {
      toast.classList.add('is-on');
      setTimeout(() => toast.classList.remove('is-on'), 1800);
    }, () => { location.href = a.href; });
  }));
})();

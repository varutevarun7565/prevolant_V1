(() => {
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = value => Math.max(0, Math.min(1, value));

  const root = document.documentElement;
  const mobileLayout = matchMedia('(max-width: 900px)');
  const nav = $('#nav'), burger = $('#burger'), menu = $('#mnav');
  const background = [...document.body.children].filter(element =>
    element !== menu && element !== nav && element.tagName !== 'SCRIPT');
  const menuOpen = () => burger.getAttribute('aria-expanded') === 'true';
  function setMenu(open, restoreFocus = true) {
    menu.classList.toggle('open', open);
    menu.inert = !open;
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    root.classList.toggle('menu-open', open);
    for (const element of background) element.inert = open;
    if (open) {
      menu.scrollTop = 0;
      requestAnimationFrame(() => {
        if (menuOpen()) menu.querySelector('a').focus({ preventScroll: true });
      });
    } else if (restoreFocus) burger.focus({ preventScroll: true });
  }
  burger.addEventListener('click', () => setMenu(!menuOpen()));

  // Scroll after the overlay unlocks. This keeps in-app browsers from ignoring
  // a fragment jump while the page is still locked or focusing the header again.
  let anchorFrame = 0;
  document.addEventListener('click', event => {
    if (!mobileLayout.matches || event.defaultPrevented || event.button !== 0 ||
      event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const link = event.target.closest('a[href^="#"]');
    if (!link) {
      if (menuOpen() && event.target.closest('#mnav a')) setMenu(false, false);
      return;
    }
    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;
    event.preventDefault();
    if (menuOpen()) setMenu(false, false);
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    cancelAnimationFrame(anchorFrame);
    anchorFrame = requestAnimationFrame(() => {
      const heading = target.querySelector('h1,h2,h3') || target;
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
      const top = window.scrollY + target.getBoundingClientRect().top;
      const offset = nav.getBoundingClientRect().bottom + 16;
      window.scrollTo(0, Math.max(0, top - offset));
    });
  });
  document.addEventListener('keydown', event => {
    if (!menuOpen()) return;
    if (event.key === 'Escape') {
      setMenu(false);
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = [...nav.querySelectorAll('.brand,.nav-cta,button'), ...menu.querySelectorAll('a,summary')]
      .filter(element => element.getClientRects().length);
    const first = focusable[0], last = focusable.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
  mobileLayout.addEventListener('change', event => {
    if (!event.matches && menuOpen()) {
      setMenu(false, false);
      nav.querySelector('.brand').focus({ preventScroll: true });
    }
  });
  addEventListener('popstate', () => {
    if (menuOpen()) setMenu(false, false);
  });
  root.classList.add('menu-ready');

  const whatsapp = $('.wa');
  if (whatsapp && 'IntersectionObserver' in window) {
    const contactVisibility = new IntersectionObserver(([entry]) => {
      whatsapp.classList.toggle('near-contact', entry.isIntersecting);
    }, { threshold: .05 });
    contactVisibility.observe($('#contact'));
  }

  const form = $('#fm'), status = $('#ok'), submit = $('#sb'), challenge = $('.cf-turnstile');
  let challengeLoading = false;
  function loadChallenge() {
    if (!challenge || challengeLoading) return;
    const script = document.createElement('script');
    challengeLoading = true;
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
    script.async = true;
    script.onerror = () => { challengeLoading = false; script.remove(); };
    document.head.append(script);
  }
  if (challenge && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        loadChallenge();
        observer.disconnect();
      }
    }, { rootMargin: '600px' });
    observer.observe(form);
  } else if (challenge) loadChallenge();
  form.addEventListener('focusin', loadChallenge);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    if (challenge && !new FormData(form).get('cf-turnstile-response')) {
      loadChallenge();
      status.className = 'ok err';
      status.textContent = 'Please complete the human check. If it will not load, call or email us.';
      return;
    }
    status.className = 'ok';
    status.textContent = 'Sending…';
    submit.disabled = true;
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
        credentials: 'same-origin',
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Something went wrong. Please try again or call us.');
      form.reset();
      status.textContent = 'Thank you! Your message has been received. We will get back to you soon.';
    } catch (error) {
      status.className = 'ok err';
      status.textContent = error instanceof TypeError ? 'Network error. Please try again or call us.' : error.message;
    } finally {
      submit.disabled = false;
      if (window.turnstile) window.turnstile.reset();
    }
  });

  const hero = $('#top'), about = $('#about'), marquee = $('.mq'), footer = $('#footer'), process = $('#ps');
  const heroWord = $('#g1'), rays = $('#rays'), dotsWrap = $('#dots'), steps = all('.st');
  heroWord.replaceChildren(...Array.from(heroWord.textContent, (letter, index) => {
    const span = document.createElement('span');
    span.className = 'l';
    span.style.setProperty('--i', index);
    span.textContent = letter;
    return span;
  }));
  function fitHeroWord() {
    heroWord.style.fontSize = '100px';
    const width = heroWord.getBoundingClientRect().width;
    if (width) heroWord.style.fontSize = Math.min(480, 100 * innerWidth * .94 / width) + 'px';
  }
  fitHeroWord();
  document.fonts?.ready.then(fitHeroWord);
  let resizeFrame;
  addEventListener('resize', () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(fitHeroWord);
  });

  for (let index = 0; index < 96; index++) {
    const angle = index * Math.PI * 2 / 96, length = index % 2 ? 150 : 178;
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    const x = Math.cos(angle), y = Math.sin(angle);
    for (const [key, value] of Object.entries({ x1: x * 118, y1: y * 118, x2: x * length, y2: y * length })) {
      line.setAttribute(key, value.toFixed(1));
    }
    line.setAttribute('stroke', '#0D0F12');
    line.setAttribute('stroke-width', '1.2');
    rays.append(line);
  }
  const dots = Array.from({ length: 16 }, () => {
    const element = document.createElement('i');
    element.className = 'dot';
    element.style.left = (Math.random() * 96 + 2) + '%';
    element.style.top = (Math.random() * 90 + 5) + '%';
    dotsWrap.append(element);
    return { element, depth: Math.round(Math.random() * 26 + 6) };
  });

  document.addEventListener('visibilitychange', () => {
    document.documentElement.classList.toggle('motion-paused', document.hidden);
  });
  const visible = new Set([hero]);
  let updateFrame = 0;
  const progressBar = $('#bar'), aboutWord = $('#g2'), marqueeWord = $('#mq');
  const footerWord = $('#g3'), processLine = $('#ln');
  const progress = rect => clamp((innerHeight - rect.top) / (innerHeight + rect.height));
  function scheduleUpdate() {
    if (!updateFrame) updateFrame = requestAnimationFrame(update);
  }
  function update() {
    updateFrame = 0;
    const y = scrollY, max = root.scrollHeight - innerHeight;
    progressBar.style.transform = 'scaleX(' + (max > 0 ? clamp(y / max) : 0) + ')';
    nav.classList.toggle('sc', y > 40);
    if (reducedMotion || mobileLayout.matches) return;

    const aboutProgress = visible.has(about) ? progress(about.getBoundingClientRect()) : null;
    const marqueeProgress = visible.has(marquee) ? progress(marquee.getBoundingClientRect()) : null;
    const footerProgress = visible.has(footer) ? progress(footer.getBoundingClientRect()) : null;
    const rect = visible.has(process) ? process.getBoundingClientRect() : null;
    const processProgress = rect ? clamp((innerHeight * .85 - rect.top) / (rect.height + innerHeight * .2)) : null;
    if (visible.has(hero)) heroWord.style.transform = `translate(calc(-50% + ${-y * .16}px),calc(-50% + ${y * .08}px))`;
    if (aboutProgress !== null) aboutWord.style.transform = `translateX(${30 - aboutProgress * 60}%)`;
    if (marqueeProgress !== null) marqueeWord.style.transform = `translateX(${8 - marqueeProgress * 52}%)`;
    if (footerProgress !== null) footerWord.style.transform = `translateX(${14 - footerProgress * 24}%)`;
    if (processProgress !== null) {
      processLine.style.transform = `scaleX(${processProgress})`;
      steps.forEach((step, index) => step.classList.toggle('on', processProgress > index / steps.length + .03));
    }
  }
  addEventListener('scroll', scheduleUpdate, { passive: true });
  addEventListener('resize', scheduleUpdate);
  scheduleUpdate();

  for (const heading of all('[data-split]')) {
    heading.replaceChildren(...heading.textContent.trim().split(/\s+/).flatMap((word, index) => {
      const span = document.createElement('span'), text = document.createElement('i');
      span.className = 'w';
      text.style.transitionDelay = (index * .07) + 's';
      text.textContent = word;
      span.append(text);
      return [span, document.createTextNode(' ')];
    }));
  }

  if ('IntersectionObserver' in window && !reducedMotion) {
    const reveals = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('on', 'in');
        reveals.unobserve(entry.target);
      }
    }, { threshold: .15, rootMargin: '0px 0px -6% 0px' });
    const updateMotionLayout = () => {
      root.classList.toggle('reveal', !mobileLayout.matches);
      if (mobileLayout.matches) {
        for (const element of [heroWord, aboutWord, marqueeWord, footerWord]) element.style.transform = '';
        processLine.style.transform = 'scaleX(1)';
        steps.forEach(step => step.classList.add('on'));
      }
      scheduleUpdate();
    };
    mobileLayout.addEventListener('change', updateMotionLayout);
    updateMotionLayout();
    all('.rv,[data-split]').forEach(element => reveals.observe(element));
    setTimeout(() => $('h1').classList.add('in'), 150);

    const viewport = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
        entry.target.classList.toggle('motion-paused', !entry.isIntersecting);
      }
      scheduleUpdate();
    }, { rootMargin: '120px' });
    [hero, about, marquee, footer, process].forEach(element => viewport.observe(element));
  } else {
    all('[data-split]').forEach(heading => heading.classList.add('in'));
    steps.forEach(step => step.classList.add('on'));
    processLine.style.transform = 'scaleX(1)';
  }

  if (!reducedMotion && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    function pointerFrame(element, draw) {
      let frame = 0, latest;
      element.addEventListener('pointermove', event => {
        latest = event;
        if (frame) return;
        frame = requestAnimationFrame(() => {
          frame = 0;
          if (!document.hidden && !mobileLayout.matches) draw(latest);
        });
      });
      element.addEventListener('pointerleave', () => {
        cancelAnimationFrame(frame);
        frame = 0;
      });
    }
    pointerFrame(hero, event => {
      const x = event.clientX / innerWidth - .5, y = event.clientY / innerHeight - .5;
      for (const dot of dots) dot.element.style.transform = `translate(${x * dot.depth * 2}px,${y * dot.depth * 2}px)`;
    });
    for (const card of all('[data-tilt]')) {
      pointerFrame(card, event => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - .5;
        const y = (event.clientY - rect.top) / rect.height - .5;
        card.style.transform = `perspective(900px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg) scale(1.02)`;
      });
      card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    }
    const zone = $('#gz'), badge = $('#bg');
    let frame = 0, x = 0, y = 0, targetX = 0, targetY = 0;
    function moveBadge() {
      frame = 0;
      if (document.hidden) return;
      x += (targetX - x) * .12;
      y += (targetY - y) * .12;
      badge.style.transform = `translate(${x}px,${y}px)`;
      if (Math.abs(targetX - x) + Math.abs(targetY - y) > .2) frame = requestAnimationFrame(moveBadge);
    }
    pointerFrame(zone, event => {
      const rect = zone.getBoundingClientRect();
      targetX = event.clientX - rect.left - 62;
      targetY = event.clientY - rect.top - 62;
      if (!badge.classList.contains('on')) {
        x = targetX;
        y = targetY;
        badge.classList.add('on');
      }
      if (!frame) frame = requestAnimationFrame(moveBadge);
    });
    zone.addEventListener('pointerleave', () => {
      cancelAnimationFrame(frame);
      frame = 0;
      badge.classList.remove('on');
    });
  }
})();

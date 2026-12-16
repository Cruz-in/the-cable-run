/* =========================================================
   The Cable Run: page behaviour
   1. Split section titles into words (so CSS can slide each word in)
   2. Scroll reveal: adds .is-visible as things scroll into view
   3. Header: docks once the hero is scrolled away
   4. Current section: highlights its link and colours the signal dot
   5. Pause motion switch
   Without JavaScript the page still works: everything shows, and the header sits at the top.
   ========================================================= */

const root = document.documentElement;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canObserve = 'IntersectionObserver' in window;

/* ---------- 1. Titles, one word at a time ---------- */
document.querySelectorAll('.title').forEach((title) => {
  const text = title.textContent.trim();
  title.setAttribute('aria-label', text);          // screen readers read the whole title, not word pieces
  title.textContent = '';
  text.split(/\s+/).forEach((word, i) => {
    const slot = document.createElement('span');
    const inner = document.createElement('span');
    slot.className = 'w';
    slot.style.setProperty('--i', i);
    slot.setAttribute('aria-hidden', 'true');
    inner.textContent = word;
    slot.append(inner);
    title.append(slot, ' ');
  });
  if (!title.closest('.reveal')) title.classList.add('reveal');
});

/* ---------- 2. Scroll reveal ---------- */
const targets = document.querySelectorAll('.reveal, .reveal-group');

if (reduceMotion || !canObserve) {
  targets.forEach((el) => el.classList.add('is-visible'));
} else {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target); // reveal once, then stop watching
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.1 });

  targets.forEach((el) => observer.observe(el));
}

/* ---------- 3. Header docks once the hero has scrolled away ---------- */
const hero = document.getElementById('hero');
if (canObserve) {
  new IntersectionObserver(([entry]) => {
    root.classList.toggle('docked', !entry.isIntersecting);
  }, { rootMargin: '-80px 0px 0px 0px' }).observe(hero);
} else {
  root.classList.add('docked');
}

/* ---------- 4. Current section ----------
   A section counts as "current" when it crosses the middle of the screen.
   Its header link gets aria-current, and the signal dot in the margin takes the colour
   of the cable running beside it (copper, coax, fiber...). */
const navLinks = [...document.querySelectorAll('#nav-list .nav-link')];
const linkFor = new Map(navLinks.map((link) => [link.hash.slice(1), link]));

if (canObserve) {
  const navObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((link) => link.removeAttribute('aria-current'));
      linkFor.get(entry.target.id)?.setAttribute('aria-current', 'true');

      const run = entry.target.querySelector(':scope > .run');
      const kind = run ? [...run.classList].find((c) => c.startsWith('run--')).slice(5) : '';
      root.dataset.medium = kind === 'start' ? '' : kind;
    });
  }, { rootMargin: '-50% 0px -50% 0px' }); // a thin line across the middle of the screen

  document.querySelectorAll('main > section[id]').forEach((section) => navObserver.observe(section));
}

/* ---------- 5. Pause motion (the switch at the bottom of the hero's icon rail) ---------- */
const motionToggle = document.getElementById('motion-toggle');
motionToggle?.addEventListener('click', () => {
  const paused = root.classList.toggle('paused');
  motionToggle.setAttribute('aria-pressed', String(paused));
});

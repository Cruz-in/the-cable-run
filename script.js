/* =========================================================
   The Cable Field Guide: page behaviour
   1. Split section titles into words (so CSS can slide each word in)
   2. Scroll reveal: adds .is-visible as things scroll into view
   3. Current section: highlights its link and colours the signal dot
   4. Pause motion switch
   5. "Wire it from memory": the T568 memory game
   6. The phone menu
   7. The quiz game: one question at a time, each answer sends a bit down the line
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

/* ---------- 3. Current section ----------
   A section counts as "current" when it crosses the middle of the screen.
   Its header link gets aria-current, and the signal dot in the margin takes the colour
   of the cable running beside it (copper, coax, fiber...). */
// The header pills and the phone menu both mark the current section
const navLinks = [...document.querySelectorAll('#nav-list .nav-link, #menu :is(.menu-link, .menu-sub)')];
const linksFor = (id) => navLinks.filter((link) => link.hash === `#${id}`);

if (canObserve) {
  const navObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((link) => link.removeAttribute('aria-current'));
      linksFor(entry.target.id).forEach((link) => link.setAttribute('aria-current', 'true'));

      const run = entry.target.querySelector(':scope > .run');
      const kind = run ? [...run.classList].find((c) => c.startsWith('run--')).slice(5) : '';
      root.dataset.medium = kind === 'start' ? '' : kind;
    });
  }, { rootMargin: '-50% 0px -50% 0px' }); // a thin line across the middle of the screen

  document.querySelectorAll('main > section[id]').forEach((section) => navObserver.observe(section));
}

/* ---------- 4. Pause motion (the round switch in the hero) ---------- */
const motionToggle = document.getElementById('motion-toggle');
motionToggle?.addEventListener('click', () => {
  const paused = root.classList.toggle('paused');
  motionToggle.setAttribute('aria-pressed', String(paused));
});

/* ---------- 5. Wire it from memory ----------
   Eight pins, each with a drop-down of the eight wire colours. Pick a standard, wire it,
   then check. While you play, the T568A/B diagrams above are covered (and inert, so a
   keyboard or screen reader can't peek either). */
const game = document.getElementById('wire-game');
if (game) {
  // Each wire: its name, its colour, and whether it is the white-striped one of its pair
  const WIRES = {
    wg: ['White/green', '#2f9e44', true], g: ['Green', '#2f9e44', false],
    wo: ['White/orange', '#e8742a', true], o: ['Orange', '#e8742a', false],
    bl: ['Blue', '#1c6dd0', false], wbl: ['White/blue', '#1c6dd0', true],
    wbr: ['White/brown', '#8b5a2b', true], br: ['Brown', '#8b5a2b', false],
  };
  // Pin 1 to pin 8 for each standard
  const ANSWER = {
    A: ['wg', 'g', 'wo', 'bl', 'wbl', 'o', 'wbr', 'br'],
    B: ['wo', 'o', 'wg', 'bl', 'wbl', 'g', 'wbr', 'br'],
  };
  const list = document.getElementById('game-pins');
  const result = document.getElementById('game-result');
  const diagrams = document.getElementById('wiring-pair');
  const standard = () => game.querySelector('input[name="game-std"]:checked').value;

  // Build the eight rows: pin number, a wire swatch, and the drop-down
  const options = Object.entries(WIRES).map(([key, [name]]) => `<option value="${key}">${name}</option>`).join('');
  for (let pin = 1; pin <= 8; pin++) {
    const row = document.createElement('li');
    row.className = 'game-pin';
    row.innerHTML = `<label for="game-pin-${pin}">Pin ${pin}</label><span class="wire" aria-hidden="true"></span>` +
      `<select id="game-pin-${pin}"><option value="">Choose a wire</option>${options}</select><span class="game-mark" aria-hidden="true"></span>`;
    list.append(row);
  }
  const selects = [...list.querySelectorAll('select')];

  // Show the chosen wire's colour beside the drop-down (striped for the white ones)
  const paint = (select) => {
    const wire = select.previousElementSibling;
    const [, colour, striped] = WIRES[select.value] || [];
    select.closest('li').style.setProperty('--wire', colour || 'transparent');   // on the row: the swatch and (on phones) the drop-down use it
    wire.classList.toggle('wire--striped', Boolean(striped));
  };
  const clearMarks = () => {
    selects.forEach((s) => { s.closest('li').classList.remove('right', 'wrong'); s.removeAttribute('aria-invalid'); });
    result.textContent = '';
  };
  const cover = (on) => {
    diagrams.classList.toggle('covered', on);
    diagrams.inert = on;
  };

  list.addEventListener('change', (event) => { paint(event.target); clearMarks(); cover(true); });
  game.querySelector('#game-std').addEventListener('change', clearMarks);

  document.getElementById('game-check').addEventListener('click', () => {
    const answer = ANSWER[standard()];
    const wrong = [];
    selects.forEach((s, i) => {
      const ok = s.value === answer[i];
      s.closest('li').classList.toggle('right', ok);
      s.closest('li').classList.toggle('wrong', !ok);
      if (ok) s.removeAttribute('aria-invalid'); else { s.setAttribute('aria-invalid', 'true'); wrong.push(i + 1); }
    });
    result.textContent = wrong.length
      ? `${8 - wrong.length} of 8 right. Check pin${wrong.length > 1 ? 's' : ''} ${wrong.join(', ')}.`
      : `All 8 right: that's T568${standard()}.`;
    if (!wrong.length) cover(false);
  });

  document.getElementById('game-reveal').addEventListener('click', () => {
    ANSWER[standard()].forEach((key, i) => { selects[i].value = key; paint(selects[i]); });
    clearMarks();
    result.textContent = `This is T568${standard()}. Start over and try it from memory.`;
    cover(false);
  });

  document.getElementById('game-reset').addEventListener('click', () => {
    selects.forEach((s) => { s.value = ''; paint(s); });
    clearMarks();
    cover(false);
  });

  game.hidden = false;
}

/* ---------- 6. The phone menu ----------
   A native <dialog> opened with showModal(): the browser keeps focus inside it, closes it with Esc,
   hides the page behind it from screen readers, and puts focus back on the Menu button afterwards. */
const menu = document.getElementById('menu');
const menuOpen = document.getElementById('menu-open');
if (menu && menuOpen && menu.showModal) {
  menuOpen.addEventListener('click', () => {
    menu.showModal();
    menuOpen.setAttribute('aria-expanded', 'true');
  });
  menu.addEventListener('close', () => menuOpen.setAttribute('aria-expanded', 'false'));
  document.getElementById('menu-close').addEventListener('click', () => menu.close());
  // Picking a section closes the menu, then scrolls there. (Done here, not by the link itself, because
  // closing the menu moves focus back to the Menu button, which would cancel the link's smooth scroll.)
  // Focus then moves to the section, so keyboard and screen reader users carry on from there.
  menu.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    const target = link && document.querySelector(link.hash);
    if (!target) return;
    event.preventDefault();
    menu.close();
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    // If something above grew on the way (a 3D picture loading), line the section up again once the scroll ends
    addEventListener('scrollend', () => target.scrollIntoView(), { once: true });
    history.pushState(null, '', link.hash);
  });
  // Turning a phone or widening the window past the phone layout closes it too
  matchMedia('(min-width: 760px)').addEventListener('change', (event) => { if (event.matches) menu.close(); });
}


/* ---------- 7. The quiz game ----------
   The questions and answers live in the #quiz-list cards (that list is the quiz without JavaScript).
   This adds four choices to each one, in the same order as the cards. */
const QUIZ = [
  { read: '#copper', choices: ['So the cable bends more easily', 'So both wires pick up the same noise, which then cancels out', 'To fit more wires inside the jacket', 'To slow the signal so the bits arrive in order'], answer: 1 },
  { read: '#cat-heading', choices: ['30 metres', '55 metres', '100 metres', '185 metres'], answer: 2 },
  { read: '#wiring', choices: ['The orange and green pairs swap places', 'The blue and brown pairs swap places', 'T568B is faster than T568A', 'T568A is for fiber, T568B is for copper'], answer: 0 },
  { read: '#fiber', choices: ['Its jacket is thicker than copper', 'It is always buried underground', 'It carries light, not electricity', 'It is wrapped in foil shielding'], answer: 2 },
  { read: '#speed', choices: ['Throughput, then bandwidth', 'Bandwidth, then throughput', 'Latency, then jitter', 'Goodput, then bandwidth'], answer: 1 },
  { read: '#wireless', choices: ['6 GHz reaches furthest, 2.4 GHz is fastest', '5 GHz is both', '2.4 GHz reaches furthest, 6 GHz is fastest', 'They all reach the same distance'], answer: 2 },
  { read: '#copper', choices: ['1000 Mbps, baseband, twisted pair', '1000 metres, basic, transmission', '1000 Mbps, broadband, thin coax', '1000 bits per second, over telephone'], answer: 0 },
  { read: '#fiber', choices: ['Multimode', 'Single-mode', 'Either works the same', 'Neither: use Cat 8'], answer: 1 },
];

const quizGame = document.getElementById('quiz-game');
const quizCards = [...document.querySelectorAll('#quiz-list .question')];
if (quizGame && quizCards.length === QUIZ.length) {
  const list = document.getElementById('quiz-list');
  const card = document.getElementById('quiz-card');
  const count = document.getElementById('quiz-count');
  const question = document.getElementById('quiz-q');
  const options = document.getElementById('quiz-options');
  const feedback = document.getElementById('quiz-feedback');
  const next = document.getElementById('quiz-next');
  const end = document.getElementById('quiz-end');
  const bitsRow = document.getElementById('quiz-bits');
  let current = 0;
  let bits = [];

  // One empty bit per question on the line
  const bitCells = QUIZ.map((_, i) => {
    const cell = document.createElement('li');
    cell.className = 'quiz-bit';
    cell.textContent = i + 1;              // shows the question number until it is answered
    bitsRow.append(cell);
    return cell;
  });

  const show = (i) => {
    current = i;
    const item = QUIZ[i];
    count.textContent = `Question ${i + 1} of ${QUIZ.length}`;
    question.textContent = quizCards[i].querySelector('summary').textContent;
    options.replaceChildren(...item.choices.map((text, c) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'quiz-option';
      button.dataset.letter = 'ABCD'[c];
      button.textContent = text;
      button.addEventListener('click', () => answer(c));
      return button;
    }));
    feedback.replaceChildren();
    next.hidden = true;
    bitCells.forEach((cell, c) => cell.classList.toggle('now', c === i));
  };

  const answer = (choice) => {
    const item = QUIZ[current];
    const right = choice === item.answer;
    bits[current] = right ? 1 : 0;
    [...options.children].forEach((button, c) => {
      button.disabled = true;
      if (c === item.answer) button.classList.add('right');
      else if (c === choice) button.classList.add('wrong');
    });
    // The bit lands on the line
    const cell = bitCells[current];
    cell.textContent = bits[current];
    cell.classList.add(right ? 'one' : 'zero');
    cell.setAttribute('aria-label', `Question ${current + 1}: ${right ? 'right' : 'wrong'}`);
    // Say why, using the explanation from the card, plus where to read more
    const why = document.createElement('p');
    why.innerHTML = `<strong>${right ? 'Right: a 1 goes down the line.' : 'Not quite: that one sends a 0.'}</strong> ` + quizCards[current].querySelector('p').innerHTML;
    const more = document.createElement('a');
    more.href = item.read;
    more.textContent = 'Read that section again';
    feedback.replaceChildren(why, more);
    next.textContent = current === QUIZ.length - 1 ? 'See my score' : 'Next question';
    next.hidden = false;
    next.focus();
  };

  const finish = () => {
    const score = bits.filter(Boolean).length;
    card.hidden = true;
    end.hidden = false;
    bitCells.forEach((cell) => cell.classList.remove('now'));
    document.getElementById('quiz-score').textContent = `You sent ${score} of ${QUIZ.length} bits`;
    document.getElementById('quiz-byte').textContent = bits.join('');
    document.getElementById('quiz-verdict').textContent =
      score === QUIZ.length ? 'A perfect signal: every bit arrived.' :
      score >= 6 ? 'A strong signal, with a few bits lost to noise.' :
      score >= 4 ? 'A noisy line. Re-read the sections you missed, then try again.' :
      'Lots of interference. Scroll back through the guide, then try again.';
    document.getElementById('quiz-score').focus();
  };

  const restart = () => {
    bits = [];
    bitCells.forEach((cell, i) => { cell.className = 'quiz-bit'; cell.textContent = i + 1; cell.removeAttribute('aria-label'); });
    end.hidden = true;
    card.hidden = false;
    show(0);
    question.focus();
  };

  next.addEventListener('click', () => {
    if (current === QUIZ.length - 1) { finish(); return; }
    show(current + 1);
    question.focus();                      // screen readers hear the new question
  });
  document.getElementById('quiz-again').addEventListener('click', restart);
  // "See all answers" opens the plain list of cards under the game
  document.getElementById('quiz-review').addEventListener('click', () => {
    list.hidden = false;
    quizCards.forEach((q) => { q.open = true; });
    quizCards[0].querySelector('summary').focus();
  });

  document.getElementById('quiz-lead').textContent = 'Each answer sends one bit down the line: a 1 if you are right, a 0 if not. Can you send a full byte of 1s?';
  list.hidden = true;
  quizGame.hidden = false;
  show(0);
}

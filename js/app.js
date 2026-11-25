/* Hush: main logic.

   The whole page runs on one number, AGITATION (a), from 0 (still) to 1 (frantic).
   - pointer / finger speed pushes it up
   - clicks, key presses and scrolling give it small jolts
   - it falls back down when you stop moving
   Every visual and sound reads that number. The "state" of the room is just a
   named range of it, plus how long you have been still.

   States (the 5 scenes):
     1 arrive    nothing has happened yet
     2 stir      gentle movement
     3 clutter   pop-ups start asking for you
     4 overload  everything shouts, the edges close in
     5 clarity   you stopped; the room goes quiet and reveals its message
*/
(function () {
  const Room = window.Room;
  const root = document.documentElement;
  const body = document.body;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const coarse = window.matchMedia('(pointer: coarse)').matches;

  const head = document.getElementById('headline');
  const sub = document.getElementById('subline');
  const copy = document.getElementById('copy');
  const label = document.getElementById('stateLabel');
  const live = document.getElementById('live');
  const soundBtn = document.getElementById('soundBtn');

  /* ---------- the words ---------- */
  const COPY = {
    arrive:   { n: 1, name: 'Arrive',   h: coarse ? 'Drag. Or don’t.' : 'Move. Or don’t.', s: 'This room listens to how you move.' },
    stir:     { n: 2, name: 'Stir',     h: 'You moved. The room noticed.', s: 'Small movements make small ripples.' },
    clutter:  { n: 3, name: 'Clutter',  h: 'Now it’s asking for you.', s: 'Every pop-up wants a piece of your attention.' },
    overload: { n: 4, name: 'Overload', h: 'Too much.', s: 'Everything is shouting. Nothing is clear.' },
    clarity:  { n: 5, name: 'Clarity',  h: 'Quiet again.', s: 'The room was only ever as loud as you were. Nothing here needs you. Move when you’re ready, or stay a little longer.' }
  };
  const STILL_FROM_START = { h: 'You stayed still.', s: 'That is the whole interaction. Nothing here needs you. Move when you’re ready, or stay a little longer.' };
  const TITLES = {
    arrive: 'Hush', stir: 'Hush', clutter: '(12) New messages', overload: '(99+) !!!', clarity: 'Hush · quiet'
  };

  /* ---------- tuning numbers (change these to change the feel) ---------- */
  const SPEED_FULL = 1800;      // pointer speed (px/s) that counts as full agitation
  const RISE = 1.6, FALL = 0.5;  // how fast agitation climbs and drains (per second)
  const CLICK_JOLT = 0.12, KEY_JOLT = 0.08, WHEEL_JOLT = 0.06;
  const STILL_TO_CLARITY = 5;   // seconds of stillness before the room goes quiet
  const STILL_FROM_ARRIVE = 9;  // seconds of stillness at the very start
  const WORD_DELAY = 0.35;      // seconds between revealed words in clarity
  const MIN_DWELL = 500;        // ms a state must last before changing again

  /* ---------- input tracking ---------- */
  let a = 0, speed = 0;
  let px = null, py = null, pt = 0;
  let lastMoveEvent = 0, lastInput = performance.now();
  let lensX = window.innerWidth / 2, lensY = window.innerHeight / 2;
  let targetX = lensX, targetY = lensY;

  function onPointerMove(e) {
    const now = performance.now();
    targetX = e.clientX; targetY = e.clientY;
    if (px === null) { px = e.clientX; py = e.clientY; pt = now; return; }
    const dist = Math.hypot(e.clientX - px, e.clientY - py);
    if (dist < 2) return;                       // ignore hand tremor
    const dt = Math.max(now - pt, 8) / 1000;
    const inst = Math.min(dist / dt, 6000);
    speed = speed * 0.5 + inst * 0.5;           // smooth the speed
    px = e.clientX; py = e.clientY; pt = now;
    lastMoveEvent = now;
    if (inst > 40) lastInput = now;
  }
  function jolt(amount) {
    a = Math.min(1, a + amount);
    lastInput = performance.now();
  }
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerdown', e => { px = e.clientX; py = e.clientY; pt = performance.now(); targetX = px; targetY = py; }, { passive: true });
  window.addEventListener('click', e => { if (!e.target.closest('#soundBtn')) jolt(CLICK_JOLT); });
  window.addEventListener('keydown', e => { if (!e.target.closest('#soundBtn') || e.key !== 'Enter') jolt(KEY_JOLT); });
  window.addEventListener('wheel', () => jolt(WHEEL_JOLT), { passive: true });

  /* ---------- changing the message ---------- */
  let copyToken = 0, lastLive = 0;
  let words = [], revealed = 0;

  function setCopy(key, fromStart) {
    const c = COPY[key];
    const h = key === 'clarity' && fromStart ? STILL_FROM_START.h : c.h;
    const s = key === 'clarity' && fromStart ? STILL_FROM_START.s : c.s;
    const tok = ++copyToken;
    head.classList.add('swap'); sub.classList.add('swap');
    setTimeout(() => {
      if (tok !== copyToken) return;            // a newer change replaced this one
      head.textContent = h;
      if (key === 'clarity') {
        sub.textContent = '';
        words = s.split(' ').map(w => {
          const span = document.createElement('span');
          span.className = 'w';
          span.textContent = w + ' ';
          sub.appendChild(span);
          return span;
        });
        revealed = 0;
        if (reduce.matches) { words.forEach(w => w.classList.add('on')); revealed = words.length; }
      } else {
        words = []; sub.textContent = s;
      }
      head.classList.remove('swap'); sub.classList.remove('swap');
    }, reduce.matches ? 0 : 180);

    const now = performance.now();
    if (now - lastLive > 2500) { live.textContent = h + ' ' + s; lastLive = now; }
  }

  /* ---------- state machine ---------- */
  let state = 'arrive', enteredAt = performance.now();

  function setState(next, fromStart) {
    state = next;
    enteredAt = performance.now();
    body.dataset.state = next;
    label.textContent = COPY[next].n + ' / 5 · ' + COPY[next].name;
    setCopy(next, fromStart);
    if (!document.hidden) document.title = TITLES[next];
    if (next === 'clarity') { Room.fragments.clear(); if (Room.audio) Room.audio.chime(); }
  }

  // Thresholds go up faster than they come down, so states do not flicker.
  function nextState(now, stillFor) {
    const sinceChange = now - enteredAt;
    if (state === 'arrive') {
      if (a >= 0.04) return 'stir';
      if (stillFor >= STILL_FROM_ARRIVE) return 'clarity';
      return state;
    }
    if (state === 'clarity') return a >= 0.06 ? 'stir' : state;
    if (stillFor >= STILL_TO_CLARITY && a < 0.12) return 'clarity';
    if (sinceChange < MIN_DWELL) return state;
    if (a >= 0.6) return 'overload';
    if (state === 'overload' && a >= 0.5) return 'overload';
    if (a >= 0.28) return 'clutter';
    if (state === 'clutter' && a >= 0.2) return 'clutter';
    if (state === 'overload') return 'clutter';
    return 'stir';
  }

  /* ---------- colour ---------- */
  const lerp = (x, y, t) => x + (y - x) * t;
  const ease = t => t * t * (3 - 2 * t);
  const clamp01 = v => Math.max(0, Math.min(1, v));

  function paint(a) {
    // hue travels 196 -> 366 (blue-green, through violet and pink, to hot red)
    const hue = 196 + 170 * a;
    const sat = lerp(26, 88, a);
    const lig = lerp(91, 44, a);
    root.style.setProperty('--a', a.toFixed(3));
    root.style.setProperty('--bg', 'hsl(' + hue.toFixed(0) + ' ' + sat.toFixed(0) + '% ' + lig.toFixed(0) + '%)');
    root.style.setProperty('--ink', a > 0.82 ? '#ffffff' : 'hsl(200 40% 14%)');
    const lens = lerp(Math.max(window.innerWidth, window.innerHeight) * 1.2, 150, Math.pow(a, 1.4));
    root.style.setProperty('--lens', lens.toFixed(0) + 'px');
    root.style.setProperty('--vig', (0.88 * ease(clamp01((a - 0.35) / 0.65))).toFixed(2));
    root.style.setProperty('--mx', lensX.toFixed(0) + 'px');
    root.style.setProperty('--my', lensY.toFixed(0) + 'px');
  }

  /* ---------- main loop ---------- */
  let last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;

    if (now - lastMoveEvent > 90) speed *= Math.exp(-dt / 0.12);   // no events = no speed
    const target = clamp01(speed / SPEED_FULL);
    a += (target - a) * (target > a ? RISE : FALL) * dt;
    if (a < 0.002) a = 0;

    lensX += (targetX - lensX) * Math.min(1, dt * 6);
    lensY += (targetY - lensY) * Math.min(1, dt * 6);

    const stillFor = (now - lastInput) / 1000;
    const next = nextState(now, stillFor);
    if (next !== state) setState(next, state === 'arrive' && next === 'clarity');

    // clarity: reveal one word at a time, only while the room stays quiet
    if (state === 'clarity' && revealed < words.length) {
      const want = Math.min(words.length, Math.floor((now - enteredAt) / 1000 / WORD_DELAY));
      while (revealed < want) words[revealed++].classList.add('on');
    }

    // overload: the message itself trembles
    if (!reduce.matches && a > 0.6) {
      const k = (a - 0.6) * 16;
      copy.style.transform = 'translate(' + ((Math.random() - 0.5) * k).toFixed(1) + 'px,' + ((Math.random() - 0.5) * k).toFixed(1) + 'px)';
    } else if (copy.style.transform) {
      copy.style.transform = '';
    }

    paint(a);
    Room.fragments.update(a, dt);
    Room.pulse.draw(a, dt, getComputedStyle(root).getPropertyValue('--ink').trim() || '#16262f');
    if (Room.audio) Room.audio.update(a);

    requestAnimationFrame(frame);
  }

  /* ---------- sound button ---------- */
  soundBtn.addEventListener('click', async () => {
    const on = await Room.audio.toggle();
    soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    soundBtn.textContent = on ? 'Sound: on' : 'Sound: off';
  });

  /* ---------- tab visibility: the page notices when you leave ---------- */
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      document.title = 'Come back.';
      if (Room.audio) Room.audio.suspend();
    } else {
      document.title = TITLES[state];
      lastInput = performance.now(); speed = 0; px = null;
      if (Room.audio) Room.audio.resume();
    }
  });

  window.addEventListener('resize', () => { targetX = lensX = window.innerWidth / 2; targetY = lensY = window.innerHeight / 2; });

  setCopy('arrive');
  paint(0);
  requestAnimationFrame(frame);
})();

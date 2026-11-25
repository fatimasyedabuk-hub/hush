/* Hush: visual effects.
   1. Fragments: notification-style pop-ups that appear faster the more agitated you are.
   2. Pulse: a line along the bottom that is straight when calm and jagged when not.
*/
(function () {
  const Room = (window.Room = window.Room || {});
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- fragments ---------- */
  const layer = document.getElementById('fragments');
  // [background, text colour]
  const PAIRS = [
    ['#ff2e63', '#ffffff'], ['#ffd23f', '#1a1a1a'], ['#08d9d6', '#10222a'],
    ['#7b2ff7', '#ffffff'], ['#ff7a00', '#1a1a1a'], ['#1fd655', '#0e2314'],
    ['#ffffff', '#d6001c']
  ];
  const SHORT = ['New', 'Reply?', 'Seen', 'Now', 'Ad', 'Hot', 'Live', 'Unread', 'Trending', 'Skip', 'Update', 'Sale', 'Missed'];
  const BADGE = ['1', '3', '7', '12', '24', '99+', '!'];
  const TOASTS = [
    ['Are you still there?', 'Tap to stay signed in.'],
    ['3 new messages', 'Someone replied to your reply.'],
    ['Update available', 'Restart now to keep up.'],
    ['You missed 12 things', 'Catch up in 30 seconds.'],
    ['Allow notifications?', 'We promise to be quiet.'],
    ['Last chance', 'Offer ends in 00:04.'],
    ['Trending near you', 'Everyone is looking at this.']
  ];
  const STRIPS = ['BREAKING * UNREAD * REPLY * NEW * NOW * ', 'DON’T MISS OUT * LIVE * TRENDING * ', 'ALERT * ALERT * ALERT * '];

  let live = 0, acc = 0;
  const cap = () => (reduce.matches ? 8 : window.innerWidth < 700 ? 18 : 38);
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];

  function removeFrag(el) {
    if (el.dataset.gone) return;
    el.dataset.gone = '1';
    el.classList.add('leaving');
    setTimeout(() => { el.remove(); live--; }, 320);
  }

  function spawn(a) {
    if (live >= cap()) return false;
    const el = document.createElement('div');
    const r = Math.random();
    const [bg, fg] = pick(PAIRS);
    let type = 'chip';
    if (r < 0.3) type = 'badge';
    else if (r < 0.6) type = 'chip';
    else if (r < 0.9) type = 'toast';
    else type = 'strip';
    el.className = 'frag ' + type;
    el.style.setProperty('--bg-f', bg);
    el.style.setProperty('--fg-f', fg);
    el.style.setProperty('--x', (6 + Math.random() * 88).toFixed(1) + '%');
    el.style.setProperty('--y', (8 + Math.random() * 78).toFixed(1) + '%');
    el.style.setProperty('--r', ((Math.random() - 0.5) * 14).toFixed(1) + 'deg');
    el.style.setProperty('--s', (0.8 + Math.random() * 0.5 + a * 0.5).toFixed(2));
    if (type === 'badge') el.textContent = pick(BADGE);
    else if (type === 'chip') el.textContent = pick(SHORT);
    else if (type === 'strip') el.textContent = pick(STRIPS).repeat(6);
    else {
      const t = pick(TOASTS);
      el.innerHTML = '<b></b><span></span>';
      el.firstChild.textContent = t[0];
      el.lastChild.textContent = t[1];
    }
    layer.appendChild(el);
    live++;
    setTimeout(() => removeFrag(el), 1500 + Math.random() * 1800);
    return true;
  }

  const Fragments = {
    // a: agitation 0..1, dt: seconds since last frame
    update(a, dt) {
      if (a < 0.14) {
        // calm again: let the clutter drain away, one piece per frame
        const el = layer.querySelector('.frag:not(.leaving)');
        if (el) removeFrag(el);
        acc = 0;
        return;
      }
      acc += Math.pow(a, 1.4) * 22 * dt;          // pop-ups per second
      while (acc >= 1) {
        acc -= 1;
        if (spawn(a) && Room.audio) Room.audio.tick(a);
      }
    },
    clear() { layer.querySelectorAll('.frag').forEach(removeFrag); acc = 0; }
  };

  /* ---------- pulse line ---------- */
  const cv = document.getElementById('pulse');
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, t = 0;

  function size() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', size);
  size();

  const Pulse = {
    draw(a, dt, color) {
      t += dt * (0.5 + a * 9);
      ctx.clearRect(0, 0, W, H);
      const calmMove = reduce.matches ? 0.25 : 1;
      const amp = (3 + a * a * H * 0.4) * calmMove;
      const jit = reduce.matches ? 0 : a * a * H * 0.22;
      const mid = H * 0.5;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 4) {
        let y = mid
          + Math.sin(x * 0.011 + t) * amp * 0.55
          + Math.sin(x * 0.043 - t * 1.7) * amp * 0.35;
        if (a > 0.25) y += (Math.random() - 0.5) * jit;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.lineWidth = 1.5 + a * 2;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
  };

  Room.fragments = Fragments;
  Room.pulse = Pulse;
})();

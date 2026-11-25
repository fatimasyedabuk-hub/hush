/* Hush: audio.
   Everything you hear is generated in the browser with the Web Audio API.
   There are no sound files. Sound is OFF until the visitor presses the button
   (browsers block audio until a user gesture anyway).

   Layers:
   - calm:    three soft sine tones, fade out as agitation rises
   - tension: three detuned sawtooth tones through a low-pass filter that opens up
   - noise:   filtered white noise that grows once agitation passes about 0.2
   - ticks:   a short click each time a pop-up appears
   - chime:   one soft bell when the room becomes quiet again
*/
(function () {
  const Room = (window.Room = window.Room || {});
  let ctx = null, n = null, on = false, lastTick = 0;

  function build() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();

    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    // calm layer
    const calm = ctx.createGain();
    calm.gain.value = 0.16;
    calm.connect(master);
    [[110, 0.55], [165, 0.32], [220.5, 0.18]].forEach(([f, w]) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f; g.gain.value = w;
      o.connect(g); g.connect(calm); o.start();
    });
    // very slow tremolo so the calm layer feels like it is breathing
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.12; lfoGain.gain.value = 0.035;
    lfo.connect(lfoGain); lfoGain.connect(calm.gain); lfo.start();

    // tension layer
    const tension = ctx.createGain();
    tension.gain.value = 0;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 260; lp.Q.value = 4;
    lp.connect(tension); tension.connect(master);
    [233, 247.5, 349].forEach(f => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.value = f; g.gain.value = 0.3;
      o.connect(g); g.connect(lp); o.start();
    });

    // noise layer
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 0.7;
    const noise = ctx.createGain();
    noise.gain.value = 0;
    src.connect(bp); bp.connect(noise); noise.connect(master); src.start();

    n = { master, calm, tension, lp, noise, bp };
    return true;
  }

  const smooth = (p, v, tc) => p.setTargetAtTime(v, ctx.currentTime, tc);

  Room.audio = {
    get on() { return on; },

    // called by the sound button. Returns true if sound is now on.
    async toggle() {
      if (!ctx && !build()) return false;
      if (ctx.state === 'suspended') await ctx.resume();
      on = !on;
      smooth(n.master.gain, on ? 0.9 : 0, 0.12);
      return on;
    },

    // called every frame with agitation a (0 to 1)
    update(a) {
      if (!on || !n) return;
      smooth(n.calm.gain, 0.16 * (1 - a), 0.3);
      smooth(n.tension.gain, 0.1 * a * a, 0.2);
      smooth(n.lp.frequency, 260 + a * 2600, 0.2);
      smooth(n.noise.gain, Math.max(0, a - 0.2) * 0.14, 0.2);
      smooth(n.bp.frequency, 1200 + a * 3200, 0.2);
    },

    // one click per pop-up, throttled
    tick(a) {
      if (!on || !ctx) return;
      const now = ctx.currentTime;
      if (now - lastTick < 0.045) return;
      lastTick = now;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'square';
      o.frequency.value = 700 + Math.random() * 1700;
      g.gain.setValueAtTime(0.03 + a * 0.05, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
      o.connect(g); g.connect(n.master);
      o.start(now); o.stop(now + 0.06);
    },

    // a soft bell when the room goes quiet
    chime() {
      if (!on || !ctx) return;
      const now = ctx.currentTime;
      [523.25, 783.99].forEach((f, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(i ? 0.07 : 0.13, now + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 3);
        o.connect(g); g.connect(n.master);
        o.start(now); o.stop(now + 3.1);
      });
    },

    // pause while the tab is hidden, resume when it comes back
    suspend() { if (ctx && ctx.state === 'running') ctx.suspend(); },
    resume() { if (ctx && on && ctx.state === 'suspended') ctx.resume(); }
  };
})();

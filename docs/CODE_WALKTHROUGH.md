# Code walkthrough cheat sheet (2 to 3 minutes)

Use this to prepare for the live code demo. Open `js/app.js` and talk through it in this order.

## 1. The big idea (15 seconds)
"The whole page runs on one number called agitation, from 0 to 1. Pointer speed raises it, stillness lowers it. Everything else just reads that number."

## 2. Input (`app.js`, `onPointerMove`)
- On every pointer move I measure the distance since the last event and divide by the time to get speed in pixels per second.
- Moves under 2 px are ignored so hand tremor doesn't count.
- Speed is smoothed so one jumpy event doesn't spike it. If no events arrive for 90 ms the speed decays to zero.
- Clicks, key presses and wheel scrolls add small "jolts" (`jolt()`).

## 3. Agitation (`frame`)
- `target = speed / SPEED_FULL`, clamped to 0..1.
- `a += (target - a) * rate * dt`: it moves toward the target. `RISE` is faster than `FALL`, so it jumps up quickly and drains slowly. Multiplying by `dt` (seconds since the last frame) makes it frame-rate independent.

## 4. State machine (`nextState`)
- Five states: arrive, stir, clutter, overload, clarity.
- Entering a state needs a higher value than staying in it (for example 0.28 to enter clutter, 0.2 to stay). This is called hysteresis and stops flickering between states.
- Clarity happens after 5 s of stillness (9 s if you never moved). Moving again takes you back to stir.
- `setState` changes `body[data-state]`, the label, the words, the tab title and clears the clutter. CSS reads the `data-state` attribute to change fonts.

## 5. Where the three dynamic behaviours are
1. **Colour and lens** (`paint`): agitation is turned into a background colour (hue, saturation, lightness) and a shrinking clear circle, written into CSS custom properties.
2. **Clutter** (`fx.js`, `Fragments.update`): the number of pop-ups per second grows with agitation.
3. **Sound** (`audio.js`, `update`): calm tones fade down, a filtered harsh layer and noise fade up. Uses `setTargetAtTime` so changes are smooth.
Also: the document title changes, and `visibilitychange` notices when you leave the tab.

## 6. The two reveal mechanisms
1. **Behaviour as navigation:** there are no buttons for the states. You move between them by how you move.
2. **Stillness reveal:** in clarity the message is split into word `<span>`s, and one more appears every 0.35 s while you stay still (`frame`, the `revealed` counter).
(A third: the tunnel-vision lens, `.lens` in CSS, follows the pointer with easing.)

## 7. Animations and transitions
Pop-up scale-in and fade-out (CSS keyframes and a `.leaving` class), breathing ring (`@keyframes breathe`), message cross-fade (`.swap`), word fade-in (`.w.on`), colour transitions, and the canvas pulse line drawn every frame in `fx.js`.

## 8. Things you can say if asked "why"
- Plain JavaScript and Web APIs, no frameworks, so every line is mine to explain.
- Custom properties (`--a`, `--bg`, `--lens`) are the bridge between JavaScript and CSS.
- `requestAnimationFrame` for the loop, so it pauses in hidden tabs.
- Audio is off until a click because browsers block autoplay.
- Thresholds are tuned by feel, which is why they are named constants at the top.

## 9. Likely questions
- *What would you change?* Use the device's motion sensor on phones; save a "calmest time" score.
- *What was hard?* Making states feel responsive but not twitchy (the hysteresis and smoothing).
- *Limits?* Pointer speed varies by device and mouse DPI; the thresholds are tuned for a typical laptop.

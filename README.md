# Hush

CCT360 Interactive Discovery, project 3: **The interface is the message**.

Hush is a room that listens to how you move. Move fast and it fills with notifications, the colours heat up and the edges close in. Stay still and it goes quiet and tells you what it was doing all along. The idea it communicates: **attention is something you give, and a room is only as loud as the person in it.** There are no menus, buttons or pages to navigate. The interface *is* the message.

- **Live site:** https://fatimasyedabuk-hub.github.io/hush/
- **Repository:** https://github.com/fatimasyedabuk-hub/hush

## How to experience it

1. Open the page and move your mouse (or drag a finger). Or don't.
2. Move quickly and watch the room change.
3. Stop. After about five seconds it goes quiet and the message appears, one word at a time.
4. Move again to start over. Press **Sound** (bottom right) for the audio; it is off by default.

## Requirements checklist

| Requirement | Where it is |
|---|---|
| **4 to 6 states** | 5 states: **Arrive, Stir, Clutter, Overload, Clarity** (shown bottom left as "n / 5") |
| **3+ dynamic behaviours** | Pointer speed drives an agitation value; the background colour, clutter and sound all follow it; the tab title changes; the page notices when you leave the tab |
| **2+ unconventional navigation or reveal mechanisms** | States are reached by *behaviour*, not clicks; the final message appears word by word only while you stay still; a "tunnel vision" lens closes in around the pointer as attention scatters |
| **2+ animations or transitions** | Pop-ups appear and disappear; a breathing ring; colour blends; the message cross-fades and trembles in overload; a pulse line goes from straight to jagged |
| **Responsive** | Works from 320 px wide; touch drags work like the mouse; 44 px sound button |

## How it works (short version)

Everything runs on one number, **agitation**, from 0 to 1.

- Pointer speed pushes it up; stillness lets it fall.
- Clicks, key presses and scrolling give small jolts.
- Colour, clutter, audio, the lens and the pulse line all read that number each frame.
- The state is a named range of agitation plus how long you have been still.

| Agitation / stillness | State |
|---|---|
| Nothing has happened yet | 1 Arrive |
| 0.04 to 0.28 | 2 Stir |
| 0.28 to 0.6 | 3 Clutter |
| 0.6 and above | 4 Overload |
| Still for 5 s (9 s from the start) | 5 Clarity |

Thresholds are design choices, tuned by feel. They are named constants at the top of `js/app.js`.

### Sound

Generated in the browser with the Web Audio API (no audio files). A calm tone fades out as agitation rises; a harsher filtered layer and noise fade in; each pop-up clicks; a soft bell marks the return to quiet.

### Accessibility

Text is real text, announced politely to screen readers when the state changes. Keyboard input also counts as activity. Sound is off by default and has a labelled toggle. `prefers-reduced-motion` removes shaking, glitching and the breathing ring and caps pop-ups at 8. The pop-ups are decorative and hidden from assistive technology.

## Run it locally

```
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` directly also works.

## Files

```
index.html          page structure
css/styles.css      look of every state, responsive rules
js/app.js           input tracking, agitation, state machine, colour, main loop
js/fx.js            pop-up clutter and the pulse line
js/audio.js         generated sound
docs/               code walkthrough notes and test report
CREDITS.md          sources and attribution
```

## Credits

All code, text, visuals and sound are original to this project. No external images, fonts or audio. See [CREDITS.md](CREDITS.md).

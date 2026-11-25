# Test report

Automated browser tests (Playwright, Chromium) plus screenshots. 27 checks, all passing.

| Area | Result |
|---|---|
| Starts in state 1 (Arrive) with the right headline | Pass |
| Gentle movement moves to Stir | Pass |
| Fast movement reaches Clutter and Overload | Pass |
| Pop-ups appear (30+ on screen at peak) and the background colour changes | Pass |
| State label and tab title update | Pass |
| About 7 s of stillness after frantic movement reaches Clarity; pop-ups clear | Pass |
| Clarity words appear gradually, then all are shown | Pass |
| Moving again leaves Clarity | Pass |
| Never moving for about 10 s reaches Clarity with the "You stayed still" message | Pass |
| Sound button toggles on and off (aria-pressed and label) | Pass |
| 390 px phone: no horizontal scroll, sound button 44 px or taller, "Drag" wording | Pass |
| Touch dragging raises the state | Pass |
| `prefers-reduced-motion`: pop-ups capped at 8 | Pass |
| Opens correctly from `file://` | Pass |
| No JavaScript errors in any run | Pass |

## Not tested here
- **Hearing the audio.** Checked only that the toggle works and nothing errors. Listen on the live site, with headphones if possible.
- **Real mouse and touch feel.** Tests use synthetic movement; speed thresholds should be tried by hand on a real laptop and phone.
- **Other browsers.** Tested in Chromium only; please open once in Safari or Firefox.

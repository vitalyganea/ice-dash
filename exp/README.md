# Graphics experiments (branch exp-grafica, 23 Dec 2026)

Nothing here ships. The project rules (no libraries, no image files beyond the logo) stand until the
owner changes them. Serve the worktree (`python3 -m http.server 8742`) and open:

| Page | What it shows |
|---|---|
| `exp/textures.html` | the real game with photographed textures (Poly Haven, CC0) laid over its own drawing: snow relief on the banks (tinted with each stretch's shadow colour), frost in the ice, stone grain on rocks, planks on ramps and crates, snow on the menu panels. No library: Canvas 2D patterns, made once. `?tex=0` turns it off; `?bank= ?ice= ?stone= ?wood=` strengths. |
| `exp/three.html` | Three.js r188: a 3D penguin of simple shapes, trees, stones, ramps, a sun with soft shadows, a sky reflected in the ice. `?view=top` (the game's view, no perspective), `tilt` (three quarters), `close` (a Market window); `?sprites=1` renders the penguin from above at 8 turns into one picture the 2D game could draw. |
| `exp/creatures.html` | every creature as the Market shows it, before and after `creature-tex.js`: fur (hairs flowing away from the head), feathers (scallops in rows), skin (fine mottle and a wet streak), scales (the dragon). Only on the coat: pixels near the creature's three coat tones (`S.body`), so eyes, beaks, trim and clothes stay as drawn. Drawn here, nothing downloaded. `?size= ?s= ?only=`. |
| `exp/pixi.html` | PixiJS 8.24: a hill drawn on the graphics card from the game's OWN pictures (Game.drawHint, Game.drawSkinPreview), with a shimmer through the ice, glowing fish and 300 snowflakes. `?mode=canvas` draws the same with Canvas 2D; `?n=` objects. |

The hooks in the game (they do nothing unless the experiment page sets them): `window.__expGround`
at the end of `drawChute` (js/game.js) and `window.__expTexSprite` in the rock and ramp pictures
(js/props.js).

## Measured

- Desktop Chrome (Intel UHD 730), 390x844: PixiJS kept 60 fps with 150, 1200, 3000 and 8000 things.
  Canvas 2D gave 6 fps with 150. That Chrome draws Canvas pictures unusually slowly: 300 small
  `drawImage` calls a frame give 7 fps, whatever the picture's size or kind. So desktop numbers
  say little. The real comparison is on the OPPO.
- Headless (SwiftShader, no graphics card): Canvas 22-30, Pixi 6-9. Software, so it means nothing.

Libraries: lib/ (MIT, licence files beside them). Textures: tex/SOURCES.txt.

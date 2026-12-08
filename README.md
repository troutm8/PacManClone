# Moose on the Loose

A maze-chase arcade game for all ages. Steer the moose through the northern woods and munch every willow twig. Bruno the grizzly, Lupa the gray wolf, Rusty the red wolf and Bramble the black bear are on your trail. Eat a **Super Salad** and the moose charges: the predators panic, and you can toss them back to their den for big points.

Runs in any modern browser on computers, iPads and iPhones. There's nothing to install and nothing to build.

## Play

- **Computer:** arrow keys or WASD to move. Enter or Space to start, P or Esc to pause, M to mute. Gamepads work too.
- **iPhone / iPad:** swipe anywhere to steer, or use the on-screen pad (toggle it with the ✚ button). Tap to start or resume.
- **Install:** in Safari, tap Share → *Add to Home Screen*. It then runs full-screen and works offline.

## Rules

| Thing | Points |
|---|---|
| Willow twig | 10 |
| Super Salad | 50 |
| Tossing predators during one charge | 200, 400, 800, 1600 |
| Bonus snack (appears twice per level) | 100 – 5000 |

You get an extra moose at 10,000 points. Levels get faster and charges get shorter as you go. The seasons change too: **Summer** (levels 1–2), **Autumn** (3–5), **Winter** (6–9), and then they cycle. Short cartoon intermissions play between seasons.

Each predator hunts differently:
- **Bruno (grizzly):** heads straight for you, and speeds up when few twigs are left.
- **Lupa (gray wolf):** aims ahead of you to cut you off.
- **Rusty (red wolf):** works with Bruno to trap you between them.
- **Bramble (black bear):** chases from a distance and wanders off up close.

## Running locally

Serve the folder with any static web server, for example:

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

Add `?level=6` to the URL to start at a given level, which is useful for testing the seasons.

## Project layout

```
index.html            page shell, toolbar, on-screen pad
css/style.css         responsive layout (portrait & landscape, safe areas)
js/mazes.js           the three seasonal mazes (left half, mirrored)
js/sprites.js         pixel art, characters, maze renderer
js/font.js            5x7 pixel font
js/audio.js           synthesized sound effects and music (Web Audio)
js/input.js           keyboard, swipe, on-screen pad, gamepad
js/game.js            rules, chaser AI, levels, screens, intermissions
js/main.js            scaling, main loop (fixed 60 Hz), pause, offline support
sw.js, manifest.webmanifest, icons/   home-screen install & offline play
```

All art, music, characters and mazes are original to this project.

# Neon Drift // Asteroid Command

## What was built

Neon Drift is a complete offline, browser-playable Asteroids-style arcade game. It uses a responsive HTML5 Canvas with a neon space presentation, momentum-based ship movement, laser fire, screen wrapping, particle bursts, starfield, HUD, pause state, escalating waves, and a high-score flow.

Implemented gameplay includes:

- Three lives, invulnerability and respawning after ship destruction.
- Large, medium, and small asteroids that split when hit.
- Hunter drones that chase the ship and Sentry drones that orbit and fire aimed projectiles.
- Level-clear banners, score bonuses, and increasing asteroid/enemy pressure each wave.
- Synthesized background music, laser, hit, explosion, enemy-fire, level-clear, and respawn sounds using Web Audio API.
- Mute/unmute control and audio that starts only after user interaction.
- Persistent top-10 scores using browser `localStorage`.
- Required three-character callsign entry after every run, sorting scores high-to-low and trimming the table to ten entries.

## Important files

- `src/index.html`, `src/styles.css`, `src/game.js` — editable source build.
- `finished game/index.html`, `finished game/styles.css`, `finished game/game.js` — copied runnable delivery build.
- `finished game/README.txt` — quick launch and controls.
- `task/plan.md` — milestones, design decisions, assumptions, and verification checklist.
- `assets/README.md` — notes on the procedural art and audio assets.

## How to run

The most reliable option is a local web server. In PowerShell:

```powershell
Set-Location "finished game"
python -m http.server 8765
```

Then open `http://127.0.0.1:8765/index.html` in a modern desktop browser. Opening `finished game/index.html` directly also works in most browsers, but a local server is recommended for consistent `localStorage` behavior.

Controls: Arrow keys or W/A/S/D to fly and rotate, Space to fire, P to pause, M to mute, H to expand high scores, and Enter to launch or submit a three-letter callsign.

## Testing performed

- `node --check src/game.js` passed.
- The actual game was launched from the workspace through a local HTTP server.
- Title screen and neon canvas presentation were visually inspected.
- A run was started; ship, asteroids, enemy drone, HUD, screen wrapping, and laser projectiles rendered.
- Sustained laser fire changed the score and produced hit/particle effects.
- Pause/resume, respawn, and mute feedback were exercised.
- The run was allowed to reach game over; the three-character callsign screen accepted `ABC` and saved it.
- The page was reloaded and the saved score was still visible in the high-score table.
- Source and delivered `game.js` files were compared after packaging, and the delivered copy passed `node --check`.

## Known limitations

- This workspace does not contain a native executable toolchain, so the deliverable is a self-contained HTML/CSS/JavaScript build rather than an `.exe`. The `finished game/` folder is the runnable build and includes exact launch steps.
- Browser audio policies require the first keyboard or mouse interaction before sound can play. The in-game mute toggle is available at all screens.
- Scores are stored per browser profile/origin. Private browsing or a locked-down browser may provide session-only storage; gameplay continues with an in-memory fallback.

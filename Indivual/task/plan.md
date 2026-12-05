# Neon Drift: Asteroids-Style Arcade Game Plan

## Objective

Build a self-contained, browser-playable arcade game inspired by Asteroids. The game must be easy to launch from the workspace, readable at a glance, and complete enough to play from title screen through game over and high-score entry.

## Milestones and acceptance criteria

1. **Plan and workspace inspection**
   - Keep implementation notes and assumptions in this file.
   - Use a small, dependency-free web build so it can run offline from the delivered folder.

2. **Core game loop**
   - Title screen starts a new run and explains the controls.
   - Playing loop supports thrust, rotation, firing, collisions, scoring, lives, respawning, pause, and restart.
   - The game remains playable at different browser sizes through a responsive canvas.

3. **Content and progression**
   - Include a visible space-themed starfield and neon vector-style ship, lasers, asteroids, particles, and UI.
   - Include at least three asteroid sizes and two enemy varieties with distinct behavior.
   - Include multiple escalating levels/waves with a level-clear transition.

4. **Audio**
   - Generate quiet, space-themed sound effects and looping background music with the Web Audio API.
   - Provide mute control and avoid audio starting before user interaction.

5. **Scores and persistence**
   - Show score, level, lives, and best score during play.
   - After every run, show the final score and collect exactly three initials.
   - Persist the top 10 scores in `localStorage`, sorted high-to-low, trimming lower entries.
   - Show the high-score table from the title screen and handle storage failures gracefully.

6. **Test and delivery**
   - Run syntax/static checks and exercise the delivered files from the actual workspace.
   - Deliver the runnable build in `finished game/` and document launch, controls, tests, and limitations in `output/summary.md`.

## Implementation decisions

- **Technology:** plain HTML, CSS, and JavaScript using one HTML5 Canvas. No package manager or network connection is required.
- **Coordinate system:** gameplay uses a fixed logical 960 x 640 world scaled to the available canvas size. Wrapping is used at world edges, matching classic Asteroids.
- **Controls:** Arrow keys or WASD rotate/thrust; Space fires; P pauses; M toggles mute; Enter starts/restarts; H opens high scores. The initials screen accepts three letters and Backspace.
- **Player model:** a momentum-based ship with limited fire rate, three starting lives, an invulnerability window after spawning, and a short respawn animation.
- **Enemies:** asteroids split from large to medium to small; red hunter drones chase the player; purple sentry drones orbit and fire aimed bolts. Enemy bullets and contact damage the ship.
- **Progression:** each level increases asteroid count, enemy count, and movement speed. Clearing all hostile objects starts the next level after a brief banner. Level 5 and beyond continue with capped scaling.
- **Scoring:** small/medium/large asteroids are worth 25/50/100 points; hunters 200; sentries 350; level clear adds a bonus.
- **Art/audio:** vector drawing and procedural audio are intentional assets: they keep the build tiny, sharp at any resolution, and usable offline. The Web Audio tones are gated behind the first start/key interaction and can be muted.
- **Persistence:** scores are stored under `neon-drift-high-scores-v1`; invalid or unavailable storage falls back to an in-memory table for the current run.

## Verification checklist

- [x] Title, high scores, start, pause, and game-over screens render.
- [x] Ship rotates, thrusts, wraps, fires, and can respawn.
- [x] Lasers hit asteroids and enemies; asteroids split.
- [x] Enemy varieties move and attack; enemy bullets collide.
- [x] Levels clear and escalate through the implemented wave transition.
- [x] Score and lives update correctly.
- [x] Three-character initials are accepted and saved.
- [x] Top 10 is sorted and trimmed across reloads.
- [x] Audio is muted/unmuted without breaking play.
- [x] Delivered folder launches offline.

## Completion notes

The implementation and delivery build were completed on 2026-12-04. Browser verification covered the live title, gameplay, laser scoring, pause, respawn/game over, callsign entry, mute state, and reload persistence paths. The source and delivered JavaScript files have matching SHA-256 hashes and both pass `node --check`.

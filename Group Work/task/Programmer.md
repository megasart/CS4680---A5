# Programmer Task Sheet — Asteroids-style Arcade Game

## Goal
Build and package a playable arcade game based on the approved design, with all required mechanics and local persistence.

## Produce
- A runnable game source project in the workspace and a playable executable at `finished game/AsteroidsArcade.exe` (or an equally direct executable entry point if the platform requires it).
- Simple appealing space graphics: player ship with lasers, several asteroid types, multiple enemy types, readable projectiles, backgrounds, and clear HUD.
- Music and non-annoying space-themed sound effects. Generate or synthesize local assets if needed; do not depend on network services at runtime.
- Score tracking, lives, respawn protection, three escalating levels, enemy/asteroid variety, pause/restart/game-over handling, and visible controls.
- Persistent top-10 scores. After each completed run, collect exactly three player-input score fields as defined by the design, sort high-to-low, retain only ten entries, and remove displaced old entries.
- A README in the project describing how to run/build and where scores are stored.

## Quality bar
- The game must launch and be playable without hidden setup steps.
- Verify the executable and the score save path in a clean local run.
- Keep the visuals high contrast and avoid excessive flashes, particles, or audio volume.

## Delivery
Place implementation/source and assets in the workspace, the final playable executable in `finished game`, and a concise implementation/test note in `output/ProgrammerReport.md`. Create `output/Programmer.done.md` only after the executable has been tested.

## Dependency
Use `output/GameDesign.md` when available, but make reasonable decisions from the boss's assignment if the designer has not delivered yet.

## Required rework from final evaluation

The first implementation review is FAIL pending fixes. Re-read `output/Evaluation.md` and correct every P0/P1 item before reporting done again:

- Add a quiet looping local synth music bed with start-after-input, announcement ducking, and pause/resume lifecycle.
- Match the specified Level 1/2/3 compositions, spawn timing/protected radius, Level 3 20-second timer, 70% threshold, and objectives.
- Replace generic drone/shooter/hunter behavior with the specified scout and splitter enemy types, telegraphs, silhouettes, and splitter-to-two-scout behavior.
- Render distinct 7-sided large, 5-sided medium, and 4-sided fragment asteroid silhouettes with facets.
- Implement the specified asteroid/enemy point values, visible streak multiplier capped at 2x, level-clear bonus, death cleanup, and exactly 2 seconds of respawn invulnerability.
- Complete pause/transition details: freeze audio/timers, readable pause panel, clear card, and ready countdown.
- Current blocker: `node --check game.js` reports `game.js:30 SyntaxError: Unexpected token ')'` in `draw()`. Fix the syntax before any further review.

After fixes, rerun `node --check game.js`, verify the launcher, update `output/ProgrammerReport.md`, and replace `output/Programmer.done.md`. Do not claim completion until all listed items are addressed.

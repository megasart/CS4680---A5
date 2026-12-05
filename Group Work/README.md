# Neon Frontier

A self-contained HTML5 Asteroids-style arcade game. It uses only local HTML, CSS, and JavaScript and has no network or package dependency.

## Run

Double-click `finished game/AsteroidsArcade.cmd`, or open `index.html` in a modern browser. The `.cmd` launcher uses the default browser and is the direct executable entry point for this platform.

## Controls

WASD or arrow keys move/rotate; Space fires; P pauses; R restarts. Clear three sectors, survive enemy drones, and collect the sector-clear bonus.

## Scores

After a completed run, the game asks for exactly three fields: `INITIALS` (3 uppercase letters), `CALLSIGN` (1–12 uppercase letters/digits/spaces/hyphens), and `CONFIRM` (`YES` or `NO`). Scores are stored as versioned JSON, sorted high-to-low with earliest completion first for ties, and trimmed to ten entries in browser `localStorage` under `neonFrontierScores`. Malformed storage is discarded and recreated safely; no score data leaves the machine.

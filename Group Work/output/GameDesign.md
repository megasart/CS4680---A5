# Starwake: Game Design Specification

## 1. Product intent

**Starwake** is an approachable, keyboard-first arcade space game inspired by the readable movement and risk/reward of classic asteroid shooters, with original presentation and rules. A complete run should be understandable within ten seconds: steer a bright triangular ship, destroy hazards, collect points, survive a wave, and advance through three increasingly tense levels.

The design priorities are:

- Immediate control response and a forgiving first level.
- Clear silhouettes and strong contrast at every moment.
- Short runs with meaningful score chasing.
- Simple, locally drawable assets with no external licensed media.

## 2. Core loop

1. The player starts with three lives and a short ready countdown.
2. The ship rotates, thrusts, and fires while asteroids and enemies enter from screen edges.
3. Destroying objects awards points; the player can chain kills without taking damage for a small, visible streak bonus.
4. When the wave-clear requirement is met, remaining hazards finish their current movement, the arena pauses briefly, and the level-complete card appears.
5. The player chooses **Continue** or waits for the automatic three-second transition to the next level.
6. On the final level, clearing the wave ends the run and opens the score-entry screen.
7. Losing all lives opens the same score-entry screen, with a different result label.

The player should always know the current objective from the HUD: **DESTROY ALL HOSTILES** for ordinary waves or **SURVIVE THE WAVE** for a timed challenge.

## 3. Controls and feel

Keyboard controls:

| Key | Action |
|---|---|
| Left / A | Rotate counter-clockwise |
| Right / D | Rotate clockwise |
| Up / W | Thrust forward |
| Space | Fire laser |
| P or Escape | Pause/unpause |
| Enter | Confirm menu, continue, or submit a score |
| Backspace | Delete the last score-entry character |

Controls are remappable only if the host framework already supports rebinding; the listed defaults are mandatory. Rotation is responsive with a small acceleration-free turn rate. Thrust applies brief impulse-based movement with capped speed and light drag, so the ship remains controllable after a mistake. The ship wraps at screen edges. Lasers leave the screen or hit one object, then disappear; the player cannot hold Space to create unlimited projectiles beyond a small two-shot on-screen cap.

The ship has a short invulnerability window after respawn. Display it with a clean blink, not a large glow or particle cloud. Pause must freeze simulation, audio, and timers while keeping the pause label readable.

## 4. Screen layout and HUD

The playfield is full-screen or a centered 16:9 arena with a solid near-black navy background (#07121F) and a subtle sparse star field. The HUD occupies a fixed safe margin and never overlaps the playfield's important center area.

- **Top-left:** `SCORE 000000`, using tabular digits.
- **Top-center:** `LEVEL 1/3` and the current objective.
- **Top-right:** `LIVES` followed by three small ship silhouettes; a lost life removes one icon.
- **Bottom-left:** control reminder, `A/D or Arrows: TURN   W/Up: THRUST   Space: FIRE`.
- **Bottom-right:** `P: PAUSE`.
- **Center:** only temporary announcements such as `READY`, `LEVEL CLEAR`, `LAST LIFE`, and `GAME OVER`.

HUD text is off-white (#F4F7FB). Important state uses a semantic accent: cyan (#63E6FF) for player/system information, amber (#FFD166) for warnings and score multipliers, and coral (#FF6B6B) for damage/game-over state. Do not use color as the only signal: pair warnings with text, shape, or blink.

Use a highly legible sans-serif or bitmap-style font at a size that remains readable on a laptop. Avoid thin strokes, all-caps text smaller than the HUD minimum, and translucent text over hazards.

## 5. Scoring and lives

Base score values:

| Target | Points |
|---|---:|
| Small asteroid fragment | 25 |
| Medium asteroid | 50 |
| Large asteroid | 100 |
| Scout drone | 150 |
| Splitter drone | 250 |
| Level-clear bonus | 500 × level number |

Destroying another target within 1.25 seconds increases the visible streak count. Each streak step adds 10% to the next target's base value, capped at 2×. The streak resets on timeout, death, or level transition. Show the awarded points briefly beside the destroyed object, but cap simultaneous labels at five and fade them quickly so they cannot obscure play.

The player begins with **3 lives** and no extra lives by default. A run ends when the last life is lost. On death, clear active lasers and stop the ship's movement; show a compact `SHIP LOST` notice for 0.8 seconds, then respawn at the center with a safe two-second invulnerability window. If the arena is still crowded, choose a center-adjacent spawn point with the greatest distance from hostile objects. The player may skip the respawn notice with Enter, but cannot skip the invulnerability.

## 6. Levels and difficulty curve

Each level uses a 20-second maximum wave timer and a wave-clear condition. The timer is a fallback for survival waves only; ordinary waves require all hostile targets to be destroyed.

### Level 1 — First Light

- 6 large asteroids, entering one at a time with at least 0.7 seconds between spawns.
- Large asteroids split into two medium asteroids when destroyed; medium asteroids split into two fragments.
- No enemy drones.
- Slow movement, wide spawn-safe area around the player, and a 1.5-second initial grace period.
- Objective: destroy all hostiles.

### Level 2 — Driftline

- 4 large asteroids and 4 medium asteroids, with up to 2 simultaneous edge spawns.
- 3 scout drones appear after 25% of the asteroid field is cleared. Scouts make wide, readable passes and fire no weapons.
- Asteroids move about 20% faster than Level 1; the ship remains the same speed.
- Objective: destroy all hostiles.

### Level 3 — Red Orbit

- 6 medium asteroids, 4 small fragments, 4 scout drones, and 2 splitter drones.
- Splitter drones move in short, telegraphed bursts and split into two scouts when destroyed; they never spawn directly beside the player.
- Hostile speed is about 35% above Level 1; projectile count and screen clutter remain capped.
- Objective: survive 20 seconds and destroy at least 70% of hostiles, then clear the remaining active targets or reach the timer with the threshold met.
- The level ends with a strong but restrained `FINAL WAVE CLEAR` announcement.

Difficulty must come from count, speed, and composition—not unreadable effects or instant unavoidable hits. Every hostile spawn needs a 0.5-second edge-entry telegraph. Never spawn an object within a protected radius around the player's current position or respawn point.

## 7. Hazards and enemy variety

### Asteroids

Asteroids are three size classes with distinct silhouettes: large is a broad seven-sided rock, medium is a five-sided rock, and fragment is a small four-sided shard. Each uses an irregular but intentional polygon, a thick outer stroke, and one or two interior facet lines. Facets are low-contrast enough to preserve the silhouette. Large and medium asteroids split on destruction, with a short radial separation so children do not overlap the ship.

### Scout drone

The scout is a small diamond body with two bright side fins. It follows a gentle sine-like pass, turns visibly before changing direction, and uses no more than one accent color. Its readable telegraph is a small amber chevron at its entry edge.

### Splitter drone

The splitter is a hexagonal core with two rotating bars. The bars must remain separated from the body silhouette. It telegraphs a burst with two short amber lines, then moves in a straight dash and pauses. On destruction it releases two scouts, never a cloud of particles.

All hazards use near-white or saturated accent outlines against the navy field. Avoid dark purple/blue hazard bodies on dark backgrounds.

## 8. Visibility and effects rules

- Maintain a minimum 2 px logical outline around all moving objects at the base design resolution.
- Use solid fills and crisp outlines; no object should rely on bloom to be identified.
- Keep the star field sparse and static or very slowly drifting.
- Limit active particles to 24 total. Use simple short line fragments for impacts and a maximum lifetime of 0.25 seconds.
- Laser: narrow cyan line with a white core; maximum lifetime 0.55 seconds.
- Ship thrust: two short amber/cyan chevrons behind the ship, no smoke cloud.
- Screen shake, if implemented, is optional and limited to 2 px for 0.08 seconds on large impacts.
- Never flash the entire screen white. Use a small center card and a sound cue for warnings.
- Keep a 12% screen-edge margin for HUD text and ensure text does not overlap the playfield camera.

## 9. Art direction and asset list

The art direction is **clean neon technical sketch**: simple geometric silhouettes, near-black navy space, off-white outlines, and three accents (cyan, amber, coral). The mood is energetic but calm enough to read. Geometry is original and should be generated locally using polygons, lines, circles, and text; no external licensed sprites, fonts, logos, or textures are required.

Suggested local assets:

- `ship.svg` or a code-drawn triangle ship with a small cockpit notch.
- `asteroid-large.svg`, `asteroid-medium.svg`, `asteroid-small.svg` using the three polygon silhouettes above.
- `scout-drone.svg` and `splitter-drone.svg` with distinct outlines.
- `laser.svg` as a cyan/white line segment.
- `hud-icons.svg` for lives, pause, and objective icons.
- `starfield.json` or a deterministic seeded list of small star positions.

If raster exports are needed, render these locally from the same geometry at 2× resolution and downsample with nearest-neighbor or a crisp renderer. Keep transparent backgrounds for sprites and do not bake a background into object assets.

## 10. Sound direction

Music should be a quiet, looping synth bed at low volume with a simple pulse and no harsh high-frequency lead. It must duck slightly during announcements and stop on pause. There is no need for licensed music; use short locally synthesized tones or generated waveforms.

- **Laser:** short clean two-tone chirp, under 100 ms.
- **Impact:** dry click plus a low, soft thump; vary pitch slightly by asteroid size.
- **Warning / last life:** two-note ascending alert, under 300 ms, never a continuous alarm.
- **Respawn:** gentle rising three-note tone, under 450 ms.
- **Level complete:** four-note bright arpeggio, under 800 ms.
- **Death/game over:** descending three-note phrase, under 650 ms.
- **UI confirm:** short soft click; **pause:** muted single blip.

All effects should have a consistent peak volume and no clipping. Audio is feedback, not a substitute for visual state.

## 11. Run completion and score entry

After a game-over or final-level clear, show the run summary and ask for exactly these three score-entry fields, in this order:

1. `INITIALS` — exactly 3 uppercase letters, A–Z; default `AAA`.
2. `CALLSIGN` — 1–12 uppercase letters, digits, spaces, or hyphens; default `PLAYER`.
3. `CONFIRM` — a yes/no confirmation field, default `YES`.

The player uses Left/Right or A/D to move between fields, Up/Down to change a character or toggle confirmation, and Enter to commit. Do not add email, free-form biography, or other fields. Reject invalid characters with a short UI blip and leave the current field active. Esc returns to the previous field; it must not silently discard a completed score.

Top-10 sorting policy: sort by score descending; for equal scores, sort by earliest completed run timestamp first. If timestamp resolution is equal, preserve insertion order. Insert the new row, trim rows 11 and below, and display the player's rank. A score of zero may be submitted but only appears if it makes the top 10.

Persistence behavior: save the top 10 locally after confirmation and load it on the title screen and after every run. Use a versioned JSON structure such as `{version: 1, entries: [...]}`. If storage is missing, malformed, or from a future version, discard only the invalid leaderboard and recreate an empty top 10; never crash or block a new run. Save atomically where the host supports it. Include a **RESET SCORES** action only if the host already provides a settings screen; otherwise do not expose destructive reset controls in the run flow.

## 12. Pause, game-over, and transitions

Pause presents a centered opaque panel with `PAUSED`, `ENTER: RESUME`, and `ESC: RESUME`. The panel must not hide score or lives entirely; retain a compact HUD around it. Game over presents `GAME OVER`, final score, level reached, and the three exact score-entry fields. A final-level clear presents `RUN COMPLETE` before the same fields. Both routes should remain keyboard navigable and should not require a mouse.

Level transitions use a 0.8-second clear card, then a 1.2-second ready countdown. The first level starts with a 1.5-second grace period. The title screen should offer `START`, `TOP 10`, and `CONTROLS` as simple text options.

## 13. Requirements checklist

### Programmer checklist

- [ ] Implement the listed keyboard controls, pause behavior, wrapping, capped thrust, and laser cap.
- [ ] Implement three lives, death cleanup, safe respawn, and two-second invulnerability.
- [ ] Implement all three level compositions, spawn telegraphs, protected spawn radius, and the stated clear conditions.
- [ ] Implement asteroid splitting, scout behavior, splitter behavior, score values, streak cap, and level bonuses.
- [ ] Implement the fixed HUD fields, semantic colors, readable center announcements, and screen-edge safe margins.
- [ ] Implement the exact three score-entry fields and keyboard navigation/validation.
- [ ] Implement top-10 sorting, tie policy, versioned persistence, malformed-data recovery, and rank display.
- [ ] Keep effects within the stated particle, laser, shake, and visibility limits.
- [ ] Use locally created geometric assets or code-drawn equivalents only.

### Evaluator checklist

- [ ] A new player can identify ship, hazards, laser, score, level, lives, and objective without instructions beyond the HUD.
- [ ] All hazards have bright silhouettes and no dark-on-dark collision cases.
- [ ] Level 1 is forgiving; Levels 2 and 3 increase difficulty through readable composition and speed.
- [ ] Death and respawn are understandable, safe, and never immediately unfair.
- [ ] Pause freezes the game and audio; resume restores the exact prior state.
- [ ] Both game-over and run-complete routes reach the same exact score-entry flow.
- [ ] Invalid score-entry input is rejected without losing valid fields.
- [ ] Equal scores follow the specified timestamp/insertion policy.
- [ ] Missing or malformed leaderboard data cannot crash the game.
- [ ] No effect obscures the playfield or HUD, and audio remains non-annoying.

## 14. Definition of done

The design is complete when the programmer can build the full three-level run from this document without inventing missing rules, the evaluator can verify every item in the checklist, and all art/audio assets can be recreated locally from the specifications above.

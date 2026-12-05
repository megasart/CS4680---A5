# Evaluator Task Sheet — Asteroids-style Arcade Game

## Goal
Independently verify that the delivered game satisfies the boss's assignment and is genuinely playable.

## Produce
- A requirement-by-requirement evaluation in `output/Evaluation.md`.
- Evidence from inspecting files and launching/playing the executable where possible.
- Checks for: launchability, controls, visibility, ship lasers, music, sound effects, score/lives/respawn, enemy and asteroid variety, three levels, game-over flow, exactly three score-input fields, persistent top-10 replacement behavior, and packaging.
- A prioritized defect list with reproduction steps and explicit PASS, CONDITIONAL PASS, or FAIL for each requirement.

## Review protocol
- Read `output/GameDesign.md`, `output/ProgrammerReport.md`, and all relevant source/assets.
- Test both a normal run and persistence behavior; inspect the score file format if runtime testing is limited.
- Do not mark the project passed merely because files exist. Critical issues include a non-launching executable, missing core gameplay, broken score persistence, unreadable hazards/HUD, or absent required audio.

## Delivery
Write the report to `output/Evaluation.md` and create `output/Evaluator.done.md` only after the evaluation is complete. If fixes are required, state exact file-level actions for the programmer.

## Re-evaluation instruction
The first report may be preliminary if the design or implementation is absent. After `output/GameDesign.md`, `output/ProgrammerReport.md`, and the playable file arrive, rerun the full evaluation, replace the preliminary verdict with current evidence, and update `output/Evaluator.done.md`.

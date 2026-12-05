NEON DRIFT // ASTEROID COMMAND

Quick launch:
1. Open index.html in a modern desktop browser.
2. For the most reliable localStorage/audio behavior, run a local server from this folder:
   python -m http.server 8765
   Then open http://127.0.0.1:8765/index.html

Controls:
  Arrow keys or W/A/S/D  Fly and rotate
  Space                  Fire lasers
  P                      Pause/resume
  M                      Mute/unmute audio
  H                      Expand/collapse high scores on the title screen
  Enter                  Launch a run / submit a 3-letter callsign

The high-score table is stored in the browser's localStorage under
neon-drift-high-scores-v1. The game keeps the top 10 scores.

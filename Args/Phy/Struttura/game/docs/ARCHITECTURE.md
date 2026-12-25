# Architecture V4

- Static HTML/CSS/JS project.
- Three.js CDN for first-person rooms.
- Data-driven lessons in `js/data.js`.
- The overworld is the handwritten index of the notebook (page 120): its ink lifted from the photo, one button per line, the red rings as nodes. See `js/map.js`.
- FPS levels are generated from the selected lesson.
- Timer, tasks, completion and unlocks are independent from final production content.
- Save is localStorage key `fdsdm_pretrained_v12_save`.

Future refactor targets:

1. Move lesson data from `js/data.js` to `data/lessons.json`.
2. Vendor Three.js locally in `vendor/`.
3. Replace placeholder terminal text for L02-L36 with real summaries.
4. Add per-world music and per-level ambience.

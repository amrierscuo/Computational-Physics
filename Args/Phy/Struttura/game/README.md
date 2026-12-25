# Demo_FDSDM_Pre-TrainedGPTV12

Versione demo per test FDSDM Matter Game.

## Avvio locale IPv4

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

dalla cartella principale del sito (il gioco usa anche le pagine del quaderno e i suoni, che stanno fuori da `game`), oppure con `run_server_ipv4`. Poi apri:

```txt
http://127.0.0.1:8000/Args/Phy/Struttura/game/
```

## Novità V12

- La mappa è l'indice scritto a mano a pagina 120 del quaderno: `assets/maps/index-ink.webp` è il suo inchiostro, ricavato dalla foto `../notes/cover-fondamenti2.jpg`. Una riga è un livello; una riga finita torna carta.
- I nodi sono i cerchi in penna rossa attorno alle pagine. Righe e cerchi sono misurati in pixel della foto, in `js/data.js` (`row`, `ring`); `js/map.js` disegna percorso, elettrone e camera.
- Un solo foglio per i tre mondi: REW, FF, nastro, frecce della tastiera o un tocco sulla riga.
- Il loader aspetta solo la mappa; la musica si scarica quando si preme MUSIC.
- Musica livello alleggerita: usa una traccia più piccola al posto di `qm_ambient_3d.mp3`, che ora si trova solo in `Args/Phy/audio/music_3d.mp3`.
- Su telefono: titolo, timer e uscita in alto, obiettivi in una riga, pad e INTERACT in basso, replay intero sullo schermo.
- La console sotto la mappa è la stessa della pagina FDSDM: metallo e lettere a punti vengono da `../metal.js`.
- Replay top-camera x4 e timer livello da 10 minuti mantenuti.

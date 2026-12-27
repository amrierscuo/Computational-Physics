# Prime Root Lab

A static visual laboratory for studying prime square-root approximations through scaled integer squares, geometric residue patterns, and explicitly labeled gravitational-wave teaching analogies.

## Data archive

Every formula follows from the prime number alone, so the pages compute the archive in the browser instead of downloading it: 39,467 records, one for each prime from 7 to 473,159, with exact integer arithmetic (`BigInt`). Each record holds its version, prime number, timestamp, metrics, stopping rule, decompositions, products and comparisons.

The timestamps of the original run are the only data that cannot be computed. `data/timestamp-groups.txt` keeps them in NDJSON, one line for each distinct millisecond with its first and last version. `prime-archive.js` reads this index and lists the primes for all the pages.

The formula archive computes the first 1,000 records when it opens. The user can then add blocks from 1% to 25%, or the complete archive. All visible metrics update from the loaded subset. "Export full TXT" saves the complete archive as `prime-roots.txt` (52 MB, one JSON record per line), the file that earlier versions of this page used to download.

## Pages

- `index.html` is the formula archive, with TXT import and export. For every decimal it writes in columns the last number whose square is under, the first whose square is over, and from the third decimal the half test: a 5 at the end, squared once.
- `geometry.html` animates A-D classes and shows distributions, transitions, the Lemke Oliver-Soundararajan comparison and primes per decade.
- `gw.html` is a declared 2D teaching analogy with a synthetic CBC carrier, interferometer, STFT, relative PSD/ASD, whitening, noise, glitches, audio, and an optional synchronized GW250114 reference video.
- `search.html` rebuilds the ODW 4.1-4.3 search logic in JavaScript: colored noise, Welch PSD, whitening, matched filtering, H1-L1-V1 network coincidence, banded χ², reweighted SNR and empirical background.

The GW pages do not claim that prime deviations are gravitational-wave measurements or that the browser simulation is an LVK search.

## Local use

Run a static server in the main folder of the site, for example:

```text
python -m http.server 8000
```

Then open `http://localhost:8000/Args/Math/Prime-Root-Lab/`. The formulas of `gw.html` use the KaTeX copy of the site, in `Args/Phy/Struttura/formulary/katex`.

All page and asset links are relative, so the project also works from a GitHub Pages subdirectory.

## Updating the prime archive

The archive page can calculate the next prime in memory, but it cannot overwrite a published GitHub Pages asset. Use "Export timestamp index" and replace `data/timestamp-groups.txt` with the exported file before publishing.

To build a new archive up to the configured size, run `node tools/generate-dataset.mjs` from the project directory. It writes a new `data/timestamp-groups.txt`, with new timestamps, and the full `data/prime-roots.txt`, which is only for local use.

## Mathematical rule

The decomposition uses only blocks based on 10, 5, 2 and 1 at different scales. After at least three decimal places, the formula continues while the next digit is greater than or equal to 5 and stops when it is less than 5. Each digit is weighed with 5, 2, 2 and 1: a block stays while the square is still under the target. The published digits come from these comparisons of whole numbers.

## Reference video

`media/Animation_GW250114-1080p.mp4` appears only with the exact 54.166667-second synchronization preset. It is sourced from LIGO Lab and an SXS numerical simulation visualized by H. Pfeiffer, A. Buonanno and K. Mitman. The page links to the official source and states that the video duration is cinematic rather than the physical duration of the merger.

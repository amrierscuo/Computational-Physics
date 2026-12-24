# Prime numbers

Four pages about prime numbers: their square roots worked out by hand, the digit they end with, a gravitational wave whose height follows them, and a search for a wave hidden in noise.

## Data archive

Every formula follows from the prime number alone, so the pages compute the archive in the browser instead of downloading it: 39,467 records, one for each prime from 7 to 473,159, with exact integer arithmetic (`BigInt`). Each record holds its version, prime number, timestamp, metrics, stopping rule, decompositions, products and comparisons.

The timestamps of the original run are the only data that cannot be computed. `data/timestamp-groups.txt` keeps them in NDJSON, one line for each distinct millisecond with its first and last version. `prime-archive.js` reads this index and lists the primes for all the pages.

"Save all the formulas" writes the complete archive as `prime-roots.txt` (52 MB, one JSON record per line).

## Pages

- `index.html` works out the square root of one prime, line by line.
- `geometry.html` counts the last digits (1, 3, 7, 9) and the pairs of neighbouring primes, next to the formula of Lemke Oliver and Soundararajan.
- `gw.html` draws a made-up wave with the plus polarisation. The last digits of the primes set its height. It shows an interferometer, a spectrogram and the noise curves, with sound and a video of GW250114.
- `search.html` hides a wave in simulated noise and finds it with the steps of a real search: Welch spectrum, whitening, matched filter, chi-squared test, coincidence between three detectors and background.

The primes measure nothing: the signals are made up, the formulas are not.

## Local use

Run a static server in the project directory, for example:

```text
python -m http.server 8000
```

Then open `http://localhost:8000`.

All page and asset links are relative, so the project also works from a GitHub Pages subdirectory.

## Updating the prime archive

The first page can add the next prime in memory, but it cannot change a published file. Use "Save the dates" and replace `data/timestamp-groups.txt` with the exported file before publishing.

To build a new archive up to the configured size, run `node tools/generate-dataset.mjs` from the project directory. It writes a new `data/timestamp-groups.txt`, with new timestamps, and the full `data/prime-roots.txt`, which is only for local use.

## Mathematical rule

The decomposition uses only blocks based on 10, 5, 2 and 1 at different scales. After at least three decimal places, the formula continues while the next digit is greater than or equal to 5 and stops when it is less than 5.

## Reference video

`media/Animation_GW250114-1080p.mp4` comes from LIGO Lab: a numerical simulation by the SXS collaboration, visualised by H. Pfeiffer, A. Buonanno and K. Mitman. The page links to the source. The video is much slower than the real merger.

'use strict';

// Every formula of the archive follows from the prime number alone, so the pages compute the formulas
// instead of downloading a 52 MB text file. The original timestamps are the only data that cannot be
// computed: data/timestamp-groups.txt keeps them, one line per timestamp with its first and last version.
const PrimeArchive = (() => {
  const INDEX_URL = './data/timestamp-groups.txt';
  const FIRST_PRIME = 7;

  function primesUpTo(limit) {
    const composite = new Uint8Array(limit + 1);
    const primes = [];
    for (let value = 2; value <= limit; value += 1) {
      if (composite[value]) continue;
      if (value >= FIRST_PRIME) primes.push(value);
      for (let multiple = value * value; multiple <= limit; multiple += value) composite[multiple] = 1;
    }
    return primes;
  }

  async function open() {
    const response = await fetch(INDEX_URL, { cache: 'no-cache' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const groups = (await response.text())
      .split(/\r?\n/)
      .filter((line) => line.trim() && !line.startsWith('#'))
      .map((line) => JSON.parse(line));
    const last = groups.at(-1);
    if (!last) throw new Error('The timestamp index is empty.');
    const primes = primesUpTo(last.lastPrime);
    if (primes.length !== last.lastVersion || primes.at(-1) !== last.lastPrime) {
      throw new Error('The timestamp index does not match the list of primes.');
    }
    return { groups, primes };
  }

  return { open };
})();

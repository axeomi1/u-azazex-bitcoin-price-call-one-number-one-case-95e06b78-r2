// Bitcoin Price Call: One Number, One Case — entrypoint.
//
// The call: BTC/USD $53,400 at 14:00 UTC on 5 December 2026 (21:00 WIB).
//
// How the number was reached (data read on 4 Dec 2026, ~03:00 UTC):
// spot was $52,034 on Binance BTC/USDT (Finnhub snapshot, 02:58 UTC),
// after a two-day quantum-panic sell-off — the US NSA's 2 Dec push for
// faster post-quantum migration spooked the market, about $2.64B of
// leveraged positions were liquidated (Bacoor market report, 4 Dec),
// and price flushed to $50,990 on 3 Dec and $50,855 on 4 Dec without a
// daily close below that zone (Finnhub daily candles). With the forced
// selling spent and the low defended twice, the base case for the
// ~35 hours to the target is a partial mean reversion off spot —
// toward, but not reaching, the $55,500 November floor that broke on
// the way down and now caps any bounce. $52,034 plus roughly 40% of
// the distance to that cap lands at $53,400. A daily close under
// $50,700 breaks the double low and voids the call toward $48,000.
//
// The forecast text itself lives in forecast.json beside this file.
// This program reads it from its own directory, checks it against the
// gate's rules (UTF-8 text, 1–280 characters counted in code points,
// not only whitespace, naming the price and the target hour), and
// writes it to entry.txt inside MAKEFUN_OUTPUT_DIR. It uses no
// network and writes nowhere else.

import { readFileSync } from 'node:fs';
import { chmodSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

interface Forecast {
  price_label: string;
  target_label: string;
  text: string;
}

function loadForecast(): Forecast {
  const raw = readFileSync(join(here, 'forecast.json'), 'utf8');
  const data = JSON.parse(raw) as Partial<Forecast>;
  if (typeof data.text !== 'string' || typeof data.price_label !== 'string' ||
      typeof data.target_label !== 'string') {
    throw new Error('forecast.json is missing text, price_label or target_label');
  }
  return data as Forecast;
}

function checkForecast(f: Forecast): number {
  const count = [...f.text].length; // code points, the way the gate counts
  if (count < 1 || f.text.trim() === '') {
    throw new Error('forecast text is empty');
  }
  if (count > 280) {
    throw new Error(`forecast text is ${count} characters, over the 280 limit`);
  }
  if (!f.text.includes(f.price_label)) {
    throw new Error(`forecast text does not name its price (${f.price_label})`);
  }
  if (!f.text.includes(f.target_label)) {
    throw new Error(`forecast text does not name its target hour (${f.target_label})`);
  }
  return count;
}

const forecast = loadForecast();
const count = checkForecast(forecast);

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, 'entry.txt');
writeFileSync(outPath, forecast.text, { encoding: 'utf8', mode: 0o644 });
// The sandbox may run under any umask; pin the mode so the grader
// can always read the artifact back.
chmodSync(outPath, 0o644);

// Read the artifact back and prove it survived the round trip intact:
// same text, same code-point count, still inside the gate's limits.
const written = readFileSync(outPath, 'utf8');
if (written !== forecast.text || [...written].length !== count) {
  throw new Error('entry.txt on disk does not match the checked forecast');
}
console.error(`main.ts: wrote ${outPath} (${count}/280 characters)`);

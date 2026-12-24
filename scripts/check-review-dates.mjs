/**
 * Fail when a claim in ACCURACY.md is past its next review date.
 *
 * Usage: node scripts/check-review-dates.mjs [--today YYYY-MM-DD] [--register path]
 * Prints one Markdown bullet per problem and exits 1 if there are any.
 */
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function reviewProblems(register, today) {
  const rows = register.split('\n').filter(line => /^\| \d+ \|/.test(line));
  if (rows.length === 0) return ['No register rows found.'];
  return rows.flatMap(row => {
    const cells = row.split('|').map(cell => cell.trim());
    const label = `Row ${cells[1]}: ${cells[2].slice(0, 90)}`;
    // Column 6 may carry a note, but must contain exactly one review date.
    const dates = cells[6]?.match(/\d{4}-\d{2}-\d{2}/g) ?? [];
    if (dates.length !== 1) return [`${label} (needs exactly one review date)`];
    return dates[0] < today ? [`${label} (review was due ${dates[0]}, last verified ${cells[4]})`] : [];
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const option = name => {
    const at = process.argv.indexOf(name);
    return at < 0 ? undefined : process.argv[at + 1];
  };
  const today = option('--today') ?? new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today)) throw new Error('--today must be YYYY-MM-DD');
  const path = option('--register') ?? new URL('../ACCURACY.md', import.meta.url);
  const problems = reviewProblems(readFileSync(path, 'utf8'), today);
  for (const problem of problems) console.log(`- ${problem}`);
  if (problems.length > 0) process.exitCode = 1;
  else console.log(`Every register row is within its review date on ${today}.`);
}

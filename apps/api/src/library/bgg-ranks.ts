/**
 * Reading of the BoardGameGeek ranks dump (`boardgames_ranks.csv`, https://boardgamegeek.com/data_dumps/bg_ranks):
 * one row per ranked thing, with at least the columns `id`, `rank` and `is_expansion`.
 */

/** Splits one CSV line, honouring double-quoted fields (`"a, b"`) and escaped quotes (`""`) */
export function csvFields(line: string): string[] {
  const fields: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quoted) {
      if (c === '"' && line[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      fields.push(field);
      field = '';
    } else field += c;
  }
  fields.push(field);
  return fields;
}

/** BGG ids of the `count` best ranked games (expansions and unranked rows left out), best first */
export function topRankedIds(csv: string, count: number): number[] {
  const [header, ...rows] = csv.split(/\r?\n/).filter((l) => l.trim());
  if (!header) throw new Error('Empty ranks file');
  const cols = csvFields(header).map((c) => c.trim().toLowerCase());
  const at = (name: string) => {
    const i = cols.indexOf(name);
    if (i < 0) throw new Error(`Ranks file without a "${name}" column`);
    return i;
  };
  const [idCol, rankCol, expCol] = [at('id'), at('rank'), at('is_expansion')];
  return rows
    .map(csvFields)
    .map((f) => ({ id: Number(f[idCol]), rank: Number(f[rankCol]), expansion: f[expCol]?.trim() === '1' }))
    .filter((r) => Number.isInteger(r.id) && r.id > 0 && r.rank > 0 && !r.expansion)
    .sort((a, b) => a.rank - b.rank)
    .slice(0, count)
    .map((r) => r.id);
}

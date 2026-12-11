/**
 * Lignes SQL des repères (table blackwire.benchmarks), générées depuis benchmarks.ts,
 * qui reste la source unique des valeurs.
 */
import { AXES, FRAMEWORK_VERSION } from "./framework.ts";
import { ZONES, type BenchmarkSet } from "./benchmarks.ts";

export function benchmarksSql(): string {
  const q = (s: string) => `'${s.replace(/'/g, "''")}'`;
  const rows: string[] = [];
  const add = (zone: string, sector: string, set: BenchmarkSet) => {
    const sources = q(JSON.stringify(set.sources));
    const entries: [string, (typeof set)["global"]][] = [["global", set.global], ...AXES.map((a) => [a.id, set.axes[a.id]] as [string, (typeof set)["global"]])];
    for (const [axis, v] of entries) {
      rows.push(`  (${q(zone)}, ${q(sector)}, ${q(axis)}, ${v.value}, ${v.low}, ${v.high}, ${q(v.status)}, ${q(v.note)}, ${sources}::jsonb, ${q(FRAMEWORK_VERSION)})`);
    }
  };
  for (const z of ZONES) {
    add(z.zone, "tous", z.all);
    for (const [sector, set] of Object.entries(z.sectors)) if (set) add(z.zone, sector, set);
  }

  return [
    "insert into blackwire.benchmarks (zone, sector_id, axis, value, low, high, status, note, sources, framework_version) values",
    rows.join(",\n"),
    "on conflict (zone, sector_id, axis) do update set",
    "  value = excluded.value, low = excluded.low, high = excluded.high, status = excluded.status,",
    "  note = excluded.note, sources = excluded.sources, framework_version = excluded.framework_version, updated_at = now();",
  ].join("\n");
}

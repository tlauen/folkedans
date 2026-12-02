/** Explicit upgrade of checked source files; pass the previous exported catalog.
 * Preview: node --experimental-strip-types scripts/update-melody-bases.ts old.json
 * Apply:   append --apply. The transaction preserves editorial choices and feedback.
 */
import { readFile } from "node:fs/promises";
import { transaction } from "../lib/db.ts";
import { upgradeMelodyBases } from "../lib/melody-seed.ts";
import tracks from "../data/melodiar.json" with { type: "json" };

const file = process.argv[2];
if (!file || process.argv.slice(3).some((arg) => arg !== "--apply"))
  throw Error("Oppgi førkatalogen og eventuelt --apply.");
const previous = JSON.parse(await readFile(file, "utf8"));
if (
  !Array.isArray(previous) ||
  previous.length !== tracks.length ||
  new Set(previous.map((t) => t.id)).size !== tracks.length ||
  tracks.some((t) => !previous.some((p) =>
    p.id === t.id &&
    /^base-[a-f0-9]{64}$/.test(p.revision) &&
    Number.isFinite(p.beat_unit),
  ))
) throw Error("Ugyldig førkatalog.");

const result = await transaction(async (db) => {
  if (process.argv.includes("--apply")) return upgradeMelodyBases(db, previous);
  const currentTracks = await db.query(
    "SELECT id,active_revision,beat_unit FROM melody_tracks ORDER BY id",
  );
  return currentTracks.rows.map((current) => {
    const old = previous.find((t) => t.id === current.id);
    const next = tracks.find((t) => t.id === current.id);
    return {
      id: current.id,
      change: old?.revision !== next?.revision,
      eligible: current.active_revision === old?.revision &&
        current.beat_unit === old?.beat_unit,
    };
  });
});
console.log(JSON.stringify(result, null, 2));

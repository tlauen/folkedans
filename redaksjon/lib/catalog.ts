import archive from "../data/arkiv.json";
import type { Entity, Kind } from "./domain.ts";
export const seed = archive;
export function catalog(q = "", kind?: Kind) {
  const needle = q.trim().toLocaleLowerCase("nn");
  const counts = new Map<string, number>();
  for (const link of archive.links)
    counts.set(link.entity_id, (counts.get(link.entity_id) || 0) + 1);
  return (archive.entities as unknown as Entity[])
    .filter(
      (e) =>
        (!kind || e.kind === kind) &&
        (!needle ||
          [e.label, ...e.aliases].some((v) =>
            v.toLocaleLowerCase("nn").includes(needle),
          )),
    )
    .map((e) => ({ ...e, count: counts.get(e.id) || 0 }));
}

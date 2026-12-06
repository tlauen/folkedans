import { createHash } from "node:crypto";
import { z } from "zod";
import { AppError } from "./store.ts";
const number = z.number().finite().min(0);
const token = z.union([
  z.object({ kind: z.literal("bar"), start: number }),
  z
    .object({
      kind: z.enum(["syllable", "pause"]),
      text: z.string().max(100).nullable(),
      signs: z.array(z.string().regex(/^[.|-]+$/)).max(20),
      tuplets: z
        .array(z.union([z.boolean(), z.number().int().min(0).max(3)]))
        .max(20)
        .optional(),
      start: number,
      end: number,
    })
    .passthrough(),
]);
export function cleanScansion(html: string, original: string) {
  try {
    const base = JSON.parse(original),
      input = JSON.parse(html);
    const data = z
      .object({
        duration: number.positive(),
        verses: z
          .array(
            z
              .object({
                number: z.number().int().positive(),
                start: number,
                duration: number,
                lines: z
                  .array(
                    z
                      .object({
                        chorus: z.boolean().optional(),
                        tokens: z.array(token).max(300),
                      })
                      .passthrough(),
                  )
                  .max(100),
              })
              .passthrough(),
          )
          .min(1)
          .max(500),
        events: z
          .array(
            z
              .object({
                start: number,
                duration: number.positive(),
                midi: z.number().int().min(0).max(127).nullable(),
                optional_pickup: z.boolean().optional(),
              })
              .passthrough(),
          )
          .max(50000),
      })
      .passthrough()
      .parse(input.karaoke);
    if (
      data.duration !== base.karaoke.duration ||
      data.verses.length !== base.karaoke.verses.length
    )
      throw Error("Vers og samla lengd må vere som i grunnlaget.");
    for (let i = 0; i < data.verses.length; i++) {
      const v = data.verses[i],
        old = base.karaoke.verses[i];
      if (
        v.number !== old.number ||
        v.start !== old.start ||
        v.duration !== old.duration
      )
        throw Error("Versgrenser må vere som i grunnlaget.");
      let end = v.start;
      for (const line of v.lines)
        for (const t of line.tokens) {
          if (t.kind === "bar") continue;
          if (
            t.start < v.start ||
            t.end > v.start + v.duration + 0.001 ||
            t.end < t.start ||
            t.start < end - 0.001
          )
            throw Error(
              "Stavingane må stå i tidsrekkjefølgje innanfor verset.",
            );
          end = t.end;
        }
      // Source links and crop geometry are immutable editorial evidence.
      base.karaoke.verses[i] = {
        ...old,
        lines: v.lines.map((l) => ({
          chorus: l.chorus || false,
          tokens: l.tokens.map((t) =>
            t.kind === "bar"
              ? { kind: t.kind, start: t.start }
              : {
                  kind: t.kind,
                  text: t.text,
                  signs: t.signs,
                  tuplets: t.tuplets,
                  start: t.start,
                  end: t.end,
                },
          ),
        })),
      };
    }
    let start = 0;
    for (const e of data.events) {
      if (e.start < start || e.start + e.duration > data.duration + 0.001)
        throw Error("Notane må stå i tidsrekkjefølgje innanfor songen.");
      start = e.start;
    }
    base.karaoke.events = data.events.map((e, i) => ({
      ...base.karaoke.events?.[i],
      start: e.start,
      duration: e.duration,
      midi: e.midi,
      optional_pickup: e.optional_pickup || false,
    }));
    base.feedback = {
      ...base.feedback,
      revision:
        "scansion-" +
        createHash("sha256").update(JSON.stringify(base.karaoke)).digest("hex"),
    };
    return JSON.stringify(base);
  } catch (error) {
    throw new AppError(
      error instanceof Error && !("issues" in error)
        ? error.message
        : "Skanderinga har ugyldige felt eller rytmeteikn.",
    );
  }
}

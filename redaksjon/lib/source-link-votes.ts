import { createHmac } from "node:crypto";
import { z } from "zod";
import { transaction } from "./db.ts";
import { AppError } from "./store.ts";
const inputSchema = z
  .object({
    id: z.string().regex(/^[a-zA-Z0-9-]{1,100}$/),
    revision: z.number().int().positive(),
    voter_id: z.uuid(),
    rating: z.enum(["yes", "no"]),
  })
  .strict();
export async function voteSourceLink(input: unknown, rateKey: string) {
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success)
    throw new AppError("Kontroller røysta og last sida på nytt.");
  const v = parsed.data,
    secret = process.env.NEON_AUTH_COOKIE_SECRET;
  if (!secret)
    throw new AppError("Røystetenesta er mellombels utilgjengeleg.", 503);
  const hash = (text: string) =>
    createHmac("sha256", secret).update(text).digest("hex");
  const voter = hash(`source-vote:${v.id}:${v.revision}:${v.voter_id}`);
  return transaction(async (db) => {
    const link = (
      await db.query<{
        id: string;
        target_revision: number;
        status: string;
        record_id: string;
      }>(
        "SELECT id,target_revision,status,record_id FROM source_links WHERE id=$1 FOR UPDATE",
        [v.id],
      )
    ).rows[0];
    if (!link || link.status === "rejected")
      throw new AppError("Denne kjeldekoplinga er ikkje tilgjengeleg.", 404);
    if (link.target_revision !== v.revision)
      throw new AppError(
        "Lenkja er retta sidan du opna sida. Last sida på nytt før du røystar.",
        409,
      );
    const prior = (
      await db.query<{ rating: string }>(
        "SELECT rating FROM source_link_votes WHERE link_id=$1 AND target_revision=$2 AND voter_hash=$3",
        [v.id, v.revision, voter],
      )
    ).rows[0];
    if (prior?.rating !== v.rating) {
      const bucket = Math.floor(Date.now() / 3600000),
        key = hash(`source-vote-rate:${Math.floor(bucket / 24)}:${rateKey}`);
      const uses = (
        await db.query<{ uses: number }>(
          "INSERT INTO rate_limits VALUES($1,$2,1) ON CONFLICT(key,bucket) DO UPDATE SET uses=rate_limits.uses+1 RETURNING uses",
          [key, bucket],
        )
      ).rows[0].uses;
      if (uses > 240)
        throw new AppError(
          "Det er sendt mange røyster. Prøv igjen seinare.",
          429,
        );
      await db.query("DELETE FROM rate_limits WHERE bucket<$1", [bucket - 48]);
      await db.query(
        `INSERT INTO source_link_votes(link_id,target_revision,voter_hash,rating) VALUES($1,$2,$3,$4)
     ON CONFLICT(link_id,target_revision,voter_hash) DO UPDATE SET rating=$4,updated_at=now()`,
        [v.id, v.revision, voter, v.rating],
      );
    }
    const totals = (
      await db.query<{ up: number; down: number }>(
        "SELECT count(*) FILTER(WHERE rating='yes')::int AS up,count(*) FILTER(WHERE rating='no')::int AS down FROM source_link_votes WHERE link_id=$1 AND target_revision=$2",
        [v.id, v.revision],
      )
    ).rows[0];
    const record = (
      await db.query<{ bin: string }>(
        "SELECT metadata->>'bin' AS bin FROM records WHERE id=$1",
        [link.record_id],
      )
    ).rows[0];
    return {
      id: v.id,
      revision: v.revision,
      rating: v.rating,
      ...totals,
      bin: record.bin,
    };
  });
}

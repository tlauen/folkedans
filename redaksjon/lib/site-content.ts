import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import { z } from "zod";
import sanitizeHtml from "sanitize-html";
import { cleanScansion } from "./scansion-content.ts";
import { rows, transaction } from "./db.ts";
import { AppError } from "./store.ts";
import { mayAccessSite, type EditorialSite, type Editor } from "./domain.ts";
export type ContentBlock = {
  id: string;
  source_hash: string;
  label: string;
  html: string;
  format?: "html" | "scansion" | "lyrics";
};
export type ContentPage = {
  title: string;
  site: EditorialSite;
  blocks: ContentBlock[];
};
export type ContentEdit = {
  id: string;
  page_path: string;
  source_hash: string;
  draft_html: string;
  published_html: string | null;
  version: number;
};
let source: Record<string, ContentPage> | undefined;
export function contentCatalog() {
  return (source ??= JSON.parse(
    gunzipSync(
      readFileSync(process.cwd() + "/data/sideinnhald.json.gz"),
    ).toString(),
  ) as Record<string, ContentPage>);
}
export function contentPage(path: string) {
  return contentCatalog()[path] || null;
}
function blockAt(path: string, id: string) {
  const page = contentPage(path),
    block = page?.blocks.find((b) => b.id === id);
  if (!page || !block)
    throw new AppError("Innhaldet er endra. Last sida på nytt.", 409);
  return { page, block };
}
function cleanLyrics(text: string) {
  if (!text.trim() || text.length > 100000)
    throw new AppError("Songteksten er tom eller for lang.");
  if (/(?:javascript|data|vbscript)\s*:/i.test(text))
    throw new AppError("Bruk vanlege http- eller https-lenkjer i songteksten.");
  return text;
}
export function cleanContent(html: string) {
  if (html.length > 100000) throw new AppError("Teksten er for lang.");
  return sanitizeHtml(html, {
    allowedTags: [
      "p",
      "br",
      "em",
      "strong",
      "b",
      "i",
      "u",
      "s",
      "sup",
      "sub",
      "span",
      "a",
      "namn",
      "dato",
      "samlar",
      "kjelde",
      "stad",
      "signatur",
    ],
    allowedAttributes: {
      a: ["href", "name"],
      span: ["lang"],
      p: ["class"],
      "*": ["lang"],
    },
    allowedClasses: { p: ["chorus"] },
    allowedSchemes: ["http", "https", "mailto"],
    allowProtocolRelative: false,
    transformTags: {
      div: "p",
      a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer" }),
    },
  });
}
async function actor(
  db: import("pg").PoolClient,
  email: string,
  site: EditorialSite,
  publish = false,
) {
  const user = (
    await db.query<Editor>(
      "SELECT * FROM editors WHERE email=$1 AND active FOR SHARE",
      [email],
    )
  ).rows[0];
  if (
    !user ||
    !mayAccessSite(user, site) ||
    (publish &&
      user.role !== "admin" &&
      !(site === "folkedans"
        ? user.can_publish_folkedans
        : user.can_publish &&
          ["person", "source", "place"].every((kind) =>
            user.domains.includes(kind as "person" | "source" | "place"),
          )))
  )
    throw new AppError("Du har ikkje tilgang til denne handlinga.", 403);
  return user;
}
export async function pageEdits(path: string) {
  return rows<ContentEdit>(
    "SELECT id,page_path,source_hash,draft_html,published_html,version FROM content_edits WHERE page_path=$1 OR id=ANY($2::text[])",
    [path, contentPage(path)?.blocks.map((b) => b.id) || []],
  );
}
export async function publishedContent(path: string) {
  const page = contentPage(path);
  if (!page) return [];
  return (
    await rows<{
      id: string;
      source_hash: string;
      html: string;
      version: number;
    }>(
      "SELECT id,source_hash,published_version AS version,published_html AS html FROM content_edits WHERE page_path=$1 AND published_html IS NOT NULL",
      [path],
    )
  ).filter((e) =>
    page.blocks.some(
      (b) =>
        b.id === e.id &&
        b.source_hash === e.source_hash &&
        !["scansion", "lyrics"].includes(b.format || "html"),
    ),
  );
}
export async function saveContent(
  email: string,
  input: {
    path: string;
    id: string;
    version: number;
    html: string;
    reason: string;
    publish: boolean;
  },
) {
  const { page, block } = blockAt(input.path, input.id);
  if (!input.reason.trim() || input.reason.length > 2000)
    throw new AppError("Skriv ei kort grunngjeving.");
  const html =
    block.format === "scansion"
      ? cleanScansion(input.html, block.html)
      : block.format === "lyrics"
        ? cleanLyrics(input.html)
        : cleanContent(input.html);
  return transaction(async (db) => {
    const user = await actor(db, email, page.site, input.publish);
    await db.query("SELECT pg_advisory_xact_lock(hashtext($1))", [
      "content:" + block.id,
    ]);
    const before = (
      await db.query<ContentEdit>(
        "SELECT * FROM content_edits WHERE id=$1 FOR UPDATE",
        [block.id],
      )
    ).rows[0];
    if ((before?.version || 0) !== input.version)
      throw new AppError(
        "Innhaldet er endra av ein annan redaktør. Last sida på nytt.",
        409,
      );
    const after = (
      await db.query<ContentEdit>(
        `INSERT INTO content_edits(id,page_path,site,source_hash,draft_html,published_html,published_version) VALUES($1,$2,$3,$4,$5,$6,CASE WHEN $7 THEN 1 ELSE NULL END)
      ON CONFLICT(id) DO UPDATE SET draft_html=$5,published_html=CASE WHEN $7 THEN $5 ELSE content_edits.published_html END,published_version=CASE WHEN $7 THEN content_edits.version+1 ELSE content_edits.published_version END,version=content_edits.version+1,updated_at=now() RETURNING *`,
        [
          block.id,
          input.path,
          page.site,
          block.source_hash,
          html,
          input.publish ? html : null,
          input.publish,
        ],
      )
    ).rows[0];
    await db.query(
      "INSERT INTO content_history(content_id,actor_id,event,before_state,after_state,reason) VALUES($1,$2,$3,$4,$5,$6)",
      [
        block.id,
        user.id,
        input.publish ? "Publisert" : "Utkast lagra",
        JSON.stringify(before || { html: block.html }),
        JSON.stringify(after),
        input.reason.trim(),
      ],
    );
    return after;
  });
}
export const feedbackInput = z.object({
  submission_id: z.uuid(),
  path: z.string().max(500),
  target_id: z.string().max(160).default(""),
  comment: z.string().trim().min(1).max(5000),
  contact_name: z.string().trim().max(200).default(""),
  contact_email: z.union([z.literal(""), z.email()]).default(""),
  wants_credit: z.boolean().default(false),
  context: z
    .object({
      track_id: z.string().max(100).optional(),
      revision: z.string().max(100).optional(),
      verse: z.number().int().positive().optional(),
      tempo: z.number().int().min(40).max(160).optional(),
      beat: z.number().finite().min(0).optional(),
      content_version: z.number().int().min(0).optional(),
      group_id: z.string().max(100).optional(),
      scansion_revision: z.string().max(100).optional(),
      excerpt: z.string().max(500).optional(),
    })
    .default({}),
});
export async function createSiteFeedback(input: unknown, rateKey: string) {
  const parsed = feedbackInput.safeParse(input);
  if (!parsed.success)
    throw new AppError("Kontroller kommentaren og kontaktopplysningane.");
  const v = parsed.data,
    page = contentPage(v.path);
  if (!page) throw new AppError("Sida finst ikkje i innhaldsregisteret.", 404);
  if (v.wants_credit && !v.contact_name)
    throw new AppError("Skriv namnet ditt dersom du ønskjer kreditering.");
  let label = "Heile sida",
    sourceHash = "";
  if (v.target_id && !["melody", "tempo", "scansion"].includes(v.target_id)) {
    const { block } = blockAt(v.path, v.target_id);
    label = block.label;
    sourceHash = block.source_hash;
  } else if (v.target_id) {
    if (
      page.site !== "folkedans" ||
      !(v.path.startsWith("/melodi/") || v.path.includes("/syng-med/"))
    )
      throw new AppError("Denne sida har ikkje ein melodispelar.");
    if (!v.context.track_id || !v.context.revision)
      throw new AppError("Melodiversjonen manglar. Last spelaren på nytt.");
    label = {
      melody: "Melodi og notar",
      tempo: "Tempo",
      scansion: "Skandering",
    }[v.target_id]!;
  }
  return transaction(async (db) => {
    if (["melody", "tempo", "scansion"].includes(v.target_id)) {
      const version = await db.query(
        "SELECT v.id,t.group_id FROM melody_versions v JOIN melody_tracks t ON t.id=v.track_id WHERE v.id=$1 AND v.track_id=$2 AND v.status='approved' AND t.group_id=$3",
        [v.context.revision, v.context.track_id, v.path.split("/")[2]],
      );
      if (!version.rows.length)
        throw new AppError(
          "Melodiversjonen er endra. Last spelaren på nytt.",
          409,
        );
      v.context.group_id = version.rows[0].group_id;
    }
    const prior = (
      await db.query("SELECT id FROM site_feedback WHERE submission_id=$1", [
        v.submission_id,
      ])
    ).rows[0];
    if (prior) return prior.id;
    const bucket = Math.floor(Date.now() / 3600000),
      key = createHash("sha256")
        .update(process.env.NEON_AUTH_COOKIE_SECRET || "site-content-test")
        .update("site-feedback:" + rateKey)
        .digest("hex");
    const uses = (
      await db.query(
        "INSERT INTO rate_limits VALUES($1,$2,1) ON CONFLICT(key,bucket) DO UPDATE SET uses=rate_limits.uses+1 RETURNING uses",
        [key, bucket],
      )
    ).rows[0].uses;
    if (uses > 12)
      throw new AppError(
        "Det er sendt mange tilbakemeldingar. Prøv igjen seinare.",
        429,
      );
    await db.query("DELETE FROM rate_limits WHERE bucket<$1", [bucket - 48]);
    return (
      await db.query(
        `INSERT INTO site_feedback(submission_id,site,page_path,target_id,target_label,source_hash,context,comment,contact_name,contact_email,wants_credit) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ON CONFLICT(submission_id) DO UPDATE SET submission_id=EXCLUDED.submission_id RETURNING id`,
        [
          v.submission_id,
          page.site,
          v.path,
          v.target_id,
          label,
          sourceHash,
          JSON.stringify(v.context),
          v.comment,
          v.contact_name,
          v.contact_email,
          v.wants_credit,
        ],
      )
    ).rows[0].id as string;
  });
}
export async function siteFeedback(site: EditorialSite, path?: string) {
  return rows<{
    id: string;
    page_path: string;
    target_id: string;
    target_label: string;
    comment: string;
    contact_name: string;
    contact_email: string;
    wants_credit: boolean;
    context: {
      track_id?: string;
      group_id?: string;
      verse?: number;
      excerpt?: string;
      scansion_revision?: string;
    };
    status: string;
    decision: string;
    created_at: string;
  }>(
    "SELECT id,page_path,target_id,target_label,comment,contact_name,contact_email,wants_credit,context,status,decision,created_at FROM site_feedback WHERE site=$1 AND ($2::text IS NULL OR page_path=$2) ORDER BY created_at DESC LIMIT 200",
    [site, path || null],
  );
}
export async function decideSiteFeedback(
  email: string,
  id: string,
  status: string,
  decision: string,
) {
  if (
    !["new", "reviewing", "resolved", "rejected"].includes(status) ||
    decision.length > 2000
  )
    throw new AppError("Ugyldig vurdering.");
  return transaction(async (db) => {
    const row = (
      await db.query("SELECT * FROM site_feedback WHERE id=$1 FOR UPDATE", [id])
    ).rows[0];
    if (!row) throw new AppError("Tilbakemeldinga finst ikkje.", 404);
    const user = await actor(db, email, row.site);
    await db.query(
      "UPDATE site_feedback SET status=$2,decision=$3 WHERE id=$1",
      [id, status, decision],
    );
    await db.query(
      "INSERT INTO audit(actor_id,event,before_state,after_state,note) VALUES($1,'Tilbakemelding vurdert',$2,$3,$4)",
      [
        user.id,
        JSON.stringify({ id, status: row.status }),
        JSON.stringify({ id, status }),
        decision,
      ],
    );
  });
}

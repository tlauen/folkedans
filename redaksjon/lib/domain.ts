import { z } from "zod";
export const kinds = ["person", "source", "place"] as const;
export type Kind = (typeof kinds)[number];
export const kindNames: Record<Kind, string> = {
  person: "Personar",
  source: "Kjelder",
  place: "Geografi",
};
export const roleNames: Record<string, string> = {
  collector: "Oppskrivar / innsamlar",
  singer: "Songar / tradisjonsberar",
  source: "Kjeldetilvising",
  place: "Stad",
};
export const statuses: Record<string, string> = {
  new: "Nytt",
  reviewing: "Under vurdering",
  needs_info: "Treng dokumentasjon",
  approved: "Godkjent",
  rejected: "Avvist",
  published: "Vent på publisering",
  queued: "Vent på publisering",
  publishing: "Blir publisert",
  live: "Publisert i Balladearkivet",
  failed: "Publisering feila",
  superseded: "Erstatta av nyare endring",
  undo_queued: "Oppheving ventar på publisering",
  undo_publishing: "Oppheving blir publisert",
  reverted: "Oppheva",
};
export type Entity = {
  id: string;
  kind: Kind;
  label: string;
  aliases: string[];
  details: Record<string, string>;
  version: number;
  public_path: string;
  active: boolean;
  merged_into: string | null;
  count?: number;
};
export const editorialSites = ["folkedans", "balladearkivet"] as const;
export type EditorialSite = (typeof editorialSites)[number];
export const editorialSiteNames: Record<EditorialSite, string> = {
  folkedans: "folkedans.net",
  balladearkivet: "Balladearkivet",
};
export type Editor = {
  id: string;
  email: string;
  name: string;
  role: "admin" | "editor";
  domains: Kind[];
  can_publish: boolean;
  sites: EditorialSite[];
  can_publish_folkedans: boolean;
  active: boolean;
};
export type Proposal = {
  id: string;
  kind: Kind;
  action: "edit" | "merge" | "split" | "create";
  entity_id: string | null;
  target_id: string | null;
  payload: Partial<Entity> & {
    merge_sources?: string[];
    created_entity_id?: string;
  };
  selected_links: string[];
  base_versions: Record<string, number>;
  reason: string;
  evidence: string;
  contact_name: string;
  contact_email: string;
  wants_credit: boolean;
  status: string;
  superseded_by?: string | null;
  publication_revision?: string | null;
  published_at?: string | null;
  decision: string;
  author_id: string | null;
  reviewer_id: string | null;
  created_at: string;
};
export const recordFeedbackIssues = [
  "title",
  "tsb",
  "both",
  "person",
  "source",
  "place",
  "other",
] as const;
export type RecordFeedbackIssue = (typeof recordFeedbackIssues)[number];
export const recordFeedbackStatuses = [
  "new",
  "reviewing",
  "resolved",
  "rejected",
  "closed",
] as const;
export type RecordFeedbackStatus = (typeof recordFeedbackStatuses)[number];
export function recordFeedbackMatchesStatus(
  status: RecordFeedbackStatus,
  filter: string,
) {
  return (
    filter === "all" ||
    (filter === "open"
      ? status === "new" || status === "reviewing"
      : status === filter)
  );
}
export type RecordFeedback = {
  id: string;
  record_id: string;
  record_title: string;
  record_url: string;
  record_bin: string;
  record_tsb: string;
  issue: RecordFeedbackIssue;
  reason: string;
  evidence: string;
  contact_name: string;
  contact_email: string;
  status: RecordFeedbackStatus;
  decision: string;
  created_at: string;
  updated_at: string;
};
export const recordFeedbackInput = z.object({
  record_id: z.string().trim().min(1).max(80),
  issue: z.enum(recordFeedbackIssues),
  reason: z
    .string()
    .trim()
    .min(10, "Forklar bidraget eller tilbakemeldinga med minst ti teikn.")
    .max(10000),
  evidence: z.string().trim().max(10000),
  contact_name: z.string().trim().max(150),
  contact_email: z
    .string()
    .trim()
    .max(254)
    .refine(
      (v) => v === "" || z.email().safeParse(v).success,
      "Oppgi ei gyldig e-postadresse.",
    ),
});
export const detailsFields: Record<Kind, [string, string][]> = {
  person: [
    ["roller", "Roller"],
    ["levetid", "Levetid"],
    ["merknad", "Merknad"],
  ],
  source: [
    ["arkiv", "Arkiv"],
    ["samling", "Samling"],
    ["bok", "Bok / tittel"],
    ["band", "Band"],
    ["utgåve", "Utgåve / årstal"],
    ["merknad", "Merknad"],
  ],
  place: [
    ["bygd", "Bygd / lokalt stadnamn"],
    ["distrikt", "Distrikt / dalføre"],
    ["historiskFylke", "Historisk fylke"],
    ["dagensFylke", "Dagens fylke"],
    ["historiskOmrade", "Historisk område"],
    ["dagensKommune", "Dagens kommune"],
    ["merknad", "Merknad"],
  ],
};
// Berre felt som framleis er i bruk, også når eldre oppføringar blir redigerte.
export function editableDetails(kind: Kind, details: Record<string, string>) {
  return Object.fromEntries(
    detailsFields[kind]
      .filter(([key]) => key in details)
      .map(([key]) => [key, details[key]]),
  );
}
export function mayAccessSite(user: Editor, site: EditorialSite) {
  return user.active && user.sites.includes(site);
}
export function mayManageEditors(user: Editor) {
  return (
    user.role === "admin" &&
    mayAccessSite(user, "folkedans") &&
    mayAccessSite(user, "balladearkivet")
  );
}
export function mayPublishMelodies(user: Editor) {
  return (
    mayAccessSite(user, "folkedans") &&
    (user.role === "admin" || user.can_publish_folkedans)
  );
}
export function editorStartPage(user: Editor) {
  if (user.sites.length === 1)
    return user.sites[0] === "folkedans" ? "/melodiar" : "/framlegg";
  return "/oversikt";
}
export function mayEdit(user: Editor, kind: Kind) {
  return (
    mayAccessSite(user, "balladearkivet") &&
    (user.role === "admin" || user.domains.includes(kind))
  );
}
export function mayPublish(user: Editor, kind: Kind) {
  return mayEdit(user, kind) && (user.role === "admin" || user.can_publish);
}
export function publicCredit(name: string, consent: boolean) {
  return consent ? name.trim() : null;
}
export const proposalInput = z
  .object({
    kind: z.enum(kinds),
    action: z.enum(["edit", "merge", "split", "create"]),
    entity_id: z.string().max(80).nullable(),
    target_id: z.string().max(80).nullable(),
    payload: z.object({
      label: z.string().trim().min(1, "Oppgi eit namn.").max(300),
      aliases: z.array(z.string().trim().max(300)).max(100),
      details: z.record(z.string(), z.string().max(3000)),
      merge_sources: z
        .array(z.string().min(1).max(80))
        .min(1)
        .max(499)
        .optional(),
    }),
    selected_links: z.array(z.string().max(100)).max(15000),
    base_versions: z.record(z.string(), z.number().int().positive()),
    reason: z
      .string()
      .trim()
      .min(10, "Skriv ei kort fagleg grunngjeving på minst ti teikn.")
      .max(10000),
    evidence: z.string().trim().max(10000),
    contact_name: z.string().trim().max(150),
    contact_email: z
      .string()
      .trim()
      .max(254)
      .refine(
        (v) => v === "" || z.email().safeParse(v).success,
        "Oppgi ei gyldig e-postadresse.",
      ),
    wants_credit: z.boolean(),
  })
  .superRefine((p, ctx) => {
    if (p.wants_credit && !p.contact_name)
      ctx.addIssue({
        code: "custom",
        path: ["contact_name"],
        message: "Oppgi namn dersom du ønskjer offentleg kreditering.",
      });
    if (p.action !== "create" && !p.entity_id)
      ctx.addIssue({
        code: "custom",
        path: ["entity_id"],
        message: "Vel ei oppføring.",
      });
    if (p.action === "merge" && (!p.target_id || p.target_id === p.entity_id))
      ctx.addIssue({
        code: "custom",
        path: ["target_id"],
        message: "Vel ei anna oppføring å slå saman med.",
      });
    if (p.action === "split" && !p.selected_links.length)
      ctx.addIssue({
        code: "custom",
        path: ["selected_links"],
        message:
          "Vel kva oppskrifter som skal flyttast til den nye oppføringa.",
      });
    if (p.payload.merge_sources) {
      const sources = p.payload.merge_sources;
      if (
        p.action !== "merge" ||
        !sources.includes(p.entity_id || "") ||
        sources.includes(p.target_id || "") ||
        new Set(sources).size !== sources.length
      )
        ctx.addIssue({
          code: "custom",
          path: ["payload", "merge_sources"],
          message: "Vel ulike oppføringar og eitt mål for samanslåinga.",
        });
    }
    const allowed = new Set(detailsFields[p.kind].map(([key]) => key));
    for (const key of Object.keys(p.payload.details))
      if (!allowed.has(key))
        ctx.addIssue({
          code: "custom",
          path: ["payload", "details"],
          message: "Ukjent opplysningsfelt.",
        });
  });

// Alle oppføringar må låsast og versjonskontrollerast, også i ei fleirsamanslåing.
export function changeEntityIds(
  p: Pick<Proposal, "entity_id" | "target_id" | "payload">,
) {
  return [
    ...new Set(
      [
        p.entity_id,
        ...(p.payload.merge_sources || []),
        p.target_id,
        p.payload.created_entity_id,
      ].filter((id): id is string => Boolean(id)),
    ),
  ];
}

export function canonicalJson(value: unknown): string {
  if (Array.isArray(value))
    return "[" + value.map(canonicalJson).join(",") + "]";
  if (value !== null && typeof value === "object")
    return (
      "{" +
      Object.entries(value)
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([key, v]) => JSON.stringify(key) + ":" + canonicalJson(v))
        .join(",") +
      "}"
    );
  return JSON.stringify(value);
}
export function publicPath(kind: Kind, label: string, id: string) {
  const slug =
    label
      .toLowerCase()
      .replaceAll("æ", "ae")
      .replaceAll("ø", "o")
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "")
      .slice(0, 75) || "oppforing";
  return (
    "/ballade/" +
    {
      person: "personar",
      source: "kjelder/redigert",
      place: "geografi/redigert",
    }[kind] +
    "/" +
    slug +
    "_" +
    id.slice(0, 8) +
    "/"
  );
}

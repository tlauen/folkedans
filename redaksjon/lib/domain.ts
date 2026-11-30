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
  published: "Publisert i redaksjonsregisteret",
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
export type Editor = {
  id: string;
  email: string;
  name: string;
  role: "admin" | "editor";
  domains: Kind[];
  can_publish: boolean;
  active: boolean;
};
export type Proposal = {
  id: string;
  kind: Kind;
  action: "edit" | "merge" | "split" | "create";
  entity_id: string | null;
  target_id: string | null;
  payload: Partial<Entity> & { merge_sources?: string[] };
  selected_links: string[];
  base_versions: Record<string, number>;
  reason: string;
  evidence: string;
  contact_name: string;
  contact_email: string;
  wants_credit: boolean;
  status: string;
  decision: string;
  author_id: string | null;
  reviewer_id: string | null;
  created_at: string;
};
export const detailsFields: Record<Kind, [string, string][]> = {
  person: [
    ["roller", "Roller"],
    ["levetid", "Levetid"],
    ["identifikator", "Ekstern identifikator"],
    ["merknad", "Merknad"],
  ],
  source: [
    ["arkiv", "Arkiv"],
    ["samling", "Samling"],
    ["bok", "Bok / tittel"],
    ["band", "Band"],
    ["utgåve", "Utgåve / årstal"],
    ["identifikator", "Kataloglenkje / identifikator"],
    ["merknad", "Merknad"],
  ],
  place: [
    ["bygd", "Bygd / lokalt stadnamn"],
    ["distrikt", "Distrikt / dalføre"],
    ["historiskFylke", "Historisk fylke"],
    ["dagensFylke", "Dagens fylke"],
    ["historiskOmrade", "Historisk område"],
    ["dagensKommune", "Dagens kommune"],
    ["identifikator", "Stadnamn-ID / kjeldelenkje"],
    ["merknad", "Merknad"],
  ],
};
export function mayEdit(user: Editor, kind: Kind) {
  return user.active && (user.role === "admin" || user.domains.includes(kind));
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
      [p.entity_id, ...(p.payload.merge_sources || []), p.target_id].filter(
        (id): id is string => Boolean(id),
      ),
    ),
  ];
}

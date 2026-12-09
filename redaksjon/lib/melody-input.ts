import { z } from "zod";
export const melodyFeedbackInput = z
  .object({
    track_id: z
      .string()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      .max(100),
    revision: z.string().min(1).max(100),
    content_hash: z.string().regex(/^[a-f0-9]{64}$/),
    rating: z.enum(["right", "wrong"]).nullable(),
    tempo: z.number().int().min(40).max(240).nullable(),
    beat: z.number().finite().min(0).max(4096),
    comment: z.string().trim().max(2000),
    submission_id: z.uuid(),
    scansion: z
      .object({
        song_id: z
          .string()
          .regex(/^[a-z0-9-]+$/)
          .max(100),
        revision: z.string().regex(/^scansion-[a-f0-9]{64}$/),
        verse: z.number().int().positive().max(1000),
        beat: z.number().finite().min(0).max(10000),
      })
      .optional(),
  })
  .refine((v) => v.rating !== null || v.tempo !== null, {
    message: "Vel ei vurdering eller føreslå tempo.",
  })
  .refine((v) => v.rating !== "wrong" || v.comment.length >= 3, {
    message: "Skriv kort kva du meiner er feil.",
  });
export type MelodyFeedbackInput = z.infer<typeof melodyFeedbackInput>;

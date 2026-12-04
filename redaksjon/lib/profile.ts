import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { rows, transaction } from "./db.ts";
import { AppError } from "./store.ts";
import type { Editor } from "./domain.ts";
const emailInput = z.string().trim().toLowerCase().max(254).email();
const nameInput = z.string().trim().min(1).max(150);
const digest = (token: string) =>
  createHash("sha256").update(token).digest("hex");
export const emailChangeCookie = "editor-email-change";
export const emailChangeSeconds = 15 * 60;
type EmailChange = {
  editor_id: string;
  old_email: string;
  new_email: string;
  token_hash: string;
  expires_at: Date;
};
export async function saveOwnName(editorId: string, name: unknown) {
  const parsed = nameInput.safeParse(name);
  if (!parsed.success)
    throw new AppError("Skriv eit namn på mellom 1 og 150 teikn.");
  await transaction(async (db) => {
    const before = (
      await db.query<Editor>(
        "SELECT * FROM editors WHERE id=$1 AND active FOR UPDATE",
        [editorId],
      )
    ).rows[0];
    if (!before) throw new AppError("Redaktørtilgangen er ikkje aktiv.", 403);
    await db.query("UPDATE editors SET name=$2 WHERE id=$1", [
      editorId,
      parsed.data,
    ]);
    await db.query(
      "INSERT INTO audit(actor_id,event,before_state,after_state) VALUES($1,'Eige namn endra',$2,$3)",
      [
        editorId,
        JSON.stringify({ name: before.name }),
        JSON.stringify({ name: parsed.data }),
      ],
    );
  });
}
export async function beginEmailChange(
  editorId: string,
  oldEmail: string,
  newEmail: unknown,
) {
  const parsed = emailInput.safeParse(newEmail);
  if (!parsed.success) throw new AppError("Oppgi ei gyldig e-postadresse.");
  const email = parsed.data;
  if (email === oldEmail)
    throw new AppError("Dette er adressa du brukar frå før.");
  const token = randomBytes(32).toString("base64url");
  try {
    await transaction(async (db) => {
      const editor = (
        await db.query<Editor>(
          "SELECT * FROM editors WHERE id=$1 AND active FOR UPDATE",
          [editorId],
        )
      ).rows[0];
      if (!editor || editor.email !== oldEmail)
        throw new AppError("Logg inn på nytt før du byter e-post.", 403);
      if (
        (await db.query("SELECT id FROM editors WHERE email=$1", [email])).rows
          .length
      )
        throw new AppError(
          "Adressa er allereie knytt til ein annan redaktørkonto.",
        );
      const used = (
        await db.query<{ uses: number }>(
          "INSERT INTO rate_limits VALUES($1,$2,1) ON CONFLICT(key,bucket) DO UPDATE SET uses=rate_limits.uses+1 RETURNING uses",
          ["profile-email:" + editorId, Math.floor(Date.now() / 3600000)],
        )
      ).rows[0].uses;
      if (used > 3)
        throw new AppError(
          "Du har prøvd å byte adresse fleire gonger. Prøv igjen seinare.",
          429,
        );
      await db.query(
        "DELETE FROM editor_email_changes WHERE expires_at<=now()",
      );
      await db.query(
        `INSERT INTO editor_email_changes(editor_id,old_email,new_email,token_hash,expires_at)
    VALUES($1,$2,$3,$4,now()+interval '15 minutes') ON CONFLICT(editor_id) DO UPDATE SET
    old_email=excluded.old_email,new_email=excluded.new_email,token_hash=excluded.token_hash,expires_at=excluded.expires_at,created_at=now()`,
        [editorId, oldEmail, email, digest(token)],
      );
    });
  } catch (error) {
    if ((error as { code?: string }).code === "23505")
      throw new AppError("Adressa er allereie i bruk i eit anna e-postbyte.");
    throw error;
  }
  return { token, email };
}
export async function pendingEmailChange(token: string | undefined) {
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  return (
    (
      await rows<EmailChange>(
        `SELECT c.* FROM editor_email_changes c JOIN editors e ON e.id=c.editor_id
  WHERE c.token_hash=$1 AND c.expires_at>now() AND e.active AND e.email=c.old_email`,
        [digest(token)],
      )
    )[0] || null
  );
}
export async function mayUseEmailChange(
  token: string | undefined,
  targetEmail: string,
  sessionEmail: string | undefined,
) {
  const pending = await pendingEmailChange(token);
  return Boolean(
    pending &&
    pending.old_email === sessionEmail?.trim().toLowerCase() &&
    pending.new_email === targetEmail.trim().toLowerCase(),
  );
}
export async function completeEmailChange(
  token: string | undefined,
  verifiedEmail: string,
  emailVerified: boolean,
) {
  if (!emailVerified)
    throw new AppError("Stadfest den nye adressa med eingongskode først.", 403);
  const pending = await pendingEmailChange(token);
  if (!pending || pending.new_email !== verifiedEmail.trim().toLowerCase())
    throw new AppError(
      "E-postbytet er ugyldig eller har gått ut. Start på nytt.",
      409,
    );
  try {
    await transaction(async (db) => {
      // Use the same lock order as beginEmailChange; never overwrite roles or editorial rights.
      const editor = (
        await db.query<Editor>(
          "SELECT * FROM editors WHERE id=$1 AND active FOR UPDATE",
          [pending.editor_id],
        )
      ).rows[0];
      const current = (
        await db.query<EmailChange>(
          "SELECT * FROM editor_email_changes WHERE editor_id=$1 AND token_hash=$2 AND expires_at>now() FOR UPDATE",
          [pending.editor_id, pending.token_hash],
        )
      ).rows[0];
      if (
        !editor ||
        !current ||
        editor.email !== current.old_email ||
        current.new_email !== verifiedEmail.trim().toLowerCase()
      )
        throw new AppError(
          "E-postbytet er ikkje gyldig lenger. Start på nytt.",
          409,
        );
      await db.query("UPDATE editors SET email=$2 WHERE id=$1", [
        editor.id,
        current.new_email,
      ]);
      await db.query("DELETE FROM editor_email_changes WHERE editor_id=$1", [
        editor.id,
      ]);
      await db.query(
        "INSERT INTO audit(actor_id,event,before_state,after_state) VALUES($1,'Eiga e-postadresse endra',$2,$3)",
        [
          editor.id,
          JSON.stringify({ email: current.old_email }),
          JSON.stringify({ email: current.new_email }),
        ],
      );
    });
  } catch (error) {
    if ((error as { code?: string }).code === "23505")
      throw new AppError(
        "Adressa er allereie knytt til ein annan redaktørkonto.",
      );
    throw error;
  }
}

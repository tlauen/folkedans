import { createRemoteJWKSet, jwtVerify, type JWTPayload } from "jose";
import { AppError } from "./store.ts";
const jwks = createRemoteJWKSet(
  new URL("https://token.actions.githubusercontent.com/.well-known/jwks"),
);
const audience = "https://folkedans-redaksjon.vercel.app";
export function allowedWorkflow(
  p: JWTPayload,
  site: "archive" | "folkedans" = "archive",
) {
  return (
    p.repository === "tlauen/folkedans" &&
    p.repository_id === "1173593103" &&
    p.ref === "refs/heads/main" &&
    p.workflow_ref ===
      `tlauen/folkedans/.github/workflows/${site === "archive" ? "publiser-balladearkivet" : "publiser-folkedans"}.yml@refs/heads/main` &&
    ["schedule", "workflow_dispatch"].includes(String(p.event_name)) &&
    /^\d+$/.test(String(p.run_id))
  );
}
export async function publicationIdentity(
  request: Request,
  site: "archive" | "folkedans" = "archive",
) {
  const token = request.headers
    .get("authorization")
    ?.match(/^Bearer (.+)$/)?.[1];
  if (!token)
    throw new AppError("Publiseringsjobben må identifisere seg.", 401);
  try {
    const { payload } = await jwtVerify(token, jwks, {
      issuer: "https://token.actions.githubusercontent.com",
      audience,
      algorithms: ["RS256"],
    });
    if (!allowedWorkflow(payload, site)) throw Error();
    return String(payload.run_id);
  } catch {
    throw new AppError("Publiseringsjobben har ikkje tilgang.", 403);
  }
}

import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { gzipSync } from "node:zlib";
import { publicationIdentity } from "@/lib/github-identity";
import {
  claimPublication,
  batchForRun,
  recordCommit,
  finishPublication,
} from "@/lib/publication";
import { AppError } from "@/lib/store";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
export async function POST(request: Request) {
  try {
    const runId = await publicationIdentity(request);
    const body = await request.json();
    if (body.operation === "claim") {
      const batch = await claimPublication(runId);
      revalidateTag("archive-publication-pending", { expire: 0 });
      if (!batch) return NextResponse.json({ batch: null });
      return NextResponse.json({
        batch: {
          id: batch.id,
          revision: batch.revision,
          content_hash: batch.content_hash,
        },
      });
    }
    const id = String(body.batch_id || "");
    if (body.operation === "data") {
      const batch = await batchForRun(id, runId);
      return new Response(gzipSync(batch.content), {
        headers: {
          "Content-Type": "application/gzip",
          "Cache-Control": "private, no-store",
        },
      });
    }
    if (body.operation === "committed")
      await recordCommit(id, runId, String(body.commit_sha || ""));
    else if (body.operation === "completed" || body.operation === "failed") {
      await finishPublication(id, runId, body.operation === "failed");
      revalidateTag("archive-publication-pending", { expire: 0 });
      revalidatePath("/api/publication/pending");
      revalidatePath("/framlegg");
      revalidatePath("/publisering");
    } else throw new AppError("Ukjend publiseringshandling.");
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      {
        error:
          e instanceof AppError
            ? e.message
            : "Publiseringstenesta kunne ikkje fullføre førespurnaden.",
      },
      { status: e instanceof AppError ? e.status : 500 },
    );
  }
}

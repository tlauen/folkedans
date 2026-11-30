import { NextResponse, connection } from "next/server";
import { unstable_cache } from "next/cache";
import { hasPendingPublication } from "@/lib/publication";
// Bufre berre databaseoppslaget, ikkje eit ja/nei-svar frå byggjetidspunktet.
// Køendringar tømmer den felles taggen, også når appen blir lagd ut på nytt.
const readPending = unstable_cache(
  hasPendingPublication,
  ["archive-publication-pending"],
  { tags: ["archive-publication-pending"], revalidate: 86400 },
);
export async function GET() {
  await connection();
  const pending = process.env.DATABASE_URL ? await readPending() : false;
  return NextResponse.json(
    { pending },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

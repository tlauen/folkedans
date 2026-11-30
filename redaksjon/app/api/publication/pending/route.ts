import { NextResponse } from "next/server";
import { hasPendingPublication } from "@/lib/publication";
// Ein offentleg, bufra ja/nei-status. Ingen private saksopplysningar blir viste.
// Knappane og publiseringsjobben tømmer denne bufferen når statusen endrar seg.
export const dynamic = "force-static";
export const revalidate = 86400;
export async function GET() {
  const pending = process.env.DATABASE_URL
    ? await hasPendingPublication()
    : false;
  return NextResponse.json({ pending });
}

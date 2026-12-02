import { publicMelodyVersion } from "@/lib/melodies";
import { melodyHeaders, melodyError } from "@/lib/melody-http";
export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string; revision: string }> },
) {
  const { id, revision } = await context.params;
  try {
    const version = await publicMelodyVersion(id, revision);
    return new Response(version.xml, {
      headers: {
        ...melodyHeaders,
        "Content-Type": "application/vnd.recordare.musicxml+xml; charset=utf-8",
        "Content-Disposition": `attachment; filename="${id.replace(/[^a-z0-9-]/g, "")}.musicxml"`,
      },
    });
  } catch (error) {
    return melodyError(error);
  }
}

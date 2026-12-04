import { requireEditor } from "@/lib/auth";
import { mayPublishMelodies } from "@/lib/domain";
import { danceRow } from "@/lib/dances";
import { melodyTracks } from "@/lib/melodies";
import { rows } from "@/lib/db";
import { linkDanceAction } from "@/app/dance-actions";
import { notFound } from "next/navigation";
import { PageTitle } from "@/app/components";
import DanceForm from "../dance-form";
export default async function Edit({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireEditor("folkedans"),
    { id } = await params,
    row = await danceRow(id);
  if (!row) notFound();
  const [tracks, links] = await Promise.all([
    melodyTracks(),
    rows<{ group_id: string }>(
      "SELECT group_id FROM dance_melody_links WHERE row_id=$1",
      [id],
    ),
  ]);
  const groups = [...new Map(tracks.map((t) => [t.group_id, t])).values()];
  return (
    <>
      <PageTitle title={row.data.Namn}>
        <p>Fast rad-ID: {id}</p>
      </PageTitle>
      <section className="card narrow">
        <h2>Føreslå endring</h2>
        <DanceForm row={row} />
      </section>
      <section className="card narrow">
        <h2>Melodiar</h2>
        <p>
          <a href={"/melodiar/ny?rad=" + id}>
            Last opp ein ny melodi til denne rada
          </a>
        </p>
        {links.map((l) => (
          <div key={l.group_id}>
            <p>
              {groups.find((t) => t.group_id === l.group_id)?.title ||
                l.group_id}
            </p>
            {mayPublishMelodies(user) && (
              <form action={linkDanceAction}>
                <input type="hidden" name="row_id" value={id} />
                <input type="hidden" name="category" value={row.category} />
                <input type="hidden" name="group_id" value={l.group_id} />
                <input type="hidden" name="remove" value="1" />
                <button>Fjern melodikopling</button>
              </form>
            )}
          </div>
        ))}
        {mayPublishMelodies(user) && (
          <form action={linkDanceAction} className="editor-form">
            <input type="hidden" name="row_id" value={id} />
            <input type="hidden" name="category" value={row.category} />
            <label>
              Eksisterande melodi
              <select name="group_id" required>
                <option value="">Vel melodi</option>
                {groups.map((t) => (
                  <option key={t.group_id} value={t.group_id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </label>
            <button>Knyt til rada</button>
          </form>
        )}
      </section>
    </>
  );
}

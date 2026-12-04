import { proposeDanceAction } from "@/app/dance-actions";
import { danceFields, categoryNames } from "@/lib/dance-input";
import type { DanceRow } from "@/lib/dances";
export default function DanceForm({
  row,
  category,
}: {
  row?: DanceRow;
  category?: string;
}) {
  return (
    <form className="editor-form" action={proposeDanceAction}>
      <input type="hidden" name="id" value={row?.id || ""} />
      <input type="hidden" name="version" value={row?.version || 0} />
      <label>
        Liste
        <select
          name="category"
          defaultValue={row?.category || category || "songdans"}
        >
          {Object.entries(categoryNames).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      {danceFields.map((k) => (
        <label key={k}>
          {k}
          {["Rettleiing", "Lydopptak", "Film"].includes(k) ? (
            <textarea
              name={k}
              maxLength={8000}
              defaultValue={row?.data[k] || ""}
              placeholder="Heile lenkjer, éi per linje"
            />
          ) : (
            <input
              name={k}
              required={k === "Namn"}
              maxLength={k === "Namn" ? 250 : 8000}
              defaultValue={row?.data[k] || ""}
            />
          )}
        </label>
      ))}
      <label>
        Grunngjeving
        <textarea name="reason" required maxLength={2000} />
      </label>
      {row && (
        <label>
          Handling
          <select name="action" defaultValue="edit">
            <option value="edit">Føreslå retting</option>
            <option value="delete">Føreslå sletting</option>
          </select>
        </label>
      )}
      <button>Send framlegg</button>
    </form>
  );
}

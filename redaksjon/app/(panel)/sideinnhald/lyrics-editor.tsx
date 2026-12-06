import { saveContentAction } from "@/app/content-actions";
export default function LyricsEditor({
  id,
  path,
  site,
  html,
  version,
  canPublish,
}: {
  id: string;
  path: string;
  site: string;
  html: string;
  version: number;
  canPublish: boolean;
}) {
  return (
    <form action={saveContentAction} className="editor-form">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="path" value={path} />
      <input type="hidden" name="site" value={site} />
      <input type="hidden" name="version" value={version} />
      <label>
        Songtekst og opplysningar
        <textarea
          name="html"
          defaultValue={html}
          rows={25}
          maxLength={100000}
        />
      </label>
      <p>
        Opplysningane øvst mellom --- er tittel, kjelde og bakgrunn. Skil vers
        med ei tom linje. Start kvar omkvedlinje med &gt;. Bruk ## framfor ein
        mellomtittel.
      </p>
      <label>
        Kva er endra?
        <textarea name="reason" required maxLength={2000} />
      </label>
      <div className="actions">
        <button name="operation" value="draft">
          Lagre utkast
        </button>
        {canPublish && (
          <button name="operation" value="publish">
            Publiser songteksten
          </button>
        )}
      </div>
    </form>
  );
}

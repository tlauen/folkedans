#!/usr/bin/env python3
"""Ta vare på rå MusicXML-utkast og feilstatus frå Audiveris utan godkjenning.

Eksportar kan ha feil tonar, manglande taktar eller fleire uriktige rørsler.
Dei blir aldri automatisk tekne med i prøvelyttinga eller publiserte.
"""

import argparse
import json
from pathlib import Path
import zipfile

ROOT = Path(__file__).resolve().parents[1]
DRAFT = ROOT / "notar/utkast/turdansar"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--input", type=Path, default=Path("/private/tmp/turdans-omr-enkelt")
    )
    args = parser.parse_args()
    output = DRAFT / "maskin"
    output.mkdir(exist_ok=True)
    status = []
    for track in json.loads((DRAFT / "slatter.json").read_text()):
        folder = args.input / track["id"]
        state = folder / "status.json"
        result = (
            json.loads(state.read_text()) if state.exists() else dict(status="not-run")
        )
        files = []
        for archive in sorted(folder.glob("*.mxl")):
            with zipfile.ZipFile(archive) as z:
                scores = [
                    n
                    for n in z.namelist()
                    if n.endswith(".xml") and not n.startswith("META-INF/")
                ]
                if len(scores) != 1:
                    raise ValueError(f"Uventa MusicXML-arkiv: {archive}")
                data = z.read(scores[0])
                target = output / (archive.stem + ".musicxml")
                target.write_bytes(data)
                files.append(target.name)
        report = dict(
            id=track["id"],
            number=track["number"],
            source_pages=track["source_pages"],
            status=(
                "unreviewed-machine-export" if files else "needs-manual-transcription"
            ),
            visual_check=False,
            musical_approval=False,
            omr_result=result,
            files=files,
        )
        status.append(report)
    summary = dict(
        total_scores=len(status),
        with_machine_exports=sum(bool(s["files"]) for s in status),
        without_machine_exports=sum(not s["files"] for s in status),
        tracks=status,
    )
    (output / "status.json").write_text(
        json.dumps(summary, ensure_ascii=False, indent=2) + "\n"
    )
    print(
        f'{summary["with_machine_exports"]}/{len(status)} oppføringar med rå maskineksport. Ingen er godkjende av dette steget.'
    )


if __name__ == "__main__":
    main()

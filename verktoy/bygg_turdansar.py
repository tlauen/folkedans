#!/usr/bin/env python3
"""Klargjer kontrollerte turdansnotar for den offentlege byggjinga og redaksjonen."""

import hashlib
import json
from pathlib import Path
import shutil
from bygg_turdansutkast import DRAFT, export, load_tracks

ROOT = Path(__file__).resolve().parents[1]


def build(root=ROOT):
    register = json.loads((root / "notar/utkast/turdansar/slatter.json").read_text())
    dances = json.loads((root / "notar/utkast/turdansar/kjeldekart.json").read_text())[
        "dances"
    ]
    tracks = []
    links = set()
    for track in load_tracks():
        entry = next(t for t in register if t["number"] == track["number"])
        pages = track.get("dance_pages", entry["dance_pages"])
        rows = [d["row_id"] for d in dances if d["dance_page"] in pages]
        xml = export(track)
        digest = hashlib.sha256(xml.encode()).hexdigest()
        images = []
        for crop in entry["crops"]:
            if crop["page"] not in track["source_pages"]:
                continue
            name = "melodi/notar/turdansar-" + Path(crop["file"]).name
            (root / name).parent.mkdir(exist_ok=True, parents=True)
            shutil.copyfile(root / "notar/utkast/turdansar" / crop["file"], root / name)
            images.append(name)
        label = "Norske folkedansar: turdansar (1991), side " + ", ".join(
            map(str, track["source_pages"])
        )
        tracks.append(
            dict(
                id=track["id"],
                group_id=track["id"],
                title=track["title"],
                variant=f'Slått nr. {track["number"]}',
                tempo=track["tempo"],
                beat_unit=track["beat_unit"],
                instrument="violin",
                source_label=label,
                source_url=entry["source_url"],
                contributor="",
                generation={"date": "2026-12-09", "agent": "Codex"},
                xml=xml,
                revision="base-" + digest,
                content_hash=digest,
                score_images=images,
                book_notation=True,
                source_code="NF:T",
                table_page=str(min(pages)) if pages else str(track["source_pages"][0]),
                comment=track["tempo_note"],
                reason="Noteavskrift frå turdansboka, kontrollert mot originalnotane.",
            )
        )
        links.update((r, track["id"]) for r in rows)
    pilot = json.loads((root / "redaksjon/data/turdans-pilot.json").read_text())[0]
    links.update(
        (d["row_id"], pilot["group_id"])
        for d in dances
        if d["dance_page"] in [202, 205]
    )
    excluded = [
        d["row_id"] for d in dances if d["status"] == "no-book-score-local-springar"
    ]
    covered = {r for r, g in links}
    assert len(covered) == 73 and not covered.intersection(excluded)
    output = dict(
        tracks=tracks,
        links=[dict(row_id=r, group_id=g) for r, g in sorted(links)],
        excluded_row_ids=excluded,
        dances_with_playback=73,
    )
    path = root / "redaksjon/data/turdansar.json"
    path.write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n")
    print(f"Klargjorde {len(tracks)} nye avspelingar for 73 dansar.")


if __name__ == "__main__":
    build()

#!/usr/bin/env python3
"""Klargjer dei avklara Garborg-avskriftene for offentleg avspeling."""

import hashlib
import json
from pathlib import Path
import shutil
from bygg_dansevisurutkast import load_tracks, export, DRAFT

ROOT = Path(__file__).resolve().parents[1]


def build(root=ROOT):
    songs = json.loads((DRAFT / "kjeldekart.json").read_text())["songs"]
    tracks = []
    links = []
    for t in load_tracks():
        xml = export(t)
        digest = hashlib.sha256(xml.encode()).hexdigest()
        images = []
        for crop in t["crops"]:
            name = f"{t['id']}-{crop['page']}.jpg"
            target = root / "melodi/notar/dansevisur" / name
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(DRAFT / "utsnitt" / name, target)
            images.append(str(target.relative_to(root)))
        rows = [s for s in songs if t["id"] in s["track_ids"]]
        assert rows
        url = "https://www.nb.no/items/fbaf04438dfe2aa363a48836dc604291?page=" + str(
            t["source_pages"][0] + 5
        )
        tracks.append(
            dict(
                id=t["id"],
                group_id=t["id"],
                title=t["title"],
                variant="",
                tempo=t["tempo"],
                beat_unit=t["beat_unit"],
                instrument="piano",
                source_label="Norske dansevisur (1923), side "
                + ", ".join(map(str, t["source_pages"])),
                source_url=url,
                contributor="",
                generation=t["generation"],
                xml=xml,
                revision="base-" + digest,
                content_hash=digest,
                score_images=images,
                book_notation=True,
                source_code="ND",
                table_page=str(t["table_page"]),
                comment=t["tempo_note"] + " " + t.get("source_note", ""),
                reason="Noteavskrift frå Norske dansevisur, kontrollert mot boknotane.",
            )
        )
        links.extend(dict(row_id=s["row_id"], group_id=t["id"]) for s in rows)
    excluded = [s["row_id"] for s in songs if not s["track_ids"]]
    assert (
        len(tracks) == 61
        and len({l["row_id"] for l in links}) == 61
        and len(excluded) == 7
    )
    output = dict(
        tracks=tracks, links=links, excluded_row_ids=excluded, rows_with_playback=61
    )
    (root / "redaksjon/data/dansevisur.json").write_text(
        json.dumps(output, ensure_ascii=False, indent=2) + "\n"
    )
    snapshot_path = root / "redaksjon/data/publisert-folkedans.json"
    snapshot = json.loads(snapshot_path.read_text())
    ids = {t["id"] for t in tracks}
    existing = {t["id"] for t in snapshot["tracks"]}
    introduced = ids - existing
    snapshot["tracks"].extend(t for t in tracks if t["id"] in introduced)
    known = {(l["row_id"], l["group_id"]) for l in snapshot["links"]}
    snapshot["links"].extend(
        l
        for l in links
        if l["group_id"] in introduced and (l["row_id"], l["group_id"]) not in known
    )
    for row in snapshot["rows"]:
        data = row["data"]
        if data.get("Kjelde") != "ND":
            continue
        if data.get("Namn") == "Ei gjenge eg saag" and data.get("Sidetal") == "148":
            data["Namn"] = "Ei gjente eg saag"
        if (
            data.get("Namn") == "Ormen lange (andre luten)"
            and data.get("Sidetal") == "131"
        ):
            data["Sidetal"] = "132"
    snapshot_path.write_text(json.dumps(snapshot, ensure_ascii=False, indent=2) + "\n")
    print("Klargjorde 61 avspelingar og 61 songrader; sju uavklarte er utelatne.")


if __name__ == "__main__":
    build()

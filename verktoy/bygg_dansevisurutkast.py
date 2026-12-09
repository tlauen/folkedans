#!/usr/bin/env python3
"""Bygg lokal prøvelytting av kontrollerte Garborg-avskrifter.

Råresultat frå notegjenkjenning blir aldri brukte som avspelingskjelder.
"""

from html import escape
import hashlib
import importlib.util
import json
from pathlib import Path
import xml.etree.ElementTree as ET
from bygg_turdansutkast import export as export_notes

ROOT = Path(__file__).resolve().parents[1]
DRAFT = ROOT / "notar/utkast/norske-dansevisur"
PREVIEW = Path("/private/tmp/dansevisur-vising")


def save_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n")


def load_tracks():
    spec = importlib.util.spec_from_file_location(
        "dansevisur_avskrifter", DRAFT / "avskrifter.py"
    )
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module.tracks


def export(track):
    score = ET.fromstring(export_notes(track))
    measures = score.findall("./part/measure")
    if track.get("clef_octave_change"):
        clef = measures[0].find("./attributes/clef")
        ET.SubElement(clef, "clef-octave-change").text = str(
            track["clef_octave_change"]
        )
    if track["beat_unit"] == 2:
        score.find(
            "./part/measure/direction/direction-type/metronome/beat-unit"
        ).text = "half"

    def notation(position):
        bar, index = position
        # Grace notes are inserted before the numbered main notes.
        notes = [n for n in measures[bar].findall("note") if n.find("grace") is None]
        result = notes[index].find("notations")
        if result is None:
            result = ET.SubElement(notes[index], "notations")
        return result

    for group in track.get("tuplet_groups", []):
        bar = group["measure"] - 1
        first, last = group["first"], group["last"]
        notes = [n for n in measures[bar].findall("note") if n.find("grace") is None]
        assert all(
            notes[i].find("time-modification") is not None
            for i in range(first, last + 1)
        )
        for index, kind in [(first, "start"), (last, "stop")]:
            ET.SubElement(notation([bar, index]), "tuplet", type=kind, number="1")
    if track.get("source_note"):
        score.find("./part/measure/direction/direction-type/words").text += (
            " " + track["source_note"]
        )
    for change in track.get("tempo_changes", []):
        measure = measures[change["measure"] - 1]
        direction = next(
            d for d in measure.findall("direction") if d.find("sound") is not None
        )
        if change.get("text"):
            ET.SubElement(direction.find("direction-type"), "words").text = change[
                "text"
            ]
        measure.remove(direction)
        measure.insert(list(measure).index(measure.find("note")), direction)
    for grace in track.get("grace_notes", []):
        if not grace.get("slur"):
            continue
        bar, index = grace["before"]
        notes = measures[bar].findall("note")
        main = [n for n in notes if n.find("grace") is None][index]
        pos = notes.index(main) - 1
        while pos > 0 and notes[pos - 1].find("grace") is not None:
            pos -= 1
        assert notes[pos].find("grace") is not None
        marks = notes[pos].find("notations")
        if marks is None:
            marks = ET.SubElement(notes[pos], "notations")
        ET.SubElement(marks, "slur", type="start", number="9")
        ET.SubElement(notation(grace["before"]), "slur", type="stop", number="9")
    for number in track.get("continued_bars", []):
        ET.SubElement(
            ET.SubElement(measures[number - 1], "barline", location="right"),
            "bar-style",
        ).text = "none"
    for position in track.get("fermatas", []):
        ET.SubElement(notation(position), "fermata")
    for ornament in track.get("ornaments", []):
        assert ornament["kind"] in ("inverted-mordent", "mordent", "trill-mark")
        ET.SubElement(
            ET.SubElement(notation(ornament["at"]), "ornaments"), ornament["kind"]
        )
    ET.indent(score)
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        + ET.tostring(score, encoding="unicode")
        + "\n"
    )


def build():
    from PIL import Image

    book = json.loads((DRAFT / "kjeldekart.json").read_text())
    songs = book["songs"]
    tracks = load_tracks()
    assert len({t["id"] for t in tracks}) == len(tracks)
    for directory in [
        DRAFT / "musicxml",
        DRAFT / "utsnitt",
        PREVIEW / "melodi",
        PREVIEW / "skript",
    ]:
        directory.mkdir(parents=True, exist_ok=True)
    for relative in [
        "stilar",
        "skript/vendor",
        "melodi/piano",
        "melodi/fele",
        "melodi/notar",
        "skript/notespelar.js",
        "skript/notar.js",
    ]:
        target = PREVIEW / relative
        if not target.exists():
            target.symlink_to(
                ROOT / relative, target_is_directory=(ROOT / relative).is_dir()
            )
    for folder in ["musicxml", "utsnitt"]:
        target = PREVIEW / folder
        if not target.exists():
            target.symlink_to(DRAFT / folder, target_is_directory=True)

    catalog = []
    for track in tracks:
        xml = export(track)
        (DRAFT / "musicxml" / (track["id"] + ".musicxml")).write_text(xml)
        images = []
        for crop in track["crops"]:
            im = Image.open(f'/private/tmp/dansevisur-kjelder/side-{crop["page"]}.jpg')
            box = crop["box"]
            target = f'utsnitt/{track["id"]}-{crop["page"]}.jpg'
            im.crop(
                (
                    round(box[0] * im.width),
                    round(box[1] * im.height),
                    round(box[2] * im.width),
                    round(box[3] * im.height),
                )
            ).save(DRAFT / target, quality=95)
            images.append(target)
        row_ids = [s["row_id"] for s in songs if track["id"] in s.get("track_ids", [])]
        item = dict(
            id=track["id"],
            title=track["title"],
            variant=track.get("variant", ""),
            instrument="piano",
            tempo=track["tempo"],
            beat_unit=track["beat_unit"],
            preview_xml=xml,
            musicxml=f'musicxml/{track["id"]}.musicxml',
            revision="local-manual",
            content_hash=hashlib.sha256(xml.encode()).hexdigest(),
            source_pages=track["source_pages"],
            generation=track["generation"],
            source_url=f'https://www.nb.no/items/{book["item_id"]}?page={track["source_pages"][0]+5}',
            score_images=images,
            book_notation=True,
            comment=" ".join(
                filter(None, [track["tempo_note"], track.get("source_note")])
            ),
        )
        catalog.append(
            dict(
                id=track["id"],
                title=track["title"],
                preview=True,
                source_title="Norske dansevisur (1923)",
                source_code="ND",
                table_page=track["table_page"],
                row_ids=row_ids,
                tracks=[item],
            )
        )

    def document(title, content, groups):
        config = json.dumps(dict(groups=groups), ensure_ascii=False).replace(
            "</", "<\\/"
        )
        return f"""<!doctype html><html lang="nn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{escape(title)} – Norske dansevisur</title><link rel="stylesheet" href="/stilar/hovud.css"><link rel="stylesheet" href="/stilar/notespelar.css"></head><body><main class="note-page"><p><a href="/">Norske dansevisur – arbeidsutkast</a> · Ikkje publisert</p><h1>{escape(title)}</h1><p>Hulda Garborg, 4. utgåva, 1923. Avlese mot boka; ventar på musikalsk prøvelytting.</p>{content}</main><script>window.danseMelodiar={config};window.danseMelodiar.root=new URL('/',location.href);</script><script src="/skript/notar.js"></script><script src="/skript/notespelar.js"></script></body></html>"""

    for group in catalog:
        folder = PREVIEW / "melodi" / group["id"]
        folder.mkdir(exist_ok=True)
        (folder / "index.html").write_text(
            document(
                group["title"],
                f'<div class="note-player" data-note-song="{group["id"]}"></div>',
                [group],
            )
        )
    ready = {rid for group in catalog for rid in group["row_ids"]}
    items = []
    for song in songs:
        matches = [g for g in catalog if song["row_id"] in g["row_ids"]]
        detail = " · ".join(
            f'<a href="/melodi/{g["id"]}/">Prøvelytt</a>' for g in matches
        )
        if not detail:
            detail = escape(
                song.get("review_note") or song.get("note", "Avskrift står att.")
            )
        items.append(
            f'<li>{escape(song["title"])} · side {song["printed_page"]} · {detail}</li>'
        )
    (PREVIEW / "index.html").write_text(
        document(
            "Norske dansevisur",
            f"<p>{len(catalog)} kontrollerte avskrifter. {len(ready)} av {len(songs)} songrader har lokal prøvelytting.</p><ul>"
            + "".join(items)
            + "</ul>",
            [],
        )
    )
    save_json(DRAFT / "provelytting.json", catalog)
    save_json(
        DRAFT / "status.json",
        dict(
            total_rows=len(songs),
            manual_tracks=len(tracks),
            rows_with_playback=len(ready),
            musical_approval=False,
            tracks=[
                dict(
                    id=t["id"],
                    status="manual-local-preview",
                    visual_check=True,
                    musical_approval=False,
                )
                for t in tracks
            ],
        ),
    )
    print(
        f"{len(tracks)} avskrifter; {len(ready)}/{len(songs)} songrader. Prøvelytting: {PREVIEW}"
    )


if __name__ == "__main__":
    build()

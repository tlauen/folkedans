#!/usr/bin/env python3
"""Bygg lokal prøvelytting frå manuelt kontrollerte turdansavskrifter.

Ingen nettstadfiler eller databasar vert endra. Rå maskinavskrifter er haldne
utanfor spelaren. Originalnotar, kontrollstatus og heile arbeidsregisteret
følgjer med, slik at arbeidet kan kontrollerast og takast opp att.
"""

from fractions import Fraction
from html import escape
import hashlib
import importlib.util
import json
from pathlib import Path
import xml.etree.ElementTree as ET
from bygg_melodiar import musicxml

ROOT = Path(__file__).resolve().parents[1]
DRAFT = ROOT / "notar/utkast/turdansar"
PREVIEW = Path("/private/tmp/turdansar-vising")


def load_tracks():
    spec = importlib.util.spec_from_file_location(
        "turdansavskrifter", DRAFT / "avskrifter.py"
    )
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module.tracks


def export(track):
    measures = track["measures"]
    expected = Fraction(track["meter"][0] * 4, track["meter"][1])
    for i, notes in enumerate(measures):
        for change in track.get("meter_changes", []):
            if change["measure"] == i + 1:
                expected = Fraction(change["meter"][0] * 4, change["meter"][1])
        total = sum(Fraction(str(n[1])).limit_denominator(192) for n in notes)
        allowed = Fraction(str(track.get("partial_measures", {}).get(i + 1, expected)))
        if total != allowed and i not in (0, len(measures) - 1):
            raise ValueError(f'{track["id"]}: feil taktsum i takt {i+1}: {total}')
    value = {**track, "play_order": list(range(len(measures)))}
    if track.get("repeats"):
        value["repeat_sections"] = [
            dict(start=a, end=b, times=n) for a, b, n in track["repeats"]
        ]
        value["play_order"] = []
        previous = 0
        for a, b, n in track["repeats"]:
            value["play_order"] += (
                list(range(previous, a - 1)) + list(range(a - 1, b)) * n
            )
            previous = b
        value["play_order"] += list(range(previous, len(measures)))
    score = ET.fromstring(musicxml(value))
    bars = score.findall("./part/measure")
    for position in track.get("partial_measures", {}):
        bars[position - 1].set("implicit", "yes")
    if track.get("unbarred"):
        for measure in bars:
            barline = ET.SubElement(measure, "barline", location="right")
            ET.SubElement(barline, "bar-style").text = "none"
    for start in track.get("book_system_starts", []):
        bars[start - 1].insert(0, ET.Element("print", {"new-system": "yes"}))
    for position, location, marks in track.get("barlines", []):
        bar = ET.SubElement(bars[position], "barline", location=location)
        if marks.get("ending"):
            ET.SubElement(bar, "ending", number=marks["ending"], type=marks["kind"])
        if marks.get("repeat"):
            ET.SubElement(bar, "repeat", direction=marks["repeat"])
    # Nokre triolar har to notar med ulik lengd; dei har eksplisitte grupper.
    for measure in ([] if track.get("tuplet_groups") else bars):
        notes = measure.findall("note")
        index = 0
        while index < len(notes):
            if notes[index].find("time-modification") is None:
                index += 1
                continue
            triplet = notes[index : index + 3]
            if len(triplet) != 3 or any(
                n.find("time-modification") is None for n in triplet
            ):
                raise ValueError(f'Ufullstendig triol i {track["id"]}')
            for note, kind in [(triplet[0], "start"), (triplet[-1], "stop")]:
                notation = note.find("notations")
                if notation is None:
                    notation = ET.SubElement(note, "notations")
                ET.SubElement(notation, "tuplet", type=kind, number="1")
            index += 3
    for key, kind in [("bow_down", "down-bow"), ("bow_up", "up-bow")]:
        for bar, index in track.get(key, []):
            note = bars[bar].findall("note")[index]
            notation = note.find("notations")
            if notation is None:
                notation = ET.SubElement(note, "notations")
            ET.SubElement(ET.SubElement(notation, "technical"), kind)
    for bar, index, kind in track.get("articulations", []):
        if kind not in ("staccato", "tenuto", "accent"):
            raise ValueError(f"Ukjend aksentuering: {kind}")
        note = bars[bar].findall("note")[index]
        notation = note.find("notations")
        if notation is None:
            notation = ET.SubElement(note, "notations")
        articulations = notation.find("articulations")
        if articulations is None:
            articulations = ET.SubElement(notation, "articulations")
        ET.SubElement(articulations, kind)
    for change in track.get("key_changes", []):
        measure = bars[change["measure"] - 1]
        attributes = measure.find("attributes")
        if attributes is None:
            attributes = ET.Element("attributes")
            measure.insert(0, attributes)
        key = ET.SubElement(attributes, "key")
        ET.SubElement(key, "fifths").text = str(change["fifths"])
    for grace in reversed(track.get("grace_notes", [])):
        import re

        bar, index = grace["before"]
        measure = bars[bar]
        anchor = measure.findall("note")[index]
        note = ET.Element("note")
        ET.SubElement(note, "grace", slash="yes")
        pitch = ET.SubElement(note, "pitch")
        step, alter, octave = re.fullmatch(
            r"([A-G])([b#]?)([0-8])", grace["pitch"]
        ).groups()
        ET.SubElement(pitch, "step").text = step
        if alter:
            ET.SubElement(pitch, "alter").text = str({"#": 1, "b": -1}[alter])
        ET.SubElement(pitch, "octave").text = octave
        ET.SubElement(note, "type").text = grace["type"]
        measure.insert(list(measure).index(anchor), note)
    for change in track.get("tempo_changes", []):
        direction = ET.SubElement(bars[change["measure"] - 1], "direction")
        dtype = ET.SubElement(direction, "direction-type")
        metro = ET.SubElement(dtype, "metronome")
        ET.SubElement(metro, "beat-unit").text = "quarter"
        ET.SubElement(metro, "per-minute").text = str(change["tempo"])
        ET.SubElement(direction, "sound", tempo=str(change["tempo"]))
    # Explicitly distinguish the source's metronome range from our playback setting.
    first = bars[0].find("direction")
    first.find("direction-type/words").text = track["tempo_note"]
    dtype = first.find("direction-type")
    metro = ET.SubElement(dtype, "metronome")
    ET.SubElement(metro, "beat-unit").text = "quarter"
    if track["beat_unit"] == 1.5:
        ET.SubElement(metro, "beat-unit-dot")
    ET.SubElement(metro, "per-minute").text = str(track["tempo"])
    ET.indent(score)
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        + ET.tostring(score, encoding="unicode")
        + "\n"
    )


def build():
    PREVIEW.mkdir(exist_ok=True)
    (DRAFT / "musicxml").mkdir(exist_ok=True)
    (PREVIEW / "skript").mkdir(exist_ok=True)
    (PREVIEW / "melodi").mkdir(exist_ok=True)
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
    for directory in ["utsnitt", "musicxml"]:
        target = PREVIEW / directory
        if not target.exists():
            target.symlink_to(DRAFT / directory, target_is_directory=True)
    register = json.loads((DRAFT / "slatter.json").read_text())
    dances = json.loads((DRAFT / "kjeldekart.json").read_text())["dances"]
    catalog = []
    ready = set()
    track_status = []
    for track in load_tracks():
        entry = next(t for t in register if t["number"] == track["number"])
        row_ids = (
            [r["row_id"] for r in dances if r["dance_page"] in track["dance_pages"]]
            if track.get("dance_pages")
            else entry["row_ids"]
        )
        xml = export(track)
        (DRAFT / "musicxml" / f'{track["id"]}.musicxml').write_text(xml)
        item = dict(
            id=track["id"],
            title=track["title"],
            variant=f'Slått nr. {track["number"]}',
            instrument="violin",
            tempo=track["tempo"],
            beat_unit=track["beat_unit"],
            preview_xml=xml,
            musicxml=f'musicxml/{track["id"]}.musicxml',
            content_hash=hashlib.sha256(xml.encode()).hexdigest(),
            revision="local-manual",
            generation=track.get(
                "generation", {"date": "2026-12-09", "agent": "Codex"}
            ),
            book_notation=True,
            source_pages=track["source_pages"],
            source_url=entry["source_url"],
            comment=track["tempo_note"],
            score_images=[
                c["file"] for c in entry["crops"] if c["page"] in track["source_pages"]
            ],
        )
        catalog.append(
            dict(
                id=track["id"],
                title=track["title"],
                preview=True,
                source_title="Turdansboka",
                table_page=track["source_pages"][0],
                tracks=[item],
                row_ids=row_ids,
            )
        )
        ready.update(row_ids)
        track_status.append(
            dict(
                id=track["id"],
                number=track["number"],
                visual_check=True,
                musical_approval=False,
                status="manual-local-preview",
                row_ids=row_ids,
            )
        )
    # Reuse the already published pilot without changing its notes or revision.
    # Page 332 permits the Fandango tunes for both dance variants.
    pilot = json.loads((ROOT / "redaksjon/data/turdans-pilot.json").read_text())[0]
    fandango_rows = [row["row_id"] for row in dances if row["dance_page"] in (202, 205)]
    item = {
        key: pilot[key]
        for key in (
            "id",
            "title",
            "tempo",
            "beat_unit",
            "instrument",
            "revision",
            "content_hash",
            "generation",
            "source_url",
            "score_images",
        )
    }
    item.update(
        preview_xml=pilot["xml"],
        musicxml="musicxml/fandango-austlandet.musicxml",
        book_notation=True,
        variant="Tidlegare publisert Fandango frå Austlandet",
        comment=pilot["source_label"],
    )
    (DRAFT / "musicxml/fandango-austlandet.musicxml").write_text(pilot["xml"])
    catalog.append(
        dict(
            id="fandango-austlandet",
            title=pilot["title"],
            preview=True,
            source_title="Turdansboka",
            table_page=205,
            tracks=[item],
            row_ids=fandango_rows,
        )
    )
    ready.update(fandango_rows)

    def document(title, body, groups):
        config = json.dumps(dict(groups=groups), ensure_ascii=False).replace(
            "</", "<\\/"
        )
        return f"""<!doctype html><html lang="nn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{escape(title)} – lokale turdansutkast</title><link rel="stylesheet" href="/stilar/hovud.css"><link rel="stylesheet" href="/stilar/notespelar.css"></head><body><main class="note-page"><p><a href="/">Turdansutkast</a> · Ikkje publisert</p><h1>{escape(title)}</h1><p>Manuelt avlese og kontrollert mot boka. Ventar på musikalsk prøvelytting.</p>{body}</main><script>window.danseMelodiar={config};window.danseMelodiar.root=new URL('/',location.href);</script><script src="/skript/notar.js"></script><script src="/skript/notespelar.js"></script></body></html>"""

    for group in catalog:
        path = PREVIEW / "melodi" / group["id"]
        path.mkdir(exist_ok=True)
        (path / "index.html").write_text(
            document(
                group["title"],
                f'<div class="note-player" data-note-song="{group["id"]}"></div>',
                [group],
            )
        )
    dance_items = []
    for row in dances:
        matches = [g for g in catalog if row["row_id"] in g["row_ids"]]
        if matches:
            gid = "dans-" + row["row_id"]
            group = dict(
                id=gid,
                title=row["title"],
                preview=True,
                source_title="Turdansboka",
                table_page=row["dance_page"],
                tracks=[t for g in matches for t in g["tracks"]],
            )
            path = PREVIEW / "melodi" / gid
            path.mkdir(exist_ok=True)
            (path / "index.html").write_text(
                document(
                    row["title"],
                    f'<p>Turdansboka, side {row["dance_page"]}.</p><div class="note-player" data-note-song="{gid}"></div>',
                    [group],
                )
            )
            detail = f'<a href="/melodi/{gid}/">Prøvelytt</a>'
        elif row["status"] == "no-book-score-local-springar":
            detail = "Lokale springarar; ikkje notar i boka."
        else:
            detail = "Noteavskrift står att."
        dance_items.append(
            f'<li>{escape(row["title"])} · side {row["dance_page"]} · {detail}</li>'
        )
    manual_scores = len({t["number"] for t in load_tracks()})
    links = "".join(
        f'<li><a href="/melodi/{g["id"]}/">{escape(g["title"])}</a></li>'
        for g in catalog
    )
    body = (
        f"<p>{manual_scores} av 127 nummererte slåttar er manuelt avlesne. Saman med den tidlegare publiserte Fandango-avskrifta dekkjer dei {len(ready)} av dei 73 dansane med notar. Rå maskinavskrifter er ikkje med i spelaren.</p><h2>Klare til prøvelytting</h2><ul>{links}</ul><h2>Dansane i boka</h2><ul>"
        + "".join(dance_items)
        + "</ul>"
    )
    (PREVIEW / "index.html").write_text(
        document("Turdansboka – arbeidsutkast", body, [])
    )
    status = dict(
        total_dances=73,
        total_numbered_scores=127,
        manual_scores=manual_scores,
        manual_tracks=len(catalog) - 1,
        existing_tracks=1,
        dances_with_playback=len(ready),
        dances_with_manual_score=len(ready - set(fandango_rows)),
        tracks=track_status,
    )
    (DRAFT / "status.json").write_text(
        json.dumps(status, ensure_ascii=False, indent=2) + "\n"
    )
    (DRAFT / "provelytting.json").write_text(
        json.dumps(catalog, ensure_ascii=False, indent=2) + "\n"
    )
    print(
        f"{manual_scores}/127 manuelle slåttar ({len(catalog)} avspelingar); {len(ready)}/73 dansar. Prøvelytting: {PREVIEW}"
    )


if __name__ == "__main__":
    build()

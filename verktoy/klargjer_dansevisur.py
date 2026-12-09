#!/usr/bin/env python3
"""Hent bokkjelder og bygg eit lokalt arbeidsregister for Norske dansevisur.

Registeret koplar stabile rad-ID-ar til den rette bokutgåva. Ingen melodiar
blir kopla automatisk ut frå lik tittel, og ingen database blir endra.
"""

import argparse
from concurrent.futures import ThreadPoolExecutor
import csv
import hashlib
import json
from pathlib import Path
import subprocess
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
DRAFT = ROOT / "notar/utkast/norske-dansevisur"
ITEM = "fbaf04438dfe2aa363a48836dc604291"
URN = "URN:NBN:no-nb_digibok_2011092708168"


def read_url(url):
    return subprocess.run(
        [
            "curl",
            "--fail",
            "--silent",
            "--show-error",
            "--location",
            "--retry",
            "2",
            "--max-time",
            "90",
            url,
        ],
        check=True,
        capture_output=True,
    ).stdout


def save_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--cache", type=Path, default=Path("/private/tmp/dansevisur-kjelder")
    )
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    DRAFT.mkdir(parents=True, exist_ok=True)
    manifest_path = args.cache / "manifest.json"
    if not manifest_path.exists():
        manifest_path.write_bytes(
            read_url(f"https://api.nb.no/catalog/v1/iiif/{ITEM}/manifest")
        )
    canvases = json.loads(manifest_path.read_text())["sequences"][0]["canvases"]
    pages = [c for c in canvases if c["label"].isdigit()]
    assert [int(c["label"]) for c in pages] == list(range(1, 169))

    previous_sources = DRAFT / "kjelder.json"
    expected_sources = (
        {s["printed_page"]: s for s in json.loads(previous_sources.read_text())}
        if previous_sources.exists()
        else {}
    )

    def fetch(canvas):
        page = int(canvas["label"])
        sequence = canvas["@id"].rsplit("_", 1)[-1]
        assert int(sequence) == page + 4
        image_url = canvas["images"][0]["resource"]["@id"]
        alto_url = canvas["@seeAlso"]["@id"]
        values = {}
        for kind, url, suffix in [
            ("image", image_url, ".jpg"),
            ("alto", alto_url, ".xml"),
        ]:
            target = args.cache / f"side-{page}{suffix}"
            if not target.exists():
                data = read_url(url)
                partial = target.with_suffix(suffix + ".part")
                partial.write_bytes(data)
                partial.replace(target)
            data = target.read_bytes()
            digest = hashlib.sha256(data).hexdigest()
            expected = expected_sources.get(page, {}).get(f"{kind}_sha256")
            if expected is not None and expected != digest:
                raise ValueError(
                    f"Kjeldeendring på side {page} ({kind}); kontroller fila før ny registrering."
                )
            values[f"{kind}_sha256"] = digest
        xml = ET.parse(args.cache / f"side-{page}.xml")
        lines = [
            " ".join(e.attrib["CONTENT"] for e in line if e.tag.endswith("String"))
            for line in xml.iter()
            if line.tag.endswith("TextLine")
        ]
        (args.cache / f"side-{page}.txt").write_text("\n".join(lines) + "\n")
        return dict(
            printed_page=page,
            image_sequence=int(sequence),
            image_url=image_url,
            alto_url=alto_url,
            **values,
        )

    sources = []
    with ThreadPoolExecutor(max_workers=4) as executor:
        for count, source in enumerate(executor.map(fetch, pages), 1):
            sources.append(source)
            if count % 10 == 0 or count == len(pages):
                print(f"{count}/{len(pages)} kjeldesider lagra", flush=True)
    rows = [
        r
        for r in csv.DictReader((ROOT / "skript/kjelder/lister/songdans.csv").open())
        if r["Kjelde"] == "ND"
    ]
    rows.sort(key=lambda r: (int(r["Sidetal"]), r["Namn"]))
    assert len(rows) == 68
    songs = [
        dict(
            id="nd-" + r["ID"],
            row_id=r["ID"],
            title=r["Namn"],
            printed_page=int(r["Sidetal"]),
            image_sequence=int(r["Sidetal"]) + 4,
            status="awaiting-source-check",
            track_ids=[],
        )
        for r in rows
    ]
    old = DRAFT / "kjeldekart.json"
    if old.exists():
        existing = {s["row_id"]: s for s in json.loads(old.read_text())["songs"]}
        songs = [
            dict(
                s,
                **{
                    k: v
                    for k, v in existing.get(s["row_id"], {}).items()
                    if k
                    not in ("id", "row_id", "title", "printed_page", "image_sequence")
                },
            )
            for s in songs
        ]
    save_json(
        DRAFT / "kjeldekart.json",
        dict(
            source_code="ND",
            title="Norske dansevisur",
            author="Hulda Garborg",
            year=1923,
            edition="4. utgaava",
            item_id=ITEM,
            urn=URN,
            digital_page_offset=4,
            songs=songs,
            counts=dict(
                rows=len(songs),
                own_score=sum(s.get("source_kind") == "own-score" for s in songs),
                internal_melody_reference=sum(
                    s.get("source_kind") == "internal-reference" for s in songs
                ),
                no_score_in_book=sum(s.get("source_kind") == "no-score" for s in songs),
            ),
        ),
    )
    save_json(DRAFT / "kjelder.json", sources)
    print(f"{len(songs)} songrader; ingen automatiske melodikoplingar.", flush=True)


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Lag etterprøvbare noteutsnitt og arbeidsregister for turdansboka.

Dette er arbeidsutkast, ikkje ei publisering eller musikalsk godkjenning.
Krev Pillow. Kjeldebileta vert henta utanfor nettsida; notestart.json har kontrollerbare utsnittsgrenser.
Køyr med --help for stiar. OCR-boksar brukar normaliserte koordinatar frå øvst.
"""

import argparse
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DRAFT = ROOT / "notar/utkast/turdansar"
# Nummera er boka sine slåttenummer. Sidetal her er danserettleiingane.
ASSIGNMENTS = [
    (1, 1, [100]),
    (2, 2, [103]),
    (3, 3, [105]),
    (4, 5, [111]),
    (6, 6, [120]),
    (7, 7, [114]),
    (8, 8, [116]),
    (9, 9, [122, 126, 129]),
    (10, 10, [131]),
    (11, 11, [133]),
    (12, 36, [136, 138, 140, 141, 143, 145, 148, 151, 153, 156]),
    (31, 31, [220]),
    (37, 38, [158]),
    (39, 39, [164]),
    (40, 45, [167, 170]),
    (46, 51, [174, 178]),
    (52, 61, [182, 188, 190, 193, 195]),
    (62, 65, [198, 200]),
    (66, 68, [185]),
    (69, 77, [202, 205]),
    (78, 79, [209, 212, 215]),
    (80, 80, [227]),
    (81, 81, [223]),
    (82, 82, [230]),
    (83, 83, [244]),
    (84, 84, [254]),
    (85, 91, [263]),
    (92, 94, [271, 274]),
    (95, 95, [286]),
    (96, 97, [284]),
    (98, 98, [283]),
    (99, 99, [277]),
    (100, 100, [279]),
    (101, 105, [280]),
    (106, 110, [277, 279]),
    (111, 111, [287]),
    (112, 112, [289]),
    (113, 113, [290, 291]),
    (114, 114, [293, 295]),
    (115, 115, [296]),
    (116, 116, [298]),
    (117, 117, [299]),
    (118, 118, [301]),
    (119, 119, [303]),
    (120, 120, [307]),
    (121, 122, [305]),
    (123, 123, [309]),
    (124, 125, [312, 318]),
    (126, 127, [322]),
]


def write_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n")


def build(sources, destination):
    from PIL import Image

    headings = json.loads((DRAFT / "notestart.json").read_text())
    assert [row["number"] for row in headings] == list(
        range(1, 128)
    ), "Manglande eller doble slåttenummer"
    rows = json.loads((DRAFT / "kjeldekart.json").read_text())["dances"]
    manifest, tracks = [], []
    for page in range(339, 426):
        path = sources / f"{page}.jpg"
        manifest.append(
            dict(
                page=page,
                sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
                url=f"https://www.nb.no/services/image/resolver/URN:NBN:no-nb_digibok_2007111904027_{page:04d}/full/full/0/native.jpg",
            )
        )
    (destination / "utsnitt").mkdir(parents=True, exist_ok=True)
    (destination / "omr-input").mkdir(exist_ok=True)
    for index, heading in enumerate(headings):
        number = heading["number"]
        following = (
            headings[index + 1] if index + 1 < len(headings) else dict(page=425, y=0.91)
        )
        title = heading["title"].replace("Ä", "Å").replace("Ă", "Å").title()
        if number == 33:
            title = "Ril"
        if title.startswith("Attetur"):
            title = "Åttetur" + title[7:]
        if 12 <= number <= 29:
            title = "Ril/tretur"
        pages = sorted(
            {
                p
                for first, last, pp in ASSIGNMENTS
                if first <= number <= last
                for p in pp
            }
        )
        linked = [r for r in rows if r["dance_page"] in pages]
        assert linked, number
        pieces = []
        crops = []
        for page in range(heading["page"], following["page"] + 1):
            top = heading["y"] - 0.01 if page == heading["page"] else 0.035
            bottom = following["y"] - 0.02 if page == following["page"] else 0.91
            if bottom - top < 0.04:
                continue
            # Section 11 ends on 344; 345 has only commentary. Section 36 ends
            # on 359; 360 starts with the next chapter. Avoid text-only pages.
            if (number, page) in [
                (2, 340),
                (4, 341),
                (11, 345),
                (36, 360),
                (37, 361),
                (48, 368),
                (51, 370),
                (61, 374),
                (65, 376),
                (68, 378),
                (77, 384),
                (81, 387),
                (110, 416),
                (120, 420),
                (123, 423),
            ]:
                continue
            image = Image.open(sources / f"{page}.jpg").convert("RGB")
            box = (
                round(0.025 * image.width),
                round(top * image.height),
                round(0.975 * image.width),
                round(bottom * image.height),
            )
            crop = image.crop(box)
            filename = f"nft-{number:03d}-{page}.jpg"
            crop.save(destination / "utsnitt" / filename, quality=94)
            pieces.append(crop)
            crops.append(dict(page=page, file=f"utsnitt/{filename}", box=list(box)))
        assert pieces, number
        pdf = destination / "omr-input" / f"nft-{number:03d}.pdf"
        if len(pieces) > 1:
            width = max(image.width for image in pieces)
            joined = Image.new(
                "RGB",
                (width, sum(image.height for image in pieces) + 60 * (len(pieces) - 1)),
                "white",
            )
            y = 0
            for image in pieces:
                joined.paste(image, (0, y))
                y += image.height + 60
            joined.save(pdf, resolution=300)
        else:
            pieces[0].save(pdf, resolution=300)
        tracks.append(
            dict(
                id=f"nft-{number:03d}",
                number=number,
                title=title,
                source_pages=[c["page"] for c in crops],
                source_url=f'https://www.nb.no/items/116deb337aa5355ce5d1928fe6f0f976?page={heading["page"]}',
                dance_pages=pages,
                row_ids=[r["row_id"] for r in linked],
                crops=crops,
                status="awaiting-transcription",
                visual_check=False,
                musical_approval=False,
                notes=[
                    "Slåtteseksjonane er kartlagde; kvar avskrift og kvar avspelingsrekkjefølgje må kontrollerast mot boka."
                ],
            )
        )
    assert {r["row_id"] for r in rows if r["score_sections"]} == {
        rid for t in tracks for rid in t["row_ids"]
    }
    write_json(destination / "slatter.json", tracks)
    write_json(destination / "kjelder.json", manifest)
    print(f"{len(tracks)} nummererte slåttar, {len(manifest)} kjeldesider, 73 dansar.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--sources", type=Path, default=Path("/private/tmp/turdans-kjelder")
    )
    parser.add_argument("--output", type=Path, default=DRAFT)
    args = parser.parse_args()
    build(args.sources, args.output)

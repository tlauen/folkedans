#!/usr/bin/env python3
"""Hent dei 87 notesidene og kontroller kvar fil mot lagra kjeldesjekksum."""

import argparse
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--output", type=Path, default=Path("/private/tmp/turdans-kjelder")
    )
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    sources = json.loads((ROOT / "notar/utkast/turdansar/kjelder.json").read_text())

    def fetch(source):
        target = args.output / f'{source["page"]}.jpg'
        if target.exists():
            data = target.read_bytes()
        else:
            partial = target.with_suffix(".jpg.part")
            subprocess.run(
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
                    source["url"],
                    "-o",
                    str(partial),
                ],
                check=True,
            )
            data = partial.read_bytes()
            if hashlib.sha256(data).hexdigest() == source["sha256"]:
                partial.replace(target)
        if hashlib.sha256(data).hexdigest() != source["sha256"]:
            raise ValueError(
                f'Kjeldefila på side {source["page"]} har endra seg. Kontroller biletet før vidare arbeid.'
            )
        return source["page"]

    with ThreadPoolExecutor(max_workers=4) as executor:
        for count, page in enumerate(executor.map(fetch, sources), 1):
            if count % 10 == 0 or count == len(sources):
                print(f"{count}/{len(sources)} kjeldesider kontrollerte", flush=True)


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Køyr Audiveris på lokale noteutkast med logg og omstart per slått.

Utdata er rå maskinavskrifter. Ei vellukka køyring er ikkje ein notekontroll.
"""

import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
import json
import os
from pathlib import Path
import subprocess
import time


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--app", type=Path, required=True)
    parser.add_argument("--input", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--tessdata", type=Path, required=True)
    parser.add_argument("--jobs", type=int, default=3)
    parser.add_argument("--numbers", type=int, nargs="*")
    parser.add_argument("--pattern", default="nft-*.pdf", help="Filnamnsmønster for lokale inndata")
    args = parser.parse_args()
    app = args.app / "Contents"
    java = app / "runtime/Contents/Home/bin/java"
    args.output.mkdir(parents=True, exist_ok=True)
    inputs = sorted(args.input.glob(args.pattern))
    if args.numbers:
        inputs = [p for p in inputs if int(p.stem.split("-")[1]) in args.numbers]

    def run(path):
        dest = args.output / path.stem
        dest.mkdir(exist_ok=True)
        state = dest / "status.json"
        if (
            state.exists()
            and json.loads(state.read_text()).get("returncode") == 0
            and list(dest.glob("*.mxl"))
        ):
            return dict(id=path.stem, status="saved")
        command = [
            str(java),
            "-Xmx1500m",
            f"-Duser.home={args.output}/java-home",
            "--enable-native-access=ALL-UNNAMED",
            "--add-exports=java.desktop/sun.awt.image=ALL-UNNAMED",
            "-cp",
            str(app / "app/*"),
            "Audiveris",
            "-batch",
            "-export",
            "-output",
            str(dest),
            "--",
            str(path),
        ]
        start = time.monotonic()
        try:
            with (dest / "omr.log").open("w") as log:
                result = subprocess.run(
                    command,
                    stdout=log,
                    stderr=subprocess.STDOUT,
                    env={**os.environ, "TESSDATA_PREFIX": str(args.tessdata)},
                    timeout=600,
                )
            report = dict(
                id=path.stem,
                returncode=result.returncode,
                seconds=round(time.monotonic() - start, 1),
                files=[p.name for p in dest.glob("*.mxl")],
                status="machine-draft" if result.returncode == 0 else "failed",
            )
        except subprocess.TimeoutExpired:
            report = dict(id=path.stem, status="timeout", returncode=-1, seconds=600)
        state.write_text(json.dumps(report, indent=2) + "\n")
        return report

    with ThreadPoolExecutor(max_workers=args.jobs) as executor:
        futures = [executor.submit(run, p) for p in inputs]
        for completed, future in enumerate(as_completed(futures), 1):
            print(
                f"{completed}/{len(inputs)} " + json.dumps(future.result()), flush=True
            )


if __name__ == "__main__":
    main()

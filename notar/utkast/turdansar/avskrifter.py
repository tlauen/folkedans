"""Manuelle avskrifter kontrollerte mot trykte notar; ikkje godkjende ved lytting.

Tonehøgder er absolutte, også ved faste forteikn. Lengder er firedelar.
Repetisjonar og først-/andregongsavslutningar skal følgje boka.
"""


def bar(text):
    """Til dømes D5:1 F#5:.5; R er pause."""
    return [
        [None if pitch == "R" else pitch, float(length)]
        for pitch, length in (token.split(":") for token in text.split())
    ]


def bars(*rows):
    return [bar(row) for row in rows]


tracks = [
    dict(
        id="nft-001",
        number=1,
        title="Gilleråsen frå Gjemnes",
        source_pages=[339],
        key_fifths=-1,
        meter=[3, 4],
        tempo=144,
        beat_unit=1,
        tempo_note="Firedel = 144, oppgjeve av Klara Semb i boka.",
        measures=bars(
            "D5:1 D5:.5 F5:.5 E5:.5 C#5:.5",
            "E5:1 E5:.5 G5:.5 F5:.5 E5:.5",
            "D5:1 D5:.5 F5:.5 E5:.5 C#5:.5",
            "E5:1 F5:1 R:1",
            "A5:1 A5:.5 A5:.5 G5:.5 F5:.5",
            "E5:1 E5:.5 G5:.5 F5:.5 E5:.5",
            "D5:1 D5:.5 F5:.5 E5:.5 C#5:.5",
            "E5:1 F5:1 R:1",
            "D5:1 D5:1 R:1",
            "D5:1 D5:.5 F5:.5 E5:.5 D5:.5",
            "C#5:1 C#5:.5 B4:.5 A4:1",
            "D5:1 D5:.5 F5:.5 E5:.5 C#5:.5",
            "E5:1 F5:1 R:1",
            "D5:1 D5:.5 F5:.5 E5:.5 D5:.5",
            "C#5:1 C#5:.5 B4:.5 A4:1",
            "D5:1 D5:.5 F5:.5 E5:.5 C#5:.5",
            "E5:1 F5:1 R:1",
            "D5:1 D5:.5 F5:.5 E5:.5 C#5:.5",
            "E5:1 E5:.5 G5:.5 F5:.5 E5:.5",
            "D5:1 D5:.5 F5:.5 E5:.5 C#5:.5",
            "E5:1 F5:1 R:1",
            "D5:1 D5:.5 F5:.5 E5:.5 C#5:.5",
            "E5:1 E5:.5 G#5:.5 A5:1",
            "D5:1 D5:.5 F5:.5 E5:.5 C#5:.5",
            "D5:1 D5:2",
        ),
        # MusicXML-taktindeksane her er nullbaserte, inklusive andre slutt på 8.
        barlines=[
            (3, "right", dict(repeat="backward")),
            (4, "left", dict(repeat="forward")),
            (7, "left", dict(ending="1", kind="start")),
            (7, "right", dict(ending="1", kind="stop", repeat="backward")),
            (8, "left", dict(ending="2", kind="start")),
            (8, "right", dict(ending="2", kind="stop")),
        ],
        book_system_starts=[7, 14, 20],
        slurs=[
            dict(from_=[m, 1], to=[m, 2])
            for m in [0, 1, 2, 5, 6, 9, 11, 13, 15, 17, 19, 21, 23]
        ],
        bow_down=[(0, 0)],
    ),
    dict(
        id="nft-003",
        number=3,
        title="Krabbelur frå Fræna",
        source_pages=[340],
        key_fifths=2,
        meter=[3, 4],
        tempo=144,
        beat_unit=1,
        tempo_note="Boka oppgjev firedel ≈ 140–152; 144 er valt til prøvelytting.",
        measures=bars(
            "A4:1 A4:.5 G#4:.5 A4:.5 C#5:.5",
            "D5:1 F#5:1 D5:1",
            "A4:1 A4:.5 G#4:.5 A4:.5 D5:.5",
            "C#5:1 E5:2",
            "A4:1 A4:.5 G#4:.5 A4:.5 C#5:.5",
            "D5:1 F#5:1 D5:1",
            "A4:1 A4:.5 G#4:.5 A4:.5 C#5:.5",
            "D5:1 D5:2",
            "E5:1 C#5:.5 D5:.5 E5:.5 F#5:.5",
            "G5:1 F#5:1 E5:1",
            "E5:1 C#5:.5 D5:.5 E5:.5 F#5:.5",
            "G5:1 F#5:1 E5:1",
            "A4:1 A4:.5 G#4:.5 A4:.5 C#5:.5",
            "D5:1 F#5:1 D5:1",
            "A4:1 A4:.5 G#4:.5 A4:.5 C#5:.5",
            "D5:1 D5:2",
        ),
        repeats=[(1, 8, 2), (9, 16, 2)],
        book_system_starts=[7, 13],
        slurs=[dict(from_=[m, 1], to=[m, 2]) for m in [0, 1, 2, 4, 5, 6, 9, 11, 13]],
        bow_down=[(0, 0)],
    ),
    dict(
        id="nft-006",
        number=6,
        title="Pjokkum frå Sandsvær",
        source_pages=[341],
        key_fifths=1,
        meter=[2, 4],
        tempo=120,
        beat_unit=1,
        tempo_note="Boka oppgjev firedel ≈ 112–132; 120 er valt til prøvelytting.",
        measures=bars(
            "G4:.5 A4:.5 B4:.5 C5:.5",
            "D5:1 B4:1",
            "C5:1 A4:1",
            "B4:1 G4:1",
            "G4:.5 A4:.5 B4:.5 C5:.5",
            "D5:1 B4:1",
            "C5:1 A4:1",
            "G4:2",
        ),
        repeats=[(1, 8, 2)],
        book_system_starts=[],
        slurs=[],
        bow_down=[(0, 0)],
    ),
]
for track in tracks:
    track["slurs"] = [{"from": s["from_"], "to": s["to"]} for s in track["slurs"]]
    track["generation"] = {"date": "2026-12-09", "agent": "Codex"}
    track["uncertainties"] = []

tracks.extend(
    [
        dict(
            id="nft-013",
            number=13,
            title="Ril/tretur – Askerril",
            source_pages=[346],
            key_fifths=1,
            meter=[2, 4],
            tempo=104,
            beat_unit=1,
            tempo_note="Boka oppgjev firedel ≈ 96–120; 104 er valt til prøvelytting.",
            measures=bars(
                "D5:.75 E5:.25 D5:.25 B4:.25 G5:.25 E5:.25",
                "D5:.25 B4:.25 G5:.25 E5:.25 A5:.5 A5:.5",
                "D5:.75 E5:.25 D5:.25 B4:.25 G5:.25 E5:.25",
                "D5:.25 B4:.25 C5:.25 A4:.25 A4:.25 G4:.25 G4:.5",
                "D4:.5 G4:.25 B4:.25 A4:.25 G4:.25 B4:.25 G4:.25",
                "D4:.5 G4:.25 B4:.25 A4:.25 G4:.25 F#4:.25 E4:.25",
                "D4:.5 G4:.25 B4:.25 A4:.25 G4:.25 B4:.25 G4:.25",
                "D4:.25 B3:.25 C4:.25 A3:.25 B3:.25 G3:.25 G3:.5",
                "D4:.5 G4:.25 B4:.25 A4:.25 G4:.25 B4:.25 G4:.25",
                "D4:.25 G4:.25 B4:.25 G4:.25 A4:.5 A4:.25 B4:.25",
                "C5:.25 B4:.25 A4:.25 G4:.25 G4:.25 F#4:.25 E4:.25 D4:.25",
                "E4:.25 G4:.25 F#4:.25 A4:.25 A4:.25 G4:.25 G4:.5",
            ),
            repeats=[(1, 4, 2), (5, 12, 2)],
            book_system_starts=[5, 9],
            slurs=[{"from": [m, 2], "to": [m, 3]} for m in [0, 2]]
            + [{"from": [m, 0], "to": [m, 1]} for m in [1, 3, 7, 10]]
            + [{"from": [m, 1], "to": [m, 2]} for m in [4, 5, 6, 8]]
            + [
                {"from": [9, 5], "to": [9, 6]},
                {"from": [10, 4], "to": [10, 5]},
                {"from": [11, 4], "to": [11, 5]},
            ],
            bow_down=[(0, 0)],
        ),
        dict(
            id="nft-112",
            number=112,
            title="Sjutrøaren frå Senja",
            source_pages=[416],
            key_fifths=1,
            meter=[2, 4],
            tempo=78,
            beat_unit=1,
            tempo_note="Boka oppgjev firedel ≈ 72–84; 78 er valt til prøvelytting.",
            measures=bars(
                "B4:.5 E5:.5 D5:.5 D5:.5",
                "A4:.25 G4:.25 A4:.25 B4:.25 G4:1",
                "B4:.5 D5:.5 D5:.5 D5:.5",
                "C5:.25 B4:.25 C5:.25 D5:.25 B4:.75 B4:.25",
                "C5:.5 E5:.25 C5:.25 A4:.75 C5:.25",
                "B4:.5 D5:.25 B4:.25 G4:.5 E4:.25 G4:.25",
                "A4:.5 A4:.25 C5:.25 F#4:.5 F#4:.25 A4:.25",
                "G4:.5 G4:.5 G4:.5 R:.5",
            ),
            repeats=[],
            book_system_starts=[5],
            slurs=[{"from": [m, 1], "to": [m, 2]} for m in [4, 5, 6]]
            + [{"from": [5, 4], "to": [5, 5]}, {"from": [6, 4], "to": [6, 5]}],
            bow_down=[(0, 0), (2, 0)],
        ),
        dict(
            id="nft-114",
            number=114,
            title="Lottistå",
            source_pages=[417],
            key_fifths=1,
            meter=[2, 4],
            tempo=100,
            beat_unit=1,
            tempo_note="Boka oppgjev firedel ≈ 88–116; 100 er valt til prøvelytting. Ingen oppdikta tempoendring mellom takt 1–4 og 5–8.",
            measures=bars(
                "G5:2",
                "F#5:2",
                "E5:2",
                "D5:2",
                "C5:.5 E5:.5 D5:.5 C5:.5",
                "B4:.5 D5:.5 C5:.5 B4:.5",
                "A4:.5 C5:.5 B4:.5 A4:.5",
                "G4:2",
                "B4:.5 D5:.5 G4:1",
                "B4:.5 D5:.5 G4:1",
                "B4:.5 D5:.5 G5:.5 F#5:.5",
                "E5:1 D5:1",
                "B4:.5 D5:.5 G4:1",
                "B4:.5 D5:.5 G4:1",
                "A4:.5 B4:.5 C5:.5 B4:.5",
                "A4:1 G4:1",
            ),
            repeats=[(1, 8, 2), (9, 16, 2)],
            book_system_starts=[9],
            slurs=[],
            bow_down=[(0, 0), (8, 0)],
        ),
        dict(
            id="nft-119",
            number=119,
            title="Herr Smett frå Senja",
            source_pages=[419],
            key_fifths=2,
            meter=[2, 4],
            tempo=120,
            beat_unit=1,
            tempo_note="Boka oppgjev firedel ≈ 112–132; 120 er valt til prøvelytting.",
            measures=bars(
                "A3:.5",
                "F#4:1.5 A3:.5",
                "F#4:1.5 A3:.5",
                "G4:.75 G4:.25 G4:.5 F#4:.5",
                "F#4:.75 E4:.25 E4:.5 A3:.5",
                "E4:1.5 A3:.5",
                "E4:1.5 A3:.5",
                "G4:.75 G4:.25 F#4:.5 E4:.5",
                "E4:.75 D4:.25 D4:.5 R:.5",
                "D5:1 A4:.5 A4:.25 G4:.25",
                "F#4:.5 F#4:.5 F#4:.5 G4:.25 F#4:.25",
                "E4:.5 E4:.5 E4:.5 F#4:.25 E4:.25",
                "D4:.5 F#4:.5 A4:1",
                "D5:1 A4:.5 A4:.25 G4:.25",
                "F#4:.5 F#4:.5 F#4:.5 G4:.25 F#4:.25",
                "E4:.5 C#5:.5 C#5:.5 C#5:.5",
                "D5:1.5",
            ),
            repeats=[],
            book_system_starts=[10],
            slurs=[{"from": [m, 3], "to": [m, 4]} for m in [10, 11, 14]],
            bow_down=[(9, 0), (13, 0)],
            bow_up=[(0, 0)],
        ),
    ]
)

tracks.extend(
    [
        dict(
            id="nft-002",
            number=2,
            title="Gilrosen frå Senja",
            source_pages=[339],
            key_fifths=1,
            meter=[3, 4],
            tempo=156,
            beat_unit=1,
            tempo_note="Boka oppgjev firedel ≈ 152–160; 156 er valt til prøvelytting.",
            measures=bars(
                "B4:.5 B4:.5 D5:.5 D5:.5 D5:1",
                "C5:.5 C5:.5 E5:.5 E5:.5 E5:1",
                "D5:.5 D5:.5 E5:1 F#5:1",
                "G5:3",
                "G4:.5 G4:.5 B4:1 D5:1",
                "C5:1.5 B4:.5 A4:1",
                "D4:.5 D4:.5 F#4:1 A4:1",
                "B4:1.5 A4:.5 G4:1",
                "B4:.5 B4:.5 D5:.5 D5:.5 D5:1",
                "C5:.5 C5:.5 E5:.5 E5:.5 E5:1",
                "D5:1 E5:1 F#5:1",
                "G5:3",
                "G4:1 B4:1 D5:1",
                "C5:1.5 B4:.5 A4:1",
                "D4:1 F#4:1 A4:1",
                "B4:1.5 A4:.5 G4:1",
                "B4:.5 B4:.5 D5:.5 D5:.5 D5:1",
                "C5:.5 C5:.5 E5:.5 E5:.5 E5:1",
                "D5:1 E5:1 F#5:1",
                "G5:3",
            ),
            repeats=[(1, 4, 2)],
            book_system_starts=[7, 14],
            slurs=[
                {"from": [m, 1], "to": [m, 2]} for m in [0, 1, 2, 4, 6, 8, 9, 16, 17]
            ],
            bow_down=[(0, 0)],
        ),
        dict(
            id="nft-117",
            number=117,
            title="Tantoli",
            source_pages=[418],
            key_fifths=1,
            meter=[2, 4],
            tempo=76,
            beat_unit=1,
            tempo_note="Boka oppgjev firedel ≈ 72–80; 76 er valt til prøvelytting.",
            measures=bars(
                "G4:.5 B4:.25 D5:.25 G4:.5 B4:.25 D5:.25",
                "D5:.25 C5:.25 A4:.25 C5:.25 B4:.5 D5:.5",
                "D4:.5 F#4:.25 A4:.25 D4:.5 F#4:.25 A4:.25",
                "A4:.25 G4:.25 G4:.25 A4:.25 B4:1",
                "A4:.25 G4:.25 G4:.25 G4:.25 G4:1",
                "G4:.25 A4:.25 B4:.25 C5:.25 D5:.5 E5:.25 F#5:.25",
                "G5:.5 B4:.5 E5:.5 D5:.5",
                "D5:.25 C5:.25 A4:.25 C5:.25 B4:.5 D5:.5",
                "A4:.5 D5:.5 B4:.5 G4:.5",
                "A4:.5 D5:.5 G4:1",
            ),
            barlines=[
                (3, "left", dict(ending="1", kind="start")),
                (3, "right", dict(ending="1", kind="stop", repeat="backward")),
                (4, "left", dict(ending="2", kind="start")),
                (4, "right", dict(ending="2", kind="stop")),
                (5, "left", dict(repeat="forward")),
                (8, "left", dict(ending="1", kind="start")),
                (8, "right", dict(ending="1", kind="stop", repeat="backward")),
                (9, "left", dict(ending="2", kind="start")),
                (9, "right", dict(ending="2", kind="stop")),
            ],
            repeats=[],
            book_system_starts=[6],
            slurs=[
                {"from": [m, a], "to": [m, b]}
                for m, a, b in [(0, 1, 2), (0, 4, 5), (2, 1, 2), (2, 4, 5), (5, 5, 6)]
            ],
            bow_down=[(0, 0), (5, 0)],
        ),
    ]
)

tracks.extend(
    [
        dict(
            id="nft-111",
            number=111,
            title="Rugen",
            source_pages=[416],
            key_fifths=2,
            meter=[2, 4],
            tempo=78,
            beat_unit=1,
            tempo_note="Boka oppgjev firedel = 72–84; 78 er valt til prøvelytting.",
            measures=bars(
                "D5:.5 D5:.5 D5:.5 D5:.5",
                "C#5:.375 D5:.125 E5:.375 C#5:.125 A4:1",
                "E5:.5 E5:.5 E5:.5 E5:.5",
                "F#5:.375 G5:.125 A5:.375 F#5:.125 D5:.75 F#5:.25",
                "G5:.375 A5:.125 B5:.375 G5:.125 E5:.75 G5:.25",
                "F#5:.375 G5:.125 A5:.375 F#5:.125 D5:.75 F#5:.25",
                "E5:.375 F#5:.125 G5:.375 E5:.125 C#5:.375 A4:.125 B4:.375 C#5:.125",
                "D5:.5 F#5:.375 G5:.125 A5:.75 A5:.25",
                "D5:.5 D5:.375 D5:.125 D5:1",
            ),
            barlines=[
                (4, "left", dict(repeat="forward")),
                (7, "left", dict(ending="1", kind="start")),
                (7, "right", dict(ending="1", kind="stop", repeat="backward")),
                (8, "left", dict(ending="2", kind="start")),
                (8, "right", dict(ending="2", kind="stop")),
            ],
            repeats=[],
            book_system_starts=[6],
            slurs=[{"from": [7, 1], "to": [7, 2]}, {"from": [8, 1], "to": [8, 2]}],
            articulations=[
                (7, 1, "tenuto"),
                (7, 2, "tenuto"),
                (8, 0, "tenuto"),
                (8, 1, "tenuto"),
                (8, 2, "tenuto"),
            ],
            bow_down=[(0, 0), (2, 0)],
        ),
        dict(
            id="nft-116",
            number=116,
            title="Niaren frå Senja",
            source_pages=[418],
            key_fifths=2,
            meter=[2, 4],
            tempo=100,
            beat_unit=1,
            tempo_note="Boka oppgjev firedel ≈ 88–116; 100 er valt til prøvelytting.",
            measures=bars(
                "A4:.5",
                "B4:.5 A4:.5 F#4:.5 A4:.5",
                "B3:.5 D4:.25 D4:.25 D4:.5 A4:.5",
                "B4:.5 A4:.5 F#4:.5 A4:.5",
                "B3:.5 D4:.25 D4:.25 D4:.5 A4:.5",
                "B4:1.5 A4:.5",
                "C#5:1.5 D5:.5",
                "E5:.75 D5:.25 C#5:.5 B4:.5",
                "A4:1.5 A4:.5",
                "A4:1.5 R:.5",
                "G4:1.5 F#4:.5",
                "E4:.75 F#4:.25 G4:.5 A4:.5",
                "B4:1.5 B4:.5",
                "A4:.75 A4:.25 B4:.5 C#5:.5",
                "D5:1 D4:.75 E4:.25",
                "F#4:1 B4:1",
                "A4:.75 G4:.25 E4:.5 F#4:.5",
                "D4:1.5",
            ),
            barlines=[
                (1, "left", dict(repeat="forward")),
                (8, "left", dict(ending="1", kind="start")),
                (8, "right", dict(ending="1", kind="stop", repeat="backward")),
                (9, "left", dict(ending="2", kind="start")),
                (9, "right", dict(ending="2", kind="stop")),
            ],
            repeats=[],
            book_system_starts=[8, 15],
            slurs=[
                {"from": [m, a], "to": [m, b]}
                for m, a, b in [(2, 3, 4), (4, 3, 4), (14, 1, 2)]
            ],
            articulations=[(m, n, "staccato") for m in [2, 4] for n in [3, 4]]
            + [(14, 1, "tenuto"), (14, 2, "tenuto")],
            bow_down=[(10, 0)],
            bow_up=[(0, 0)],
        ),
    ]
)

tracks.append(
    dict(
        id="nft-115",
        number=115,
        title="Klappdans frå Østfold",
        source_pages=[417],
        key_fifths=2,
        meter=[2, 4],
        tempo=104,
        beat_unit=1,
        tempo_note="Boka oppgjev firedel = 96–112; 104 er valt til prøvelytting.",
        measures=bars(
            "F#4:.5 F#4:.25 G4:.25 F#4:.25 E4:.25 F#4:.25 G4:.25",
            "A4:.5 A4:.25 B4:.25 A4:1",
            "A4:.5 F#5:.5 E5:1",
            "G4:.5 E5:.5 D5:1",
            "F#4:.5 F#4:.25 G4:.25 F#4:.25 E4:.25 F#4:.25 G4:.25",
            "A4:.5 A4:.25 B4:.25 A4:1",
            "A4:.5 F#5:.5 E5:.5 C#5:.5",
            "D5:.5 D5:.5 D5:1",
            "F#5:1 D5:1",
            "A4:.5 A4:.5 A4:1",
            "F#5:1 D5:1",
            "A4:.5 A4:.5 A4:1",
            "G5:.5 G5:.5 G5:.5 A5:.25 G5:.25",
            "F#5:.5 F#5:.5 F#5:.5 R:.5",
            "E5:.5 E5:.5 D5:.25 C#5:.25 B4:.25 C#5:.25",
            "D5:.5 D5:.5 D5:.5 R:.5",
        ),
        repeats=[(1, 8, 2), (9, 16, 2)],
        book_system_starts=[6, 13],
        slurs=[
            {"from": [m, a], "to": [m, b]}
            for m, a, b in [(0, 1, 2), (4, 1, 2), (12, 3, 4), (14, 2, 3)]
        ],
        bow_down=[(0, 0), (8, 0), (10, 0), (12, 0)],
    )
)

tracks.append(
    dict(
        id="nft-052",
        number=52,
        title="Feiar",
        source_pages=[370],
        key_fifths=3,
        key_changes=[{"measure": 5, "fifths": 2}],
        meter=[2, 4],
        tempo=92,
        beat_unit=1,
        tempo_note="Boka oppgjev firedel ≈ 80–108; 92 er valt til prøvelytting.",
        measures=bars(
            "A5:1 G#5:.25 F#5:.25 E5:.25 D5:.25",
            "C#5:.5 A4:.5 E5:1",
            "D5:.25 C#5:.25 B4:.25 A4:.25 G#4:.25 F#4:.25 E4:.25 D5:.25",
            "C#5:.5 B4:.5 A4:1",
            "F#4:.5 G4:.5 A4:1",
            "B4:.5 A4:.5 F#5:1",
            "F#5:.25 G5:.25 E5:.5 E5:.25 F#5:.25 D5:.5",
            "D5:.25 E5:.25 C#5:.5 D5:1",
        ),
        grace_notes=[{"before": [5, 0], "pitch": "C#5", "type": "eighth"}],
        repeats=[(1, 4, 2), (5, 8, 2)],
        book_system_starts=[5],
        slurs=[
            {"from": [m, a], "to": [m, b]}
            for m, a, b in [
                (0, 1, 2),
                (2, 0, 1),
                (2, 4, 6),
                (4, 0, 1),
                (6, 0, 1),
                (6, 3, 4),
                (7, 0, 1),
            ]
        ],
        articulations=[(4, 0, "staccato"), (4, 1, "staccato")],
        bow_down=[(0, 0)],
        bow_up=[(4, 0)],
    )
)

from copy import deepcopy

_brekke = dict(
    number=9,
    title="Krossedansane frå Brekke",
    source_pages=[343],
    key_fifths=0,
    meter=[2, 4],
    meter_changes=[{"measure": 8, "meter": [3, 4]}],
    tempo=76,
    beat_unit=1,
    tempo_note="Boka: firedel ≈ 72–80 i første del, ≈ 144–160 frå takt 5. Prøvelytting brukar 76 og 152.",
    tempo_changes=[{"measure": 5, "tempo": 152}],
    measures=bars(
        "A4:.5 B4:.5 C5:.5 E5:.5",
        "D5:.5 B4:.5 C5:.5 A4:.5",
        "C5:.5 B4:.5 A4:.5 G#4:.5",
        "A4:1 E4:1",
        "A4:.5 B4:.5 C5:.5 D5:.5",
        "E5:1 E5:.5 D#5:.5",
        "E5:.5 D#5:.5 E5:.5 D#5:.5",
        "E5:1 E5:.5 E5:.5 D5:.5 B4:.5",
        "C5:1 C5:.5 E5:.5 D5:.5 B4:.5",
        "C5:1 C5:.5 E5:.5 D5:.5 B4:.5",
        f"C5:1 A4:.5 C5:.5 B4:{1/3} A4:{1/3} G#4:{1/3}",
        "A4:2 E4:1",
        "A4:2 R:1",
    ),
    repeats=[],
    book_system_starts=[8],
    slurs=[
        {"from": [m, a], "to": [m, b]}
        for m, a, b in [(5, 1, 2), (7, 3, 4), (8, 1, 2), (9, 1, 2), (10, 3, 5)]
    ],
    bow_down=[(0, 0)],
)
_brekke_six = deepcopy(_brekke)
_brekke_six.update(
    id="nft-009-sekskrossedans",
    title="Sekskrossedans frå Brekke",
    dance_pages=[126],
    barlines=[
        (3, "right", dict(repeat="backward")),
        (4, "left", dict(repeat="forward")),
        (11, "left", dict(ending="1", kind="start")),
        (11, "right", dict(ending="1", kind="stop", repeat="backward")),
        (12, "left", dict(ending="2", kind="start")),
        (12, "right", dict(ending="2", kind="stop")),
    ],
)
_brekke_three_nine = deepcopy(_brekke)
_brekke_three_nine["measures"].pop(11)
_brekke_three_nine.update(
    id="nft-009-tre-og-nikrossedans",
    title="Tre- og nikrossedans frå Brekke",
    dance_pages=[122, 129],
    repeats=[(1, 4, 2)],
)
tracks.extend([_brekke_six, _brekke_three_nine])

_t = 1 / 3
tracks.append(
    dict(
        id="nft-040",
        number=40,
        title="Firetur frå Namdalen – Johannes Moe",
        source_pages=[363],
        key_fifths=-2,
        meter=[3, 4],
        tempo=168,
        beat_unit=1,
        tempo_note="Boka oppgjev firedel ≈ 162–180; 168 er valt til prøvelytting.",
        measures=bars(
            "F4:.5 E4:.5",
            f"D4:.5 F4:.5 F4:{_t} G4:{_t} F4:{_t} Bb4:.5 F4:.5",
            "D5:2 Bb4:1",
            f"A4:.5 F4:.5 F4:{_t} G4:{_t} F4:{_t} A4:.5 C5:.5",
            f"Bb4:.5 F4:.5 F4:{_t} G4:{_t} F4:{_t} D5:1",
            f"D4:.5 F4:.5 F4:{_t} G4:{_t} F4:{_t} Bb4:.5 F4:.5",
            "D5:1 R:1 Bb4:1",
            "A4:.5 F4:.5 C5:.5 A4:.5 E5:.5 C5:.5",
            "Bb4:2 F4:.5 E4:.5",
            f"Bb4:2 F4:{_t} Bb4:{_t} D5:{_t}",
            "F5:2 G5:.5 F5:.5",
            "F5:2 A5:1",
            "G5:1 G5:1 A5:1",
            f"G5:2 F4:{_t} Bb4:{_t} D5:{_t}",
            "F5:2 G5:.5 F5:.5",
            "F5:2 Bb5:1",
            "A5:1 A5:1 A5:1",
            f"Bb5:2 F4:{_t} Bb4:{_t} D5:{_t}",
            "Bb5:2",
        ),
        repeats=[],
        barlines=[
            (1, "left", dict(repeat="forward")),
            (8, "left", dict(ending="1", kind="start")),
            (8, "right", dict(ending="1", kind="stop", repeat="backward")),
            (9, "left", dict(ending="2", kind="start")),
            (9, "right", dict(ending="2", kind="stop")),
            (10, "left", dict(repeat="forward")),
            (17, "left", dict(ending="1", kind="start")),
            (17, "right", dict(ending="1", kind="stop", repeat="backward")),
            (18, "left", dict(ending="2", kind="start")),
            (18, "right", dict(ending="2", kind="stop")),
        ],
        book_system_starts=[8, 16],
        slurs=[
            {"from": [m, a], "to": [m, b]}
            for m, a, b in [
                (0, 0, 1),
                (1, 2, 4),
                (3, 2, 4),
                (3, 5, 6),
                (4, 2, 4),
                (5, 2, 4),
                (5, 5, 6),
                (7, 0, 1),
                (7, 2, 3),
                (8, 1, 2),
                (9, 1, 3),
                (10, 1, 2),
                (12, 1, 2),
                (13, 1, 3),
                (14, 1, 2),
                (16, 1, 2),
                (17, 1, 3),
            ]
        ],
        articulations=[
            (12, 1, "tenuto"),
            (12, 2, "tenuto"),
            (16, 1, "tenuto"),
            (16, 2, "tenuto"),
        ],
        bow_up=[(0, 0)],
        bow_down=[],
    )
)

_stoggen = dict(
    number=113,
    source_pages=[416, 417],
    key_fifths=2,
    meter=[2, 4],
    tempo=100,
    beat_unit=1,
    tempo_note="Boka oppgjev firedel ≈ 88–116; 100 er valt til prøvelytting.",
    measures=bars(
        "A4:1",
        "D5:.75 E5:.25 F#5:.5 F#5:.5",
        "E5:.75 F#5:.25 G5:.5 G5:.5",
        "F#5:.5 F#5:.5 E5:.5 E5:.5",
        "D5:.5 F#5:.5 A4:.5 A4:.5",
        "D5:.75 E5:.25 F#5:.5 F#5:.5",
        "E5:.75 F#5:.25 G5:.5 G5:.5",
        "F#5:.5 F#5:.5 E5:.5 E5:.5",
        "D5:1 R:.5 F#5:.25 G5:.25",
        "A5:.5 A5:.5 F#5:.5 D5:.5",
        "B5:1 R:.5 G5:.25 A5:.25",
        "G5:.5 G5:.5 E5:.5 C#5:.5",
        "A5:1 R:.5 F#5:.25 G5:.25",
        "A5:.5 A5:.5 F#5:.5 D5:.5",
        "B5:.5 B5:.5 G5:.5 E5:.5",
        "D5:.5 D5:.5 C#5:.5 C#5:.5",
        "D5:1 R:.5 F#5:.25 G5:.25",
        "D5:1.5",
    ),
    repeats=[],
    book_system_starts=[7, 13],
    slurs=[{"from": [m, 2], "to": [m, 3]} for m in [8, 10, 12, 16]],
    bow_up=[(0, 0)],
    bow_down=[],
)
_stoggen_twice = deepcopy(_stoggen)
_stoggen_twice.update(
    id="nft-113-stoggen",
    title="Stoggen frå Hordaland",
    dance_pages=[291],
    barlines=[
        (9, "left", dict(repeat="forward")),
        (16, "left", dict(ending="1", kind="start")),
        (16, "right", dict(ending="1", kind="stop", repeat="backward")),
        (17, "left", dict(ending="2", kind="start")),
        (17, "right", dict(ending="2", kind="stop")),
    ],
)
_polkastoppen = deepcopy(_stoggen)
_polkastoppen["measures"].pop(16)
_polkastoppen["slurs"] = [s for s in _polkastoppen["slurs"] if s["from"][0] != 16]
_polkastoppen.update(
    id="nft-113-polkastoppen", title="Polkastoppen frå Østfold", dance_pages=[290]
)
tracks.extend([_stoggen_twice, _polkastoppen])

tracks.append(
    dict(
        id="nft-046",
        number=46,
        title="Sekstur frå Namdalen – Johannes Moe",
        source_pages=[366],
        key_fifths=-1,
        meter=[3, 4],
        tempo=168,
        beat_unit=1,
        tempo_note="Boka oppgjev firedel ≈ 162–180; 168 er valt til prøvelytting.",
        measures=bars(
            "C4:1",
            "F4:.5 A4:.5 C5:.5 F5:.5 A5:.5 G5:.5",
            "F5:.5 E5:.5 D5:.5 C5:.5 Bb4:.5 A4:.5",
            "D5:.5 C5:.5 Bb4:.5 A4:.5 G4:.5 F4:.5",
            "E4:1 E4:1 C4:.5 Bb3:.5",
            "A3:.5 C4:.5 F4:.5 A4:.5 C5:.5 A4:.5",
            "D5:1 D5:1 Bb4:.5 G4:.5",
            "E4:1 E4:1 E4:1",
            "F4:2 C4:1",
            "F4:2 G5:.5 F5:.5",
            "E5:.5 C5:.5 B4:.5 C5:.5 E5:.5 C5:.5",
            "F5:.5 C5:.5 G5:.5 C5:.5 A5:.5 C5:.5",
            "Bb5:.5 A5:.5 G5:.5 F5:.5 E5:.5 F5:.5",
            "G5:.5 F5:.5 E5:.5 D5:.5 C5:.5 Bb4:.5",
            "F4:.5 A4:.5 C5:.5 F5:.5 A5:.5 F5:.5",
            "C5:2 A4:.5 C5:.5",
            "C5:.5 Bb4:.5 A4:.5 G4:.5 F4:.5 E4:.5",
            "F4:2 G5:.5 F5:.5",
            "F4:2 C5:1",
            "C5:1 Bb4:1 A4:1",
            "A4:1 A4:1 A4:1",
            "A4:1 Bb4:1 C5:1",
            "C5:1 Bb4:1 A4:1",
            "Bb4:1 A4:1 G4:1",
            "G4:1 G4:1 G4:1",
            "F4:1 G4:1 E4:1",
            "F4:2 C5:1",
            "F4:2",
        ),
        repeats=[],
        barlines=[
            (1, "left", dict(repeat="forward")),
            (8, "left", dict(ending="1", kind="start")),
            (8, "right", dict(ending="1", kind="stop", repeat="backward")),
            (9, "left", dict(ending="2", kind="start")),
            (9, "right", dict(ending="2", kind="stop")),
            (10, "left", dict(repeat="forward")),
            (17, "left", dict(ending="1", kind="start")),
            (17, "right", dict(ending="1", kind="stop", repeat="backward")),
            (18, "left", dict(ending="2", kind="start")),
            (18, "right", dict(ending="2", kind="stop")),
            (19, "left", dict(repeat="forward")),
            (26, "left", dict(ending="1", kind="start")),
            (26, "right", dict(ending="1", kind="stop", repeat="backward")),
            (27, "left", dict(ending="2", kind="start")),
            (27, "right", dict(ending="2", kind="stop")),
        ],
        book_system_starts=[7, 13, 19, 26],
        slurs=[
            {"from": [m, a], "to": [m, b]}
            for m, a, b in [
                (1, 0, 1),
                (1, 2, 3),
                (2, 0, 1),
                (2, 2, 3),
                (3, 0, 1),
                (3, 2, 3),
                (5, 0, 1),
                (5, 2, 3),
                (7, 1, 2),
                (9, 1, 2),
                (10, 0, 1),
                (10, 2, 3),
                (12, 0, 1),
                (12, 2, 3),
                (13, 0, 1),
                (13, 2, 3),
                (14, 0, 1),
                (14, 2, 3),
                (15, 1, 2),
                (16, 0, 1),
                (16, 2, 3),
                (17, 1, 2),
                (19, 0, 1),
                (20, 1, 2),
                (22, 0, 1),
                (23, 0, 1),
                (24, 1, 2),
                (25, 0, 1),
            ]
        ],
        articulations=[(m, n, "tenuto") for m in [7, 20, 24] for n in [1, 2]],
        bow_up=[(0, 0), (26, 1)],
        bow_down=[],
    )
)

tracks.append(
    dict(
        id="nft-062",
        number=62,
        title="Trondheimar / feiar med vals",
        source_pages=[374],
        key_fifths=1,
        meter=[3, 4],
        meter_changes=[{"measure": 11, "meter": [2, 4]}],
        tempo=152,
        beat_unit=1,
        tempo_note="Boka byrjar med vals: firedel ≈ 144–160. Frå takt 9 er det feiar i 2/4, firedel ≈ 84–96. Prøvelytting brukar 152 og 90.",
        tempo_changes=[{"measure": 11, "tempo": 90}],
        measures=bars(
            "E5:.5 D5:.5 C5:.5",
            "C5:.5 B4:.5 B4:.5 D4:.5 G4:.5 B4:.5",
            "B4:.5 A4:.5 A4:.5 C5:.5 C5:.5 B4:.5",
            "B4:.5 A4:.5 A4:.5 D4:.5 F#4:.5 A4:.5",
            "G4:.5 B4:.5 D5:.5 E5:.5 D5:.5 C5:.5",
            "C5:.5 B4:.5 B4:.5 D4:.5 G4:.5 B4:.5",
            "B4:.5 A4:.5 A4:.5 C5:.5 C5:.5 B4:.5",
            "B4:.5 A4:.5 A4:.5 D4:.5 F#4:.5 A4:.5",
            "G4:1.5 D5:.5 C5:.5 B4:.5",
            "G4:3",
            "G5:.5 F#5:.25 E5:.25 D5:.5 B4:.25 D5:.25",
            "D5:.25 C5:.25 A4:.25 F#4:.25 G4:.5 B4:.5",
            "G5:.5 F#5:.25 E5:.25 D5:.5 B4:.25 D5:.25",
            "D5:.25 C5:.25 A4:.25 F#4:.25 G4:1",
            "D4:.5 F#4:.25 A4:.25 G4:.5 B4:.25 D5:.25",
            "E5:.5 G5:.25 E5:.25 D5:.5 B4:.25 D5:.25",
            "C5:.5 A4:.25 C5:.25 B4:.5 G4:.25 B4:.25",
            "A4:.25 G4:.25 F#4:.25 A4:.25 G4:1",
        ),
        grace_notes=[
            {"before": [10, 0], "pitch": "D5", "type": "eighth"},
            {"before": [12, 0], "pitch": "B4", "type": "eighth"},
            {"before": [14, 0], "pitch": "G4", "type": "eighth"},
        ],
        repeats=[],
        barlines=[
            (1, "left", dict(repeat="forward")),
            (8, "left", dict(ending="1", kind="start")),
            (8, "right", dict(ending="1", kind="stop", repeat="backward")),
            (9, "left", dict(ending="2", kind="start")),
            (9, "right", dict(ending="2", kind="stop")),
            (10, "left", dict(repeat="forward")),
            (13, "right", dict(repeat="backward")),
            (14, "left", dict(repeat="forward")),
            (17, "right", dict(repeat="backward")),
        ],
        book_system_starts=[7, 13],
        slurs=[
            {"from": [m, a], "to": [m, b]}
            for m, a, b in [
                (0, 0, 2),
                (1, 0, 1),
                (1, 2, 3),
                (2, 0, 1),
                (2, 2, 3),
                (3, 0, 1),
                (3, 2, 3),
                (5, 0, 1),
                (5, 2, 3),
                (6, 0, 1),
                (6, 2, 3),
                (7, 0, 1),
                (7, 2, 3),
                (8, 1, 3),
                (10, 1, 2),
                (10, 4, 5),
                (12, 1, 2),
                (12, 4, 5),
                (14, 1, 2),
                (14, 4, 5),
                (15, 1, 2),
                (15, 4, 5),
                (16, 1, 2),
                (16, 4, 5),
            ]
        ],
        bow_up=[(0, 0)],
        bow_down=[],
    )
)

tracks.append(
    dict(
        id="nft-098",
        number=98,
        title="Kavalerisjokk",
        source_pages=[408],
        key_fifths=1,
        meter=[2, 4],
        tempo=112,
        beat_unit=1,
        tempo_note="Boka oppgjev firedel ≈ 112. To omløp av repetisjonen, deretter den trykte avslutninga «Siste gong».",
        measures=bars(
            "D4:1",
            "G4:.75 G4:.25 G4:.5 B4:.5",
            "G4:1.5 D4:.5",
            "G4:.75 G4:.25 G4:.5 B4:.5",
            "G4:1.5 D4:.5",
            "G4:1.5 D4:.5",
            "G4:1.5 B4:.5",
            "D5:1 D5:.75 D5:.25",
            "D5:1 D5:1",
            "G4:2",
        ),
        repeats=[(2, 9, 2)],
        directions=[{"at": [9, 0], "text": "Siste gong"}],
        book_system_starts=[],
        slurs=[{"from": [7, 1], "to": [7, 2]}],
        articulations=[(7, 1, "tenuto"), (7, 2, "tenuto")],
        bow_up=[(0, 0)],
        bow_down=[],
    )
)

tracks.extend(
    [
        dict(
            id="nft-007",
            number=7,
            title="Kørsdans frå Grue",
            source_pages=[342],
            key_fifths=2,
            meter=[2, 4],
            meter_changes=[
                {"measure": 10, "meter": [3, 4]},
                {"measure": 11, "meter": [2, 4]},
            ],
            tempo=120,
            beat_unit=1,
            tempo_note="Boka oppgjev firedel ≈ 112–132; 120 er valt til prøvelytting. Takt 10 er 3/4, dei andre taktane er 2/4.",
            measures=bars(
                "A4:.5 F#5:.5 E5:.5 D5:.5",
                "C#5:.5 D5:.5 F#4:1",
                "F#4:.5 G4:.25 F#4:.25 E4:.5 F#4:.5",
                "G4:.5 A4:.5 F#4:.5 A4:.5",
                "A4:.5 F#5:.5 E5:.5 D5:.5",
                "C#5:.5 D5:.5 F#4:1",
                "F#4:.5 G4:.25 F#4:.25 E4:.5 C#5:.5",
                "D5:1 D5:1",
                "F#4:.75 E4:.25 D4:.25 D4:.25 D4:.25 F#4:.25",
                "A4:.5 A4:.25 B4:.25 G4:.5 E4:.5 E4:.5 E4:.25 A4:.25",
                "F#4:.5 D4:.5 D4:1",
                "F#4:.75 E4:.25 D4:.25 D4:.25 D4:.25 F#4:.25",
                "A4:.5 A4:.25 B4:.25 G4:.5 E4:.5",
                "A4:.5 F#4:.5 D4:1",
            ),
            repeats=[(9, 14, 2)],
            book_system_starts=[7, 11],
            slurs=[
                {"from": [m, a], "to": [m, b]}
                for m, a, b in [(9, 1, 2), (9, 6, 7), (12, 1, 2)]
            ],
            bow_down=[(0, 0), (8, 0), (11, 0)],
        ),
        dict(
            id="nft-120",
            number=120,
            title="Tyrolaren frå Holt",
            source_pages=[419],
            key_fifths=1,
            meter=[3, 4],
            tempo=138,
            beat_unit=1,
            tempo_note="Boka oppgjev firedel = 132–144; 138 er valt til prøvelytting.",
            measures=bars(
                "D5:1 D5:.5 D5:.5 D5:.5 D5:.5",
                "B5:1 G5:.5 G5:.5 G5:.5 G5:.5",
                "A5:1 C6:.5 A5:.5 F#5:.5 A5:.5",
                "G5:1 B5:.5 G5:.5 D5:1",
                "D5:1 D5:.5 D5:.5 D5:.5 D5:.5",
                "B5:1 G5:.5 G5:.5 G5:.5 G5:.5",
                "A5:1 C6:.5 A5:.5 F#5:.5 A5:.5",
                "G5:3",
                "D5:1 D5:.5 D5:.5 D5:.5 G5:.5",
                "G5:1 B4:.5 B4:.5 B4:.5 D5:.5",
                "D5:1 C5:.5 C5:.5 C5:.5 E5:.5",
                "E5:1 D5:.5 D5:.5 D5:1",
                "D5:1 D5:.5 D5:.5 D5:.5 G5:.5",
                "G5:1 B4:.5 B4:.5 B4:.5 D5:.5",
                "D5:1 C5:1 A4:1",
                "G4:3",
                "B4:.5 D5:.5 D5:.5 C5:.5 C5:1",
                "A4:.5 C5:.5 C5:.5 B4:.5 B4:1",
                "G4:.5 B4:.5 B4:.5 A4:.5 A4:1",
                "F#4:.5 A4:.5 G4:1 B4:1",
                "B4:.5 D5:.5 D5:.5 C5:.5 C5:1",
                "A4:.5 C5:.5 C5:.5 B4:.5 B4:1",
                "G4:.5 B4:.5 B4:.5 A4:.5 A4:1",
                "F#4:.5 A4:.5 G4:2",
            ),
            repeats=[(1, 8, 2), (9, 16, 2), (17, 24, 2)],
            book_system_starts=[7, 13, 19],
            slurs=[
                {"from": [m, a], "to": [m, b]}
                for m, a, b in [
                    (2, 1, 2),
                    (6, 1, 2),
                    (8, 3, 4),
                    (9, 3, 4),
                    (10, 3, 4),
                    (12, 3, 4),
                    (13, 3, 4),
                    (16, 0, 1),
                    (17, 0, 1),
                    (18, 0, 1),
                    (20, 0, 1),
                    (21, 0, 1),
                    (22, 0, 1),
                ]
            ],
            bow_down=[(0, 0), (8, 0), (16, 0)],
        ),
    ]
)


def repeat_with_endings(start, first, second):
    """Nullbaserte taktar; skriv første og andre avslutning eksplisitt."""
    return [
        (start, "left", dict(repeat="forward")),
        (first, "left", dict(ending="1", kind="start")),
        (first, "right", dict(ending="1", kind="stop", repeat="backward")),
        (second, "left", dict(ending="2", kind="start")),
        (second, "right", dict(ending="2", kind="stop")),
    ]


tracks.extend(
    [
        dict(
            id="nft-031",
            number=31,
            title="Ril / Honnfeiv – Johan Nagelhus",
            source_pages=[357],
            key_fifths=2,
            meter=[2, 4],
            tempo=104,
            beat_unit=1,
            tempo_note="Boka oppgjev firedel ≈ 96–108; kjeldeopptaket er oppgjeve til 104. Prøvelytting brukar 104.",
            measures=bars(
                "D4:.25 F#4:.25 A4:.25 F#4:.25 D4:.25 F#4:.25 A4:.25 F#4:.25",
                "A4:.5 D5:.5 D5:1",
                "D4:.25 F#4:.25 A4:.25 F#4:.25 D4:.25 F#4:.25 A4:.25 F#4:.25",
                "F#4:.5 E4:.5 E4:1",
                "D4:.25 F#4:.25 A4:.25 F#4:.25 D4:.25 F#4:.25 A4:.25 F#4:.25",
                "A4:.5 D5:.5 D5:1",
                "F#5:.25 A5:.25 F#5:.25 D5:.25 E5:.25 G5:.25 E5:.25 C#5:.25",
                "D5:.5 D5:.5 D5:.5 R:.5",
                "D5:.5 E5:.5 D5:.5 A5:.25 G5:.25",
                "F#5:.25 D5:.25 F#5:.25 D5:.25 F#5:.25 A5:.25 G5:.25 F#5:.25",
                "E5:.25 C#5:.25 E5:.25 C#5:.25 E5:.25 G5:.25 F#5:.25 E5:.25",
                "F#5:.25 D5:.25 F#5:.25 D5:.25 F#5:.25 A5:.25 G5:.25 F#5:.25",
                "E5:.25 D5:.25 C#5:.25 B4:.25 A4:.5 A5:.25 G5:.25",
                "F#5:.25 D5:.25 F#5:.25 D5:.25 F#5:.25 A5:.25 G5:.25 F#5:.25",
                "E5:.25 C#5:.25 E5:.25 C#5:.25 E5:.25 G5:.25 F#5:.25 E5:.25",
                "F#5:.25 A5:.25 F#5:.25 D5:.25 E5:.25 G5:.25 E5:.25 C#5:.25",
                "D5:.5 D5:.5 D5:.5 A5:.25 G5:.25",
                "D5:.5 D5:.5 D5:1",
            ),
            repeats=[],
            barlines=repeat_with_endings(0, 7, 8) + repeat_with_endings(9, 16, 17),
            book_system_starts=[6, 11, 15],
            slurs=[],
            bow_down=[(0, 0)],
        ),
        dict(
            id="nft-039",
            number=39,
            title="Totur frå Holt",
            source_pages=[362],
            key_fifths=2,
            key_changes=[{"measure": 6, "fifths": 1}],
            meter=[2, 4],
            meter_changes=[
                {"measure": 5, "meter": [3, 4]},
                {"measure": 6, "meter": [2, 4]},
            ],
            tempo=78,
            beat_unit=1,
            tempo_note="Boka oppgjev firedel ≈ 72–84; 78 er valt til prøvelytting. Andre avslutning på takt 4 er uttrykkeleg 3/4.",
            measures=bars(
                "D4:.5 D4:.25 F#4:.25 A4:.5 A4:.5",
                "B4:.5 A4:.25 G4:.25 F#4:.5 D4:.5",
                "E4:.5 E4:.25 G4:.25 F#4:.5 D4:.5",
                "E4:.5 C#4:.5 D4:.5 R:.5",
                "E4:.5 C#4:.5 D4:1 D4:1",
                "G4:.5 B4:.5 G4:.5 B4:.5",
                "G4:.5 B4:.5 D5:.25 C5:.25 B4:.25 A4:.25",
                "F#4:.5 A4:.5 F#4:.5 A4:.5",
                "F#4:.5 A4:.5 D5:.25 C5:.25 B4:.25 A4:.25",
                "G4:.5 B4:.5 G4:.5 B4:.5",
                "G4:.5 B4:.5 D5:.25 C5:.25 B4:.25 A4:.25",
                "F#4:.5 A4:.5 D5:.25 C5:.25 B4:.25 A4:.25",
                "G4:.5 G4:.5 G4:.5 R:.5",
            ),
            repeats=[],
            barlines=repeat_with_endings(0, 3, 4),
            book_system_starts=[6, 11],
            slurs=[{"from": [m, 1], "to": [m, 2]} for m in [0, 1, 2]],
            bow_down=[(0, 0)],
            bow_up=[(4, 3)],
        ),
        dict(
            id="nft-080",
            number=80,
            title="Bøhmerdans",
            source_pages=[385],
            key_fifths=0,
            meter=[2, 4],
            tempo=96,
            beat_unit=1,
            tempo_note="Boka oppgjev firedel ≈ 96 (Klara Semb).",
            measures=bars(
                "C5:.25 D5:.25 E5:.25 F5:.25 G5:.25 A5:.25 G5:.25 F#5:.25",
                "G5:.5 C6:.5 G5:.5 E5:.5",
                "C5:.25 D5:.25 E5:.25 F5:.25 G5:.25 A5:.25 G5:.25 F#5:.25",
                "G5:.5 C6:.5 G5:1",
                "F5:.5 F5:.25 E5:.25 D5:.5 D5:.25 C5:.25",
                "B4:.5 B4:.25 A4:.25 G4:.5 G4:.5",
                "F5:.5 F5:.25 E5:.25 D5:.5 D5:.25 C5:.25",
                "B4:.25 C5:.25 D5:.25 B4:.25 C5:1",
                "D5:1 G5:1",
                "E5:.25 F5:.25 E5:.25 D5:.25 C5:.5 C5:.5",
                "D5:.5 D5:.5 G5:1",
                "E5:.25 F5:.25 E5:.25 D5:.25 C5:1",
            ),
            repeats=[(1, 4, 2), (5, 8, 2), (9, 12, 2)],
            book_system_starts=[5, 9],
            slurs=[
                {"from": [m, a], "to": [m, b]}
                for m, a, b in [
                    (4, 1, 2),
                    (4, 4, 5),
                    (5, 1, 2),
                    (6, 1, 2),
                    (6, 4, 5),
                    (7, 0, 1),
                    (9, 0, 1),
                    (11, 0, 1),
                ]
            ],
            bow_down=[(0, 0), (4, 0)],
        ),
    ]
)

_nes_asker_106 = dict(
    number=106,
    source_pages=[413],
    key_fifths=0,
    key_changes=[{"measure": 9, "fifths": 1}, {"measure": 17, "fifths": 0}],
    meter=[3, 4],
    beat_unit=1,
    measures=bars(
        "C6:2 G5:1",
        "E5:1 E5:1 G5:.5 E5:.5",
        "C5:1 C5:1 E5:.5 C5:.5",
        "G4:1 G4:1 G4:1",
        "C5:.5 E5:.5 G5:.5 E5:.5 A5:.5 G5:.5",
        "F5:1 F5:1 D5:.5 C5:.5",
        "B4:1 B4:1 B4:1",
        "C5:2 R:1",
        "D5:.5 G5:.5 B5:.5 G5:.5 B5:.5 G5:.5",
        "D5:1 D5:1 D5:1",
        "E5:1 E5:.5 G5:.5 F#5:.5 A5:.5",
        "G5:.5 F#5:.5 G5:.5 A5:.5 G5:1",
        "D5:.5 G5:.5 B5:.5 G5:.5 B5:.5 G5:.5",
        "D5:1 D5:1 D5:1",
        "E5:1 E5:.5 G5:.5 F#5:.5 A5:.5",
        "G5:2 R:1",
        "G4:2 F4:.5 E4:.5",
        "A4:1 A4:1 A4:1",
        "F4:2 E4:.5 D4:.5",
        "G4:1 G4:1 G4:1",
        "C5:.5 G4:.5 E4:.5 G4:.5 C5:.5 G4:.5",
        "C5:1 E5:1 G5:1",
        "E5:1 E5:1 E5:1",
        "C5:2 R:1",
    ),
    repeats=[(1, 8, 2), (9, 16, 2), (17, 24, 2)],
    book_system_starts=[8, 13, 19],
    slurs=[
        {"from": [m, a], "to": [m, b]}
        for m, a, b in [
            (3, 1, 2),
            (4, 0, 1),
            (4, 2, 3),
            (6, 1, 2),
            (8, 0, 2),
            (9, 1, 2),
            (10, 1, 2),
            (11, 0, 3),
            (12, 0, 2),
            (13, 1, 2),
            (14, 1, 2),
            (16, 1, 2),
            (17, 1, 2),
            (18, 1, 2),
            (19, 1, 2),
            (20, 0, 1),
            (20, 2, 3),
            (21, 1, 2),
            (22, 1, 2),
        ]
    ],
    articulations=[
        (m, n, "tenuto") for m in [3, 6, 9, 13, 17, 19, 21, 22] for n in [1, 2]
    ],
    bow_down=[(0, 0), (8, 0), (16, 0)],
)
_nes_106 = deepcopy(_nes_asker_106)
_nes_106.update(
    id="nft-106-firetur-nes",
    title="Firetur frå Nes – alternativ slått 106",
    dance_pages=[277],
    tempo=168,
    tempo_note="Alternativ Englis nr. 30 frå Ringerike. Boka oppgjev firedel ≈ 160–176 for Firetur frå Nes; prøvelytting brukar 168.",
)
_asker_106 = deepcopy(_nes_asker_106)
_asker_106.update(
    id="nft-106-attetur-asker",
    title="Åttetur frå Asker – alternativ slått 106",
    dance_pages=[279],
    tempo=148,
    tempo_note="Alternativ Englis nr. 30 frå Ringerike. Boka oppgjev firedel ≈ 144–152 for Åttetur frå Asker; prøvelytting brukar 148.",
)
tracks.extend([_nes_106, _asker_106])

tracks.append(
    dict(
        id="nft-126",
        number=126,
        title="Pariserpolka med turar",
        source_pages=[424],
        key_fifths=3,
        meter=[2, 4],
        tempo=84,
        beat_unit=1,
        tempo_note="Boka oppgjev firedel ≈ 84 (Klara Semb). I dobbeltgrepa i takt 23–24 spelar prøvelyttinga den øvste meloditonen.",
        measures=bars(
            "C#5:.5 D5:.25 C#5:.25 B4:.5 A4:.5",
            "G#4:1 E4:1",
            "G#5:.5 A5:.25 G#5:.25 F#5:.5 E5:.5",
            "A5:.5 G#5:.5 F#5:.5 E5:.5",
            "C#5:.5 D5:.25 C#5:.25 B4:.5 A4:.5",
            "G#4:1 E4:1",
            "G#5:.5 A5:.25 G#5:.25 F#5:.5 E5:.5",
            "A5:1 R:1",
            "E5:.5 F#5:.25 E5:.25 D#5:.5 E5:.5",
            "F#5:.5 E5:.5 D5:.5 C#5:.5",
            "E5:.5 F#5:.25 E5:.25 D#5:.5 E5:.5",
            "F#5:.5 E5:.5 B4:1",
            "D5:.5 E5:.25 D5:.25 C#5:.5 D5:.5",
            "A5:.5 G#5:.5 F#5:.5 E5:.5",
            "G#5:.5 F#5:.5 E5:.5 D5:.5",
            "F#5:.5 E5:.5 C#5:1",
            "E5:.5 F#5:.25 E5:.25 D#5:.5 E5:.5",
            "F#5:.5 E5:.5 D5:.5 C#5:.5",
            "E5:.5 F#5:.25 E5:.25 D#5:.5 E5:.5",
            "F#5:.5 E5:.5 B4:1",
            "D5:.5 E5:.25 D5:.25 C#5:.5 D5:.5",
            "A5:.5 G#5:.5 F#5:.5 E5:.5",
            "F#5:.25 F#5:.25 F#5:.5 G#5:.5 G#5:.5",
            "A5:1 R:1",
        ),
        repeats=[(1, 8, 2), (9, 24, 2)],
        book_system_starts=[7, 13, 19],
        slurs=[
            {"from": [m, 1], "to": [m, 2]} for m in [0, 2, 4, 6, 8, 10, 12, 16, 18, 20]
        ]
        + [{"from": [22, 3], "to": [22, 4]}],
        bow_down=[(0, 0), (8, 0), (12, 0), (16, 0), (20, 0)],
        articulations=[(22, 3, "tenuto"), (22, 4, "tenuto")],
    )
)

tracks.append(
    dict(
        id="nft-010",
        number=10,
        title="Sekskorsedansen frå Melvær",
        source_pages=[344],
        key_fifths=2,
        meter=[2, 4],
        tempo=76,
        beat_unit=1,
        tempo_note="Firedel ≈ 76, tempoet i kjeldeopptaket. Rolig reinlenderrytme, som oppgjeve i boka.",
        measures=bars(
            "A4:.375 G4:.125 F#4:.375 G4:.125 A4:.375 G4:.125 F#4:.375 G4:.125",
            "A4:.5 D5:.5 D5:1",
            "A4:.375 G4:.125 F#4:.375 G4:.125 A4:.375 G4:.125 F#4:.375 G4:.125",
            "A4:.5 E4:.5 E4:1",
            "A4:.375 G4:.125 F#4:.375 G4:.125 A4:.375 G4:.125 F#4:.375 G4:.125",
            "A4:.5 D5:.5 D5:.75 E5:.25",
            "F#5:.5 F#5:.375 D5:.125 E5:.5 E5:.375 C#5:.125",
            "D5:.5 D5:.5 D5:1",
            "F#5:.375 D5:.125 F#5:.375 D5:.125 F#5:.5 A5:.5",
            "E5:.375 C#5:.125 E5:.375 C#5:.125 E5:.5 G5:.5",
            "F#5:.375 D5:.125 F#5:.375 D5:.125 F#5:.5 A5:.5",
            "E5:.375 D5:.125 C#5:.375 B4:.125 A4:1",
            "F#5:.375 D5:.125 F#5:.375 D5:.125 F#5:.5 A5:.5",
            "E5:.375 C#5:.125 E5:.375 C#5:.125 E5:.5 G5:.5",
            "F#5:.5 F#5:.375 D5:.125 E5:.5 E5:.375 C#5:.125",
            "D5:.5 D5:.5 D5:1",
        ),
        repeats=[(1, 8, 2), (9, 16, 2)],
        book_system_starts=[6, 12],
        articulations=[(m, n, "staccato") for m in [6, 14] for n in [1, 2, 4, 5]],
        slurs=[
            {"from": [m, a], "to": [m, b]}
            for m, a, b in [(6, 1, 2), (6, 4, 5), (14, 1, 2), (14, 4, 5)]
        ],
        bow_down=[(0, 0), (2, 0), (4, 0), (8, 0), (12, 0)],
    )
)

tracks.append(
    dict(
        id="nft-004",
        number=4,
        title="Tridans frå Meråker – springar etter J. J. Brekken",
        source_pages=[340],
        key_fifths=2,
        meter=[3, 4],
        tempo=156,
        beat_unit=1,
        tempo_note="Boka oppgjev firedel ≈ 152–160. Øvste meloditone er brukt i dobbeltgrepa.",
        measures=[
            bar("G5:.75 F#5:.25 E5:.75 G5:.25")
            + [(p, _t) for p in ["F#5", "D5", "F#5"]],
            [(p, _t) for p in ["E5", "C#5", "E5", "D5", "B4", "D5"]]
            + bar("C#5:.75 E5:.25"),
            bar("G5:.75 F#5:.25 E5:.75 G5:.25")
            + [(p, _t) for p in ["F#5", "E5", "F#5"]],
            bar("G5:1 G5:1 R:1"),
            bar("G5:.75 F#5:.25 E5:.75 G5:.25")
            + [(p, _t) for p in ["F#5", "D5", "F#5"]],
            [(p, _t) for p in ["E5", "C#5", "E5", "D5", "B4", "D5"]]
            + bar("C#5:.75 E5:.25"),
            bar("G5:.75 F#5:.25 E5:.75 G5:.25")
            + [(p, _t) for p in ["F#5", "E5", "F#5"]],
            bar("G5:1 G5:1 R:1"),
            bar("F#5:.75 E5:.25 D5:.75 F#5:.25 E5:.75 D5:.25"),
            bar("C#5:.75 D5:.25")
            + [(p, _t) for p in ["E5", "G5", "F#5"]]
            + bar("D5:1"),
            [
                (p, _t)
                for p in ["G5", "E5", "G5", "F#5", "D5", "F#5", "E5", "C#5", "E5"]
            ],
            bar("D5:1 A4:2"),
            bar("F#5:.75 E5:.25 D5:.75 F#5:.25 E5:.75 D5:.25"),
            bar("C#5:.75 D5:.25")
            + [(p, _t) for p in ["E5", "G5", "F#5"]]
            + bar("D5:1"),
            [
                (p, _t)
                for p in ["G5", "E5", "G5", "F#5", "D5", "F#5", "E5", "C#5", "E5"]
            ],
            bar("D5:1 D5:1 R:1"),
        ],
        repeats=[(1, 8, 2), (9, 16, 2)],
        book_system_starts=[5, 9, 13],
        grace_notes=[
            {"before": [m, 0], "pitch": p, "type": "16th"}
            for m, p in [(0, "G5"), (0, "A5"), (4, "G5"), (4, "A5")]
        ]
        + [
            {"before": [m, 0], "pitch": "G5", "type": "eighth"} for m in [8, 10, 12, 14]
        ],
        slurs=[],
        bow_down=[],
    )
)

tracks.append(
    dict(
        id="nft-037",
        number=37,
        title="Firetur frå Landvik",
        source_pages=[360],
        key_fifths=2,
        meter=[2, 4],
        meter_changes=[{"measure": 21, "meter": [3, 4]}],
        tempo=80,
        beat_unit=1,
        tempo_changes=[{"measure": 23, "tempo": 154}],
        tempo_note="Boka oppgjev firedel ≈ 72–88 i todelen og 148–160 i valsen. Prøvelytting brukar 80 og 154; dei to helsingstaktene er i 3/4.",
        measures=bars(
            "A4:.25 A4:.25",
            "A4:.5 G4:.5 F#4:.5 E4:.5",
            "D4:.5 F#4:.5 A4:.5 A4:.5",
            "D5:.5 D5:.375 F#5:.125 A5:.5 F#5:.5",
            "G5:.375 F#5:.125 E5:.5 F#5:.375 E5:.125 D5:.5",
            "A4:.5 G4:.5 F#4:.5 E4:.5",
            "D4:.5 F#4:.5 A4:.5 A4:.5",
            "D5:.5 D5:.375 F#5:.125 A5:.5 F#5:.5",
            "G5:.375 F#5:.125 E5:.375 C#5:.125 D5:.5 A4:.5",
            "D5:.5 D5:.375 F#5:.125 A5:.5 F#5:.5",
            "G5:.375 F#5:.125 E5:.375 E5:.125 F#5:.375 D5:.125 A4:.375 A4:.125",
            "D5:.5 D5:.375 F#5:.125 A5:.5 F#5:.5",
            "G5:.375 F#5:.125 E5:.375 C#5:.125 D5:.5 A4:.5",
            "D5:.5 D5:.375 E5:.125 F#5:.5 F#5:.5",
            "F#5:.5 F#5:.375 G5:.125 A5:1",
            "G5:.5 G5:.5 F#5:.5 F#5:.5",
            "E5:.5 E5:.375 D5:.125 C#5:.375 B4:.125 A4:.5",
            "D5:.5 D5:.375 E5:.125 F#5:.5 F#5:.5",
            "F#5:.5 F#5:.375 G5:.125 A5:1",
            "B5:.5 B5:.5 A5:.5 A5:.5",
            "A5:1.5 G5:.5 F#5:.5 E5:.5",
            "D5:3",
            "D5:1 A4:1 A5:1",
            "D5:.75 A5:.25 G5:.75 F#5:.25 E5:.75 D5:.25",
            "B5:1 G5:.75 B5:.25 A5:.75 G5:.25",
            "E5:1 C#5:1 C#5:1",
            "A5:1 G5:.75 F#5:.25 E5:.75 D5:.25",
            "F#5:1 E5:.75 D5:.25 C#5:.75 B4:.25",
            "C#5:.75 D5:.25 E5:.75 D5:.25 C#5:.75 B4:.25",
            "A4:1 G4:.75 F#4:.25 E4:1",
            "B4:1 G4:.75 B4:.25 B4:1",
            "A4:1 A4:2",
            "A5:1 G5:.75 F#5:.25 E5:.75 F#5:.25",
            "D5:1 R:1 R:.5",
        ),
        repeats=[(10, 13, 2)],
        book_system_starts=[7, 12, 17, 23, 29],
        slurs=[],
        bow_down=[(0, 0), (22, 0)],
    )
)

tracks.append(
    dict(
        id="nft-066",
        number=66,
        title="Hopser med vals",
        source_pages=[376],
        key_fifths=3,
        key_changes=[{"measure": 7, "fifths": 2}],
        meter=[2, 4],
        meter_changes=[{"measure": 12, "meter": [3, 4]}],
        partial_measures={11: 1.5, 12: 1},
        tempo=102,
        beat_unit=1,
        tempo_changes=[{"measure": 12, "tempo": 171}],
        tempo_note="Firedel ≈ 96–108 i hopseren og 162–180 i valsen. Prøvelytting brukar 102 og 171.",
        measures=bars(
            "E4:.5",
            "G#4:.25 A4:.25 C#5:.25 A4:.25 E4:.25 G#4:.25 A4:.25 C#5:.25",
            "E5:1 C#5:.25 E5:.25 F#5:.25 D5:.25",
            "C#5:.5 C#5:.25 E5:.25 A5:.25 G#5:.25 F#5:.25 E5:.25",
            "E5:.25 D5:.25 C#5:.25 D5:.25 B4:.5 E4:.5",
            "E5:.25 D5:.25 B4:.25 C#5:.25 A4:.5 A4:.5",
            "F#5:1 E5:.25 D5:.25 C#5:.25 B4:.25",
            "A4:1 F#4:.25 A4:.25 D5:.25 F#5:.25",
            "E5:.25 A4:.25 C#5:.25 E5:.25 G5:.25 F#5:.25 E5:.25 D5:.25",
            "C#5:.5 C#5:.5 D5:.5 A4:.5",
            "C#5:.5 C#5:.5 D5:.5",
            "A4:1",
            "D5:1 D5:.5 A4:.5 D5:.5 F#5:.5",
            "A5:1 A5:.5 F#5:.5 G5:.5 E5:.5",
            "C#5:1 C#5:.5 E5:.5 E5:.5 C#5:.5",
            "A4:2 A4:1",
            "D5:1 D5:.5 A4:.5 D5:.5 F#5:.5",
            "A5:1 A5:.5 F#5:.5 G5:.5 E5:.5",
            "C#5:1 C#5:.5 E5:.5 E5:.5 C#5:.5",
            "D5:2 A4:1",
            "D5:2",
        ),
        repeats=[],
        barlines=repeat_with_endings(1, 4, 5)
        + repeat_with_endings(6, 9, 10)
        + repeat_with_endings(12, 19, 20),
        book_system_starts=[6, 11, 17],
        slurs=[],
        bow_down=[],
        bow_up=[(0, 0)],
    )
)

tracks.append(
    dict(
        id="nft-081",
        number=81,
        title="Mølledansen",
        source_pages=[386],
        key_fifths=2,
        meter=[2, 4],
        tempo=102,
        beat_unit=1,
        tempo_note="Boka oppgjev firedel ≈ 96–108; prøvelytting brukar 102.",
        measures=bars(
            "D5:.5 A4:.5 A4:1",
            "F#5:.5 D5:.5 D5:1",
            "E5:.5 G5:.5 E5:.5 C#5:.5",
            "D5:.5 A4:.5 F#4:.5 A4:.5",
            "D5:.5 A4:.5 A4:1",
            "F#5:.5 D5:.5 D5:1",
            "E5:.5 G5:.5 E5:.5 C#5:.5",
            "D5:1 D5:1",
            "A5:.5 F#5:.5 F#5:1",
            "G5:.5 E5:.5 E5:1",
            "A5:.5 F#5:.5 F#5:1",
            "G5:.5 E5:.5 E5:1",
            "D5:.5 A4:.5 A4:1",
            "F#5:.5 D5:.5 D5:1",
            "E5:.5 G5:.5 E5:.5 C#5:.5",
            "D5:1 D5:1",
            "D5:.5 F#5:.5 A5:.5 F#5:.5",
            "B5:.5 G5:.5 A5:.5 F#5:.5",
            "C#5:.5 D5:.5 F#5:.25 E5:.25 D5:.25 C#5:.25",
            "D5:.5 D5:.5 D5:1",
            "D5:.5 F#5:.5 A5:.5 F#5:.5",
            "B5:.5 G5:.5 A5:.5 F#5:.5",
            "C#5:.5 D5:.5 F#5:.25 E5:.25 D5:.25 C#5:.25",
            "D5:1 D5:1",
            "G5:.5 E5:.5 E5:.5 C#5:.5",
            "D5:.5 F#5:.5 F#5:.5 A5:.5",
            "G5:.5 E5:.5 E5:.5 C#5:.5",
            "D5:.5 F#5:.5 F#5:.5 A5:.5",
            "D5:.5 F#5:.5 A5:.5 F#5:.5",
            "B5:.5 G5:.5 A5:.5 F#5:.5",
            "C#5:.5 D5:.5 F#5:.25 E5:.25 D5:.25 C#5:.25",
            "D5:1 D5:1",
        ),
        repeats=[(1, 8, 2), (9, 16, 2), (17, 24, 2)],
        book_system_starts=[7, 13, 19, 24, 29],
        slurs=[
            {"from": [m, a], "to": [m, b]}
            for m in [24, 25, 26, 27]
            for a, b in [(0, 1), (2, 3)]
        ],
        bow_down=[(0, 0), (20, 0)],
    )
)

tracks.append(
    dict(
        id="nft-078",
        number=78,
        title="Figaro – Niels Christian Brøgger",
        source_pages=[384],
        key_fifths=0,
        meter=[3, 4],
        tempo=150,
        beat_unit=1,
        tempo_note="Boka oppgjev firedel ≈ 140–160. Prøvelytting brukar 150 og øvste meloditone i dobbeltgrepa.",
        measures=bars(
            "G5:1 A5:.25 G5:.25 F#5:.25 G5:.25 A5:.75 F5:.25",
            "E5:1 F5:.25 E5:.25 D#5:.25 E5:.25 F5:.75 D5:.25",
            "C5:1.5 E5:.5 D5:.5 C5:.5",
            "D5:.25 C5:.25 B4:.25 C5:.25 D5:.25 C5:.25 B4:.25 A4:.25 G4:1",
            "G5:1 A5:.25 G5:.25 F#5:.25 G5:.25 A5:.75 F5:.25",
            "E5:1 F5:.25 E5:.25 D#5:.25 E5:.25 F5:.75 D5:.25",
            "C5:1.5 E5:.5 D5:.5 C5:.5",
            "B4:2 C5:1",
            "D4:.5 F4:.5 B4:.5 D5:.5 F5:.5 F4:.5",
            "E4:.5 G4:.5 C5:.5 E5:.5 G5:1",
            "D4:.5 F4:.5 B4:.5 D5:.5 F5:.5 F4:.5",
            "E4:.5 G4:.5 C5:.5 E5:.5 G5:1",
            "G5:1 A5:.25 G5:.25 F#5:.25 G5:.25 A5:.75 F5:.25",
            "E5:1 F5:.25 E5:.25 D#5:.25 E5:.25 F5:.75 D5:.25",
            "C5:1.5 E5:.5 D5:.5 C5:.5",
            "B4:2 C5:1",
            "G4:1 E5:1 D5:1",
            "C5:1 B4:1 C5:1",
            "A4:2 C5:1",
            "C5:1 B4:1 A4:1",
            "G4:1 C5:1 E5:1",
            "D5:1 F5:1 B4:1",
            "D5:3",
            "C5:2 G4:1",
            "C5:2 G5:1",
            "G5:.5 F#5:.5 F5:.5 D5:.5 B4:.5 G4:.5",
            "F4:.5 D4:.5 B3:.5 D4:.5 G4:.5 F4:.5",
            "E4:.5 G4:.5 C5:.5 E5:.5 A5:.5 G5:.5",
            "G5:2 E5:.5 G5:.5",
            "G5:.5 F#5:.5 F5:.5 D5:.5 B4:.5 G4:.5",
            "F4:.5 D4:.5 B3:.5 D4:.5 G4:.5 F4:.5",
            "E4:.5 G4:.5 C5:.5 E5:.5 A5:.5 G5:.5",
            "G5:2 G5:.5 F5:.5",
            "G5:1 A5:.25 G5:.25 F#5:.25 G5:.25 A5:.5 G5:.5",
            "C6:1.5 C6:.5 B5:.5 A5:.5",
            "G5:.5 E5:.5 C5:.5 E5:.5 D5:.5 C5:.5",
            "B4:2 C5:1",
        ),
        repeats=[],
        barlines=[
            (0, "left", dict(repeat="forward")),
            (7, "right", dict(repeat="backward")),
            (8, "left", dict(repeat="forward")),
            (15, "right", dict(repeat="backward")),
        ]
        + repeat_with_endings(16, 23, 24)
        + [
            (25, "left", dict(repeat="forward")),
            (36, "right", dict(repeat="backward")),
        ],
        grace_notes=[
            {"before": [m, 0], "pitch": p, "type": "eighth"}
            for m, p in [
                (0, "E5"),
                (1, "C5"),
                (4, "E5"),
                (5, "C5"),
                (12, "E5"),
                (13, "C5"),
                (33, "E5"),
            ]
        ]
        + [
            {"before": [m, 1], "pitch": p, "type": "16th"}
            for m in [7, 15, 36]
            for p in ["G4", "A4"]
        ],
        book_system_starts=[5, 10, 15, 22, 28, 33],
        slurs=[],
        bow_down=[(0, 0)],
    )
)

tracks.append(
    dict(
        id="nft-085",
        number=85,
        title="Polonese – Trond Knudsen nr. 299",
        source_pages=[397],
        key_fifths=0,
        meter=[3, 4],
        tempo=84,
        beat_unit=1,
        tempo_note="Boka oppgjev firedel ≈ 84.",
        measures=bars(
            "C5:.5 G4:.25 G4:.25 C5:.5 G4:.25 G4:.25 C5:.25 G4:.25 C5:.25 E5:.25",
            "D5:.5 R:.5 G5:.5 G4:.5 A4:.25 B4:.25 C5:.25 D5:.25",
            "E5:1.5 F5:.25 E5:.25 D5:.25 C5:.25 B4:.25 A4:.25",
            "G4:1.5 E4:.5 G4:.5 C5:.5",
            "B4:1.5 G4:.5 B4:.5 F5:.5",
            "E5:1 E5:.75 G4:.25 A4:.25 B4:.25 C5:.25 D5:.25",
            "E5:1.5 F5:.25 E5:.25 D5:.25 C5:.25 B4:.25 A4:.25",
            "G4:1.5 E4:.5 G4:.5 C5:.5",
            "B4:.5 E5:.25 D5:.25 B4:.5 E5:.25 D5:.25 C5:.5 A4:.25 B4:.25",
            "A4:1 G4:.5 G4:.5 A4:.25 B4:.25 C5:.25 D5:.25",
            "A4:1 G4:.5 G4:.25 G4:.25 G4:.5 G4:.5",
            "G4:1.5 A4:.5 B4:.5 G4:.5",
            "C5:.75 B4:.25 C5:.75 D5:.25 E5:1",
            "G5:.5 R:.5 D5:1 F5:.5 A5:.5",
            "G5:.5 R:.5 E5:.5 C5:.5 B4:.5 A4:.5",
            "G4:1.5 A4:.5 B4:.5 G4:.5",
            "C5:.75 B4:.25 C5:.75 D5:.25 E5:1",
            "G5:1.5 F5:.5 D5:.75 E5:.25",
            "D5:1 C5:.5 G4:.25 G4:.25 G4:.5 G4:.5",
            "C5:.5 B4:.25 D5:.25 C5:.5 B4:.25 D5:.25 C5:.5 R:.5",
        ),
        repeats=[],
        barlines=repeat_with_endings(2, 9, 10) + repeat_with_endings(11, 18, 19),
        book_system_starts=[6, 11, 16],
        slurs=[],
        bow_down=[(0, 0)],
    )
)

tracks.append(
    dict(
        id="nft-092",
        number=92,
        title="Åttapardansen – Dei Hytlan",
        source_pages=[404],
        key_fifths=2,
        meter=[2, 4],
        tempo=83,
        beat_unit=1,
        tempo_note="Boka oppgjev firedel ≈ 78–88. Reinlenderslått etter Ivar Fuglestad, brukt i boka som døme på lokal slåttetradisjon. Den valfrie parentesnoten i fyrste takt er med.",
        measures=bars(
            "A3:.5",
            "D4:.5 D4:.25 E4:.25 D4:.375 C#4:.125 A3:.375 D4:.125",
            "F#4:.5 F#4:.25 G4:.25 F#4:.375 E4:.125 D4:.375 F#4:.125",
            "A4:.5 A4:.25 B4:.25 A4:.5 F#4:.5",
            "G4:.375 F#4:.125 G4:.375 A4:.125 F#4:.75 E4:.25",
            "G4:.375 F#4:.125 G4:.375 A4:.125 F#4:.75 F#4:.25",
            "G4:.5 G4:.5 B4:.375 G4:.125 E4:.375 F#4:.125",
            "G4:.5 F#4:.25 G4:.25 A4:.375 F#4:.125 D4:.375 F#4:.125",
            "F#4:.5 E4:.25 F#4:.25 G4:.375 E4:.125 C#4:.375 E4:.125",
            "D4:.5 D4:.25 F#4:.25 A4:.75 F#4:.25",
            "D4:.5 D4:.5 D4:.5",
        ),
        repeats=[],
        barlines=repeat_with_endings(1, 4, 5) + repeat_with_endings(6, 9, 10),
        grace_notes=[
            {"before": [m, 0], "pitch": p, "type": "eighth"}
            for m, p in [(3, "G4"), (6, "F#4"), (7, "F#4")]
        ]
        + [{"before": [8, 1], "pitch": "D4", "type": "eighth"}],
        book_system_starts=[6, 10],
        slurs=[],
        bow_down=[],
        bow_up=[(0, 0)],
    )
)

tracks.append(
    dict(
        id="nft-096",
        number=96,
        title="Stjernetur – vals etter Syver Stene",
        source_pages=[407],
        key_fifths=2,
        key_changes=[{"measure": 11, "fifths": 3}, {"measure": 20, "fifths": 2}],
        meter=[3, 4],
        tempo=171,
        beat_unit=1,
        tempo_note="Boka oppgjev firedel ≈ 162–180. Vals nr. 68 etter Syver Stene er teken med som døme på lokal musikktradisjon.",
        measures=bars(
            "A4:.5 G4:.5",
            "F#4:.5 A4:.5 F#5:1 F#5:.5 E5:.5",
            "D5:.5 F#4:.5 A4:1 A4:.5 B4:.5",
            "C#5:.5 E4:.5 A4:.5 C#5:.5 B4:.5 C#5:.5",
            "D5:.5 F#4:.5 A4:1 A4:.5 G4:.5",
            "F#4:.5 A4:.5 F#5:1 F#5:.5 E5:.5",
            "D5:.5 F#4:.5 A4:1 A4:.5 B4:.5",
            "C#5:.5 E4:.5 A4:.5 C#5:.5 B4:.5 C#5:.5",
            "D5:2 A4:.5 G4:.5",
            "D5:2 F#5:1",
            "F#5:.5 E5:.5 D5:.5 F#4:.5 A4:.5 C#5:.5",
            "A4:.5 C#5:.5 E5:2",
            "E5:.5 D5:.5 B4:.5 E4:.5 G#4:.5 B4:.5",
        )
        + [[(p, _t) for p in ["A4", "C#5", "E5"]] + bar("A5:2")]
        + bars(
            "F#5:.5 E5:.5 D5:.5 F#4:.5 A4:.5 C#5:.5",
            "A4:.5 C#5:.5 E5:2",
            "E5:.5 D5:.5 B4:.5 E4:.5 G#4:.5 B4:.5",
            "A4:2 F#5:1",
            "A4:2 A5:1",
            "B5:.5 A5:.5 G5:.5 A4:.5 G5:1",
            "A5:.5 G5:.5 F#5:.5 A4:.5 F#5:1",
            "F#5:.5 E5:.5 C#5:.5 A4:.5 C#5:.5 E5:.5",
            "G5:.5 F#5:.5 D5:.5 A4:.5 D5:.5 F#5:.5",
            "B5:.5 A5:.5 G5:.5 A4:.5 G5:1",
            "A5:.5 G5:.5 F#5:.5 A4:.5 F#5:1",
            "F#5:.5 E5:.5 C#5:.5 A4:.5 C#5:.5 E5:.5",
            "D5:2 A5:1",
            "D5:2",
        ),
        repeats=[],
        barlines=repeat_with_endings(1, 8, 9)
        + repeat_with_endings(10, 17, 18)
        + repeat_with_endings(19, 26, 27),
        book_system_starts=[7, 13, 18, 23],
        slurs=[],
        bow_down=[],
        bow_up=[(0, 0)],
    )
)

tracks.append(
    dict(
        id="nft-118",
        number=118,
        title="Varsovienne",
        source_pages=[418, 419],
        key_fifths=0,
        meter=[3, 4],
        tempo=141,
        beat_unit=1,
        tempo_note="Boka oppgjev firedel = 138–144 (Klara Semb). Prøvelytting brukar 141.",
        measures=bars(
            "A4:.75 B4:.25 C5:1 D5:1",
            "E5:3",
            "E5:.75 D5:.25 B4:1 C5:1",
            "A4:3",
            "A4:.75 B4:.25 C5:1 D5:1",
            "E5:3",
            "E5:.75 D5:.25 B4:1 D5:1",
            "A4:3",
            "G4:.75 C5:.25 E5:.5 E5:.5 E5:.5 E5:.5",
            "G4:.75 C5:.25 E5:.5 E5:.5 E5:.5 E5:.5",
            "G5:.75 E5:.25 C5:1 E5:1",
            "D5:3",
            "G4:.75 B4:.25 D5:.5 D5:.5 D5:.5 D5:.5",
            "G4:.75 B4:.25 D5:.5 D5:.5 D5:.5 D5:.5",
            "F5:.75 D5:.25 B4:1 D5:1",
            "C5:1 E4:1 F4:1",
            "G4:2 G4:1",
            "E5:.75 D5:.25 C5:1 B4:1",
            "A4:2 A4:1",
            "F5:.75 E5:.25 D5:1 C5:1",
            "B4:2 A5:1",
            "G5:1.5 E5:.5 F5:.5 D5:.5",
            "C5:.75 B4:.25 C5:.75 E5:.25 D5:.75 B4:.25",
            "C5:2 R:1",
        ),
        repeats=[],
        book_system_starts=[9, 16],
        slurs=[],
        bow_down=[(0, 0), (8, 0), (12, 0)],
    )
)

tracks.append(
    dict(
        id="nft-125",
        number=125,
        title="Gamal reinlender / Sunnmørsreinlender – frå Vingelen",
        source_pages=[424],
        key_fifths=-1,
        meter=[2, 4],
        tempo=82,
        beat_unit=1,
        tempo_note="Boka oppgjev firedel ≈ 76–88 (Klara Semb). Prøvelytting brukar 82.",
        measures=bars(
            "G4:.375 A4:.125 G4:.375 F4:.125 G4:.5 G4:.5",
            "E5:.375 F5:.125 E5:.375 C#5:.125 D5:.5 D5:.5",
            "G4:.375 A4:.125 G4:.375 F4:.125 E4:.5 E4:.5",
            "E4:.5 D4:.25 E4:.25 F4:.5 D4:.5",
            "G4:.375 A4:.125 G4:.375 F4:.125 G4:.5 G4:.5",
            "E5:.375 F5:.125 E5:.375 C#5:.125 D5:.5 D5:.5",
            "G4:.375 A4:.125 G4:.375 F4:.125 G4:.5 G4:.5",
            "A3:.25 C#4:.25 D4:.5 D4:1",
            "A5:.375 Bb5:.125 A5:.375 G5:.125 E5:.5 E5:.5",
            "G5:.375 A5:.125 G5:.375 F5:.125 D5:.5 D5:.5",
            "G5:.375 A5:.125 G5:.375 E5:.125 F5:.5 F5:.375 D5:.125",
            "E5:1 C#5:.25 E5:.25 A5:.5",
            "A5:.375 Bb5:.125 A5:.375 G5:.125 E5:.5 E5:.5",
            "G5:.375 A5:.125 G5:.375 F5:.125 D5:.5 D5:.5",
            "G5:.375 A5:.125 G5:.375 E5:.125 F5:.5 F5:.375 D5:.125",
            "E5:1 E5:.25 C#5:.25 D5:.5",
        ),
        repeats=[(1, 8, 2), (9, 16, 2)],
        book_system_starts=[6, 11],
        grace_notes=[
            {"before": [m, n], "pitch": p, "type": t}
            for m, n, p, t in [
                (0, 4, "F4", "eighth"),
                (1, 4, "D5", "16th"),
                (1, 4, "C#5", "16th"),
                (3, 0, "E4", "16th"),
                (3, 0, "F4", "16th"),
                (4, 4, "F4", "eighth"),
                (5, 4, "D5", "16th"),
                (5, 4, "C#5", "16th"),
                (6, 4, "F4", "eighth"),
                (8, 4, "G5", "eighth"),
                (9, 4, "F5", "eighth"),
                (10, 4, "E5", "eighth"),
                (11, 0, "F5", "eighth"),
                (12, 4, "G5", "eighth"),
                (13, 4, "F5", "eighth"),
                (14, 4, "E5", "eighth"),
                (15, 0, "F5", "eighth"),
            ]
        ],
        slurs=[],
        bow_down=[(0, 0), (8, 0)],
    )
)

# Takt 1, 3, 5 og 7 ligg eitt diatonisk steg over den liknande figuren i nr. 124.
_125 = tracks[-1]
for _m in [0, 2, 4, 6]:
    _125["measures"][_m] = [
        ({"G4": "A4", "A4": "Bb4", "F4": "G4", "E4": "F4"}.get(p, p), d)
        for p, d in _125["measures"][_m]
    ]
for _g in _125["grace_notes"]:
    if _g["before"][0] in [0, 4, 6]:
        _g["pitch"] = "G4"

tracks.append(
    dict(
        id="nft-121",
        number=121,
        title="Tyrolarvals – Trond Knudsen nr. 122",
        source_pages=[420],
        key_fifths=2,
        meter=[3, 4],
        tempo=138,
        beat_unit=1,
        tempo_note="Boka oppgjev firedel = 132–144; prøvelytting brukar 138.",
        measures=bars(
            "D4:1 F#4:1 A4:1",
            "A4:1 G4:.5 F#4:.5 G4:1",
            "E5:1 C#5:.5 A4:.5 G4:.5 C#5:.5",
            "D5:1 C#5:.5 B4:.5 A4:1",
            "D4:1 F#4:1 A4:1",
            "A4:1 G4:.5 F#4:.5 G4:1",
            "E5:1 C#5:.5 E4:.5 G4:.5 C#5:.5",
            "D5:2 F#5:.5 E5:.5",
            "D5:1 F#4:1 D5:1",
            "C#5:.5 E4:.5 G4:.5 C#5:.5 E5:.75 D5:.25",
            "C#5:1 E4:1 C#5:1",
            "D5:.5 F#4:.5 A4:.5 D5:.5 F#5:.75 E5:.25",
            "D5:1 F#4:1 D5:1",
            "C#5:.5 E4:.5 G4:.5 C#5:.5 E5:.75 D5:.25",
            "C#5:1 E4:1 C#5:1",
            "D5:1 R:1 R:1",
            "D5:1 F#4:1 A4:.5 A4:.5",
            "A4:.5 D5:.5 D5:.5 A4:.5 A4:.75 A4:.25",
            "A4:.5 C#5:.5 C#5:.5 A4:.5 A4:.75 A4:.25",
            "A4:.5 C#5:.5 C#5:.5 A4:.5 A4:.75 A4:.25",
            "A4:.5 D5:.5 D5:.5 A4:.5 A4:.75 A4:.25",
            "A4:.5 D5:.5 D5:.5 A4:.5 A4:.75 A4:.25",
            "A4:.5 C#5:.5 C#5:.5 A4:.5 A4:.75 A4:.25",
            "A4:.5 C#5:.5 C#5:.5 A4:.5 B4:.5 C#5:.5",
            "D5:1 R:1 F#5:.5 E5:.5",
            "D5:1 F#4:.5 D5:.5 F#4:.5 D5:.5",
            "C#5:.5 E4:.5 G4:.5 C#5:.5 E5:.75 D5:.25",
            "C#5:1 E4:.5 C#5:.5 E4:.5 C#5:.5",
            "D5:.5 F#4:.5 A4:.5 D5:.5 F#5:.75 E5:.25",
            "D5:1 F#4:.5 D5:.5 F#4:.5 D5:.5",
            "C#5:.5 E4:.5 G4:.5 C#5:.5 E5:.75 D5:.25",
            "C#5:1 E4:.5 C#5:.5 E4:.5 C#5:.5",
            "D5:1 R:1 F#5:.75 E5:.25",
            "D5:1 F#4:.5 D5:.5 F#4:.5 D5:.5",
            "C#5:.5 E4:.5 G4:.5 C#5:.5 E5:.75 D5:.25",
            "C#5:1 E4:.5 C#5:.5 E4:.5 C#5:.5",
            "D5:.5 F#4:.5 A4:.5 D5:.5 F#5:.75 E5:.25",
            "D5:1 F#4:.5 D5:.5 F#4:.5 D5:.5",
            "C#5:.5 E4:.5 G4:.5 C#5:.5 E5:.75 D5:.25",
            "C#5:.5 A4:.5 A5:1.5 C#5:.5",
            "D5:1 F#4:1 A4:.5 A4:.5",
            "D5:1 R:1 R:1",
        ),
        repeats=[],
        barlines=repeat_with_endings(0, 15, 16) + repeat_with_endings(17, 40, 41),
        book_system_starts=[8, 14, 20, 25, 31, 37],
        slurs=[],
        bow_down=[(0, 0), (16, 2), (40, 2)],
        bow_up=[(24, 2)],
    )
)

tracks.append(
    dict(
        id="nft-123",
        number=123,
        title="Pas d’Espagne",
        source_pages=[422],
        key_fifths=2,
        key_changes=[{"measure": 34, "fifths": 0}, {"measure": 42, "fifths": 2}],
        meter=[3, 4],
        tempo=152,
        beat_unit=1,
        tempo_note="Boka oppgjev firedel ≈ 144–160; prøvelytting brukar 152.",
        measures=bars(
            "A4:1 A4:1",
            "D5:1 F#4:.5 G4:.5 F#4:.5 G4:.5",
            "A4:1 B4:.5 A4:.5 G4:.5 F#4:.5",
            "A4:.5 R:.5 E4:2",
            "E4:1 E4:1 F#4:1",
            "G4:1 A4:.5 G4:.5 F#4:.5 E4:.5",
            "G4:1 A4:.5 G4:.5 F#4:.5 E4:.5",
            "F#4:.5 R:.5 D4:2",
            "D4:1 A4:1 A4:1",
            "D5:1 F#4:.5 G4:.5 F#4:.5 G4:.5",
            "A4:1 B4:.5 A4:.5 G4:.5 F#4:.5",
            "C#5:1 B4:2",
            "B4:1 C#5:.5 R:.5 B4:.5 R:.5",
            "A4:1 B4:.5 A4:.5 G4:.5 F#4:.5",
            "E4:1 A4:.5 G4:.5 F#4:.5 E4:.5",
            "D4:1 R:1 A4:1",
            "D5:1 A4:1 A4:1",
            "D5:1 F#4:.5 G4:.5 F#4:.5 G4:.5",
            "A4:1 B4:.5 A4:.5 G4:.5 F#4:.5",
            "A4:1 E4:2",
            "E4:1 E4:1 F#4:1",
            "G4:1 A4:.5 G4:.5 F#4:.5 E4:.5",
            "B4:1 A4:.5 G4:.5 F#4:.5 E4:.5",
            "F#4:.5 R:.5 D4:2",
            "D4:1 A4:1 A4:1",
            "D5:1 F#4:.5 G4:.5 F#4:.5 G4:.5",
            "A4:1 B4:.5 A4:.5 G4:.5 F#4:.5",
            "C#5:1 B4:2",
            "B4:1 C#5:.5 R:.5 B4:.5 R:.5",
            "A4:1 A3:.5 B3:.5 C#4:.5 D4:.5",
            "E4:.5 F#4:.5 G4:.5 A4:.5 B4:.5 C#5:.5",
            "D5:1 R:1 A4:1",
            "D4:1 R:1 A4:1",
            "D5:1 D5:.5 F5:.5 D5:.5 F5:.5",
            "A5:1 R:1 F5:1",
        )
        + [[(p, _t) for p in ["F5", "G5", "F5"]] + bar("E5:2")]
        + bars("A5:1 R:1 G5:1")
        + [
            [(p, _t) for p in ["F5", "G5", "F5"]] + bar("E5:1 D5:1"),
            [(p, _t) for p in ["F5", "G5", "F5"]] + bar("E5:1 D5:1"),
        ]
        + bars(
            "A5:1 A4:1 R:1",
            "A5:1 A4:1 R:1",
            "D5:1 E5:1 F#5:1",
            "D5:3",
            "D5:1 F#5:1 G5:1",
            "F#5:1 E5:.5 D#5:.5 E5:1",
            "A4:1 E5:1 F#5:1",
            "E5:1 D5:.5 C#5:.5 D5:1",
            "E4:1 C#5:1 B4:1",
            "B4:1 A4:.5 G#4:.5 A4:1",
            "A4:1 C#5:1 B4:1",
            "B4:1 A4:.5 G#4:.5 A4:1",
            "D4:1 F#5:1 G5:1",
            "F#5:1 E5:.5 D#5:.5 E5:1",
            "A4:1 E5:1 F#5:1",
            "E5:1 D5:.5 C#5:.5 D5:1",
            "E4:1 C#5:1 B4:1",
            "B4:1 G#4:1 A4:1",
            "F#5:1 R:1 E5:1",
            "D5:1 R:1 A4:1",
            "D4:1 R:2",
        ),
        repeats=[],
        barlines=[
            (33, "left", dict(repeat="forward")),
            (38, "left", dict(ending="1", kind="start")),
            (40, "right", dict(ending="1", kind="stop")),
            (40, "right", dict(repeat="backward")),
            (41, "left", dict(ending="2", kind="start")),
            (43, "right", dict(ending="2", kind="stop")),
        ],
        ties=[
            {"from": [a, n], "to": [b, 0]}
            for a, n, b in [
                (3, 2, 4),
                (7, 2, 8),
                (11, 1, 12),
                (23, 2, 24),
                (27, 1, 28),
                (42, 0, 43),
            ]
        ],
        book_system_starts=[7, 13, 19, 25, 31, 37, 44, 50, 56],
        slurs=[],
        bow_down=[(0, 0)],
        bow_up=[(16, 1), (16, 2)],
        articulations=[
            (m, n, "tenuto")
            for m, n in [
                (40, 0),
                (41, 1),
                (41, 2),
                (44, 1),
                (44, 2),
                (46, 1),
                (46, 2),
                (48, 1),
                (48, 2),
                (50, 1),
                (50, 2),
            ]
        ],
    )
)

tracks.append(
    dict(
        id="nft-095",
        number=95,
        title="Enkemannsvalsen",
        source_pages=[406, 407],
        key_fifths=1,
        meter=[2, 4],
        meter_changes=[{"measure": 11, "meter": [3, 4]}],
        partial_measures={10: 1.5, 11: 1},
        tempo=96,
        beat_unit=1,
        tempo_changes=[{"measure": 11, "tempo": 168}],
        tempo_note="Boka oppgjev firedel ≈ 96 i todelen og 168 i valsen.",
        measures=bars(
            "D5:.5",
            "B4:.5 D5:.5 D5:.5 D5:.5",
            "B4:.5 D5:.5 D5:.5 D5:.5",
            "E5:.75 D5:.25 C5:.5 B4:.5",
            "C5:1 A4:.75 A4:.25",
            "F#4:.75 A4:.25 A4:.5 A4:.5",
            "F#4:.5 A4:.5 A4:.5 A4:.5",
            "D5:.75 C5:.25 B4:.5 A4:.5",
            "B4:1 G4:.5 D5:.5",
            "B4:1 G4:.5",
            "D5:1",
            "B4:1 B4:1 B4:.5 D5:.5",
            "G4:1 A4:1 B4:1",
            "C5:1 C5:1 C5:1",
            "E4:1 A4:1.5 G4:.5",
            "F#4:1 D4:1 E4:1",
            "F#4:1 B4:1 A4:1",
            "G4:3",
            "G4:1.5 R:.5 D4:1",
            "G4:1 G4:1.5 G4:.5",
            "G4:1 F#4:1 E4:1",
            "D4:3",
            "D4:1.5 R:.5 D5:1",
            "B4:1 G4:1 B4:1",
            "D5:1 B4:1.5 G4:.5",
            "A4:3",
            "A4:1.5 R:.5 D5:1",
            "B4:1 B4:1 D5:1",
            "G4:1 G4:1 G4:1",
            "C5:1 C5:1 C5:1",
            "E4:1 A4:1.5 G4:.5",
            "F#4:1 D4:1 E4:1",
            "F#4:1 B4:1.5 A4:.5",
            "G4:3",
            "G4:1.5 R:.5",
        ),
        repeats=[],
        barlines=repeat_with_endings(1, 8, 9),
        ties=[{"from": [a, 0], "to": [a + 1, 0]} for a in [17, 21, 25, 33]],
        book_system_starts=[8, 16, 24, 32],
        slurs=[],
        bow_down=[],
        bow_up=[(0, 0), (10, 0)],
        articulations=[
            (m, n, "tenuto")
            for m, n in [
                (12, 1),
                (12, 2),
                (13, 1),
                (13, 2),
                (14, 1),
                (14, 2),
                (15, 1),
                (15, 2),
                (16, 1),
                (16, 2),
                (19, 1),
                (19, 2),
                (20, 1),
                (20, 2),
                (23, 1),
                (23, 2),
                (24, 1),
                (24, 2),
                (27, 1),
                (27, 2),
                (28, 1),
                (28, 2),
                (29, 1),
                (29, 2),
                (30, 1),
                (30, 2),
                (31, 1),
                (31, 2),
                (32, 1),
                (32, 2),
            ]
        ],
    )
)

tracks.append(
    dict(
        id="nft-008",
        number=8,
        title="Sjusprang frå Landvik",
        source_pages=[342, 343],
        key_fifths=1,
        key_changes=[{"measure": 7, "fifths": 2}, {"measure": 10, "fifths": 1}],
        meter=[2, 4],
        meter_changes=[{"measure": 10, "meter": [3, 4]}],
        partial_measures={13: 1},
        tempo=78,
        beat_unit=1,
        tempo_changes=[{"measure": 10, "tempo": 60}, {"measure": 13, "tempo": 156}],
        tempo_note="Firedel ≈ 72–84 i todelen og 152–160 i valsen. «rit.» i helsinga er her gjeve som 60 før valsen byrjar.",
        measures=bars(
            "D4:.25",
            "G4:.25 A4:.25 B4:.25 C5:.25 D5:.5 B4:.25 B4:.25",
            "C5:.5 A4:.25 A4:.25 B4:.5 G4:.25 D4:.25",
            "G4:.25 A4:.25 B4:.25 C5:.25 D5:.5 B4:.25 B4:.25",
            "C5:.5 A4:.5 G4:.75 D4:.25",
            "C5:.5 A4:.5 G4:.75 B4:.25",
            "A4:.5 A4:.5 A4:.5 A4:.25 B4:.25",
            "A4:.25 G4:.25 F#4:.25 E4:.25 D4:.75 B4:.25",
            "A4:.25 G4:.25 F#4:.25 E4:.25 D4:.75 B4:.25",
            "G4:3",
            "D4:3",
            "D4:3",
            "D4:.5 G4:.5",
            "B4:2 B4:1",
            "C5:1 B4:1 C5:1",
            "C#5:1 D5:1 D5:1",
            "D5:2 B4:.5 D5:.5",
            "C5:.5 B4:.5 C5:.5 A4:.5 D5:.5 C5:.5",
            "B4:.5 A4:.5 B4:.5 E4:.5 C5:.5 B4:.5",
            "B4:1 A4:1 A4:1",
            "A4:.5 D4:.5 E4:.5 F#4:.5 G4:.5 A4:.5",
            "A4:1 A4:.5 B4:.5 C5:.5 A4:.5",
            "G4:2 D4:.5 G4:.5",
            "B4:1.5 D4:.5 G4:.5 B4:.5",
            "E5:.5 D5:.5 C5:1 B4:1",
            "A4:1.5 D4:.5 F#4:.5 A4:.5",
            "D5:.5 C5:.5 B4:1 A4:1",
            "B4:1.5 D4:.5 G4:.5 B4:.5",
            "E5:1.5 D5:.5 C5:.5 B4:.5",
            "A4:1 A4:.5 B4:.5 C5:.5 A4:.5",
            "G4:2 D4:.5 G4:.5",
            "G4:2",
        ),
        repeats=[],
        barlines=repeat_with_endings(1, 4, 5)
        + repeat_with_endings(6, 7, 8)
        + [
            (13, "left", dict(repeat="forward")),
            (19, "left", dict(ending="1", kind="start")),
            (20, "right", dict(ending="1", kind="stop")),
            (20, "right", dict(repeat="backward")),
            (21, "left", dict(ending="2", kind="start")),
            (22, "right", dict(ending="2", kind="stop")),
        ]
        + repeat_with_endings(23, 30, 31),
        ties=[{"from": [10, 0], "to": [11, 0]}],
        book_system_starts=[7, 13, 20, 26],
        slurs=[],
        bow_down=[],
        bow_up=[(0, 0), (12, 0), (22, 1)],
    )
)
tracks[-1]["measures"][0] = bar("D4:.5")

tracks.append(
    dict(
        id="nft-101",
        number=101,
        title="Åttetur med mølle – Daniel Hægstad nr. 11",
        source_pages=[410],
        key_fifths=1,
        key_changes=[{"measure": 11, "fifths": 2}, {"measure": 20, "fifths": 1}],
        meter=[3, 4],
        tempo=168,
        beat_unit=1,
        tempo_note="Boka oppgjev firedel ≈ 160–176 (Klara Semb).",
        measures=[
            [(p, _t) for p in ["B4", "A4", "B4"]],
            bar("D5:1 B4:1") + [(p, _t) for p in ["B4", "A4", "B4"]],
        ]
        + bars("D5:1 B4:1 E5:.5 D5:.5", "C5:1 A4:.5 A4:.5 D5:.5 C5:.5")
        + [
            bar("B4:1 G4:1") + [(p, _t) for p in ["B4", "A4", "B4"]],
            bar("D5:1 B4:1") + [(p, _t) for p in ["B4", "A4", "B4"]],
        ]
        + bars("D5:1 B4:1 E5:1", "C5:1 A4:1 D5:1")
        + [bar("G4:2") + [(p, _t) for p in ["B4", "A4", "B4"]]]
        + bars(
            "G4:2 A4:1",
            "A4:.5 G4:.5 F#4:.5 G4:.5 A4:.5 B4:.5",
            "C#5:1 C#5:1 D5:.5 E5:.5",
            "F#5:.5 E5:.5 D5:.5 E5:.5 G5:.5 F#5:.5",
            "F#5:1 E5:.5 F#5:.5 D5:1",
            "A4:.5 G4:.5 F#4:.5 G4:.5 A4:.5 B4:.5",
            "D5:1 D5:1 E5:.5 F#5:.5",
            "G5:.5 F#5:.5 E5:.5 G5:.5 F#5:.5 D5:.5",
            "D5:2 A4:1",
            "D5:2 C5:1",
            "B4:.5 D5:.5 C5:.5 B4:.5 A4:1",
            "F#5:.5 A5:.5 G5:.5 F#5:.5 G5:1",
            "B4:.5 D5:.5 C5:.5 E5:.5 D5:.5 C5:.5",
            "B4:.5 D5:.5 C5:.5 A4:.5 G4:1",
            "B4:.5 D5:.5 C5:.5 B4:.5 A4:1",
            "F#5:.5 A5:.5 G5:.5 F#5:.5 G5:1",
            "B4:.5 D5:.5 C5:.5 E5:.5 D5:.5 B4:.5",
            "G4:2 C5:1",
            "G4:1.5 D4:.5 G4:.5 B4:.5",
            "D4:1.5 D4:.5 G4:.5 B4:.5",
            "D5:1.5 E5:.5 D5:.5 C5:.5",
            "C5:.5 B4:.5 B4:.5 B4:.5 D5:.5 C5:.5",
            "B4:.5 D5:.5 C5:.5 A4:.5 G4:.5 B4:.5",
            "D4:1.5 D4:.5 G4:.5 B4:.5",
            "E5:1.5 F#5:.5 E5:.5 D5:.5",
            "D5:.5 C5:.5 C5:.5 E5:.5 D5:.5 C5:.5",
            "G4:1.5 D4:.5 G4:.5 B4:.5",
            "G4:2",
        ),
        repeats=[],
        barlines=repeat_with_endings(1, 8, 9)
        + repeat_with_endings(10, 17, 18)
        + repeat_with_endings(19, 26, 27)
        + repeat_with_endings(28, 35, 36),
        grace_notes=[
            {"before": [m, 1], "pitch": p, "type": "eighth"}
            for m, p in [(11, "B4"), (15, "C#5")]
        ],
        book_system_starts=[8, 14, 20, 26, 31],
        slurs=[],
        bow_down=[],
        bow_up=[(0, 0)],
    )
)

# Krossdansen er trykt utan taktstrekar. Dei korte avsnitta nedan er berre
# usynlege oppdelingar for noteteiknaren; dei endrar ingen noteverdiar.
_kross_a = bars(
    "A5:.5 F#5:.5 G5:.5 D5:.5 E5:1 D5:1",
    "A5:.5 F#5:.5 G5:.5 D5:.5 E5:1 D5:1",
    "G5:1 F#5:.5 B5:.5 A5:.5 G#5:.5 A5:1",
    "G5:1 F#5:.5 A5:.5 G5:.5 E5:.5 F#5:1",
    "G5:1 F#5:.5 B5:.5 A5:.5 G#5:.5 A5:1",
    "G5:1 F#5:.5 A5:.5 G5:.5 E5:.5 F#5:1",
    "F#5:1 A5:1 F#5:.5 D5:.5 F#5:.5 E5:.5",
    "C#5:.5 A4:.5 C#5:.5 B4:.5 G4:.5 B4:.5 A4:.5 F#4:.5",
    "D4:.5 F#4:.5 E4:1 C#4:.5 A3:.5 C#4:.5 B3:.5",
    "B3:.5 E4:.5 D4:1 D4:1 F#4:.5 D4:.5",
    "E4:.5 B3:.5 E4:1 E4:.5 F#4:.5 D4:.5 E4:.5",
    "B3:.5 D4:1 D4:1 F#4:.5 D4:.5 E4:.5",
    "B3:.5 E4:1 E4:.5 F#4:.5 D4:.5 E4:.5 B3:.5",
    "D4:1 D4:1 F#4:1 E4:.5 B3:.5",
    "E4:.5 A4:.5 F#4:.5 D4:.5 F#4:.5 D4:.5 E4:.5 B3:.5",
    "D4:1 D4:1",
)
_kross_b = bars(
    "F#4:1 F#4:.5 G4:.5 A4:1 A4:.5 F#4:.5",
    "A4:1 G4:.5 F#4:.5 E4:1 E4:1",
    "F#4:1 F#4:.5 G4:.5 A4:1 A4:.5 F#4:.5",
    "A4:.5 G4:.5 F#4:.5 E4:.5 D4:1 D4:1",
)
_kross_c = bars(
    "F#5:.75 A5:.25 F#5:.5 D5:.5 F#5:.75 A5:.25 F#5:.5 D5:.5",
    "G5:1 F#5:.5 G5:.5 A5:1 F#5:.5 D5:.5",
    "F#5:.75 A5:.25 F#5:.5 D5:.5 F#5:.75 A5:.25 F#5:.5 D5:.5",
    "G5:1 F#5:.5 G5:.5 A5:1 A5:.5 F#5:.5",
    "A5:1 G5:.5 F#5:.5 E5:1 E5:1",
    "F#5:1 F#5:.5 G5:.5 A5:1 A5:.5 F#5:.5",
    "A5:.5 G5:.5 F#5:.5 E5:.5 D5:1 D5:1",
)
tracks.append(
    dict(
        id="nft-011",
        number=11,
        title="Krossdans frå Nordhordland",
        source_pages=[344],
        key_fifths=2,
        meter=[4, 4],
        tempo=152,
        beat_unit=1,
        tempo_note="Boka oppgjev firedel ≈ 144–160 og notar utan taktstrekar. Prøvelytting brukar 152 og øvste meloditone i dobbeltgrepa; felestillet før melodien er ikkje spela som ein eigen tone.",
        measures=_kross_a + _kross_b + _kross_c,
        partial_measures={
            i + 1: sum(d for p, d in m)
            for i, m in enumerate(_kross_a + _kross_b + _kross_c)
        },
        repeats=[(len(_kross_a) + 1, len(_kross_a) + len(_kross_b), 2)],
        unbarred=True,
        book_system_starts=[5, 10, 14, 17, 21, 25],
        slurs=[],
        bow_down=[],
    )
)

_fran_i_a = bars(
    "A4:.5 F#5:.5 C#5:.5 D5:1 F#5:.5",
    "B5:1 G#5:.5 A5:1 A5:.5",
    "G5:.5 A4:.5 C#5:.5 E5:1 F#5:.5",
    "D5:.5 C#5:.5 B4:.5 A4:1 A4:.5",
)
_fran_i_b = bars(
    "E5:1 E5:.5 F#5:1 E5:.5",
    "A5:1 C#5:.5 F#5:1 E5:.5",
    "E5:.5 G#4:.5 B4:.5 F#5:1 E5:.5",
    "E5:.5 A4:.5 C#5:.5 F#5:1 E5:.5",
    "E5:1 E5:.5 F#5:1 E5:.5",
    "A5:1 C#5:.5 F#5:1 E5:.5",
    "E5:.5 D5:.5 B4:.5 G#4:.5 E4:.5 C#5:.5",
    "A4:1.5 A4:1 A4:.5",
)
_fran_i_c = bars(
    "B5:1 G5:.5 A5:1 C5:.5",
    "E5:1 G4:.5 B4:1.5",
    "A4:.5 E5:.5 D5:.5 C5:1 F#4:.5",
    "G4:.5 A4:.5 B4:.5 D4:1 D5:.5",
    "B5:1 G5:.5 A5:1 C5:.5",
    "E5:1 G4:.5 B4:1.5",
    "A4:.5 E5:.5 D5:.5 C5:.5 E4:.5 F#4:.5",
    "G4:1 G4:.5 G4:1 A4:.5",
)
_fran_i = (
    bars("A4:.5")
    + _fran_i_a
    + _fran_i_a[:2]
    + bars("G5:.5 A4:.5 C#5:.5 E5:.5 F#5:.5 E5:.5", "D5:1.5 D5:1 C#5:.5")
    + _fran_i_b
    + _fran_i_a
    + _fran_i_a[:2]
    + bars("G5:.5 A4:.5 C#5:.5 E5:.5 F#5:.5 E5:.5", "D5:1.5 D5:1 D5:.5")
    + _fran_i_c
    + _fran_i_a
    + _fran_i_a[:2]
    + bars("G5:.5 A4:.5 C#5:.5 E5:.5 F#5:.5 E5:.5", "D5:1.5 D5:1")
)
tracks.append(
    dict(
        id="nft-082-tur-1",
        number=82,
        title="Fransese – tur I",
        source_pages=[387],
        key_fifths=2,
        key_changes=[
            {"measure": 10, "fifths": 3},
            {"measure": 18, "fifths": 2},
            {"measure": 26, "fifths": 1},
            {"measure": 34, "fifths": 2},
        ],
        meter=[6, 8],
        tempo=61,
        beat_unit=1.5,
        tempo_note="Boka oppgjev punktert firedel ≈ 56–66; prøvelytting brukar 61.",
        measures=_fran_i,
        repeats=[],
        book_system_starts=[8, 14, 20, 26, 32, 38],
        slurs=[],
        bow_down=[],
        bow_up=[(0, 0)],
    )
)

_fran_ii_1 = bars(
    "A4:.375 D5:.125 C#5:.375 D5:.125 A4:.375 F#5:.125 E#5:.375 F#5:.125",
    "A4:.375 A5:.125 G#5:.375 A5:.125 B5:.5 A5:.5",
    "A5:.375 G5:.125 E5:.375 C#5:.125 A4:.5 E5:.5",
    "F#5:.375 C#5:.125 D5:.375 B4:.125 A4:.5 A4:.5",
)
_fran_ii_g = (
    bars("G5:1 R:.5 B4:.25 D5:.25", "R:.5 B3:.25 D4:.25 G4:.25 B4:.25 D5:.25 B4:.25")
    + [bar("E5:1.5") + [(p, 1 / 6) for p in ["B4", "C5", "A4"]]]
    + bars(
        "F#4:2",
        "C6:1 R:.5 F#5:.25 A5:.25",
        "R:.5 F#4:.25 A4:.25 D5:.25 F#5:.25 A5:.25 F#5:.25",
    )
    + [bar("B5:1.5") + [(p, 1 / 6) for p in ["F#5", "G5", "E5"]]]
    + bars(
        "D5:1 R:.5 D5:.5",
        "G5:1 R:.5 B4:.25 D5:.25",
        "R:.5 B3:.25 D4:.25 G4:.25 B4:.25 D5:.25 B4:.25",
    )
    + [bar("E5:1.5") + [(p, 1 / 6) for p in ["B4", "C5", "A4"]]]
    + bars("F#4:2")
    + [bar("C6:1.5") + [(p, 1 / 6) for p in ["B5", "A5", "G5"]]]
    + bars(
        "F#5:.75 E5:.5 D5:.75",
        "C#5:.25 D5:.25 D5:.5 D5:1",
        "G4:.5 R:.5 G4:.5 D5:.5",
        "G4:.5 R:.5 G4:.5",
    )
)
tracks.append(
    dict(
        id="nft-082-tur-2",
        number=82,
        title="Fransese – tur II",
        source_pages=[388],
        key_fifths=2,
        key_changes=[{"measure": 10, "fifths": 1}],
        meter=[2, 4],
        tempo=76,
        beat_unit=1,
        tempo_note="Boka oppgjev firedel ≈ 72–80. Øvste meloditone i dobbeltgrepa er brukt.",
        measures=bars("A4:.5")
        + _fran_ii_1
        + _fran_ii_1[:2]
        + bars(
            "A5:.375 G5:.125 E5:.375 C#5:.125 A4:.5 F#5:.25 E5:.25", "D5:1 R:.5 D5:.5"
        )
        + _fran_ii_g,
        repeats=[],
        barlines=repeat_with_endings(9, 24, 25),
        grace_notes=[
            {"before": [m, 0], "pitch": p, "type": "eighth"}
            for m, p in [(13, "D5"), (21, "A4")]
        ],
        book_system_starts=[6, 11, 17, 23],
        slurs=[],
        bow_down=[],
        bow_up=[(0, 0)],
    )
)

_fran_iii_g = bars(
    "B4:1 G5:.5 G5:1 F#5:.5",
    "F#5:1 G5:.5 G5:1 B5:.5",
    "B5:.5 D5:.5 F#5:.5 B5:1 B5:.5",
    "C6:.5 B5:.5 A5:.5 G5:1 D5:.5",
    "B4:1 G5:.5 G5:1 F#5:.5",
    "F#5:1 G5:.5 G5:1 B5:.5",
    "C6:.5 B5:.5 A5:.5 G5:.5 A5:.5 D5:.5",
    "D5:1.5 D5:1",
)
_fran_iii_d = bars(
    "A4:.5 B4:.5 A4:.5 F#4:.5 A4:.5 D5:.5",
    "F#5:.5 A4:.5 D5:.5 F#5:.5 A5:.5 G5:.5",
    "G5:.5 A4:.5 C#5:.5 E5:.5 B5:.5 A5:.5",
    "F#5:.5 E5:.5 D5:.5 C#5:.5 B4:.5 A4:.5",
    "A4:.5 B4:.5 A4:.5 F#4:.5 A4:.5 D5:.5",
    "F#5:.5 A4:.5 D5:.5 F#5:.5 A5:.5 D6:.5",
    "E6:.5 D6:.5 C#6:.5 B5:.5 A5:.5 G5:.5",
    "F#5:1.5 F#5:1.5",
)
_fran_iii_g32 = deepcopy(_fran_iii_g)
_fran_iii_g32[-1] = bar("D5:1.5 D5:1.5")
tracks.append(
    dict(
        id="nft-082-tur-3",
        number=82,
        title="Fransese – tur III",
        source_pages=[388, 389],
        key_fifths=0,
        meter=[6, 8],
        tempo=61,
        beat_unit=1.5,
        key_changes=[
            {"measure": 10, "fifths": 1},
            {"measure": 18, "fifths": 2},
            {"measure": 26, "fifths": 1},
            {"measure": 36, "fifths": 2},
            {"measure": 44, "fifths": 1},
        ],
        tempo_note="Boka oppgjev punktert firedel ≈ 56–66. Prøvelytting brukar 61.",
        measures=bars(
            "B4:.5",
            "C5:1 B4:.5 C5:1 E5:.5",
            "G5:3",
            "G5:1 E5:.5 C5:.5 D5:.5 E5:.5",
            "E5:1.5 D5:1.5",
            "D5:1 C#5:.5 D5:1 E5:.5",
            "F5:1.5 F5:1 D5:.5",
            "E5:1 D5:.5 G4:1 A4:.5",
            "C5:1.5 C5:1.5",
        )
        + _fran_iii_g
        + bars("A4:.5")
        + _fran_iii_d
        + _fran_iii_g32
        + bars("D5:1.5 D5:1 A4:.5", "A4:.5")
        + _fran_iii_d
        + _fran_iii_g32,
        partial_measures={18: 0.5, 35: 0.5},
        repeats=[],
        barlines=repeat_with_endings(26, 33, 34),
        ties=[
            {"from": [6, 0], "to": [6, 1]},
            {"from": [16, 0], "to": [16, 1]},
            {"from": [33, 0], "to": [33, 1]},
            {"from": [34, 0], "to": [34, 1]},
        ],
        book_system_starts=[8, 14, 20, 26, 31, 37, 42, 47],
        slurs=[],
        bow_down=[],
        bow_up=[(0, 0)],
    )
)

_f3 = tracks[-1]
_f3_first = _f3["measures"][:9]
_f3_g_first = deepcopy(_fran_iii_g)
_f3_g_first[-1].append(("A4", 0.5))
_f3["measures"] = (
    _f3_first
    + _f3_g_first
    + _fran_iii_d
    + _fran_iii_g32
    + bars("D5:1.5 D5:1 A4:.5")
    + _fran_iii_d
    + _fran_iii_g32
)
_f3["partial_measures"] = {}
_f3["key_changes"] = [
    {"measure": m, "fifths": k}
    for m, k in [(10, 1), (18, 2), (26, 1), (35, 2), (43, 1)]
]
_f3["barlines"] = repeat_with_endings(25, 32, 33)
_f3["ties"] = [{"from": [a, 0], "to": [a, 1]} for a in [6, 16, 32, 33]]

_fran_iv_b = bars(
    "A5:.25 G5:.25 E5:.25 C#5:.25 A4:.25 C#5:.25 E5:.25 G5:.25",
    "F#5:.25 D5:.25 A4:.25 G4:.25 F#4:.25 A4:.25 D5:.25 F#5:.25",
    "E5:.5 G5:.25 C#5:.25 E5:1",
    "D5:.5 F#5:.25 A4:.25 D5:.75 F#5:.25",
    "A5:.25 G5:.25 E5:.25 C#5:.25 A4:.25 C#5:.25 E5:.25 G5:.25",
    "F#5:.25 D5:.25 A4:.25 G4:.25 F#4:.25 A4:.25 D5:.25 F#5:.25",
    "E5:.5 G5:.25 E5:.25 C#5:.25 A4:.25 F#5:.25 E5:.25",
    "D5:.5 R:.5 D5:.5 R:.25 C#5:.25",
)
_fran_iv_a = bars(
    "F#5:.5 F#5:.25 G5:.25 F#5:.5 E5:.5",
    "E5:.25 D5:.25 C#5:.25 D5:.25 B4:1",
    "B4:.5 B4:.25 C#5:.25 D5:.5 C#5:.25 B4:.25",
    "A#4:.5 F#5:.5 F#5:1",
    "B5:.5 F#5:.25 G5:.25 F#5:.5 E5:.5",
    "E5:.25 D5:.25 C#5:.25 D5:.25 B4:.75 C#5:.25",
    "D5:.5 C#5:.25 B4:.25 C#5:.5 B4:.25 A#4:.25",
    "B4:.5 R:.5 R:.75 C#5:.25",
)
_fran_iv_mid = bars(
    "G5:.5 D#5:.5 E5:.5 R:.25 G5:.25",
    "B5:.5 G#5:.5 A5:1",
    "G5:.5 A4:.25 C#5:.25 E5:.75 F#5:.25",
    "E5:.5 D5:.25 B4:.25 A4:.5 F#5:.5",
    "G5:.5 D#5:.5 E5:.5 R:.25 G5:.25",
    "B5:.5 G#5:.5 A5:1",
    "G5:.5 A4:.25 C#5:.25 E5:.5 F#5:.25 E5:.25",
    "D5:.5 F#5:.5 D5:.5 R:.5",
)
tracks.append(
    dict(
        id="nft-082-tur-4",
        number=82,
        title="Fransese – tur IV",
        source_pages=[389],
        key_fifths=2,
        meter=[2, 4],
        tempo=76,
        beat_unit=1,
        tempo_note="Boka oppgjev firedel ≈ 72–80.",
        measures=_fran_iv_a
        + _fran_iv_b
        + _fran_iv_mid
        + _fran_iv_a
        + _fran_iv_b[:7]
        + bars("D5:.5 R:.5 D5:.5 R:.5"),
        repeats=[(25, 40, 2)],
        book_system_starts=[7, 13, 19, 25, 31, 37],
        slurs=[],
        bow_down=[(0, 0)],
    )
)

_fran_v_a = bars(
    "B4:.5 D5:.25 B4:.25 E5:.5 D5:.5",
    "B4:.5 D5:.25 B4:.25 B5:.5 G5:.5",
    "F#5:.5 A4:.25 C5:.25 F#5:.5 E5:.5",
    "D5:.5 G4:.25 B4:.25 E5:.5 D5:.5",
    "B4:.5 D5:.25 B4:.25 E5:.5 D5:.5",
    "B4:.5 D5:.25 B4:.25 B5:.5 G5:.5",
    "F#5:.5 A4:.25 C5:.25 F#5:.25 E5:.25 C5:.25 A4:.25",
)
_fran_v_b = bars(
    "A4:.5 F#4:.25 G4:.25 A4:.25 B4:.25 A4:.25 G#4:.25",
    "A4:.5 A4:.25 D5:.25 F#5:.75 A5:.25",
    "G5:.5 A4:.5 E5:.75 F#5:.25",
    "E5:.5 D5:.5 D5:.5 C#5:.25 B4:.25",
    "A4:.5 F#4:.25 G4:.25 A4:.25 B4:.25 A4:.25 G#4:.25",
    "A4:.5 A4:.25 D5:.25 F#5:.75 A5:.25",
    "G5:.5 A4:.5 A4:.25 C#5:.25 F#5:.25 E5:.25",
    "D5:1 R:1",
)
tracks.append(
    dict(
        id="nft-082-tur-5",
        number=82,
        title="Fransese – tur V",
        source_pages=[390],
        key_fifths=1,
        key_changes=[
            {"measure": 10, "fifths": 2},
            {"measure": 18, "fifths": 1},
            {"measure": 26, "fifths": 2},
        ],
        meter=[2, 4],
        tempo=76,
        beat_unit=1,
        tempo_note="Boka oppgjev firedel ≈ 72–80.",
        measures=_fran_v_a
        + bars("G4:.5 G4:.5 G4:.5 R:.5", "G4:.5 G4:.5 G4:.5 A4:.5")
        + _fran_v_b
        + _fran_v_a
        + bars(
            "G4:.5 G4:.5 G4:.5 B4:.5",
            "A4:1 G#4:.25 A4:.25 B4:.25 A4:.25",
            "E4:.5 A4:.5 D5:.5 F#5:.5",
            "A5:1 B5:.25 A5:.25 F#5:.25 D5:.25",
            "G5:.5 E5:.5 E5:1",
            "A4:1 G#4:.25 A4:.25 B4:.25 A4:.25",
            "E4:.5 A4:.5 C#5:.5 E5:.5",
            "A5:.5 G5:.5 F#5:.75 B4:.25",
            "D5:.5 C#5:.5 C#5:.5 G4:.5",
            "D5:.5 C#5:.5 C#5:1",
        ),
        repeats=[],
        barlines=repeat_with_endings(0, 7, 8)
        + [(9, "left", dict(repeat="forward")), (16, "right", dict(repeat="backward"))]
        + repeat_with_endings(25, 32, 33),
        grace_notes=[
            {"before": [m, 0], "pitch": p, "type": "eighth"}
            for m, p in [(11, "A5"), (15, "A5"), (31, "B5")]
        ],
        book_system_starts=[7, 12, 18, 24, 29],
        slurs=[],
        bow_down=[(0, 0)],
    )
)

# I tur IV har takt 8 og 32 kortare notert sum enn 2/4; ingen pause er lagd til.
_f4 = next(t for t in tracks if t["id"] == "nft-082-tur-4")
for m in [7, 31]:
    _f4["measures"][m] = bar("B4:.5 R:.5 R:.25 C#5:.25")
_f4["partial_measures"] = {8: 1.5, 32: 1.5}
_f4[
    "tempo_note"
] += " Takt 8 og 32 har 1½ firedel i den trykte noten; avskrifta held på dei trykte verdiane."

_fran_vi_intro = bars(
    "G4:.5 B4:.5 B4:.5 A4:.5",
    "A4:.5 C5:.5 C5:.5 E5:.5",
    "E5:.5 D5:.5 F#4:.5 F#4:.5",
    "G4:1 R:1",
)
_fran_vi_theme = (
    bars(
        "G5:1 F#5:.5 G5:.5",
        "A5:.5 G5:.5 F#5:.5 E5:.5",
        "D5:.5 G5:.5 G5:.5 B4:.5",
        "B4:.5 D5:.5 D5:.5 G4:.5",
    )
    + _fran_vi_intro
)
_fran_vi_g = deepcopy(_fran_ii_g[:16])
_fran_vi_g[-1] = bar("G4:.5 R:.5 G4:.5 R:.25 D4:.25")
_fran_vi_lower = bars(
    "G4:.5 D4:.25 D4:.25 E4:.5 D4:.5",
    "F#4:.5 D4:.5 G4:.5 D4:.5",
    "A4:.5 D4:.25 D4:.25 F#4:.5 D4:.5",
    "G4:.5 D4:.5 A4:.5 D4:.5",
    "B4:.5 B4:.25 B4:.25 B4:.5 B4:.25 B4:.25",
    "B4:.5 G5:.5 F#5:.5 E5:.5",
    "D5:.5 D5:.25 D5:.25 D5:.25 C5:.25 A4:.25 F#4:.25",
    "G4:1 R:.5 D4:.5",
)
_fran_vi_g_after = deepcopy(_fran_vi_g)
_fran_vi_g_after[-1] = bar("G4:.5 R:.5 G4:.5 A4:.25 G4:.25")
_fran_vi_d = bars(
    "F#4:.5 A3:.5 B3:.25 C#4:.25 D4:.25 E4:.25",
    "F#4:.5 A4:.5 D5:.25 C#5:.25 B4:.25 A4:.25",
    "G4:.5 A3:.5 C#4:.25 D4:.25 E4:.25 F#4:.25",
    "G4:.5 B4:.5 E5:.25 D5:.25 C#5:.25 B4:.25",
    "A4:.5 F#4:.5 A4:.25 B4:.25 C#5:.25 D5:.25",
    "B4:.5 G4:.5 B4:.25 C#5:.25 D5:.25 E5:.25",
    "C#5:.5 A4:.5 C#5:.5 F#5:.25 E5:.25",
    "D5:1 R:.5 A4:.25 G4:.25",
    "D5:1 R:1",
)
tracks.append(
    dict(
        id="nft-082-tur-6",
        number=82,
        title="Fransese – tur VI",
        source_pages=[390, 391],
        key_fifths=1,
        meter=[2, 4],
        tempo=76,
        beat_unit=1,
        key_changes=[{"measure": 56, "fifths": 2}, {"measure": 65, "fifths": 1}],
        tempo_changes=[{"measure": 65, "tempo": 57}],
        tempo_note="Boka oppgjev firedel ≈ 72–80, og 54–60 frå takt 57. Prøvelytting brukar 76 og 57; øvste meloditone i dobbeltgrepa.",
        measures=_fran_vi_intro
        + _fran_vi_theme
        + bars("G4:1 R:.5 D5:.5")
        + _fran_vi_g
        + _fran_vi_lower
        + bars("G4:1 R:.5 D5:.5")
        + _fran_vi_g_after
        + _fran_vi_d
        + _fran_vi_theme
        + bars(
            "D4:1 G4:1",
            "B4:1 D5:1",
            "E5:.5 D5:.5 C#5:.5 D5:.5",
            "B4:1 G4:1",
            "F#4:1 A4:1",
            "C5:1 E5:1",
            "D5:1 F#4:1",
            "G4:2",
        ),
        repeats=[],
        barlines=repeat_with_endings(4, 11, 12)
        + repeat_with_endings(13, 36, 37)
        + repeat_with_endings(55, 62, 63),
        grace_notes=[
            {"before": [m, 0], "pitch": p, "type": "eighth"}
            for m, p in [(17, "D5"), (25, "A4"), (42, "D5"), (50, "A4")]
        ],
        book_system_starts=[9, 15, 21, 27, 33, 39, 45, 51, 57, 63, 69, 73],
        slurs=[],
        bow_down=[(0, 0)],
    )
)
_f6 = tracks[-1]
_f6["key_changes"] = [{"measure": 55, "fifths": 2}, {"measure": 64, "fifths": 1}]
_f6["tempo_changes"] = [{"measure": 64, "tempo": 57}]
_f6["barlines"] = (
    repeat_with_endings(4, 11, 12)
    + repeat_with_endings(13, 36, 37)
    + repeat_with_endings(54, 61, 62)
)

_lan_i_intro = bars("G4:1 F#4:1 E4:1", "D4:2 B4:1", "C5:2 F#4:1", "G4:3")
_lan_i_a = bars(
    "D4:1.5 E4:.5 D4:1",
    "B4:2 B4:1",
    "A4:2 A4:1",
    "G4:3",
    "D4:1.5 E4:.5 D4:1",
    "C5:2 C5:1",
    "B4:2 B4:1",
    "A4:3",
    "D4:1.5 E4:.5 D4:1",
    "B4:2 B4:1",
    "A4:2 A4:1",
    "G4:3",
    "G4:1 F#4:1 E4:1",
    "D4:2 B4:1",
    "C5:2 F#4:1",
    "G4:3",
)
_lan_i_b = bars(
    "B3:1.5 C4:.5 B3:1",
    "E4:2 E4:1",
    "G4:2 G4:1",
    "F#4:3",
    "B3:1.5 C4:.5 B3:1",
    "E4:2 E4:1",
    "G4:2 G4:1",
    "F#4:3",
    "B3:1.5 C4:.5 B3:1",
    "G4:2 G4:1",
    "F#4:2 F#4:1",
    "E4:2 E4:1",
    "F#4:2 F#4:1",
    "E4:2 E4:1",
    "D#4:2 D#4:1",
    "E4:3",
)
tracks.append(
    dict(
        id="nft-083-tur-1",
        number=83,
        title="Lanciers – tur I",
        source_pages=[392],
        key_fifths=1,
        meter=[3, 4],
        tempo=136,
        beat_unit=1,
        tempo_note="Firedel ≈ 132–140. Førespel, fyrste tema to gonger, andre tema, så D.S. attende til fyrste tema éin gong. D.S. er skriven ut i avspelinga.",
        measures=_lan_i_intro + _lan_i_a * 2 + _lan_i_b + _lan_i_a,
        repeats=[],
        book_system_starts=list(range(5, 69, 8)),
        slurs=[],
        bow_down=[(0, 0)],
        bow_up=[(4, 0), (36, 0)],
    )
)

_lan_iii_intro = bars(
    "C5:1", "B4:1.5 A4:.5 G4:1", "D4:1.5 E4:.5 F#4:1", "G4:3", "G4:2 D5:1"
)
_lan_iii_a = bars(
    "B4:1.5 A4:.5 G4:1",
    "B4:1.5 A4:.5 G4:1",
    "A4:2 D4:1",
    "D4:3",
    "B4:1.5 A4:.5 G4:1",
    "B4:1.5 A4:.5 G4:1",
    "C5:2 A4:1",
    "A4:2 D5:1",
    "B4:1.5 A4:.5 G4:1",
    "B4:1.5 A4:.5 G4:1",
    "C5:1 B4:1 A4:1",
    "D5:2 C5:1",
    "B4:1.5 A4:.5 G4:1",
    "D4:1.5 E4:.5 F#4:1",
    "G4:3",
    "G4:1 E4:1 F4:1",
    "G4:1.5 A4:.5 G4:1",
    "G4:1.5 A4:.5 G4:1",
    "C5:2 G4:1",
    "G4:1 E4:1 F4:1",
    "G4:1.5 A4:.5 G4:1",
    "G4:1.5 A4:.5 G4:1",
    "D5:2 G4:1",
    "G4:1 E4:1 F4:1",
    "G4:1.5 A4:.5 G4:1",
    "G4:1.5 A4:.5 G4:1",
    "C5:3",
    "D5:2 F5:1",
    "E5:1.5 D5:.5 C5:1",
    "G4:1.5 A4:.5 B4:1",
    "C5:3",
    "C5:2 D5:1",
)
_lan_iii_last = deepcopy(_lan_iii_a)
_lan_iii_last[-1] = bar("C5:2")
tracks.append(
    dict(
        id="nft-083-tur-3",
        number=83,
        title="Lanciers – tur III",
        source_pages=[393],
        key_fifths=1,
        key_changes=[{"measure": 21, "fifths": 0}],
        meter=[3, 4],
        tempo=136,
        beat_unit=1,
        tempo_note="Firedel ≈ 132–140. Førespelet og fire omgangar med D.S. er skrivne ut; fjerde omgang brukar siste avslutning.",
        measures=_lan_iii_intro + _lan_iii_a * 3 + _lan_iii_last,
        repeats=[],
        book_system_starts=list(range(6, 134, 8)),
        slurs=[],
        bow_down=[],
    )
)
# Same toneartsskifte må følgja kvar omgang; føresegna i boka er eit lokalt
# oppløysingsteikn, ikkje ei varig omstemming av heile avspelinga.
_l3 = tracks[-1]
_l3["key_changes"] = [{"measure": 6 + 32 * r, "fifths": 1} for r in range(4)] + [
    {"measure": 21 + 32 * r, "fifths": 0} for r in range(4)
]
# Siste D i 1.–3. avslutning kjem etter nytt F-kryss til neste omgang.

_lan_iv_intro = bars(
    "G5:1 F#5:1 E5:1", "E5:1 D5:1 B4:1", "D5:1 C5:1 A4:1", "G4:3", "G4:1 B4:1 C5:1"
)
_lan_iv_a = bars(
    "D5:1 B4:1 G4:1",
    "G4:1 F#4:1 G4:1",
    "E4:3",
    "E4:1 F#4:1 G4:1",
    "D4:1 B3:1 D4:1",
    "G4:1 F#4:1 G4:1",
    "A4:1 C5:1 B4:1",
    "A4:1 B4:1 C5:1",
    "D5:1 B4:1 G4:1",
    "F#4:1.5 E4:.5 F#4:1",
    "G4:3",
    "G5:1 F#5:1 E5:1",
    "E5:1 D5:1 B4:1",
    "D5:1 C5:1 A4:1",
    "G4:3",
    "G4:2 D4:1",
    "A4:1.5 A4:.5 A4:1",
    "A4:2 D4:1",
    "B4:1.5 B4:.5 B4:1",
    "B4:2 A4:1",
    "G4:3",
    "A4:2 A#4:1",
    "B4:3",
    "B4:2 A4:1",
    "G4:1 F#4:1 E4:1",
    "D4:1 C4:1 B3:1",
    "A3:1 B3:1 C4:1",
    "A4:2 G4:1",
    "F#4:1 E4:1 D4:1",
    "C4:1 B3:1 A3:1",
    "G3:1 B3:1 C4:1",
    "D4:1 B3:1 C4:1",
    "D4:1 A4:1.5 G4:.5",
    "F#4:1.5 E4:.5 F#4:1",
    "G4:3",
    "G5:1 F#5:1 E5:1",
    "E5:1 D5:1 B4:1",
    "D5:1 C5:1 A4:1",
    "G4:3",
    "G4:1 B4:1 C5:1",
)
_lan_iv_last = deepcopy(_lan_iv_a)
_lan_iv_last[-2:] = bars("G4:1 B4:1 D5:1", "G5:1 R:1 R:1")
tracks.append(
    dict(
        id="nft-083-tur-4",
        number=83,
        title="Lanciers – tur IV",
        source_pages=[393],
        key_fifths=1,
        meter=[3, 4],
        tempo=136,
        beat_unit=1,
        tempo_note="Firedel ≈ 132–140. Førespel og fire omgangar; D.S. og fjerde avslutning er skrivne ut.",
        measures=_lan_iv_intro + _lan_iv_a * 3 + _lan_iv_last,
        repeats=[],
        ties=[
            {"from": [a, 0], "to": [a + 1, 0]}
            for a in [3]
            + [5 + 40 * r + m for r in range(4) for m in [2, 14, 22]]
            + [5 + 40 * r + 38 for r in range(3)]
        ],
        book_system_starts=list(range(6, 166, 8)),
        slurs=[],
        bow_down=[(0, 0)],
    )
)

_lan_ii_intro = bars(
    "D4:.125 E4:.375 F#4:.25",
    "G4:.375 E5:.125 D5:.375 C5:.125 B4:.375 A4:.125 G4:.5",
    "B4:1 G5:.375 D4:.125 E4:.375 F#4:.125",
)
_lan_ii_a = bars(
    "G4:.5 G4:.5 F#4:.375 D4:.125 E4:.375 F#4:.125",
    "G4:.5 G4:.5 F#4:.375 D4:.125 E4:.375 F#4:.125",
    "G4:.5 A4:.375 B4:.125 C5:.375 B4:.125 A4:.375 G4:.125",
    "F#4:.375 G4:.125 A4:.375 B4:.125 A4:.375 D4:.125 E4:.375 F#4:.125",
    "G4:.5 G4:.5 F#4:.375 D4:.125 E4:.375 F#4:.125",
    "G4:.5 G4:.5 F#4:.375 D4:.125 E4:.375 F#4:.125",
    "G4:.5 A4:.375 B4:.125 A4:.375 G4:.125 F#4:.375 A4:.125",
    "G4:.5 B4:.5 G4:.375 D4:.25 E4:.25 F#4:.125",
)
_lan_ii_second = bar("G4:.5 B4:.5 G4:.5 R:.5")
_lan_ii_b = bars(
    "A4:.5 D5:.5 D5:1",
    "D5:.375 C5:.125 B4:.375 A4:.125 G4:.75 B4:.25",
    "A4:.5 D4:.5 D4:.5 E4:.375 F#4:.125",
    "G4:.375 G4:.125 G4:.375 G4:.125 G4:.375 B4:.125 A4:.375 G4:.125",
    "A4:.5 D5:.5 D5:.75 E5:.25",
    "D5:.375 C5:.125 B4:.375 A4:.125 G4:.5 E5:.5",
    "D5:.75 E5:.25 D5:.375 C5:.125 B4:.375 A4:.125",
    "G4:.5 R:.5 G5:.375 D4:.125 E4:.375 F#4:.125",
)
_lan_ii_all = deepcopy(_lan_ii_intro)
_lan_ii_grace = []
_lan_ii_ties = []
for _round in range(4):
    _base = len(_lan_ii_all)
    _lan_ii_all += (
        deepcopy(_lan_ii_a)
        + deepcopy(_lan_ii_a[:7])
        + [_lan_ii_second]
        + deepcopy(_lan_ii_b)
    )
    for _m in [0, 1, 4, 5, 8, 9, 12, 13]:
        _lan_ii_grace.append(
            {"before": [_base + _m, 2], "pitch": "G4", "type": "eighth"}
        )
    _lan_ii_ties.append({"from": [_base + 16, 2], "to": [_base + 17, 0]})
_lan_ii_all[-1] = bar("G4:.5 R:.5 G5:.5 R:.5")
tracks.append(
    dict(
        id="nft-083-tur-2",
        number=83,
        title="Lanciers – tur II",
        source_pages=[392],
        key_fifths=1,
        meter=[2, 4],
        tempo=76,
        beat_unit=1,
        tempo_note="Firedel ≈ 72–80. Førespel og fire omgangar med trykte repetisjonar; siste omgang har fjerde avslutning. D.S. er skriven ut.",
        measures=_lan_ii_all,
        repeats=[],
        grace_notes=_lan_ii_grace,
        ties=_lan_ii_ties,
        book_system_starts=list(range(4, 100, 6)),
        slurs=[],
        bow_down=[(2, 1)],
        bow_up=[(0, 0)],
    )
)

_lan_v_intro = bars(
    "D4:.5 B4:.5 G4:.5 B4:.5",
    "G4:1 B4:.5 D5:.5",
    "E4:1 G4:.5 B4:.5",
    "G4:1 B4:.5 D5:.5",
    "D5:.75 E5:.25 D5:.5 C5:.5",
    "B4:.5 A4:.5 G4:.5 F#4:.5",
    "D4:1 G4:1",
    "B4:1 D5:.75 E5:.25",
)
_lan_v_a = bars(
    "E5:.375 D#5:.125 E5:.375 F#5:.125 E5:.375 D5:.125 C5:.375 B4:.125",
    "G4:.5 G4:.5 G4:.375 F#4:.125 G4:.375 A4:.125",
    "B4:.5 B4:.5 B4:.375 D5:.125 C5:.375 B4:.125",
    "A4:.5 A4:.5 A4:1",
    "E5:.375 D#5:.125 E5:.375 F#5:.125 E5:.375 D5:.125 C5:.375 B4:.125",
    "G4:.5 G4:.5 G4:.375 F#4:.125 G4:.375 A4:.125",
    "B4:.5 B4:.5 A4:.75 F#4:.25",
    "G4:.5 G4:.5 G4:1",
)
_lan_v_b = bars(
    "G4:.5 F#4:.25 G4:.25 B4:.5 A4:.25 G4:.25",
    "F#4:.375 G4:.125 A4:.375 F#4:.125 D4:1",
    "G4:.5 F#4:.25 G4:.25 B4:.5 A4:.25 G4:.25",
    "F#4:.375 G4:.125 A4:.375 F#4:.125 D4:1",
    "D5:.375 C5:.125 B4:.375 C5:.125 D5:.5 G5:.5",
    "D5:.375 C5:.125 B4:.375 C5:.125 D5:.5 E5:.5",
    "D5:.75 E5:.25 D5:.375 C5:.125 B4:.375 A4:.125",
    "G4:.5 R:.5 G5:.5 B4:.375 C5:.125",
)
tracks.append(
    dict(
        id="nft-083-tur-5",
        number=83,
        title="Lanciers – tur V",
        source_pages=[394],
        key_fifths=1,
        meter=[2, 4],
        tempo=84,
        beat_unit=1,
        tempo_note="Firedel ≈ 80–88. Førespel, fyrste tema to gonger, andre tema, D.S. til Fine. D.S. er skriven ut.",
        measures=_lan_v_intro + _lan_v_a * 2 + _lan_v_b + _lan_v_a,
        repeats=[],
        book_system_starts=list(range(9, 41, 4)),
        slurs=[],
        bow_down=[(0, 0), (8, 0), (12, 0), (24, 0), (26, 0), (28, 0)],
    )
)

_kva_i = bars(
    "E4:.5 C#4:.25 C#4:.25 C#4:.5 A4:.25 A4:.25",
    "A4:.5 E4:.25 E4:.25 E4:.5 C#5:.25 C#5:.25",
    "C#5:.5 B4:.5 A4:.5 G#4:.5",
    "D#4:1 E4:.5 F#5:.25 F#5:.25",
    "F#5:.5 B4:.25 B4:.25 B4:.5 E5:.25 E5:.25",
    "E5:.5 A4:.25 A4:.25 A4:.5 E4:.25 F#4:.25",
    "G#4:.25 A4:.25 B4:.25 C#5:.25 D5:.25 E5:.25 F#5:.25 G#5:.25",
    "A5:.5 R:.5 A5:.5 R:.5",
    "E5:1 D#5:.5 E5:.5",
    "B#4:.5 C#5:.5 A4:.5 G#4:.5",
    "A4:.5 C#5:.5 B4:.5 A4:.5",
    "A#4:1 B4:.5 R:.5",
    "D5:1 C#5:.5 D5:.5",
    "B4:.5 A#4:.5 B4:.5 E5:.5",
    "G#5:.5 F#5:.5 E5:.5 D5:.5",
    "B#4:1 C#5:.5 R:.5",
    "E5:1 D#5:.5 E5:.5",
    "E#5:1 F#5:.5 R:.5",
    "A5:1 F#5:.5 G#5:.5",
    "F#5:1 E5:.5 R:.5",
    "A5:1 A5:.75 A5:.25",
    "A5:.5 C#5:.5 E5:.5 A5:.5",
    "G#5:.375 F#5:.125 E5:.25 D5:.25 C#5:.25 B4:.25",
    "A4:.5 A4:.25 G#4:.25 A4:.5 E4:.25 E4:.25",
)
tracks.append(
    dict(
        id="nft-084-tur-1",
        number=84,
        title="Kvadrilje – tur I",
        source_pages=[394, 395],
        key_fifths=3,
        meter=[2, 4],
        tempo=92,
        beat_unit=1,
        tempo_note="Firedel ≈ 88–96. D.C. til Fine er skriven ut; fermaten i Fine er ikkje tidsforlengd.",
        measures=bars("E4:.25 E4:.25") + _kva_i + _kva_i[:8],
        repeats=[],
        grace_notes=[
            {"before": [m, n], "pitch": p, "type": "eighth"}
            for m, n, p in [(10, 2, "B4"), (14, 0, "C#5"), (24, 1, "B4")]
        ],
        book_system_starts=[2, 7, 13, 19, 25, 29],
        slurs=[],
        bow_down=[(0, 0)],
    )
)
tracks[-1]["measures"][23] = bar("G#5:.75 F#5:.25 E5:.25 D5:.25 C#5:.25 B4:.25")

_kva_ii = bars(
    "A4:.5 B4:.5 C#5:.5 D5:.5 E5:.5 E#5:.5",
    "F#5:1.5 F#5:.5 A5:.5 G5:.5",
    "F#5:1.5 E5:.5 G5:.5 F#5:.5",
    "E5:1.5 D5:.5 F#4:.5 G4:.5",
    "A4:.5 B4:.5 C#5:.5 D5:.5 E5:.5 F#5:.5",
    "B4:.5 E5:.5 F#5:.5 G5:.5 F#5:.5 E5:.5",
    "D5:.5 C#5:.5 B4:.5 A4:.5 B4:.5 C#5:.5",
    "D5:1 R:.5 D5:1 R:.5",
    "A4:1.5 G#4:.5 A4:.5 B4:.5",
    "A4:.5 F#5:.5 E5:.5 D5:1.5",
    "G4:1.5 F#4:.5 G4:.5 A4:.5",
    "G4:.5 E5:.5 D5:.5 C#5:1.5",
    "A4:1.5 G#4:.5 A4:.5 B4:.5",
    "A4:.5 F#5:.5 E5:.5 D5:1.5",
    "C#5:1.5 B4:.5 A4:.5 G#4:.5",
    "A4:.5 A4:.5 A4:.5 A4:.5 A4:.5 A4:.5",
    "G4:.5 F#5:.5 E5:.5 G4:.5 F#5:.5 E5:.5",
    "F#4:.5 E5:.5 D5:.5 F#4:.5 E5:.5 D5:.5",
    "C#5:.5 B4:.5 A4:.5 G4:.5 F#4:.5 E4:.5",
    "D4:.5 E4:.5 E#4:.5 F#4:1 G4:.5",
    "A4:.5 G5:.5 F#5:.5 A4:.5 G5:.5 F#5:.5",
    "G4:.5 F#5:.5 E5:.5 G4:.5 F#5:.5 E5:.5",
    "D5:.5 C#5:.5 B4:.5 A4:.5 G4:.5 F#4:.5",
    "E4:1.5 E4:.5",
)
tracks.append(
    dict(
        id="nft-084-tur-2",
        number=84,
        title="Kvadrilje – tur II",
        source_pages=[395],
        key_fifths=2,
        meter=[6, 8],
        tempo=71,
        beat_unit=1.5,
        tempo_note="Punktert firedel ≈ 66–76. D.C. til Fine er skriven ut.",
        measures=bars("F#4:.5 G4:.5") + _kva_ii + bars("F#4:.5 G4:.5") + _kva_ii[:8],
        partial_measures={25: 2, 26: 1},
        repeats=[],
        book_system_starts=[2, 8, 14, 20, 26, 30],
        slurs=[],
        bow_down=[(9, 0)],
        bow_up=[(0, 0)],
    )
)

_kva_iii = bars(
    "B4:.75 G4:.25 G4:.75 D5:.25",
    "D5:.75 B4:.25 B4:.75 G5:.25",
    "G5:.5 F#5:.5 E5:.5 D5:.5",
    "C#5:1 D5:.5 R:.5",
    "A5:.5 C#5:.25 C#5:.25 C#5:.5 A5:.5",
    "G5:.5 B4:.25 B4:.25 B4:.5 G5:.5",
    "F#5:.5 F#5:.25 E5:.25 F#5:.5 A5:.5",
    "G5:.5 R:.5 G5:.5 R:.5",
    "B4:1 A#4:.25 B4:.25 C5:.25 B4:.25",
    "G4:.5 B4:.5 D5:.5 G5:.5",
    "G5:.5 F#5:.5 E5:.5 D5:.5",
    "C5:1 A4:.5 R:.5",
    "A4:1 G#4:.25 A4:.25 B4:.25 A4:.25",
    "F#4:.5 A4:.5 C5:.5 D5:.5",
    "F#5:.5 E5:.5 D5:.5 C5:.5",
    "A#4:1 B4:.5 R:.5",
    "B4:1 A#4:.25 B4:.25 C5:.25 B4:.25",
    "G4:.5 B4:.5 E5:.5 G5:.5",
    "F#5:.5 E5:.5 D#5:.5 F#5:.5",
    "E5:1.5 R:.5",
    "F#4:1 E#4:.25 F#4:.25 G4:.25 F#4:.25",
    "D4:.5 F#4:.5 B4:.5 D5:.5",
    "F#5:.5 E5:.5 D5:.5 C5:.5",
    "B4:.25 B4:.25 B4:.5 B4:.5 B4:.5",
    "B4:.5 G4:.25 E4:.25 C4:.5 E4:.25 G4:.25",
    "B4:.5 G4:.25 B4:.25 D5:.5 B4:.25 D5:.25",
    "G5:.5 F#5:.25 E5:.25 D5:.5 C#5:.25 E5:.25",
    "D5:1 B4:.5 R:.5",
    "F#4:.5 F#4:.25 F#4:.25 F#4:.5 B4:.5",
    "G4:.5 G4:.25 G4:.25 G4:.5 B4:.5",
    "C#5:.5 C#5:.25 C#5:.25 C#5:.5 B4:.25 C#5:.25",
    "D5:.25 D4:.125 C#4:.125 D4:.25 E4:.25 F#4:.25 G4:.25 A4:.25",
)
tracks.append(
    dict(
        id="nft-084-tur-3",
        number=84,
        title="Kvadrilje – tur III",
        source_pages=[395],
        key_fifths=1,
        meter=[2, 4],
        tempo=92,
        beat_unit=1,
        tempo_note="Firedel ≈ 88–96. D.C. frå merket til Fine er skriven ut.",
        measures=bars("B4:.5") + _kva_iii + _kva_iii[:8],
        repeats=[],
        book_system_starts=[2, 8, 14, 20, 26, 30, 34, 38],
        slurs=[],
        bow_down=[(21, 0)],
        bow_up=[(0, 0), (24, 3), (24, 4)],
    )
)
tracks[-1]["measures"][32] = bar(
    "D5:.25 D4:.25 C#4:.25 D4:.25 E4:.25 F#4:.25 G4:.25 A4:.25"
)

_kva_iv_start = bars(
    "A5:.25 G5:.25 F#5:.25 G5:.25 E5:.25 A4:.25 G#4:.25 A4:.25",
    "G5:.25 F#5:.25 E5:.25 F#5:.25 D5:.25 A4:.25 G#4:.25 A4:.25",
    "A#4:.25 B4:.25 B#4:.25 C#5:.25 D5:.25 D#5:.25 E5:.25 E#5:.25",
    "F#5:1 D5:.25 A4:.25 G#4:.25 A4:.25",
)
_kva_iv = (
    _kva_iv_start
    + _kva_iv_start[:3]
    + bars(
        "F#5:.25 G5:.25 A5:.25 C#5:.25 D5:.5 R:.5",
        "F#5:1 E#5:.5 F#5:.5",
        "D5:.5 A4:.5 D5:.5 F#5:.5",
        "B5:1 A5:.5 G#5:.5",
        "B5:1 A5:.5 R:.5",
        "G5:1 F#5:.5 G5:.5",
        "E5:.5 D#5:.5 E5:.5 F#5:.5",
        "G5:.5 C#5:.5 D5:.5 E5:.5",
        "F#5:1 D5:.5 R:.5",
        "F#5:1 F#5:.75 F#5:.25",
        "F#5:.5 A5:.5 F#5:.5 D5:.5",
        "C#5:.5 F#4:.5 B4:.5 D5:.5",
        "C#5:.5 F#4:.25 F#4:.25 F#4:.5 F#4:.5",
        "F#5:1 F#5:.75 F#5:.25",
        "F#5:.5 A5:.5 F#5:.5 D5:.5",
        "C#5:.5 F#4:.5 B4:.5 D5:.5",
        "F#5:.5 R:.5 G5:1",
        "F#5:1 E#5:.5 F#5:.5",
        "D5:.5 A4:.5 D5:.5 F#5:.5",
        "B5:1 A5:.5 G#5:.5",
        "B5:1 A5:.5 R:.5",
        "G5:1 F#5:.5 G5:.5",
        "E5:.5 D#5:.5 E5:.5 F#5:.5",
        "G5:.5 A4:.5 D5:.5 E5:.5",
        "F#5:1 F#5:.25",
    )
)
tracks.append(
    dict(
        id="nft-084-tur-4",
        number=84,
        title="Kvadrilje – tur IV",
        source_pages=[396],
        key_fifths=2,
        meter=[2, 4],
        tempo=92,
        beat_unit=1,
        tempo_note="Firedel ≈ 88–96. D.C. til Fine er skriven ut; fermaten er ikkje tidsforlengd.",
        measures=bars("A4:.25 G#4:.25 A4:.25")
        + _kva_iv
        + bars("A4:.25 G#4:.25 A4:.25")
        + _kva_iv[:8],
        partial_measures={33: 1.25, 34: 0.75},
        repeats=[],
        book_system_starts=[2, 6, 10, 15, 20, 25, 30, 35, 39],
        slurs=[],
        bow_down=[(9, 0)],
        bow_up=[(0, 0)],
    )
)

_kva_v_a = bars(
    "E4:.5 D#4:.5 E4:.5 A4:.5 B4:.5 B#4:.5",
    "C#5:1.5 C#5:.5 A4:.5 C#5:.5",
    "F#5:1 E5:.5 D5:1 C#5:.5",
    "B4:1.5 B4:1 E4:.5",
    "E4:.5 D#4:.5 E4:.5 G#4:.5 A4:.5 A#4:.5",
    "B4:1.5 B4:.5 G#4:.5 B4:.5",
    "E5:1 D5:.5 B4:1 A#4:.5",
    "C#5:1.5 A4:1 E4:.5",
    "E4:.5 D#4:.5 E4:.5 A4:.5 B4:.5 B#4:.5",
    "C#5:1.5 C#5:.5 A4:.5 C#5:.5",
    "F#5:1 E5:.5 D5:1 C#5:.5",
    "F#4:1.5 F#4:1 F#4:.5",
    "D5:.5 C#5:.5 B4:.5 A4:.5 G#4:.5 F#4:.5",
    "E4:.5 F#4:.5 G#4:.5 A4:.5 B4:.5 C#5:.5",
    "B4:.5 C#5:.5 D5:.5 E5:.5 F#5:.5 G#5:.5",
    "A5:1 R:.5 A5:1 R:.5",
)
_kva_v_b = bars(
    "B4:.5 G#4:.5 E5:.5 D#5:1.5",
    "C#5:.5 B4:.5 A4:.5 G#4:1.5",
    "C#4:.5 E4:.5 G#4:.5 B4:1 A4:.5",
    "C#4:.5 D#4:.5 F#4:.5 A4:1 G#4:.5",
    "B4:.5 G#4:.5 F#5:.5 D#5:1.5",
    "C#5:.5 B4:.5 A4:.5 G#4:1.5",
    "C#4:.5 E4:.5 G#4:.5 F#4:1.5",
    "A#4:.5 G#4:.5 A#4:.5 B4:1 R:.5",
    "C#5:.5 B4:.5 A4:.5 G#4:.5 C#4:.5 E4:.5",
    "G#4:.5 E4:.5 G#4:.5 B4:.5 A#4:.5 B4:.5",
    "D#5:.5 E5:.5 F#5:.5 G#5:1.5",
)
tracks.append(
    dict(
        id="nft-084-tur-5",
        number=84,
        title="Kvadrilje – tur V",
        source_pages=[396],
        key_fifths=3,
        meter=[6, 8],
        tempo=71,
        beat_unit=1.5,
        tempo_note="Punktert firedel ≈ 66–76. Begge avslutningar og D.C. til Fine er skrivne ut.",
        measures=bars("E4:.5") + _kva_v_a + _kva_v_b + _kva_v_a,
        repeats=[],
        barlines=[
            (17, "left", dict(repeat="forward")),
            (22, "left", dict(ending="1", kind="start")),
            (24, "right", dict(ending="1", kind="stop")),
            (24, "right", dict(repeat="backward")),
            (25, "left", dict(ending="2", kind="start")),
            (27, "right", dict(ending="2", kind="stop")),
        ],
        grace_notes=[
            {"before": [m, 0], "pitch": "D4", "type": "eighth"}
            for m in [1, 5, 9, 28, 32, 36]
        ],
        ties=[
            {"from": [m, 0], "to": [m, 1]}
            for m in [2, 4, 6, 10, 12, 29, 31, 33, 37, 39]
        ],
        book_system_starts=[2, 7, 13, 18, 23, 28, 34, 40],
        slurs=[],
        bow_down=[(17, 0)],
        bow_up=[(0, 0)],
    )
)

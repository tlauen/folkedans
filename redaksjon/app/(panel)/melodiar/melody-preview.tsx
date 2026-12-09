"use client";
import { useEffect, useRef, useState } from "react";
declare global {
  interface Window {
    danseMelodiar: any;
    danseMelodiPlayer: any;
  }
}
let playerScript: Promise<void> | undefined;
function loadPlayer() {
  return (playerScript ??= new Promise<void>((resolve, reject) => {
    window.danseMelodiar = { root: new URL("/", location.href), groups: [] };
    const script = document.createElement("script");
    script.src = "/skript/notespelar.js?v=20261209-turdans";
    script.onload = () => resolve();
    script.onerror = () => {
      playerScript = undefined;
      reject(Error("Spelaren kunne ikkje lastast."));
    };
    document.head.append(script);
  }));
}
export default function MelodyPreview({
  scoreImages = [],
  xml,
  title,
  tempo,
  beatUnit,
  sourceUrl,
  optionalPickupDuration,
  bookSystemStarts,
  generation,
  instrument = "piano",
  contributor = "",
}: {
  scoreImages?: string[];
  xml: string;
  title: string;
  tempo: number;
  beatUnit: number;
  sourceUrl: string;
  optionalPickupDuration: number;
  bookSystemStarts: number[];
  generation?: { date: string; agent: string };
  instrument?: string;
  contributor?: string;
}) {
  const host = useRef<HTMLDivElement>(null),
    [error, setError] = useState("");
  useEffect(() => {
    let cancelled = false,
      player: any;
    loadPlayer()
      .then(() => {
        if (cancelled || !host.current) return;
        player = window.danseMelodiPlayer.mount(host.current, {
          id: "preview",
          title,
          preview: true,
          tracks: [
            {
              id: "preview",
              generation,
              instrument,
              contributor,
              preview_xml: xml,
              score_images: scoreImages,
              tempo,
              beat_unit: beatUnit,
              musicxml: "",
              source_url: sourceUrl,
              optional_pickup_duration: optionalPickupDuration,
              book_system_starts: bookSystemStarts,
            },
          ],
        });
      })
      .catch((e) => {
        if (!cancelled) setError(e.message);
      });
    return () => {
      cancelled = true;
      player?.destroy();
    };
  }, [
    xml,
    scoreImages,
    title,
    tempo,
    beatUnit,
    sourceUrl,
    optionalPickupDuration,
    bookSystemStarts,
    generation,
    instrument,
    contributor,
  ]);
  return (
    <>
      <link rel="stylesheet" href="/stilar/notespelar.css?v=20261206-2" />
      {error && <p role="alert">{error}</p>}
      <div ref={host} className="note-player" />
    </>
  );
}

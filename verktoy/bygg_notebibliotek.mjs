// One checked-in browser bundle is shared by Pages and the editorial preview.
import { build } from "esbuild";
import { mkdir, copyFile } from "node:fs/promises";
await mkdir("skript/vendor", { recursive: true });
await build({
  entryPoints: ["verktoy/notar-nettlesar.ts"],
  bundle: true,
  minify: true,
  format: "iife",
  target: "es2022",
  outfile: "skript/notar.js",
  legalComments: "eof",
});
await copyFile(
  "node_modules/opensheetmusicdisplay/build/opensheetmusicdisplay.min.js",
  "skript/vendor/osmd.min.js",
);
await copyFile(
  "node_modules/opensheetmusicdisplay/LICENSE",
  "skript/vendor/OSMD-LICENSE.txt",
);
await copyFile(
  "redaksjon/node_modules/fast-xml-parser/LICENSE",
  "skript/vendor/FAST-XML-PARSER-LICENSE.txt",
);
await mkdir("redaksjon/public/skript/vendor", { recursive: true });
for (const path of [
  "notar.js",
  "vendor/osmd.min.js",
  "vendor/OSMD-LICENSE.txt",
  "vendor/FAST-XML-PARSER-LICENSE.txt",
])
  await copyFile("skript/" + path, "redaksjon/public/skript/" + path);

await copyFile("skript/notespelar.js", "redaksjon/public/skript/notespelar.js");
await mkdir("redaksjon/public/stilar", { recursive: true });
await copyFile(
  "stilar/notespelar.css",
  "redaksjon/public/stilar/notespelar.css",
);
await mkdir("redaksjon/public/melodi/piano", { recursive: true });
const { readdir } = await import("node:fs/promises");
for (const file of await readdir("melodi/piano"))
  await copyFile(
    "melodi/piano/" + file,
    "redaksjon/public/melodi/piano/" + file,
  );

await mkdir("redaksjon/public/melodi/fele", { recursive: true });
for (const file of await readdir("melodi/fele")) await copyFile("melodi/fele/" + file,"redaksjon/public/melodi/fele/" + file);

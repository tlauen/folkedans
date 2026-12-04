import { test } from "node:test";
import assert from "node:assert/strict";
import { readGridPaste } from "../lib/dance-grid.ts";
test("Excel-utklipp: tabellar, tomme celler, sitat og linjeskift inne i celler", () => {
  assert.deepEqual(readGridPaste("Namn\tKjelde\t205\r\nNeste\t\t7\r\n"), [
    ["Namn", "Kjelde", "205"],
    ["Neste", "", "7"],
  ]);
  assert.deepEqual(readGridPaste('"To\nlenkjer"\t"Eit ""sitat"""\n'), [
    ["To\nlenkjer", 'Eit "sitat"'],
  ]);
  assert.throws(() => readGridPaste('"Uavslutta'), /uavslutta/);
  assert.throws(() => readGridPaste("x".repeat(8001)), /lange/);
});

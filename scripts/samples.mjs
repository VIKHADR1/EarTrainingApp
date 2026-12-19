// Original CC0 multisamples. Run with node scripts/samples.mjs.
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
const voices = {
  "Grand Piano": [1, 0.48, 0.27, 0.16, 0.11, 0.048, 0.065, 0.034, 0.027, 0.022, 0.012],
  "Electric Piano": [1, 0.21, 0.12, 0.022, 0.06, 0.009, 0.034],
  "Acoustic Guitar": [1, 0.65, 0.38, 0.19, 0.04, 0.12, 0.09, 0.08, 0.044, 0.032, 0.015],
  "Nylon Guitar": [1, 0.39, 0.28, 0.07, 0.04, 0.025, 0.04],
  "Clean Electric Guitar": [1, 0.7, 0.16, 0.34, 0.14, 0.085, 0.03, 0.06],
};
const rate = 24000,
  length = rate * 2;
const manifest = {};
let seed = 317;
mkdirSync("public/samples", { recursive: true });
for (const [name, amps] of Object.entries(voices)) {
  manifest[name] = [];
  for (const key of [36, 48, 60, 72, 84]) {
    const data = Buffer.alloc(44 + length * 2);
    data.write("RIFF");
    data.writeUInt32LE(data.length - 8, 4);
    data.write("WAVEfmt ", 8);
    data.writeUInt32LE(16, 16);
    data.writeUInt16LE(1, 20);
    data.writeUInt16LE(1, 22);
    data.writeUInt32LE(rate, 24);
    data.writeUInt32LE(rate * 2, 28);
    data.writeUInt16LE(2, 32);
    data.writeUInt16LE(16, 34);
    data.write("data", 36);
    data.writeUInt32LE(length * 2, 40);
    const guitar = name.includes("Guitar");
    const f = 440 * 2 ** ((key - 69) / 12);
    for (let i = 0; i < length; i++) {
      const t = i / rate;
      seed = (seed * 16807) % 2147483647;
      let y = (seed / 2147483647 - 0.5) * (guitar ? 0.22 : 0.06) * Math.exp(-130 * t);
      for (let j = 0; j < amps.length; j++) {
        const k = j + 1;
        if (f * k > rate * 0.45) break;
        const phase = 2 * Math.PI * f * k * t * (1 + (guitar ? 0.00001 : 0.000055) * (k * k - 1));
        const mod = name === "Electric Piano" ? 0.7 * Math.exp(-7 * t) * Math.sin(phase * 3) : 0;
        const wave =
          name === "Grand Piano"
            ? 0.68 * Math.sin(phase) + 0.32 * Math.sin(phase * 1.0012)
            : Math.sin(phase + mod);
        y += amps[j] * wave * Math.exp(-t * ((guitar ? 2.65 : 1.65) + j * 0.96 + f / 1650));
      }
      const envelope = (1 - Math.exp(-t * (guitar ? 700 : 280))) * Math.min(1, (2 - t) * 16);
      data.writeInt16LE(Math.round(26000 * Math.tanh(y * 0.75) * envelope), 44 + i * 2);
    }
    const hash = createHash("sha256").update(data).digest("hex");
    const file = hash.slice(0, 16) + ".wav";
    writeFileSync("public/samples/" + file, data);
    manifest[name].push({ key, hash, file });
  }
}
writeFileSync("src/audio/samples.json", JSON.stringify(manifest, null, 2) + "\n");

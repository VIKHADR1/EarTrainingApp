import type * as Tone from "./engine";
import samples from "./samples.json";
import { guitarShape } from "./guitar";

export const instruments = Object.keys(samples);
const cache = new Map<string, Promise<Record<number, AudioBuffer>>>();
let active: Tone.Sampler | undefined;
let epoch = 0;
let drums: Tone.MembraneSynth | undefined;

let engine: typeof Tone | undefined;
async function loadEngine() {
  return (engine ??= await import("./engine"));
}
export function unlock() {
  // Start synchronously during the tap when the exercise has preloaded.
  return engine ? engine.start() : loadEngine().then((audio) => audio.start());
}
export function stop() {
  epoch++;
  // A sequence can include future attacks. Disconnect its entire output on exit.
  active?.dispose();
  active = undefined;
  drums?.dispose();
  drums = undefined;
}
export function preload(instrument: string) {
  const current = cache.get(instrument);
  if (current) return current;
  const loading = load(instrument).catch((e) => {
    cache.delete(instrument);
    throw e;
  });
  cache.set(instrument, loading);
  return loading;
}
async function load(instrument: string) {
  const Tone = await loadEngine();
  const bank = samples[instrument as keyof typeof samples];
  const buffers: Record<number, AudioBuffer> = {};
  await Promise.all(
    bank.map(async ({ key, file, hash }) => {
      if (!/^[a-f0-9]{16}\.wav$/.test(file)) throw Error("Invalid sample");
      const response = await fetch(import.meta.env.BASE_URL + "samples/" + file);
      if (!response.ok) throw Error("Missing instrument");
      const bytes = await response.arrayBuffer();
      const checksum = await crypto.subtle.digest("SHA-256", bytes);
      if (
        [...new Uint8Array(checksum)].map((n) => n.toString(16).padStart(2, "0")).join("") !== hash
      )
        throw Error("Invalid sample");
      buffers[key] = await Tone.getContext().decodeAudioData(bytes);
    }),
  );
  return buffers;
}
export type Playback = {
  bpm: number;
  volume: number;
  beats?: number;
  harmony?: boolean;
  bass?: boolean;
  drums?: boolean;
  pick?: boolean;
};
export async function sound(sequence: number[][], instrument: string, options: Playback) {
  stop();
  const id = epoch;
  await unlock();
  const Tone = await loadEngine();
  const buffers = await preload(instrument);
  if (id !== epoch) return 0;
  const sampler = new Tone.Sampler({ urls: buffers, release: 0.09 }).toDestination();
  active = sampler;
  const step = (60 / options.bpm) * (options.beats ?? 1);
  const start = Tone.now() + 0.05;
  const guitar = instrument.includes("Guitar");
  if (options.drums) drums = new Tone.MembraneSynth({ volume: -21 }).toDestination();
  sequence.forEach((group, i) => {
    if (!group.length) return;
    const chord = options.harmony && guitar && group.length >= 3;
    const pitches = options.bass ? [Math.min(...group)] : chord ? guitarShape(group) : group;
    const direction = chord && i % 2 === 1 && !options.pick ? [...pitches].reverse() : pitches;
    direction.forEach((m, j) => {
      const offset = options.pick
        ? (step * j) / pitches.length
        : chord
          ? j * 0.017 + (j % 2) * 0.003
          : 0;
      const velocity =
        ((options.volume / 100) * (chord ? 0.92 - 0.04 * j : 0.94)) / Math.sqrt(pitches.length);
      const hz = 440 * 2 ** ((m - 69) / 12);
      sampler.triggerAttackRelease(
        hz,
        Math.min(1.55, step * 0.91 - offset),
        start + i * step + offset,
        velocity,
      );
    });
    if (drums)
      for (let beat = 0; beat < (options.beats ?? 1); beat++)
        drums.triggerAttackRelease(
          beat ? "G2" : "C2",
          0.05,
          start + i * step + (beat * 60) / options.bpm,
          options.volume / 100,
        );
  });
  return (start - Tone.immediate() + sequence.length * step + 0.09) * 1000;
}

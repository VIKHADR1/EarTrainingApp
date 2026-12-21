import { useState } from "react";
import Icon from "../design-system/Icon";
import { instruments } from "../audio/player";
import { notes } from "./tracks";

const whiteKeys = [48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72];
const shortcuts = "awsedftgyhujk";
const pitchName = (midi: number) => notes[midi % 12] + (Math.floor(midi / 12) - 1);

export type Audition = { instrument: string; volume: number };
type Props = {
  active: boolean;
  stop: () => void;
  play: (pitch: number, voice: Audition) => void;
  initialVolume: number;
};

export default function PitchCover({ active, play, stop, initialVolume }: Props) {
  const [pitch, setPitch] = useState(60);
  const [strike, setStrike] = useState(0);
  const [instrument, setInstrument] = useState(instruments[0]);
  const [volume, setVolume] = useState(initialVolume);
  const [muted, setMuted] = useState(false);
  const name = pitchName(pitch);
  function hit(midi: number) {
    setPitch(midi);
    setStrike((n) => n + 1);
    play(midi, { instrument, volume: muted ? 0 : volume });
  }
  function step(by: number) {
    const choices = window.matchMedia("(max-width: 640px)").matches
      ? whiteKeys.slice(7)
      : whiteKeys;
    const key =
      by > 0
        ? (choices.find((n) => n > pitch) ?? choices[0])
        : (choices.filter((n) => n < pitch).at(-1) ?? choices[choices.length - 1]);
    hit(key);
  }
  function keyButton(n: number, black = false) {
    const label = pitchName(n);
    return (
      <button
        type="button"
        aria-label={"Play " + label}
        data-current={pitch === n}
        className={black ? "sharp-key" : "ivory-key"}
        onClick={() => hit(n)}
      >
        {!black && <span>{label.startsWith("C") ? label : notes[n % 12]}</span>}
        {strike > 0 && pitch === n && (
          <i aria-hidden="true" key={strike}>
            {label}
          </i>
        )}
      </button>
    );
  }
  return (
    <div
      role="group"
      aria-label="Pitch player"
      className={"keybed " + (active ? "hearing" : "")}
      onKeyDown={(e) => {
        if (
          !(e.target instanceof HTMLButtonElement) ||
          e.altKey ||
          e.ctrlKey ||
          e.metaKey ||
          e.repeat
        )
          return;
        const i = shortcuts.indexOf(e.key.toLowerCase());
        if (i !== -1 && e.key.length === 1) {
          e.preventDefault();
          hit(60 + i);
        }
      }}
    >
      <div className="deck">
        <label className="voice">
          <Icon name="keyboard" size={20} />
          <select
            aria-label="Preview instrument"
            value={instrument}
            onChange={(e) => {
              stop();
              setInstrument(e.target.value);
            }}
          >
            {instruments.map((i) => (
              <option key={i}>{i}</option>
            ))}
          </select>
          <Icon name="chevron" size={16} />
        </label>
        <div className="transport">
          <button onClick={() => step(-1)} aria-label="Previous pitch">
            <Icon name="left" size={18} />
          </button>
          <button
            className="audition"
            aria-label={
              active ? "Stop playback" : pitch === 60 ? "Play middle C" : "Replay " + name
            }
            onClick={() => (active ? stop() : hit(pitch))}
          >
            <Icon name={active ? "pause" : "play"} size={17} />
          </button>
          <div aria-live="polite" className="pitch-info">
            <div key={pitch}>
              <b>{name}</b>
              <small>{(440 * 2 ** ((pitch - 69) / 12)).toFixed(2)} Hz</small>
            </div>
          </div>
          <div className="soundbars" aria-hidden="true">
            {Array.from({ length: 23 }, (_, i) => (
              <i
                key={i}
                style={{
                  height:
                    3 +
                    Math.abs(Math.sin(i * 1.54 + pitch * 0.24 + i * i * 0.11)) *
                      (5 + 17 * Math.sin((i * Math.PI) / 23)),
                  animationDelay: -i * 0.09 + "s",
                }}
              />
            ))}
          </div>
          <button onClick={() => step(1)} aria-label="Next pitch">
            <Icon name="right" size={18} />
          </button>
        </div>
        <div className="output">
          <button
            aria-label={muted || !volume ? "Unmute piano" : "Mute piano"}
            onClick={() => {
              if (!volume) setVolume(65);
              setMuted(!muted && volume > 0);
              stop();
            }}
          >
            <Icon name={muted || !volume ? "muted" : "speaker"} />
          </button>
          <input
            type="range"
            min="0"
            max="100"
            aria-label="Preview volume"
            value={muted ? 0 : volume}
            onChange={(e) => {
              setMuted(false);
              setVolume(Number(e.target.value));
            }}
          />
        </div>
      </div>
      <div className="keys" aria-label="Piano keys" role="group">
        {whiteKeys.map((n, i) => (
          <div
            key={n}
            className="key-slot"
            style={{
              zIndex: whiteKeys.length - i,
              animationDelay: Math.abs(i - 7) * 0.04 + 0.2 + "s",
            }}
          >
            {keyButton(n)}
            {whiteKeys[i + 1] === n + 2 && keyButton(n + 1, true)}
          </div>
        ))}
      </div>
      <p className="key-hint">Use A to K for the white keys and W, E, T, Y, U for sharps.</p>
    </div>
  );
}

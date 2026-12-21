import { useState } from "react";
import Icon from "../design-system/Icon";
import SoundRibbon from "../design-system/SoundRibbon";
import { notes } from "./tracks";

const pitches = [0, 2, 4, 5, 7, 9, 11, 12];

export default function PitchCover({
  active,
  listen,
}: {
  active: boolean;
  listen: (id: string, tones: number[][]) => void;
}) {
  const [index, setIndex] = useState(0);
  const pitch = pitches[index];
  const name = notes[pitch % 12] + (pitch < 12 ? "4" : "5");
  function play(step: number) {
    const next = (index + step + pitches.length) % pitches.length;
    setIndex(next);
    listen("pitch-" + next, [[60 + pitches[next]]]);
  }
  return (
    <div
      className={"listening " + (active ? "hearing" : "")}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const box = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty(
          "--px",
          ((e.clientX - box.left) / box.width - 0.5) * 30 + "px",
        );
        e.currentTarget.style.setProperty(
          "--py",
          ((e.clientY - box.top) / box.height - 0.5) * 24 + "px",
        );
      }}
      onPointerLeave={(e) => {
        e.currentTarget.style.removeProperty("--px");
        e.currentTarget.style.removeProperty("--py");
      }}
    >
      <SoundRibbon />
      <div className="cans">
        <img src="/headphones.webp" alt="" fetchPriority="high" draggable="false" />
      </div>
      <div className="flecks" aria-hidden="true">
        <Icon name="quaver" size={46} />
        <Icon name="beamed" size={53} />
        <i />
        <i />
        <i />
      </div>
      <div className="soundchip" role="group" aria-label="Pitch player">
        <button
          className="audition"
          onClick={() => play(0)}
          aria-label={active ? "Stop playback" : index === 0 ? "Play middle C" : "Play " + name}
        >
          <Icon name={active ? "pause" : "play"} size={21} />
        </button>
        <div className="soundbars" aria-hidden="true">
          {Array.from({ length: 24 }, (_, i) => (
            <i
              key={i}
              style={{
                height:
                  5 +
                  Math.abs(Math.sin(i * 1.62 + pitch * 0.24 + i * i * 0.11)) *
                    (6 + 26 * Math.sin((i * Math.PI) / 24)),
                animationDelay: -i * 0.09 + "s",
              }}
            />
          ))}
        </div>
        <div aria-live="polite" className="pitch-info">
          <div key={index}>
            <b>{name}</b>
            <small>{(440 * 2 ** ((pitch - 9) / 12)).toFixed(2)} Hz</small>
          </div>
        </div>
        <button onClick={() => play(-1)} aria-label="Previous pitch">
          <Icon name="left" size={18} />
        </button>
        <button onClick={() => play(1)} aria-label="Next pitch">
          <Icon name="right" size={18} />
        </button>
      </div>
    </div>
  );
}

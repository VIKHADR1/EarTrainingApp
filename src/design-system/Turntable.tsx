import SoundRibbon from "./SoundRibbon";

export default function Turntable() {
  return (
    <div className="turntable" aria-hidden="true">
      <SoundRibbon />
      <svg viewBox="0 0 400 400" className="record">
        <circle cx="200" cy="200" r="191" fill="#061630" />
        {Array.from({ length: 38 }, (_, i) => (
          <circle
            key={i}
            cx="200"
            cy="200"
            r={78 + i * 2.9}
            fill="none"
            stroke={i % 9 === 0 ? "#417cd5" : "#1d3965"}
            strokeWidth={i % 9 === 0 ? 2 : 1}
          />
        ))}
        <circle cx="200" cy="200" r="72" fill="#d6efff" />
        <circle cx="200" cy="200" r="7" fill="#235bfa" />
        <path
          d="M173 169v13m14-24v29m13-40v35m13-21v20m13-13v11"
          stroke="#235bfa"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path d="M163 240q37 29 74 0" stroke="#235bfa" strokeWidth="3" fill="none" />
        <circle
          cx="200"
          cy="200"
          r="137"
          fill="none"
          stroke="#b3deff"
          strokeDasharray="46 40 12 332.4"
          strokeOpacity=".1"
          strokeWidth="98"
        />
      </svg>
      <svg viewBox="0 0 400 400" className="needle">
        <circle cx="366" cy="43" r="26" fill="#102959" />
        <path
          d="M366 43v144l-52 63"
          fill="none"
          stroke="#acdeff"
          strokeWidth="10"
          strokeLinejoin="round"
        />
        <circle cx="366" cy="43" r="14" fill="white" />
        <rect
          x="297"
          y="229"
          width="26"
          height="54"
          rx="6"
          transform="rotate(40,310,256)"
          fill="white"
        />
      </svg>
    </div>
  );
}

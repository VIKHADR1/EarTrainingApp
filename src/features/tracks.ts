export const notes = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
export const features = [
  { name: "Notes", icon: "note", desc: "Find your bearings in any key.", id: "notes" },
  { name: "Intervals", icon: "interval", desc: "Hear the space between notes.", id: "intervals" },
  { name: "Chords", icon: "chord", desc: "Recognize the color of a chord.", id: "chords" },
  {
    name: "Progressions",
    icon: "progression",
    desc: "Follow where the harmony goes.",
    id: "progressions",
  },
  {
    name: "Absolute Pitch",
    icon: "target",
    desc: "Name a note without a reference.",
    id: "absolute",
  },
];
export const tracks = [
  { ...features[0], name: "Notes in a Key" },
  { name: "Octaves", icon: "keyboard", desc: "Locate a pitch in its register.", id: "octaves" },
  ...features.slice(1),
  {
    name: "Fine Pitch",
    icon: "wave",
    desc: "Hear the smallest differences in tuning.",
    id: "fine",
  },
];

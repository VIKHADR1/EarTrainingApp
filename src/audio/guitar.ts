const tuning = [40, 45, 50, 55, 59, 64];
export function guitarShape(tones: number[]) {
  const pcs = new Set(tones.map((n) => n % 12));
  const bass = Math.min(...tones) % 12;
  for (let fret = 1; fret <= 16; fret++) {
    const shape: number[] = [];
    function visit(string: number): boolean {
      if (shape.length === pcs.size) return true;
      if (string === 6) return false;
      for (const offset of [0, fret, fret + 1, fret + 2, fret + 3]) {
        const pitch = tuning[string] + offset;
        if (
          !pcs.has(pitch % 12) ||
          (!shape.length && pitch % 12 !== bass) ||
          shape.some((n) => n >= pitch || n % 12 === pitch % 12)
        )
          continue;
        shape.push(pitch);
        if (visit(string + 1)) return true;
        shape.pop();
      }
      return visit(string + 1);
    }
    if (visit(0)) return shape;
  }
  return tones;
}

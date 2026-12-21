# Scheduling and mastery

See Adaptive.State, Adaptive.block, Plan.advance, Training.levels and practice.properties. Each recorded first attempt updates the relevant item counters from zero. Let x equal one for an unassisted correct answer and zero otherwise.

```text
a = 0.95*a + x
b = 0.95*b + 1 - x
p = (a + 1) / (a + b + 2)
f = clamp((slowMs - medianCorrectMs) / (slowMs - fastMs), 0, 1)
M = p * (0.8 + 0.2*f)
due = 1 - 2^(-daysSinceSeen / halfLife)
priority = 0.50*(1-M) + 0.25*due + 0.15*c + 0.10/sqrt(1+attempts)
```

Speed is zero without a correct answer. Default fast and slow references are 1500 and 6000 ms. The most frequent single wrong response divided by the last up to 20 presentations gives c. Half-life starts at one day. The effective daily value doubles at 80% or halves with a floor of one and is committed when the next practice date begins. Mastery requires M ≥ 0.85, 20 attempts and three practice days.

Each round draws from every unlocked target without replacement, weighted by adaptive priority. Familiar items receive a warm-up bonus and mastered items receive a due-review bonus. Newly unlocked choices join the first round immediately. With three or more choices, a round cannot start with the last answer of the preceding round. Two-choice judgments allow a repeated label on a new sound to prevent predictable alternation. Daily groups reserve coverage of each track.

The session remembers pitch sequences after grading. The generator retries a previously heard sequence up to 39 times. Fixed register questions have one possible pitch per label, so they rely on spacing instead.

At least five presentations and c ≥ 0.15 trigger six slow contrast items once per eligible item per session. A miss is scheduled again at offset three where the block, reserved contrasts and adjacent items permit. The last ten results step the difficulty up above 85% and down below 60%. Tempo and replay allowances adapt within the level. Keys, inversions, textures, melody and accompaniment also depend on the lesson stage and controls. See DECISIONS.md for differences from the plan.

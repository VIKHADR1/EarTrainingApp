# Aural design

Use the theme tokens in src/index.css and the responsive layouts in src/studio.css. Public Sans is served locally. The public pages use an illustrated listening demo, a sticky navigation bar and interactive track samples. The signed-in workspace pairs a desktop sidebar with bottom navigation on phones.

Keep keyboard focus visible, pair feedback colors with text and respect reduced motion. Check both themes at phone and desktop widths. Capture screenshots after entrance animations finish.

## Practice workspace

Desktop navigation stays in the sidebar. The top bar contains the theme toggle and profile shortcut. Animate the main content only so the phone navigation remains fixed to the viewport. Use goal-dial for the SVG progress circle to avoid the Tailwind ring utility.

Dark mode uses a deep indigo canvas, violet-tinted panels, violet actions, teal for higher accuracy and amber for lower accuracy. Charts always include numbers and text labels. The 7-day, 30-day and all-time filters cover the summary, track chart, comparisons and common mistakes. Response time, benchmarks and overall mastery have individually labeled time windows. Tracks need five attempts each for a comparison. Ties share the same rank.

The avatar opens Profile. The optional username is unique without regard to case. Email remains the sign-in identifier. The browser crops photos to a centered 160-pixel square and re-encodes them before upload. The API accepts only a bounded JPEG thumbnail. Audio playback, goal, time zone, theme and motion preferences are saved per account. Download practice data exports the learner's progress as JSON.

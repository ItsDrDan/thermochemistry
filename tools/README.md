# Thermochemistry checks

`NODE_PATH=/path/to/node_modules node tools/check-deeplink.js` (needs Playwright): deep links at phone and desktop sizes.

`node tools/check-mathfmt.js [n]` (default n = 120 per topic; v36): runs the page's script in Node (no browser), generates questions in every topic for CHEM 3A and CHEM 1A, and puts every student-facing text through the page's own chain (`notationHTML()`, then `mT` for titles, stories, prompts, labels, options, hints and the solution map, or `mD` for worked steps, feedback and reaction boxes), which use the shared `games/brand/mathfmt.v1.js`. Fails if `ddMath.verify()` says the wording changed, if a centered equation is empty, holds block content or sits inside a button, if a fraction has an empty part, if a phase label, a unit after a number, an element in a formula or a non-variable is italic, or if a stand-alone reaction box is not centered. Needs the `games` clone next to this repo.

Changelog: v36 (2026-12-08) OpenStax-style equations: each worked line in the math boxes on its own centered line (reactions too), stacked fractions for a ÷ b, italic q, m, c, w, n, x, T and ΔH/ΔU/ΔT/ΔV/ΔE, P and C only as variables (PΔV, C_cal); T_f, T_i, q₁…, P_ext as subscripts; long sums and reactions wrap before "+" on a phone. Display only. Hess's law card board unchanged.

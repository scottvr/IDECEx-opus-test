# Tests

Run them all with `node --test` from the root of the repo.

- `distribution.test.js` covers how results are grouped, counted and labeled in the distribution chart.
- `equation.test.js` covers the equations of both models, along with their defaults, input ranges, random values and how results are shown and explained.
- `page.test.js` covers the page as a user works with it, by running `calc.js` and `index.html` in a small stand-in for a browser.
- `traces.test.js` covers starting, selecting and deleting traces, including the limit on how many there can be.

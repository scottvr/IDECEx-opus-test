# Working on IDECEx

A static page in `web/`. There are no dependencies to install and no build step. Do not add either.

- **Serve the page:** `python3 -m http.server 8000 --directory web`, then open http://localhost:8000/. Opening `web/index.html` as a file does not work, because browsers load modules only over HTTP. The charts come from a CDN, so they need a network connection.
- **Run the tests:** `node --test` from the root of the repo, with Node.js 20 or later.

`web/js/equation.js` has the equations, input ranges and random values, and uses nothing from the browser, so that `test/` can import it. `web/js/traces.js` does the same for the list of traces, and `web/js/distribution.js` for the data of the distribution chart. `web/js/calc.js` connects them to the page, and `web/js/visualizations.js` draws the charts. `package.json` only tells Node.js that the `.js` files are modules.

# Tasks

Unchecked boxes are work this project wants. A box is checked by the pull request that does the work, and counts once that is merged. Workers pick an available box at random. If a task depends on others, start each of those with a name in parentheses, such as `(reader)`, and give the task a line of its own that lists them, such as `Needs: reader, fixtures`. It waits until they are merged. Every other task must be workable on its own, in any order. Boxes nested in another box are the steps of one task, which one worker does from top to bottom.

Write the outcome, and how a reviewer can tell it was achieved. Leave a blank line between tasks. To reword a task somebody has already claimed, talk to them first.

Replace the example below with your own headings and boxes. Workers ignore it, because it is in a code block.

```markdown
## Parser

- [ ] Accept CRLF input. LF and CRLF fixtures should produce identical records.

- [ ] Preserve empty fields at the end of a record. A fixture with two of them reads and writes back unchanged.
```

## Foundation

- [x] (base) Make the calculator on `main` work, by bringing in the `rare-earth` branch. Today `web/index.html` on `main` fails on load with "Cannot use import statement outside a module" and never calculates N. Merge `origin/rare-earth`, and where the two conflict in `web/js/calc.js`, keep the behavior of `rare-earth`. It has to be a real merge commit, so that `git merge-base --is-ancestor origin/rare-earth HEAD` succeeds on the result branch, and the `rare-earth` branch itself does not change. Leave the README and the workq files as they are on `main`. Served over local HTTP, the page loads without console errors, shows N = 0.0200 for the defaults, draws the four charts, and switches between the Drake and Rare Earth models. <!-- workq:wq-feca6eb8 -->

- [x] (tests) Add automated tests and a short `AGENTS.md`. The equation solving, input ranges and random values can be imported without a browser, and the page uses that same code and behaves as before. `node --test` passes from the root of the repo with no packages to install and no build step. The tests solve for every variable in both models and cover division by zero. `AGENTS.md` says how to serve the page and run the tests, and that the project has no dependencies to install and no build step.
  Needs: base <!-- workq:wq-7db629ba -->

## Calculator

- [x] (random) Randomize never produces a value that the page or browser complains about (issue #1). Every random value lies within the range that validation accepts and fits its field's `step`. A value that the app calculated, or that a user typed within the accepted range, gives no browser hint about the nearest valid value either, and the arrows still move each field by a sensible amount. Randomize also works when solving for a variable other than N, where it now throws a TypeError because N has no random range. Tests cover the random values for every variable, and randomizing while solving for something other than N.
  Needs: tests <!-- workq:wq-ebbf396f -->

- [x] (results) Show solved values honestly. Solving for a fraction can give a result above 1, which is now shown as if it were fine: the page says plainly that no valid value of that variable gives the chosen N, and the message goes away once the result is valid again. A small result that is not zero is never shown as 0.0000. Tests cover an impossible fraction and a very small result.
  Needs: random <!-- workq:wq-58cb21a2 -->

- [x] (traces) Let people go on after five traces. At the limit, the page says to clear a trace to start a new one, but clearing only empties the trace, so a new one still cannot be started. After following what the page says at the limit, a user can start a new trace, the selector lists exactly the traces that exist, each with a distinct name, and the charts show the selected one. Tests cover reaching the limit and getting past it.
  Needs: tests <!-- workq:wq-6afe9fac -->

- [x] (charts) Label the distribution chart truthfully. With only one calculation, or several with the same N, its legend now says "undefined"; the legend and the axis titles are always meaningful text. It shows how many calculations fall in each range of N, but its axis says "Probability": the axis says what is shown. Its N labels are short and readable, never like 0.020000000000000004. Chart.js is loaded from the same CDN at the exact version that the page gets today, so that a new release cannot break the page. Tests cover the chart's data for one calculation, several equal ones and several different ones. <!-- workq:wq-f3a011ef -->

## Rare Earth model

- [x] (factors) Add the three Rare Earth factors that the README lists and the page lacks: f_jm, f_me and f_ac. In that model each has an input, a label with a tooltip, a lock, a default, a random range and a place in the solve-for list, and counts in the result. They are hidden and have no effect in the Drake model. Tests solve for each of them.
  Needs: results <!-- workq:wq-efb146e6 -->

## Docs

- [ ] (readme-tests) Say in `README.md` how to run the tests.
  Why: only `AGENTS.md` says it now, and people do not look there.
  Not part of this: changing the tests or the page.
  Done when:
  - [ ] `README.md` has a short section "Tests" with the command, and says what has to be installed for it.
  - [ ] The command has been run as written there, and the pull request says with what result.

- [ ] (readme-serve) Say in `README.md` how to look at the page on one's own computer.
  Why: opening `web/index.html` as a file does not work, and only `AGENTS.md` says what does.
  Not part of this: changing the page, and the section about tests, which another pull request adds.
  Done when:
  - [ ] `README.md` has a short section "Run it locally" with the command and the address to open.
  - [ ] The command has been run and the address answered, and the pull request says so. The server has been stopped again.

- [x] (test-overview) Add `test/README.md` with one line for each test file.
  Why: a new contributor cannot see which file tests what without opening them all.
  Not part of this: changing a test or the main `README.md`.
  Done when: <!-- workq:wq-96245808 -->
  - [x] `test/README.md` names every test file in `test/` with one short sentence about what it covers.
  - [x] The tests have been run, and the pull request says with what result.

<!-- end of tasks -->

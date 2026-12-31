import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { maxTraces } from "../web/js/traces.js";

// Just enough of a browser to run calc.js. Elements exist only if index.html has
// their ID. The charts record what they were last asked to draw. Each load has an
// address of its own, because Node.js runs a module only once per address.
let loads = 0;
async function loadPage() {
    const html = readFileSync(new URL("../web/index.html", import.meta.url), "utf8");
    const elements = {};
    const makeElement = () => {
        const listeners = {};
        return {
            style: {}, children: [], value: "",
            set innerHTML(_) { this.children = []; },
            appendChild(child) { this.children.push(child); },
            addEventListener(type, listener) { listeners[type] = listener; },
            fire(type) { listeners[type]?.call(this, { target: this }); },
            click() { if (!this.disabled) this.fire("click"); },
            getContext: () => ({}),
            querySelector: () => null
        };
    };
    for (const [, id] of html.matchAll(/\bid="([^"]+)"/g)) elements[id] = makeElement();
    elements["solve-for-select"].value = "N";

    const drawn = {};
    globalThis.Chart = class {
        constructor(_, config) { drawn[config.type] = config.data; }
        destroy() {}
    };
    globalThis.Plotly = {
        newPlot(id, data) { drawn[id] = data[0]; },
        purge(id) { delete drawn[id]; }
    };
    let ready;
    globalThis.document = {
        addEventListener: (_, listener) => { ready = listener; },
        getElementById: id => elements[id] ?? null,
        querySelector: makeElement,
        querySelectorAll: () => [],
        createElement: makeElement
    };
    await import(`../web/js/calc.js?load=${++loads}`);
    ready();
    return { elements, drawn };
}

test("on the page, following the message at the limit allows a new trace", async t => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const { elements, drawn } = await loadPage();
    const button = name => elements[`${name}-trace-button`];
    const select = elements["trace-select"];
    const listed = () => select.children.map(option => option.textContent);
    const setStarRate = value => {
        elements.R_star_input.value = value;
        elements.R_star_input.fire("input");
    };
    const shown = () => drawn.variableRelationshipGraph.x;

    assert.equal(button("delete").disabled, true);
    setStarRate("11");
    for (let number = 2; number <= maxTraces; number++) {
        button("new").click();
        setStarRate(`${number}${number}`);
    }
    assert.equal(button("delete").disabled, false);

    button("new").click();
    assert.match(elements["message-container"].textContent, /Delete a trace to start a new one/);
    assert.equal(listed().length, maxTraces);

    select.value = "1";
    select.fire("change");
    assert.equal(shown().at(-1), 22);

    button("delete").click();
    assert.deepEqual(listed(), ["Trace 1", "Trace 3", "Trace 4", "Trace 5"]);
    assert.equal(listed()[select.value], "Trace 3");
    assert.equal(shown().at(-1), 33);
    assert.equal(drawn.bar.datasets[0].data[0], 33);

    button("new").click();
    assert.deepEqual(listed(), ["Trace 1", "Trace 3", "Trace 4", "Trace 5", "Trace 6"]);
    assert.equal(listed()[select.value], "Trace 6");
    assert.deepEqual(shown(), [55]);

    for (const [index, rate] of [11, 33, 44, 55].entries()) {
        select.value = String(index);
        select.fire("change");
        assert.equal(shown().at(-1), rate);
    }

    while (!button("delete").disabled) button("delete").click();
    assert.equal(listed().length, 1);
});

// Loads the page and returns functions that act on it as a user would.
async function openCalculator(t) {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const { elements } = await loadPage();
    return {
        set(variable, value) {
            elements[`${variable}_input`].value = value;
            elements[`${variable}_input`].fire("input");
        },
        solveFor(variable) {
            elements["solve-for-select"].value = variable;
            elements["solve-for-select"].fire("change");
        },
        reset: () => elements["reset-button"].click(),
        shown: variable => elements[`${variable}_input`].value,
        message: () => elements["result-message"].textContent
    };
}

test("on the page, an impossible fraction is explained until the result is valid again", async t => {
    const page = await openCalculator(t);
    assert.equal(page.shown("N"), "0.0200");
    assert.equal(page.message(), "");

    page.solveFor("f_p");
    assert.equal(page.message(), "");
    page.set("N", "0.5");
    assert.equal(page.shown("f_p"), "5.0000");
    assert.match(page.message(), /No valid value of f_p gives the chosen N/);
    t.mock.timers.tick(60_000);
    assert.match(page.message(), /No valid value of f_p/);

    page.set("N", "0.05");
    assert.equal(page.shown("f_p"), "0.5000");
    assert.equal(page.message(), "");

    page.set("N", "0.5");
    page.solveFor("N");
    assert.equal(page.message(), "");

    page.reset();
    page.solveFor("f_l");
    page.set("N", "1");
    assert.match(page.message(), /f_l/);
    page.reset();
    assert.equal(page.message(), "");
});

test("on the page, dividing by zero is explained until the result is valid again", async t => {
    const page = await openCalculator(t);
    page.solveFor("L");
    page.set("f_c", "0");
    t.mock.timers.tick(60_000);
    assert.match(page.message(), /No value of L gives the chosen N/);
    page.set("f_c", "0.1");
    assert.equal(page.message(), "");
    assert.equal(page.shown("L"), "1000.0000");
});

test("on the page, a very small result is not shown as 0", async t => {
    const page = await openCalculator(t);
    page.set("f_i", "0.000001");
    assert.equal(page.shown("N"), "0.000002");
    page.set("f_i", "0");
    assert.equal(page.shown("N"), "0.0000");
});

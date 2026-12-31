import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TraceList, maxTraces } from "../web/js/traces.js";

const names = list => list.traces.map(trace => trace.name);

function fullList() {
    const list = new TraceList();
    while (list.start());
    return list;
}

test("traces can be started up to the limit", () => {
    const list = fullList();
    assert.equal(maxTraces, 5);
    assert.deepEqual(names(list), ["Trace 1", "Trace 2", "Trace 3", "Trace 4", "Trace 5"]);
    assert.equal(list.current.name, "Trace 5");
    assert.equal(list.start(), false);
    assert.equal(list.traces.length, maxTraces);
});

for (let index = 0; index < maxTraces; index++) {
    test(`deleting trace ${index + 1} at the limit makes room for one with a new name`, () => {
        const list = fullList();
        const deleted = list.traces[index];
        list.select(index);
        assert.equal(list.deleteCurrent(), true);
        assert.ok(!list.traces.includes(deleted));
        assert.equal(list.current, list.traces[Math.min(index, maxTraces - 2)]);
        assert.equal(list.start(), true);
        assert.equal(list.current.name, "Trace 6");
        assert.equal(new Set(names(list)).size, maxTraces);
        assert.equal(list.start(), false);
    });
}

test("the only trace cannot be deleted", () => {
    const list = new TraceList();
    list.start();
    assert.equal(list.deleteCurrent(), false);
    assert.deepEqual(names(list), ["Trace 1"]);
});

test("selecting a trace that does not exist changes nothing", () => {
    const list = fullList();
    for (const index of [-1, maxTraces, NaN]) {
        assert.equal(list.select(index), false);
        assert.equal(list.current.name, "Trace 5");
    }
});

// Just enough of a browser to run calc.js. Elements exist only if index.html has
// their ID. The charts record what they were last asked to draw.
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
    await import("../web/js/calc.js");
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

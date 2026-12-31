import test from "node:test";
import assert from "node:assert/strict";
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

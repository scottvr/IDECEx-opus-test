import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { distributionData, formatN } from "../web/js/distribution.js";
import { createOrUpdateProbabilityDistributionCurve } from "../web/js/visualizations.js";

const sum = counts => counts.reduce((total, count) => total + count, 0);

// The configuration the page gives Chart.js for these results.
function chartFor(nValues) {
    let config;
    globalThis.document = { getElementById: () => ({ getContext: () => ({}) }) };
    globalThis.Chart = class {
        constructor(_, given) { config = given; }
        destroy() {}
    };
    createOrUpdateProbabilityDistributionCurve(distributionData(nValues));
    return config;
}

test("one calculation is one group of one", () => {
    const { xValues, yValues } = distributionData([0.020000000000000004]);
    assert.deepEqual(xValues, ["0.02"]);
    assert.deepEqual(yValues, [1]);
});

test("several calculations with the same N are one group", () => {
    const { xValues, yValues } = distributionData([5, 5, 5]);
    assert.deepEqual(xValues, ["5"]);
    assert.deepEqual(yValues, [3]);
    assert.deepEqual(distributionData([1234.5]).xValues, ["1234.5"]);
    assert.deepEqual(distributionData([0, 0]).xValues, ["0"]);
});

test("results that differ only by a rounding error count as the same", () => {
    const { xValues, yValues } = distributionData([0.02, 0.020000000000000004]);
    assert.deepEqual(xValues, ["0.02"]);
    assert.deepEqual(yValues, [2]);
});

test("different results are counted in ten ranges, labeled with their middles", () => {
    const { xValues, yValues } = distributionData([0, 5, 15, 95, 100]);
    assert.deepEqual(xValues, ["5", "15", "25", "35", "45", "55", "65", "75", "85", "95"]);
    assert.deepEqual(yValues, [2, 1, 0, 0, 0, 0, 0, 0, 0, 2]);
});

test("every calculation is counted, and labels are short and distinct", () => {
    for (const nValues of [
        [0.1, 0.2, 0.1 + 0.2],
        [0.02, 0.020000000000000004, 1234.5],
        [1000, 1000.01],
        [1e-9, 3e-9],
        [0.02, 1e12]
    ]) {
        const { xValues, yValues } = distributionData(nValues);
        assert.equal(sum(yValues), nValues.length);
        assert.equal(new Set(xValues).size, 10);
        xValues.forEach(label => assert.ok(label.length <= 10, label));
    }
});

test("very large and very small N have short labels", () => {
    assert.equal(formatN(1234567890), "1.23e9");
    assert.equal(formatN(0.0000123456), "1.23e-5");
    assert.equal(formatN(0.00012345), "0.000123");
    assert.equal(formatN(1234), "1230");
});

test("the legend and axis titles say what the chart shows", () => {
    for (const nValues of [[0.02], [0.02, 0.02], [0.02, 3, 7]]) {
        const { data, options } = chartFor(nValues);
        assert.equal(data.datasets[0].label, "Distribution of N");
        assert.match(options.scales.x.title.text, /^N \(Number of detectable civilizations\)/);
        assert.equal(options.scales.y.title.text, "Number of calculations");
        assert.equal(sum(data.datasets[0].data), nValues.length);
    }
});

test("the page loads an exact version of Chart.js", () => {
    const html = readFileSync(new URL("../web/index.html", import.meta.url), "utf8");
    assert.match(html, /src="https:\/\/cdn\.jsdelivr\.net\/npm\/chart\.js@\d+\.\d+\.\d+"/);
});

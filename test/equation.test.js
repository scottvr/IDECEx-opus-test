import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
    allVariables,
    defaults,
    drakeVariables,
    explainResult,
    formatResult,
    getActiveVariables,
    inputRanges,
    inputSteps,
    isInRange,
    randomRanges,
    randomValue,
    randomValues,
    rareEarthVariables,
    solveEquation
} from "../web/js/equation.js";

// Values whose products can be checked by hand:
// 2 * 0.5 * 4 * 0.25 * 0.5 * 0.2 * 1000 = 100, and 100 * 0.1 * 0.5 * 0.8 * 0.5 * 0.25 = 0.5.
const factors = { R_star: 2, f_p: 0.5, n_e: 4, f_l: 0.25, f_i: 0.5, f_c: 0.2, L: 1000 };
const examples = {
    "drake": { ...factors, N: 100 },
    "rare-earth": { ...factors, f_g: 0.1, f_pm: 0.5, f_jm: 0.8, f_me: 0.5, f_ac: 0.25, N: 0.5 }
};

function without(values, variable) {
    const { [variable]: _, ...others } = values;
    return others;
}

function assertClose(actual, expected) {
    assert.ok(Math.abs(actual - expected) <= 1e-9 * expected, `${actual} is not close to ${expected}`);
}

test("the Rare Earth model adds its factors to the Drake variables", () => {
    assert.deepEqual(getActiveVariables("drake"), drakeVariables);
    assert.deepEqual(getActiveVariables("rare-earth"), [...drakeVariables, ...rareEarthVariables]);
    assert.deepEqual(rareEarthVariables, ["f_g", "f_pm", "f_jm", "f_me", "f_ac"]);
});

for (const [model, values] of Object.entries(examples)) {
    test(`${model}: the example has a value for every variable`, () => {
        assert.deepEqual(Object.keys(values).sort(), getActiveVariables(model).sort());
    });

    for (const variable of getActiveVariables(model)) {
        test(`${model}: solves for ${variable}`, () => {
            assertClose(solveEquation(model, variable, without(values, variable)), values[variable]);
        });

        if (variable === "N") continue;

        test(`${model}: a zero ${variable} gives N = 0`, () => {
            assert.equal(solveEquation(model, "N", { ...values, [variable]: 0 }), 0);
        });

        test(`${model}: solving for anything else with a zero ${variable} divides by zero`, () => {
            for (const solveFor of getActiveVariables(model)) {
                if (solveFor === "N" || solveFor === variable) continue;
                const others = without({ ...values, [variable]: 0 }, solveFor);
                assert.equal(solveEquation(model, solveFor, others), null, solveFor);
                assert.equal(solveEquation(model, solveFor, { ...others, N: 0 }), null, solveFor);
            }
        });

        test(`${model}: N = 0 solves for ${variable} as 0`, () => {
            assert.equal(solveEquation(model, variable, without({ ...values, N: 0 }, variable)), 0);
        });
    }
}

test("the defaults give the N that the page starts with", () => {
    assertClose(solveEquation("drake", "N", defaults), 0.02);
    assertClose(solveEquation("rare-earth", "N", defaults), 0.0000002);
});

test("the Drake model ignores the Rare Earth factors", () => {
    assertClose(solveEquation("drake", "N", { ...factors, f_g: 0, f_pm: 0, f_jm: 0, f_me: 0, f_ac: 0 }), 100);
});

test("every variable has an input range that includes its limits and nothing outside them", () => {
    assert.deepEqual(Object.keys(inputRanges).sort(), [...allVariables].sort());
    for (const variable of allVariables) {
        const isFraction = variable.startsWith("f_");
        assert.equal(isInRange(variable, 0), true, variable);
        assert.equal(isInRange(variable, 1), true, variable);
        assert.equal(isInRange(variable, -0.0001), false, variable);
        assert.equal(isInRange(variable, 1.0001), !isFraction, variable);
        assert.equal(isInRange(variable, NaN), false, variable);
    }
});

test("every default is in its input range", () => {
    for (const [variable, value] of Object.entries(defaults)) {
        assert.ok(isInRange(variable, value), variable);
    }
});

test("every variable has the step of its field on the page, and no min to count steps from", () => {
    const page = readFileSync(new URL("../web/index.html", import.meta.url), "utf8");
    assert.deepEqual(Object.keys(inputSteps).sort(), [...allVariables].sort());
    for (const variable of allVariables) {
        const field = page.match(new RegExp(`<input [^>]*id="${variable}_input"[^>]*>`))[0];
        assert.equal(Number(field.match(/ step="([^"]*)"/)?.[1]), inputSteps[variable], variable);
        assert.doesNotMatch(field, / min=/, variable);
    }
});

test("results have at least four decimals, and more if a small one needs them", () => {
    for (const [result, text] of [
        [0, "0.0000"], [0.02, "0.0200"], [1000, "1000.0000"], [1.23456, "1.2346"],
        [0.0002, "0.0002"], [0.00123456, "0.0012346"], [0.00005, "0.00005"],
        [0.00001234567, "0.000012346"], [1.234567e-10, "1.2346e-10"], [5e-324, "5e-324"]
    ]) {
        assert.equal(formatResult(result), text);
    }
});

test("a small result still gives the chosen N when it is solved back", () => {
    const n = formatResult(solveEquation("drake", "N", { ...defaults, f_p: 1, f_i: 0.000123 }));
    const f_p = solveEquation("drake", "f_p", { ...defaults, f_i: 0.000123, N: Number(n) });
    assertClose(f_p, 1);
    assert.equal(explainResult("f_p", f_p, Number(n)), "");
});

for (const variable of allVariables.filter(v => v !== "N")) {
    test(`a result for ${variable} is explained only if it is not a valid value`, () => {
        const isFraction = variable.startsWith("f_");
        for (const valid of [0, 1e-10, 0.5, 1, 1 + Number.EPSILON]) {
            assert.equal(explainResult(variable, valid, 1), "", String(valid));
        }
        for (const large of [1.0001, 2, 1e6]) {
            const message = explainResult(variable, large, 1);
            assert.equal(message.startsWith(`No valid value of ${variable} gives the chosen N.`),
                isFraction, String(large));
            assert.equal(message === "", !isFraction, String(large));
        }
        assert.match(explainResult(variable, null, 1), /^No value of .* gives the chosen N/);
        assert.match(explainResult(variable, null, 0), /^Any value of .* gives N = 0/);
    });
}

test("every variable has a random range", () => {
    assert.deepEqual(Object.keys(randomRanges).sort(), [...allVariables].sort());
});

for (const variable of allVariables) {
    test(`random values for ${variable} span its random range, are accepted and fit its step`, () => {
        const [min, max] = randomRanges[variable];
        assert.equal(Number(randomValue(variable, () => 0)), min);
        assert.equal(Number(randomValue(variable, () => 1 - Number.EPSILON)), max);
        for (let i = 0; i < 1000; i++) {
            const text = randomValue(variable, () => i / 1000);
            const value = Number(text);
            assert.ok(value >= min && value <= max, text);
            assert.ok(isInRange(variable, value), text);
            const steps = value / inputSteps[variable];
            assert.ok(Math.abs(steps - Math.round(steps)) < 1e-6, text);
        }
    });
}

for (const model of ["drake", "rare-earth"]) {
    for (const solveFor of getActiveVariables(model)) {
        test(`${model}: randomizing while solving for ${solveFor} sets all the others`, () => {
            const texts = randomValues(model, solveFor);
            assert.deepEqual(Object.keys(texts).sort(),
                getActiveVariables(model).filter(v => v !== solveFor).sort());
            const values = {};
            for (const [variable, text] of Object.entries(texts)) {
                values[variable] = Number(text);
                assert.ok(isInRange(variable, values[variable]), `${variable} ${text}`);
            }
            assert.ok(solveEquation(model, solveFor, values) > 0);
        });
    }
}

test("randomizing leaves locked variables alone", () => {
    assert.deepEqual(Object.keys(randomValues("drake", "L", ["N", "f_p", "f_g"])),
        ["R_star", "n_e", "f_l", "f_i", "f_c"]);
});

test("random values use Math.random unless told otherwise", t => {
    t.mock.method(Math, "random", () => 0);
    assert.equal(randomValue("L"), "100");
    assert.equal(randomValues("drake", "N").f_i, "0.010");
});

import test from "node:test";
import assert from "node:assert/strict";
import {
    allVariables,
    defaults,
    drakeVariables,
    getActiveVariables,
    inputRanges,
    isInRange,
    randomRanges,
    randomValue,
    rareEarthVariables,
    solveEquation
} from "../web/js/equation.js";

// Values whose products can be checked by hand:
// 2 * 0.5 * 4 * 0.25 * 0.5 * 0.2 * 1000 = 100, and 100 * 0.1 * 0.5 = 5.
const factors = { R_star: 2, f_p: 0.5, n_e: 4, f_l: 0.25, f_i: 0.5, f_c: 0.2, L: 1000 };
const examples = {
    "drake": { ...factors, N: 100 },
    "rare-earth": { ...factors, f_g: 0.1, f_pm: 0.5, N: 5 }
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
    assertClose(solveEquation("rare-earth", "N", defaults), 0.0002);
});

test("the Drake model ignores the Rare Earth factors", () => {
    assertClose(solveEquation("drake", "N", { ...factors, f_g: 0, f_pm: 0 }), 100);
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

for (const variable of Object.keys(randomRanges)) {
    test(`random values for ${variable} span its random range and are accepted`, () => {
        const [min, max] = randomRanges[variable];
        assert.equal(randomValue(variable, () => 0), min.toFixed(4));
        assert.equal(randomValue(variable, () => 0.5), ((min + max) / 2).toFixed(4));
        for (const random of [0, 0.25, 0.5, 0.75, 1 - Number.EPSILON]) {
            const value = Number(randomValue(variable, () => random));
            assert.ok(value >= min && value <= max, `${value}`);
            assert.ok(isInRange(variable, value), `${value}`);
        }
    });
}

test("random values use Math.random unless told otherwise", t => {
    t.mock.method(Math, "random", () => 0);
    assert.equal(randomValue("L"), "100.0000");
});

// The equations, input ranges and random values. Nothing here uses the browser,
// so the page and the tests share this code.

export const drakeVariables = ["R_star", "f_p", "n_e", "f_l", "f_i", "f_c", "L", "N"];
export const rareEarthVariables = ["f_g", "f_pm"];
export const allVariables = [...drakeVariables, ...rareEarthVariables];

export const defaults = {
    R_star: 1, f_p: 0.2, n_e: 1, f_l: 0.1, f_i: 0.01, f_c: 0.1, L: 1000, f_g: 0.1, f_pm: 0.1
};

// The values each input accepts, as [min, max].
export const inputRanges = {
    R_star: [0, Infinity], f_p: [0, 1], n_e: [0, Infinity],
    f_l: [0, 1], f_i: [0, 1], f_c: [0, 1], L: [0, Infinity],
    N: [0, Infinity], f_g: [0, 1], f_pm: [0, 1]
};

// The values Randomize picks from, as [min, max].
export const randomRanges = {
    R_star: [1, 10], f_p: [0.1, 1], n_e: [0.1, 5], f_l: [0.01, 1],
    f_i: [0.01, 1], f_c: [0.01, 1], L: [100, 10000], f_g: [0.05, 0.2], f_pm: [0.05, 0.2]
};

// The variables that count in a model, "drake" or "rare-earth".
export function getActiveVariables(model) {
    return model === "rare-earth" ? [...allVariables] : [...drakeVariables];
}

export function isInRange(variable, value) {
    const [min, max] = inputRanges[variable];
    return value >= min && value <= max;
}

// Solves the model's equation for one variable, given numbers for all its others.
// Returns null if that would divide by zero.
export function solveEquation(model, solveFor, values) {
    let product = 1;
    getActiveVariables(model).forEach(v => {
        if (v !== "N" && v !== solveFor) {
            product *= values[v];
        }
    });

    if (solveFor === "N") {
        return product;
    }
    return product === 0 ? null : values.N / product;
}

// A random value for a variable's input, as text with four decimals.
// `random` returns a number from 0 up to but not including 1, like Math.random.
export function randomValue(variable, random = Math.random) {
    const [min, max] = randomRanges[variable];
    return (random() * (max - min) + min).toFixed(4);
}

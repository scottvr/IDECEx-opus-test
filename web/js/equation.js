// The equations, input ranges and random values. Nothing here uses the browser,
// so the page and the tests share this code.

export const drakeVariables = ["R_star", "f_p", "n_e", "f_l", "f_i", "f_c", "L", "N"];
export const rareEarthVariables = ["f_g", "f_pm", "f_jm", "f_me", "f_ac"];
export const allVariables = [...drakeVariables, ...rareEarthVariables];

export const defaults = {
    R_star: 1, f_p: 0.2, n_e: 1, f_l: 0.1, f_i: 0.01, f_c: 0.1, L: 1000,
    f_g: 0.1, f_pm: 0.1, f_jm: 0.1, f_me: 0.1, f_ac: 0.1
};

// The values each input accepts, as [min, max].
export const inputRanges = {
    R_star: [0, Infinity], f_p: [0, 1], n_e: [0, Infinity],
    f_l: [0, 1], f_i: [0, 1], f_c: [0, 1], L: [0, Infinity],
    N: [0, Infinity], f_g: [0, 1], f_pm: [0, 1],
    f_jm: [0, 1], f_me: [0, 1], f_ac: [0, 1]
};

// How far the arrows move each input: the `step` of its field in index.html.
export const inputSteps = {
    R_star: 0.1, f_p: 0.01, n_e: 0.1, f_l: 0.01, f_i: 0.001, f_c: 0.01, L: 100,
    N: 1, f_g: 0.01, f_pm: 0.01, f_jm: 0.01, f_me: 0.01, f_ac: 0.01
};

// The values Randomize picks from, as [min, max], both a whole number of steps.
// N stays small, because a large N would need fractions above 1.
export const randomRanges = {
    R_star: [1, 10], f_p: [0.1, 1], n_e: [0.1, 5], f_l: [0.01, 1],
    f_i: [0.01, 1], f_c: [0.01, 1], L: [100, 10000],
    N: [1, 100], f_g: [0.05, 0.2], f_pm: [0.05, 0.2],
    f_jm: [0.05, 0.2], f_me: [0.05, 0.2], f_ac: [0.05, 0.2]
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

// A solved value as text for its input: at least four decimals, or five
// significant digits if a value below 1 needs more, so that only 0 looks like 0.
export function formatResult(result) {
    const fixed = result.toFixed(4);
    const precise = Number(result.toPrecision(5));
    return Math.abs(result) >= 1 || Number(fixed) === precise ? fixed : String(precise);
}

// Says why the result of solveEquation is not a valid value of the variable, or
// returns "" if it is. It judges the value as shown, so that rounding errors far
// too small to see do not make a fraction of 1 impossible.
export function explainResult(variable, result, n) {
    if (result === null) {
        return n === 0
            ? `Any value of ${variable} gives N = 0, because another factor is 0.`
            : `No value of ${variable} gives the chosen N, because another factor is 0.`;
    }
    if (isInRange(variable, Number(formatResult(result)))) {
        return "";
    }
    const [min, max] = inputRanges[variable];
    return `No valid value of ${variable} gives the chosen N. ` +
        `It would have to be ${formatResult(result)}, but it must be between ${min} and ${max}.`;
}

// A random value for a variable's input, as text. It is a whole number of the
// input's steps, and every such value in the random range is equally likely.
// `random` returns a number from 0 up to but not including 1, like Math.random.
export function randomValue(variable, random = Math.random) {
    const [min, max] = randomRanges[variable];
    const step = inputSteps[variable];
    const choices = Math.round((max - min) / step) + 1;
    const decimals = (String(step).split(".")[1] ?? "").length;
    return (min + Math.floor(random() * choices) * step).toFixed(decimals);
}

// Random values for every variable of the model that is neither solved for nor
// in the list of locked ones, as an object of texts.
export function randomValues(model, solveFor, locked = [], random = Math.random) {
    const variables = getActiveVariables(model).filter(v => v !== solveFor && !locked.includes(v));
    return Object.fromEntries(variables.map(v => [v, randomValue(v, random)]));
}

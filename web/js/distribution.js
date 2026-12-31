// The data of the distribution chart: how many calculations fall in each range
// of N. Nothing here uses the browser, so the page and the tests share this code.

const bucketCount = 10;

// Results closer together than this, relative to the largest, count as the same.
// It absorbs rounding errors such as 0.020000000000000004, and limits how many
// digits a label needs.
const sameWithin = 1e-6;

// A number with at most this many significant digits and no trailing zeros.
export function formatN(n, digits = 3) {
    const rounded = Number(n.toPrecision(digits));
    if (rounded !== 0 && (rounded >= 1e6 || rounded < 1e-4)) {
        return rounded.toExponential().replace("e+", "e");
    }
    return String(rounded);
}

// Three digits are enough unless the values are so close that labels would repeat.
function distinctLabels(values) {
    for (let digits = 3; ; digits++) {
        const labels = values.map(n => formatN(n, digits));
        if (digits === 10 || new Set(labels).size === labels.length) return labels;
    }
}

// Takes the N of each calculation, all numbers of 0 or more.
export function distributionData(nValues) {
    const data = {
        xValues: [],
        yValues: [],
        label: "Distribution of N",
        xLabel: "N (Number of detectable civilizations)",
        yLabel: "Number of calculations"
    };
    if (nValues.length === 0) return data;

    const min = Math.min(...nValues);
    const max = Math.max(...nValues);
    const bucketSize = (max - min) / bucketCount;
    if (max - min <= max * sameWithin) {
        // This label is the result itself, not the middle of a range, so keep more digits.
        return { ...data, xValues: [formatN(max, 6)], yValues: [nValues.length] };
    }

    const counts = Array(bucketCount).fill(0);
    nValues.forEach(n => {
        const index = Math.floor((n - min) / bucketSize);
        counts[Math.min(index, bucketCount - 1)]++; // The last range includes max
    });
    return {
        ...data,
        xValues: distinctLabels(counts.map((_, i) => min + (i + 0.5) * bucketSize)),
        yValues: counts,
        xLabel: `${data.xLabel}, middle of each range`
    };
}

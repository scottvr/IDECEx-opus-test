// The traces, which are named lists of calculations. Nothing here uses the
// browser, so the page and the tests share this code.

export const maxTraces = 5;

export class TraceList {
    traces = [];
    currentIndex = 0;
    #started = 0;

    get current() {
        return this.traces[this.currentIndex];
    }

    get isFull() {
        return this.traces.length >= maxTraces;
    }

    // Adds an empty trace and selects it. Returns false if the list is full.
    // Numbers of deleted traces are not used again, so every name stays distinct.
    start() {
        if (this.isFull) return false;
        this.#started++;
        this.traces.push({ name: `Trace ${this.#started}`, calculations: [] });
        this.currentIndex = this.traces.length - 1;
        return true;
    }

    // Selects the trace at an index. Returns false if there is none.
    select(index) {
        if (!this.traces[index]) return false;
        this.currentIndex = index;
        return true;
    }

    // Removes the selected trace and selects the one that takes its place, or the
    // new last one. Returns false for the only trace, because the page needs one.
    deleteCurrent() {
        if (this.traces.length <= 1) return false;
        this.traces.splice(this.currentIndex, 1);
        this.currentIndex = Math.min(this.currentIndex, this.traces.length - 1);
        return true;
    }
}

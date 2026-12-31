import { 
    createOrUpdateComparativeBarChart, 
    createOrUpdateVariableRelationshipGraph,
    createOrUpdateProbabilityDistributionCurve,
    createOrUpdateGalaxyDensityHeatmap,
    clearAllCharts
} from './visualizations.js';
import {
    allVariables,
    rareEarthVariables,
    defaults,
    inputRanges,
    getActiveVariables,
    isInRange,
    solveEquation,
    formatResult,
    explainResult,
    randomValues
} from './equation.js';
import { TraceList } from './traces.js';

document.addEventListener("DOMContentLoaded", function () {
    const inputs = {};
    const locks = {};
    const divs = {};
    let currentSolveFor = "N";
    let currentModel = "drake";

    allVariables.forEach(variable => {
        inputs[variable] = document.getElementById(`${variable}_input`);
        locks[variable] = document.getElementById(`${variable}_lock`);
        divs[variable] = document.getElementById(`${variable}_div`);
        if (inputs[variable]) {
            inputs[variable].addEventListener("input", calculate);
        }
        if (locks[variable]) {
            locks[variable].addEventListener("change", updateLockToolTip);
        }
    });

    const resultMessage = document.getElementById("result-message");
    const solveForSelect = document.getElementById("solve-for-select");
    const traceSelect = document.getElementById('trace-select');
    const deleteTraceButton = document.getElementById('delete-trace-button');
    const modelSwitches = document.querySelectorAll('input[name="equation-model"]');
    const rareEarthFactorsDiv = document.querySelector('.rare-earth-factors');

    // Event Listeners
    solveForSelect.addEventListener("change", updateSolveForVariable);
    document.getElementById('reset-button').addEventListener('click', resetToDefaults);
    document.getElementById('randomize-button').addEventListener('click', randomizeUnlocked);
    document.getElementById('new-trace-button').addEventListener('click', startNewTrace);
    document.getElementById('clear-trace-button').addEventListener('click', clearCurrentTrace);
    deleteTraceButton.addEventListener('click', deleteCurrentTrace);
    traceSelect.addEventListener('change', (e) => switchTrace(parseInt(e.target.value)));
    modelSwitches.forEach(radio => radio.addEventListener('change', switchModel));

    const traceList = new TraceList();

    function initializeApp() {
        startNewTrace(); 
        resetToDefaults();
        updateSolveForVariable();
    }

    function updateLockToolTip() {
        this.title = this.checked ? "Unlock this value" : "Lock this value";
    }
    
    function switchModel(event) {
        currentModel = event.target.value;
        const isRareEarth = currentModel === 'rare-earth';
        rareEarthFactorsDiv.style.display = isRareEarth ? 'flex' : 'none';
        
        // Add/remove rare earth options from "Solve For" dropdown
        rareEarthVariables.forEach(variable => {
            const option = solveForSelect.querySelector(`option[value="${variable}"]`);
            if (option) {
                option.disabled = !isRareEarth;
            }
        });
        
        if (!isRareEarth && rareEarthVariables.includes(currentSolveFor)) {
            solveForSelect.value = "N";
            updateSolveForVariable();
        } else {
            calculate();
        }
    }

    function updateSolveForVariable() {
        const previousSolveFor = currentSolveFor;
        currentSolveFor = solveForSelect.value;
        
        // Update UI for all variables to reset their state
        allVariables.forEach(variable => {
            if (divs[variable]) {
                divs[variable].className = 'variable-group';
                inputs[variable].readOnly = false;
            }
            if (locks[variable]) {
                locks[variable].style.display = "inline";
            }
        });

        // Update UI for new solve-for variable
        divs[currentSolveFor].className = 'variable-group result input';
        inputs[currentSolveFor].readOnly = true;
        if (locks[currentSolveFor]) {
            locks[currentSolveFor].style.display = "none";
            locks[currentSolveFor].checked = false;
        }

        // It was about the previous variable, and calculate() may find invalid inputs
        resultMessage.textContent = "";
        calculate();
    }

    function validateInput(variable, value) {
        const [min, max] = inputRanges[variable];
        const valid = isInRange(variable, value);
        if (!valid) {
             showMessage(`Invalid input for ${variable}. Must be between ${min} and ${max}.`, true);
        }
        return valid;
    }

    function calculate() {
        const values = {};
        let isValid = true;
        const activeVariables = getActiveVariables(currentModel);

        activeVariables.forEach(variable => {
            if (variable !== currentSolveFor) {
                const value = parseFloat(inputs[variable].value);
                if (isNaN(value) || !validateInput(variable, value)) {
                    isValid = false;
                } else {
                    values[variable] = value;
                }
            }
        });
    
        if (isValid) {
            let result = solveEquation(currentModel, currentSolveFor, values);
            resultMessage.textContent = explainResult(currentSolveFor, result, values.N);
            if (result === null) {
                result = 0;
            }
            inputs[currentSolveFor].value = formatResult(result);
            
            const calculationResult = {};
            activeVariables.forEach(v => {
                calculationResult[v] = (v === currentSolveFor) ? result : values[v];
            });
            calculationResult.timestamp = Date.now();
            
            addCalculationToCurrentTrace(calculationResult);
            updateVisualizations();
        }
        allVariables.forEach(countStepsFromValue);
    }

    // Browsers count an input's steps from its value attribute, and hint at the
    // nearest valid values when the current value is not a whole number of steps
    // away. Counting from the current value makes every number fit, and the arrows
    // move it by exactly one step. This only works without a min attribute, which
    // browsers would count from instead.
    function countStepsFromValue(variable) {
        inputs[variable].defaultValue = inputs[variable].value;
    }
    
    function addCalculationToCurrentTrace(calculationResult) {
        const currentTrace = traceList.current;
        if(currentTrace) {
            currentTrace.calculations.push(calculationResult);
        }
    }

    function resetToDefaults() {
        allVariables.forEach(v => {
            if (inputs[v]) {
                inputs[v].value = defaults[v] || 0;
            }
            if(locks[v]) {
               locks[v].checked = false;
            }
        });
        
        if (solveForSelect.value !== "N") {
            solveForSelect.value = "N";
            updateSolveForVariable();
        } else {
            calculate();
        }
    }

    function randomizeUnlocked() {
        const locked = allVariables.filter(variable => locks[variable].checked);
        const values = randomValues(currentModel, currentSolveFor, locked);
        Object.entries(values).forEach(([variable, value]) => {
            inputs[variable].value = value;
        });
        calculate();
    }
    
    function startNewTrace() {
        if (!traceList.start()) {
            showMessage("Maximum number of traces reached. Delete a trace to start a new one.", true);
            return;
        }
        updateTraceSelector();
        clearAllCharts();
        calculate();
    }
    
    function clearCurrentTrace() {
        const currentTrace = traceList.current;
        if(currentTrace) {
            currentTrace.calculations = [];
            clearAllCharts();
            // Add a single calculation to restart the trace visually
            calculate();
        }
    }
    
    function deleteCurrentTrace() {
        if (traceList.deleteCurrent()) {
            updateTraceSelector();
            clearAllCharts();
            updateVisualizations();
        }
    }
    
    function switchTrace(index) {
        if (traceList.select(index)) {
            clearAllCharts();
            updateVisualizations();
        }
    }

    function updateTraceSelector() {
        traceSelect.innerHTML = '';
        traceList.traces.forEach((trace, index) => {
            const option = document.createElement('option');
            option.value = index;
            option.textContent = trace.name;
            traceSelect.appendChild(option);
        });
        traceSelect.value = traceList.currentIndex;
        deleteTraceButton.disabled = traceList.traces.length <= 1;
    }
    
    function updateVisualizations() {
        const currentTrace = traceList.current;
        if (!currentTrace || currentTrace.calculations.length === 0) {
            clearAllCharts();
            return;
        };
       
        createOrUpdateComparativeBarChart(processDataForBarChart(currentTrace));
        createOrUpdateVariableRelationshipGraph(processDataForRelationshipGraph(currentTrace));
        createOrUpdateProbabilityDistributionCurve(processDataForDistributionCurve(currentTrace));
        createOrUpdateGalaxyDensityHeatmap(processDataForHeatmap(currentTrace));
    }
    
    function showMessage(message, isError = false) {
        const messageContainer = document.getElementById("message-container");
        messageContainer.textContent = message;
        messageContainer.className = isError ? "error" : "success";
        setTimeout(() => { messageContainer.textContent = ''; }, 5000);
    }
    
    // Data processing functions for visualizations
    function processDataForBarChart(trace) {
        const latestResult = trace.calculations[trace.calculations.length - 1];
        const activeVariables = getActiveVariables(currentModel);
        const labels = activeVariables.filter(key => key !== 'timestamp' && latestResult.hasOwnProperty(key));
        const values = labels.map(key => latestResult[key]);
        return { labels, values };
    }

    function processDataForRelationshipGraph(trace) {
        return {
            xValues: trace.calculations.map(calc => calc.R_star),
            yValues: trace.calculations.map(calc => calc.N),
            xLabel: 'R* (Rate of star formation)',
            yLabel: 'N (Number of detectable civilizations)'
        };
    }

    function processDataForDistributionCurve(trace) {
        const nValues = trace.calculations.map(calc => calc.N).filter(n => n !== undefined);
        if (nValues.length < 2) return { xValues: [], yValues: [] };

        const min = Math.min(...nValues);
        const max = Math.max(...nValues);
        const range = max - min;
        if (range === 0) return { xValues: [min], yValues: [nValues.length] };

        const bucketCount = 10;
        const bucketSize = range / bucketCount;
        const distribution = Array(bucketCount).fill(0);
        nValues.forEach(n => {
            let bucketIndex = Math.floor((n - min) / bucketSize);
            if (bucketIndex === bucketCount) bucketIndex--; // Include max value in last bucket
            distribution[bucketIndex]++;
        });

        return {
            xValues: Array(bucketCount).fill(0).map((_, i) => (min + (i + 0.5) * bucketSize).toPrecision(3)),
            yValues: distribution,
            label: 'Distribution of N',
            xLabel: 'N (Number of detectable civilizations)'
        };
    }

    function processDataForHeatmap(trace) {
        const gridSize = 10;
        const heatmapData = Array(gridSize).fill().map(() => Array(gridSize).fill(0));

        trace.calculations.forEach(calc => {
            if (calc.f_i !== undefined && calc.f_c !== undefined) {
                const xIndex = Math.min(Math.floor(calc.f_i * gridSize), gridSize - 1);
                const yIndex = Math.min(Math.floor(calc.f_c * gridSize), gridSize - 1);
                heatmapData[yIndex][xIndex]++;
            }
        });

        return { densityValues: heatmapData };
    }

    // Initialize the application
    initializeApp();
});
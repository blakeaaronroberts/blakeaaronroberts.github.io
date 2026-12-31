// History page code (toys/history.qmd): reads this tab's Conway run records and lists them.
import { formatOscillationChance } from '../../life-rules.js';
import { S, fill } from './strings.js';

const historyKey = 'toys-simulations-v1';
const historyError = document.getElementById('historyError');
const historySummary = document.getElementById('historySummary');
const historyEmpty = document.getElementById('historyEmpty');
const simulationRuns = document.getElementById('simulationRuns');

function showHistoryError() {
  historyError.hidden = false;
  historyError.textContent = S.unavailable;
}

function isValidRun(run) {
  return run
    && typeof run === 'object'
    && typeof run.id === 'string'
    && Number.isInteger(run.number)
    && typeof run.startedAt === 'string'
    && typeof run.status === 'string'
    && Number.isFinite(run.generations)
    && Number.isFinite(run.initialPopulation)
    && Number.isFinite(run.peakPopulation)
    && Number.isFinite(run.finalPopulation)
    && Number.isFinite(run.durationMs);
}

function formatNumber(value) {
  return Number.isFinite(value) ? Math.max(0, Math.round(value)).toLocaleString() : '-';
}

function formatTime(value) {
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? new Date(timestamp).toLocaleString() : '-';
}

function formatDuration(value) {
  const totalSeconds = Math.floor(Math.max(0, value) / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return hours > 0 ? `${hours}h ${minutes}m ${seconds}s` : `${minutes}m ${seconds}s`;
}

function setting(settings, key, suffix = '') {
  const value = settings && settings[key];
  return value === undefined || value === null ? '-' : `${value}${suffix}`;
}

function addSummaryStat(label, value) {
  const stat = document.createElement('div');
  stat.className = 'history-summary-stat';
  const labelElement = document.createElement('span');
  labelElement.className = 'history-label';
  labelElement.textContent = label;
  const valueElement = document.createElement('span');
  valueElement.className = 'history-value';
  valueElement.textContent = value;
  stat.append(labelElement, valueElement);
  historySummary.append(stat);
}

function addRunMetric(metrics, label, value) {
  const metric = document.createElement('div');
  metric.className = 'simulation-run-metric';
  const labelElement = document.createElement('dt');
  labelElement.className = 'history-label';
  labelElement.textContent = label;
  const valueElement = document.createElement('dd');
  valueElement.textContent = value;
  metric.append(labelElement, valueElement);
  metrics.append(metric);
}

function runStatus(run) {
  const noOscillation = Number(run.latestSettings && run.latestSettings.oscillation) === 0;
  if (run.finalPopulation === 0 && run.generations > 0 && noOscillation) return S.extinct;
  if (run.status === 'Ended') return fill(S.ended, { by: run.endedBy || '-' });
  return run.status === 'Running' ? S.away : run.status;
}

function renderRun(run) {
  const item = document.createElement('li');
  item.className = 'simulation-run';
  const header = document.createElement('div');
  header.className = 'simulation-run-header';
  const title = document.createElement('h3');
  title.textContent = fill(S.run, { number: run.number });
  const status = document.createElement('span');
  status.className = 'simulation-run-status';
  status.textContent = runStatus(run);
  header.append(title, status);

  const metrics = document.createElement('dl');
  metrics.className = 'simulation-run-metrics';
  const initial = run.initialSettings || {};
  const latest = run.latestSettings || initial;
  addRunMetric(metrics, S.started, formatTime(run.startedAt));
  addRunMetric(metrics, S.startedBy, run.startedBy || '-');
  addRunMetric(metrics, S.elapsed, formatDuration(run.durationMs));
  addRunMetric(metrics, S.generations, formatNumber(run.generations));
  addRunMetric(metrics, S.startingCells, formatNumber(run.initialPopulation));
  addRunMetric(metrics, S.peakCells, formatNumber(run.peakPopulation));
  addRunMetric(metrics, S.finalCells, formatNumber(run.finalPopulation));
  addRunMetric(metrics, S.stability, run.stability || '-');
  addRunMetric(metrics, S.grid, `${setting(latest, 'rows')} x ${setting(latest, 'columns')}`);
  addRunMetric(metrics, S.density, setting(initial, 'density', '%'));
  addRunMetric(metrics, S.speed, setting(latest, 'speed', S.speedUnit));
  addRunMetric(metrics, S.neighborhood, setting(latest, 'neighborhood'));
  addRunMetric(metrics, S.aging, setting(latest, 'aging', '%'));
  addRunMetric(metrics, S.oscillation, Number.isFinite(latest.oscillation)
    ? formatOscillationChance(latest.oscillation) : setting(latest, 'oscillation', '%'));
  item.append(header, metrics);
  simulationRuns.append(item);
}

try {
  const saved = sessionStorage.getItem(historyKey);
  if (saved === null) {
    historyEmpty.hidden = false;
  } else {
    const records = JSON.parse(saved);
    if (!Array.isArray(records) || records.some(run => !isValidRun(run))) {
      throw new TypeError('Invalid simulation history');
    }

    const totalGenerations = records.reduce((sum, run) => sum + run.generations, 0);
    const peakPopulation = records.reduce((peak, run) => Math.max(peak, run.peakPopulation), 0);
    const extinctions = records.filter(
      run =>
        run.generations > 0 &&
        run.finalPopulation === 0 &&
        Number(run.latestSettings && run.latestSettings.oscillation) === 0
    ).length;
    addSummaryStat(S.runs, formatNumber(records.length));
    addSummaryStat(S.generations, formatNumber(totalGenerations));
    addSummaryStat(S.peakCells, formatNumber(peakPopulation));
    addSummaryStat(S.extinctions, formatNumber(extinctions));

    if (records.length === 0) historyEmpty.hidden = false;
    [...records].reverse().forEach(renderRun);
  }
} catch (error) {
  if (error instanceof DOMException || error instanceof SyntaxError || error instanceof TypeError) {
    showHistoryError();
  } else {
    throw error;
  }
}

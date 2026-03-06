/**
 * SmartSoil Dashboard — Real-time Charts & Firebase Polling
 */

// ── Globals ──────────────────────────────────────────────
let trendChart, npkChart;
const MAX_HISTORY = 30; // 30 points on the line chart (approx 2 mins at 4s intervals)

// ── Chart Initialization ─────────────────────────────────
function initTrendChart() {
    const el = document.getElementById('trendChart');
    if (!el) return;
    const ctx = el.getContext('2d');
    trendChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [
                {
                    label: 'Moisture (%)',
                    borderColor: '#3b82f6',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    data: [],
                    tension: 0.4,
                    fill: true,
                    yAxisID: 'y'
                },
                {
                    label: 'Soil Temp (°C)',
                    borderColor: '#f59e0b',
                    backgroundColor: 'rgba(245, 158, 11, 0.1)',
                    data: [],
                    tension: 0.4,
                    fill: true,
                    yAxisID: 'y1'
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            plugins: {
                legend: { labels: { color: 'rgba(255,255,255,0.7)', font: { family: "'Inter', sans-serif" } } }
            },
            scales: {
                x: { ticks: { color: 'rgba(255,255,255,0.5)', maxTicksLimit: 6 }, grid: { color: 'rgba(255,255,255,0.05)' } },
                y: { type: 'linear', display: true, position: 'left', title: { display: true, text: 'Moisture %', color: 'rgba(255,255,255,0.5)' }, min: 0, max: 100, ticks: { color: '#3b82f6' }, grid: { color: 'rgba(255,255,255,0.05)' } },
                y1: { type: 'linear', display: true, position: 'right', title: { display: true, text: 'Temp °C', color: 'rgba(255,255,255,0.5)' }, min: 10, max: 45, ticks: { color: '#f59e0b' }, grid: { drawOnChartArea: false } }
            }
        }
    });
}

function initNpkChart() {
    const ctx = document.getElementById('npkChart').getContext('2d');
    npkChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Nitrogen', 'Phosphorus', 'Potassium'],
            datasets: [{
                data: [0, 0, 0],
                backgroundColor: ['#22c55e', '#f59e0b', '#8b5cf6'],
                borderWidth: 0,
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '75%',
            plugins: {
                legend: { position: 'right', labels: { color: 'rgba(255,255,255,0.7)', padding: 16, font: { family: "'Inter', sans-serif", size: 11 } } }
            }
        }
    });
}

// ── DOM Updaters ─────────────────────────────────────────
function setText(id, val) {
    const el = document.getElementById(id);
    if (el && val !== undefined && val !== null) el.textContent = val;
}

function setBar(id, val, max = 100) {
    const el = document.getElementById(id);
    if (el) el.style.width = Math.min((val / max) * 100, 100) + '%';
}

function setStatus(online, source) {
    const dot = document.getElementById('status-dot');
    const txt = document.getElementById('status-text');
    const srcLabel = document.getElementById('data-source-label');
    if (online) {
        dot.className = 'status-dot';
        txt.textContent = 'Live';
        if (srcLabel) {
            srcLabel.textContent = source === 'Firebase'
                ? '🔥 Real-time from ESP32 via Firebase REST'
                : 'Polling Flask API';
        }
    } else {
        dot.className = 'status-dot offline';
        txt.textContent = 'Offline';
        if (srcLabel) srcLabel.textContent = 'No data — check ESP32 connection';
    }
}

// ── Real-time Updates ────────────────────────────────────
let prevData = null;

function updateMetrics(data) {
    setText('m-moisture', data.soil_moisture);
    setText('m-soil-temp', data.soil_temp);
    setText('m-air-temp', data.air_temp);
    setText('m-humidity', data.humidity);

    if (data.timestamp) {
        setText('last-updated', 'Last: ' + data.timestamp.split(' ')[1] || data.timestamp);
    }

    if (prevData) {
        updateTrendIndicator('t-moisture', data.soil_moisture, prevData.soil_moisture);
        updateTrendIndicator('t-soil-temp', data.soil_temp, prevData.soil_temp);
        updateTrendIndicator('t-air-temp', data.air_temp, prevData.air_temp);
        updateTrendIndicator('t-humidity', data.humidity, prevData.humidity);
    }
    prevData = data;

    // NPK actual sensor range is usually 20–90 mg/kg
    const MAX = 100;
    const n = data.nitrogen || 0;
    const p = data.phosphorus || 0;
    const k = data.potassium || 0;

    setText('npk-n', n);
    setText('npk-p', p);
    setText('npk-k', k);

    setBar('bar-n', n, MAX);
    setBar('bar-p', p, MAX);
    setBar('bar-k', k, MAX);

    if (npkChart) {
        npkChart.data.datasets[0].data = [n, p, k];
        npkChart.update('none'); // silent update
    }
}

function updateTrendIndicator(id, curr, prev) {
    const el = document.getElementById(id);
    if (!el) return;
    const diff = curr - prev;
    if (Math.abs(diff) < 0.1) {
        el.textContent = '—';
        el.className = 'metric-trend';
    } else if (diff > 0) {
        el.textContent = '↑ +' + diff.toFixed(1);
        el.className = 'metric-trend up';
    } else {
        el.textContent = '↓ ' + diff.toFixed(1);
        el.className = 'metric-trend down';
    }
}

function updateScoreCards(d) {
    const hs = d.health_score;
    const ss = d.sustainability_score;

    if (hs !== null && hs !== undefined) {
        setText('health-score-val', hs);
        setBar('health-score-bar', hs, 100);
        const label = hs >= 80 ? '🟢 Excellent soil condition'
            : hs >= 60 ? '🟡 Good — minor improvements needed'
                : hs >= 40 ? '🟠 Fair — fertilizer advised'
                    : '🔴 Poor — urgent action needed';
        setText('health-score-label', label);
        document.getElementById('health-score-val').style.color =
            hs >= 80 ? 'var(--green-primary)' : hs >= 60 ? 'var(--amber)' : '#ef4444';
    }

    if (ss !== null && ss !== undefined) {
        setText('sustain-score-val', ss);
        setBar('sustain-score-bar', ss, 100);
        const label = ss >= 80 ? '🌱 Sustainable farming practices'
            : ss >= 60 ? '⚠️ Moderate — reduce chemical inputs'
                : '🚨 High inputs detected — use organic alternatives';
        setText('sustain-score-label', label);
        document.getElementById('sustain-score-val').style.color =
            ss >= 80 ? 'var(--green-primary)' : ss >= 60 ? 'var(--amber)' : '#ef4444';
    }
}

function updateTrendHistory(data) {
    if (!trendChart) return;
    const time = (data.timestamp || new Date().toISOString()).split(' ')[1].slice(0, 5);

    trendChart.data.labels.push(time);
    trendChart.data.datasets[0].data.push(data.soil_moisture);
    trendChart.data.datasets[1].data.push(data.soil_temp);

    if (trendChart.data.labels.length > MAX_HISTORY) {
        trendChart.data.labels.shift();
        trendChart.data.datasets[0].data.shift();
        trendChart.data.datasets[1].data.shift();
    }
    trendChart.update('none');
}

// ── ML & AI Handlers ─────────────────────────────────────
async function fetchRecommendation() {
    try {
        const res = await fetch('/api/recommendation');
        if (res.ok) {
            const rec = await res.json();
            document.getElementById('soil-name').textContent = rec.soil_type || '—';
            const tagsEl = document.getElementById('crop-tags');
            tagsEl.innerHTML = (rec.recommended_crops || [])
                .map((c) => `<span class="crop-tag">${c}</span>`).join('');
            const fertEl = document.getElementById('fert-list');
            fertEl.innerHTML = (rec.fertilizer_advice || [])
                .map((f) => `<li>${f}</li>`).join('');
            const alertEl = document.getElementById('alert-list');
            if (rec.alerts && rec.alerts.length > 0) {
                alertEl.innerHTML = rec.alerts
                    .map((a) => `<li class="alert-item ${a.includes('Critical') ? 'danger' : 'warn'}">${a}</li>`).join('');
            } else {
                alertEl.innerHTML = '<li class="alert-item ok">✅ All parameters within healthy range.</li>';
            }
        }
    } catch (e) { console.warn('Recommendation fetch failed:', e); }
}

async function fetchMlPrediction() {
    try {
        const res = await fetch('/api/ml/predict');
        if (res.ok) {
            const dt = await res.json();
            const predEl = document.getElementById('ml-prediction');
            const confEl = document.getElementById('ml-confidence');
            const iconEl = document.getElementById('ml-class-icon');
            if (!predEl) return;
            if (dt.error) {
                predEl.textContent = 'Unavailable';
                confEl.textContent = '—';
                return;
            }
            predEl.textContent = dt.prediction;
            predEl.style.color = dt.prediction === 'Normal Soil' ? 'var(--green-primary)' : '#c084fc';
            iconEl.textContent = dt.prediction === 'Normal Soil' ? '🌿' : '🍄';
            confEl.textContent = (dt.confidence * 100).toFixed(1) + '%';
            if (dt.probabilities) {
                const norm = dt.probabilities['Normal Soil'] || 0;
                const myco = dt.probabilities['Mycorrhizal Soil'] || 0;
                setText('prob-normal', (norm * 100).toFixed(0) + '%');
                setText('prob-mycorrhizal', (myco * 100).toFixed(0) + '%');
                setBar('prob-bar-normal', norm * 100);
                setBar('prob-bar-mycorrhizal', myco * 100);
            }
        }
    } catch (e) { }
}

async function fetchMlValidation() {
    try {
        const res = await fetch('/api/ml/validate');
        if (res.ok) {
            const dt = await res.json();
            const el = document.getElementById('validation-report');
            if (!el) return;
            if (dt.error) { el.innerHTML = 'Data invalid'; return; }
            let html = '<ul style="list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:5px;">';
            Object.keys(dt.validation).forEach(k => {
                const v = dt.validation[k];
                const icon = v.status === 'valid' ? '✅' : '🔴';
                const col = v.status === 'valid' ? 'var(--text-secondary)' : '#ef4444';
                html += `<li style="display:flex;justify-content:space-between;align-items:center;padding:4px 6px;background:rgba(255,255,255,0.03);border-radius:4px;border-left:2px solid ${col};">
                            <span style="font-weight:600;display:flex;align-items:center;gap:6px">${icon} ${k}</span>
                            <span style="font-family:monospace;">${v.value.toFixed(1)}</span>
                         </li>`;
            });
            html += '</ul>';
            el.innerHTML = html;
        }
    } catch (e) { }
}

async function fetchMlInfo() {
    try {
        const res = await fetch('/api/ml/info');
        if (res.ok) {
            const dt = await res.json();
            if (dt.model_type) {
                const acc = dt.accuracy ? ` (Acc: ${(dt.accuracy * 100).toFixed(0)}%)` : '';
                setText('ml-model-acc', `${dt.model_type}${acc}`);
            }
        }
    } catch (e) { }
}

async function fetchHistory() {
    try {
        const res = await fetch('/api/history');
        if (res.ok) {
            const array = await res.json();
            array.reverse().forEach(d => updateTrendHistory(d));
            if (array.length > 0) updateMetrics(array[array.length - 1]);
        }
    } catch (e) { console.warn('History fetch failed:', e); }
}

async function simulateData() {
    try {
        const res = await fetch('/api/simulate', { method: 'POST' });
        if (res.ok) {
            const data = await res.json();
            updateMetrics(data);
            updateTrendHistory(data);
            fetchRecommendation();
            fetchMlPrediction();
            fetchMlValidation();
        }
    } catch (e) {
        console.error('Simulation failed:', e);
    }
}

// ── Flask-Firebase Direct Poller ─────────────────────────
let fbPollerActive = false;

async function pollFirebaseDirect() {
    if (fbPollerActive) return;
    fbPollerActive = true;
    try {
        const res = await fetch('/api/firebase/live');
        if (res.ok) {
            const payload = await res.json();
            if (payload.status === 'live' && payload.data) {
                const d = payload.data;
                updateMetrics(d);
                updateTrendHistory(d);
                updateScoreCards(d);
                setStatus(true, 'Firebase');
                const badge = document.getElementById('firebase-badge');
                if (badge) badge.style.display = 'flex';
            } else {
                setStatus(false);
            }
        } else {
            setStatus(false);
        }
    } catch (e) {
        // Fall back to local SQLite if Firebase unreachable
        try {
            const curRes = await fetch('/api/current');
            if (curRes.ok) {
                const dt = await curRes.json();
                if (!dt.error) {
                    updateMetrics(dt);
                    updateTrendHistory(dt);
                    setStatus(true, 'Flask');
                }
            }
        } catch (err) { setStatus(false); }
    } finally {
        fbPollerActive = false;
    }
}

// ── Bootstrap ────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    initTrendChart();
    initNpkChart();
    fetchMlInfo();

    // Start fetching Firebase directly through Flask
    fetchHistory().then(() => {
        pollFirebaseDirect();
        setInterval(pollFirebaseDirect, 4000); // Poll Firebase every 4s via Server
    });

    // Poll Advisory and ML less frequently
    fetchRecommendation();
    fetchMlPrediction();
    fetchMlValidation();
    setInterval(fetchRecommendation, 15000); // Every 15s
    setInterval(fetchMlPrediction, 15000);
    setInterval(fetchMlValidation, 15000);
});

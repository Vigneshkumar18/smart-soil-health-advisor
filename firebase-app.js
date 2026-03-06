/**
 * SmartSoil — Firebase Real-time Listener
 * Reads from /Soil path in Firebase and updates the dashboard.
 * Field names match the Arduino firmware exactly.
 * Falls back to Flask /api/current polling if Firebase not configured.
 */

const FB_CONFIGURED = (
    typeof FIREBASE_CONFIG !== 'undefined' &&
    FIREBASE_CONFIG.apiKey !== 'YOUR_API_KEY'
);

async function initFirebase() {
    if (!FB_CONFIGURED) {
        console.log('[Firebase] Not configured — using Flask polling.');
        return false;
    }
    try {
        const { initializeApp } = await import(
            'https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js'
        );
        const { getDatabase, ref, onValue } = await import(
            'https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js'
        );

        const app = initializeApp(FIREBASE_CONFIG);
        const db = getDatabase(app);

        // Listen to /Soil — matches Arduino: Firebase.RTDB.setInt(&fbdo, "/Soil/...", ...)
        const dataRef = ref(db, FIREBASE_DATA_PATH);  // "Soil"

        onValue(dataRef, (snapshot) => {
            const raw = snapshot.val();
            if (!raw) return;
            const d = mapFirebaseFields(raw);
            updateMetrics(d);
            updateTrendHistory(d);
            setStatus(true, 'Firebase');

            // Show health/sustainability scores
            updateScoreCards(d);

            // Mirror to Flask SQLite for ML & history
            fetch('/api/firebase/sync', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(d)
            });
        });

        console.log('[Firebase] ✅ Listening on: /' + FIREBASE_DATA_PATH);

        // Show Firebase badge in navbar
        const badge = document.getElementById('firebase-badge');
        if (badge) badge.style.display = 'flex';

        return true;
    } catch (e) {
        console.warn('[Firebase] Init failed:', e.message);
        return false;
    }
}

/**
 * Map Firebase field names → SmartSoil internal names.
 * Handles Arduino's exact field names from firmware/soil_monitor.ino
 */
function mapFirebaseFields(raw) {
    return {
        // Sensor values
        soil_moisture: raw.moisture ?? raw.soilMoisture ?? 0,
        soil_temp: raw.soilTemp ?? raw.soil_temp ?? 0,
        air_temp: raw.airTemp ?? raw.envTemp ?? 0,
        humidity: raw.humidity ?? 0,
        nitrogen: raw.Nitrogen ?? raw.nitrogen ?? 0,
        phosphorus: raw.Phosphorus ?? raw.phosphorus ?? 0,
        potassium: raw.Potassium ?? raw.potassium ?? 0,
        // Computed scores from Arduino
        health_score: raw.HealthScore ?? null,
        sustainability_score: raw.SustainabilityScore ?? null,
        // Metadata
        timestamp: raw.timestamp ?? new Date().toISOString().replace('T', ' ').slice(0, 19),
        device_id: raw.deviceId ?? 'esp32'
    };
}

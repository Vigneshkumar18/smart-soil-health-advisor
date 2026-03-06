/**
 * SmartSoil — Firebase Configuration
 * Matches firmware/soil_monitor.ino Firebase.RTDB paths exactly
 */

const FIREBASE_CONFIG = {
    apiKey: "AIzaSyA_1WyyQgAN-fdBaVNcPrGAeQagn2B2DSM",
    authDomain: "soil-micro.firebaseapp.com",
    databaseURL: "https://soil-micro-default-rtdb.firebaseio.com",
    projectId: "soil-micro",
    storageBucket: "soil-micro.appspot.com"
};

// Path where ESP32 writes — matches Arduino: Firebase.RTDB.setInt(&fbdo, "/Soil/...", ...)
const FIREBASE_DATA_PATH = "Soil";

// Map Firebase field names → SmartSoil dashboard names
// These EXACTLY match what the Arduino writes to Firebase
const FIREBASE_FIELD_MAP = {
    soil_moisture: "moisture",       // /Soil/moisture
    soil_temp: "soilTemp",       // /Soil/soilTemp
    air_temp: "airTemp",        // /Soil/airTemp   (not envTemp!)
    humidity: "humidity",       // /Soil/humidity
    nitrogen: "Nitrogen",       // /Soil/Nitrogen  (capital N)
    phosphorus: "Phosphorus",     // /Soil/Phosphorus
    potassium: "Potassium",      // /Soil/Potassium
    health_score: "HealthScore",    // /Soil/HealthScore
    sustainability_score: "SustainabilityScore" // /Soil/SustainabilityScore
};

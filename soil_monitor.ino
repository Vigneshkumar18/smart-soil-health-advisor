#include <ArduinoJson.h>
#include <DHT.h>
#include <DallasTemperature.h>
#include <Firebase_ESP_Client.h>
#include <OneWire.h>
#include <WebServer.h>
#include <WiFi.h>

/* WIFI */
#define WIFI_SSID "Vignesh"
#define WIFI_PASSWORD "20061026$$"

/* FIREBASE */
#define API_KEY "AIzaSyA_1WyyQgAN-fdBaVNcPrGAeQagn2B2DSM"
#define DATABASE_URL "https://soil-micro-default-rtdb.firebaseio.com/"
#define DATABASE_SECRET "s-OghjroOOO8R_6hxa0UzrH56XhC5jiZmTR3OCz2PJ4"

/* FIREBASE OBJECTS */
FirebaseData fbdo;
FirebaseAuth auth;
FirebaseConfig config;

/* WEB SERVER */
WebServer server(80);

/* SENSOR PINS */
#define DHTPIN 4
#define DHTTYPE DHT11
#define SOIL_PIN 34
#define ONE_WIRE_BUS 5

DHT dht(DHTPIN, DHTTYPE);
OneWire oneWire(ONE_WIRE_BUS);
DallasTemperature soilTempSensor(&oneWire);

/* VARIABLES */
int moisture;
float airTemp;
float humidity;
float soilTemp;

int N;
int P;
int K;

int healthScore;
int sustainabilityScore;

/* HTTP API FOR MIT APP */
void sendData() {

  StaticJsonDocument<256> doc;

  doc["moisture"] = moisture;
  doc["airTemp"] = airTemp;
  doc["humidity"] = humidity;
  doc["soilTemp"] = soilTemp;

  doc["Nitrogen"] = N;
  doc["Phosphorus"] = P;
  doc["Potassium"] = K;

  doc["HealthScore"] = healthScore;
  doc["SustainabilityScore"] = sustainabilityScore;

  String json;
  serializeJson(doc, json);

  server.send(200, "application/json", json);
}

void setup() {

  Serial.begin(115200);

  dht.begin();
  soilTempSensor.begin();

  randomSeed(analogRead(0));

  /* WIFI CONNECT */
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("Connecting WiFi");

  while (WiFi.status() != WL_CONNECTED) {
    Serial.print(".");
    delay(500);
  }

  Serial.println("\nWiFi Connected");

  /* SHOW ESP32 IP */
  Serial.print("ESP32 IP Address: ");
  Serial.println(WiFi.localIP());

  /* FIREBASE SETUP */
  config.api_key = API_KEY;
  config.database_url = DATABASE_URL;
  config.signer.tokens.legacy_token = DATABASE_SECRET;

  Firebase.begin(&config, &auth);
  Firebase.reconnectWiFi(true);

  Serial.println("Firebase Connected");

  /* START WEB SERVER */
  server.on("/data", sendData);
  server.begin();

  Serial.println("HTTP Server Started");
}

void loop() {

  /* HANDLE HTTP REQUEST */
  server.handleClient();

  /* SOIL MOISTURE */
  int rawValue = analogRead(SOIL_PIN);
  moisture = map(rawValue, 4095, 1500, 0, 100);
  moisture = constrain(moisture, 0, 100);

  /* DHT SENSOR */
  humidity = dht.readHumidity();
  airTemp = dht.readTemperature();

  /* SOIL TEMPERATURE */
  soilTempSensor.requestTemperatures();
  soilTemp = soilTempSensor.getTempCByIndex(0);

  /* SIMULATED NPK VALUES */
  N = random(40, 80);
  P = random(20, 60);
  K = random(30, 70);

  /* HEALTH SCORE */
  healthScore = (N + P + K + moisture) / 4;

  /* SUSTAINABILITY SCORE */
  sustainabilityScore = (healthScore + soilTemp) / 2;

  /* SERIAL OUTPUT */

  Serial.println("------ SOIL DATA ------");

  Serial.print("Moisture: ");
  Serial.println(moisture);

  Serial.print("Air Temp: ");
  Serial.println(airTemp);

  Serial.print("Humidity: ");
  Serial.println(humidity);

  Serial.print("Soil Temp: ");
  Serial.println(soilTemp);

  Serial.print("Nitrogen: ");
  Serial.println(N);

  Serial.print("Phosphorus: ");
  Serial.println(P);

  Serial.print("Potassium: ");
  Serial.println(K);

  Serial.print("HealthScore: ");
  Serial.println(healthScore);

  Serial.print("SustainabilityScore: ");
  Serial.println(sustainabilityScore);

  /* FIREBASE UPLOAD */

  Firebase.RTDB.setInt(&fbdo, "/Soil/moisture", moisture);
  Firebase.RTDB.setFloat(&fbdo, "/Soil/airTemp", airTemp);
  Firebase.RTDB.setFloat(&fbdo, "/Soil/humidity", humidity);
  Firebase.RTDB.setFloat(&fbdo, "/Soil/soilTemp", soilTemp);

  Firebase.RTDB.setInt(&fbdo, "/Soil/Nitrogen", N);
  Firebase.RTDB.setInt(&fbdo, "/Soil/Phosphorus", P);
  Firebase.RTDB.setInt(&fbdo, "/Soil/Potassium", K);

  Firebase.RTDB.setInt(&fbdo, "/Soil/HealthScore", healthScore);
  Firebase.RTDB.setInt(&fbdo, "/Soil/SustainabilityScore", sustainabilityScore);

  Serial.println("--------------------------");

  delay(5000);
}
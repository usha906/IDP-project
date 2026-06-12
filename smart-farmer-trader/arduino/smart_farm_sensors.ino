/*
 * ============================================================
 * SmartFarm Arduino - On-Demand Sensor Reader
 *
 * BEHAVIOR:
 *   - Waits silently doing NOTHING
 *   - When it receives "READ" over Serial from the server:
 *       1. Reads MQ135 gas value
 *       2. Reads DHT11 temperature + humidity
 *       3. Sends ONE line: TEMP:30.5,HUM:60,GAS:420
 *       4. Goes back to waiting
 *   - If sensors fail: sends "ERROR"
 *   - No continuous printing. Trigger-based only.
 *
 * WIRING:
 *   MQ135  AOUT  -> A0
 *   MQ135  VCC   -> 5V
 *   MQ135  GND   -> GND
 *
 *   DHT11  DATA  -> Pin 2  (with 10k pull-up to 5V)
 *   DHT11  VCC   -> 5V
 *   DHT11  GND   -> GND
 *
 * LIBRARY: Install "DHT sensor library" by Adafruit
 *          + "Adafruit Unified Sensor"
 * ============================================================
 */

#include <DHT.h>

#define MQ135_PIN  A0
#define DHT_PIN     2
#define DHT_TYPE  DHT11

DHT dht(DHT_PIN, DHT_TYPE);

String inputBuffer = "";   // collects incoming serial characters

void setup() {
  Serial.begin(9600);
  dht.begin();

  // Wait for DHT11 to stabilize (it needs at least 1 second)
  delay(1500);

  // Signal ready (server ignores this line - it just confirms Arduino booted)
  Serial.println("READY");
}

void loop() {
  // Read any incoming serial characters into buffer
  while (Serial.available() > 0) {
    char c = (char)Serial.read();

    if (c == '\n') {
      // Full command received - process it
      inputBuffer.trim();

      if (inputBuffer == "READ") {
        readAndSendSensors();
      }
      // Unknown commands are silently ignored

      inputBuffer = "";  // clear for next command
    } else {
      inputBuffer += c;
    }
  }

  // Nothing else to do - just wait
}

// Called once per "READ" command
void readAndSendSensors() {
  // Small delay to let sensors settle
  delay(200);

  // --- Read DHT11 ---
  float temperature = dht.readTemperature();  // Celsius
  float humidity    = dht.readHumidity();

  // --- Read MQ135 ---
  int gasValue = analogRead(MQ135_PIN);

  // --- Validate DHT reading ---
  if (isnan(temperature) || isnan(humidity)) {
    Serial.println("ERROR:DHT_READ_FAILED");
    return;
  }

  // --- Send result in expected format ---
  // Format: TEMP:30.5,HUM:60,GAS:420
  Serial.print("TEMP:");
  Serial.print(temperature, 1);   // 1 decimal place
  Serial.print(",HUM:");
  Serial.print(humidity, 1);
  Serial.print(",GAS:");
  Serial.println(gasValue);       // println adds the \n the server parser needs
}

/*
 * VERIFICATION (before connecting to server):
 *   1. Open Arduino Serial Monitor at 9600 baud
 *   2. Type "READ" and press Enter (or set line ending to "Newline")
 *   3. You should see: TEMP:28.0,HUM:65,GAS:380
 *   4. Type "READ" again - you should get a fresh reading each time
 *
 * TROUBLESHOOTING:
 *   - "READY" not showing? -> Check COM port and baud rate (9600)
 *   - ERROR:DHT_READ_FAILED? -> Check DHT11 wiring, add 10k resistor DATA->VCC
 *   - GAS always 0? -> Check MQ135 AOUT is connected to A0
 *   - No response? -> Make sure line ending is set to "Newline" in Serial Monitor
 */

// ============================================================
// utils/serialReader.js  -  ON-DEMAND Arduino sensor reader
//
// FLOW:
//   1. Server starts -> serial port opened (idle)
//   2. Farmer clicks Upload Crop -> getSensorData() called
//   3. Sends "READ\n" to Arduino
//   4. Arduino reads once, replies: "TEMP:30.5,HUM:60,GAS:420"
//   5. We parse and return { temperature, humidity, gas }
//   6. Crop saved to MongoDB with real sensor values
//
//  NO continuous polling. NO simulation. Trigger-based only.
// ============================================================

const { SerialPort }     = require('serialport');
const { ReadlineParser } = require('@serialport/parser-readline');

const PORT_PATH       = process.env.SERIAL_PORT || 'COM3';
const BAUD_RATE       = parseInt(process.env.SERIAL_BAUD) || 9600;
const READ_TIMEOUT_MS = 8000;

let port   = null;
let parser = null;
let isOpen = false;

// Open port once at server startup - stays idle until crop upload
function startSerialListener() {
  console.log('📡 Opening serial port ' + PORT_PATH + ' at ' + BAUD_RATE + ' baud...');

  port   = new SerialPort({ path: PORT_PATH, baudRate: BAUD_RATE, autoOpen: false });
  parser = port.pipe(new ReadlineParser({ delimiter: '\n' }));

  port.open(function(err) {
    if (err) {
      console.warn('⚠️  Arduino not found on ' + PORT_PATH + ': ' + err.message);
      console.warn('   Crop uploads will be blocked until Arduino is connected.');
      isOpen = false;
      return;
    }
    isOpen = true;
    console.log('✅ Arduino ready on ' + PORT_PATH + ' - waiting for crop upload trigger...');
  });

  port.on('error', function(err) { console.error('❌ Serial error:', err.message); isOpen = false; });
  port.on('close', function()    { console.warn('⚠️  Serial port closed.');        isOpen = false; });
}

// Called ONLY when farmer submits crop upload form
// Returns Promise<{ temperature, humidity, gas }> or rejects with error
function getSensorData() {
  return new Promise(function(resolve, reject) {

    if (!isOpen || !port || !port.isOpen) {
      return reject(new Error(
        'Arduino not connected on ' + PORT_PATH + '. ' +
        'Plug in your Arduino and restart the server, then try again.'
      ));
    }

    var done          = false;
    var timeoutHandle = null;

    function onLine(line) {
      if (done) return;
      done = true;
      clearTimeout(timeoutHandle);
      parser.removeListener('data', onLine);

      var raw = line.trim();
      console.log('📥 Arduino replied: "' + raw + '"');

      if (raw.startsWith('ERROR')) {
        return reject(new Error('Sensor read failed. Check DHT11 and MQ135 wiring.'));
      }

      var parsed = parseSensorLine(raw);
      if (!parsed) {
        return reject(new Error('Cannot parse Arduino response: "' + raw + '". Expected: TEMP:xx,HUM:xx,GAS:xx'));
      }

      resolve(parsed);
    }

    parser.on('data', onLine);

    console.log('📤 Sending READ command to Arduino...');
    port.write('READ\n', function(err) {
      if (err) {
        parser.removeListener('data', onLine);
        return reject(new Error('Failed to write to Arduino: ' + err.message));
      }
    });

    timeoutHandle = setTimeout(function() {
      if (done) return;
      done = true;
      parser.removeListener('data', onLine);
      reject(new Error(
        'Arduino did not respond in 8 seconds. ' +
        'Make sure the sketch is uploaded and COM port matches .env'
      ));
    }, READ_TIMEOUT_MS);
  });
}

// Parse "TEMP:30.5,HUM:60,GAS:420" into { temperature, humidity, gas }
function parseSensorLine(line) {
  try {
    var map = {};
    line.split(',').forEach(function(part) {
      var kv = part.trim().split(':');
      if (kv[0] && kv[1] !== undefined) {
        map[kv[0].trim().toUpperCase()] = parseFloat(kv[1].trim());
      }
    });

    var temperature = map['TEMP'];
    var humidity    = map['HUM'];
    var gas         = map['GAS'];

    if (isNaN(temperature) || isNaN(humidity) || isNaN(gas)) return null;
    return { temperature: temperature, humidity: humidity, gas: gas };
  } catch(e) {
    return null;
  }
}

// Compute quality score from real sensor readings
function computeQualityScore(gas, temperature, humidity) {
  var score = 0;

  if      (gas < 300)  score += 3;
  else if (gas <= 500) score += 2;
  else                 score += 1;

  if      (temperature >= 20 && temperature <= 30) score += 3;
  else if (temperature >= 15 && temperature <= 35) score += 2;
  else                                             score += 1;

  if      (humidity >= 50 && humidity <= 70) score += 3;
  else if (humidity >= 40 && humidity <= 80) score += 2;
  else                                       score += 1;

  var pct   = Math.round(((score - 3) / 6) * 100);
  var label = pct >= 70 ? 'High' : pct >= 40 ? 'Medium' : 'Low';

  return { score: pct, label: label };
}

function isArduinoConnected() {
  return isOpen && port && port.isOpen;
}

module.exports = { startSerialListener, getSensorData, computeQualityScore, isArduinoConnected };

# 🌾 Smart Farmer–Trader Platform with IoT Crop Quality Detection

## Complete Setup Guide

---

## 📁 Project Structure

```
smart-farmer-trader/
│
├── backend/
│   ├── server.js              ← Main Express server
│   ├── package.json           ← Node.js dependencies
│   ├── .env                   ← Environment config (EDIT THIS)
│   │
│   ├── models/
│   │   ├── User.js            ← MongoDB User schema
│   │   ├── Crop.js            ← MongoDB Crop schema
│   │   └── Message.js         ← MongoDB Chat schema
│   │
│   ├── routes/
│   │   ├── auth.js            ← Login / Register APIs
│   │   ├── crops.js           ← Crop CRUD APIs
│   │   ├── chat.js            ← Messaging APIs
│   │   ├── sensor.js          ← Sensor data API
│   │   └── profile.js         ← User profile APIs
│   │
│   ├── middleware/
│   │   └── auth.js            ← JWT verification
│   │
│   └── utils/
│       └── serialReader.js    ← Arduino serial listener + quality logic
│
├── frontend/
│   ├── css/
│   │   └── style.css          ← Dark green glassmorphism UI
│   │
│   ├── js/
│   │   └── api.js             ← Shared API helpers (used by all pages)
│   │
│   └── pages/
│       ├── index.html         ← Login / Register page
│       ├── farmer-dashboard.html  ← Farmer dashboard
│       ├── marketplace.html   ← Trader marketplace
│       ├── chat.html          ← Messaging page
│       └── profile.html       ← User profile
│
└── arduino/
    └── smart_farm_sensors.ino ← Arduino sensor code
```

---

## ⚙️ Step 1: Prerequisites

Install these before starting:

| Tool | Download |
|------|----------|
| Node.js (v18+) | https://nodejs.org |
| MongoDB | https://www.mongodb.com/try/download/community |
| Arduino IDE | https://www.arduino.cc/en/software |
| Git (optional) | https://git-scm.com |

---

## 🔌 Step 2: Arduino Setup

### Wiring Diagram:

```
Arduino Uno
─────────────────────────────────────────────────────
MQ135 Gas Sensor:
  VCC  ──→  5V pin
  GND  ──→  GND pin
  AOUT ──→  A0 (Analog pin 0)

DHT11 Sensor:
  VCC  ──→  5V pin
  GND  ──→  GND pin
  DATA ──→  Digital pin 2
  (Connect 10kΩ resistor between VCC and DATA)
─────────────────────────────────────────────────────
```

### Upload the Sketch:

1. Open Arduino IDE
2. Open file: `arduino/smart_farm_sensors.ino`
3. Go to **Sketch → Include Library → Manage Libraries**
4. Search for **"DHT sensor library"** by Adafruit → Install
5. Also install **"Adafruit Unified Sensor"** (required by DHT library)
6. Select your board: **Tools → Board → Arduino Uno**
7. Select your port: **Tools → Port → COM3** (Windows) or **/dev/ttyUSB0** (Linux)
8. Click **Upload** (→ button)
9. Open **Serial Monitor** (9600 baud) to verify output:
   ```
   SmartFarm Sensor Ready!
   350,27.5,65
   348,27.6,64
   ...
   ```

### Find Your Serial Port:
- **Windows**: Device Manager → Ports (COM & LPT) → Arduino = "COM3" or "COM4"
- **Linux**: `ls /dev/tty*` → usually `/dev/ttyUSB0` or `/dev/ttyACM0`
- **Mac**: `ls /dev/cu.*` → usually `/dev/cu.usbmodem1401`

---

## 🗄️ Step 3: MongoDB Setup

### Option A: Local MongoDB
```bash
# Start MongoDB service
# Windows:
net start MongoDB

# Linux/Mac:
sudo systemctl start mongod
# or
mongod --dbpath /data/db
```

### Option B: MongoDB Atlas (Cloud - Free Tier)
1. Go to https://www.mongodb.com/atlas
2. Create a free cluster
3. Click "Connect" → "Connect your application"
4. Copy the connection string
5. Paste it in `.env` as `MONGO_URI`

---

## 🚀 Step 4: Backend Setup

```bash
# Navigate to backend folder
cd smart-farmer-trader/backend

# Install Node.js dependencies
npm install

# Edit the .env file
# (Use any text editor)
```

### Edit `.env` file:
```env
MONGO_URI=mongodb://localhost:27017/smartfarmertrader
JWT_SECRET=your_very_long_secret_key_here_change_this
PORT=5000

# IMPORTANT: Change this to your actual Arduino port!
SERIAL_PORT=/dev/ttyUSB0     # Linux
# SERIAL_PORT=COM3            # Windows
# SERIAL_PORT=/dev/cu.usbmodem1401  # Mac

SERIAL_BAUD=9600
```

### Start the Server:
```bash
# Development (auto-restarts on file changes)
npm run dev

# OR Production
npm start
```

You should see:
```
✅ MongoDB connected successfully
🚀 Server running at http://localhost:5000
📡 Attempting to connect to Arduino on /dev/ttyUSB0...
✅ Arduino connected on /dev/ttyUSB0
📊 Sensor → Gas: 350, Temp: 27.5°C, Humidity: 65%
```

> **Note**: If Arduino is not connected, the server will run with **simulated sensor data** and you'll see:
> ```
> ⚠️ Could not open serial port
> 🔁 Simulating sensor data (Arduino not connected)...
> ```

---

## 🌐 Step 5: Frontend Access

The backend serves the frontend automatically.

Open your browser and go to:
```
http://localhost:5000
```

Or open directly:
```
http://localhost:5000/pages/index.html
```

---

## 📱 How to Use the Platform

### Farmer Flow:
1. **Register** → Select role: "Farmer"
2. **Login** → Redirected to Farmer Dashboard
3. **View Sensor Panel** → See live gas, temp, humidity readings
4. **Add Crop** → Fill crop details → Submit
   - 🔑 System auto-attaches current sensor data
   - 🔑 Quality score is computed automatically
5. **Dashboard** → See stats, category chart, all listings

### Trader Flow:
1. **Register** → Select role: "Trader"
2. **Login** → Redirected to Marketplace
3. **Browse Crops** → See all farmer listings with quality scores
4. **Filter** → By category, location, price range
5. **View Details** → Click any crop card
6. **Contact Farmer** → See phone number popup
7. **Chat** → Start a conversation with the farmer

---

## 📡 IoT Quality Score Logic

The quality score is calculated when a farmer adds a crop:

| Factor | Measurement | Good | Moderate | Poor |
|--------|-------------|------|----------|------|
| Gas (MQ135) | Analog 0–1023 | < 300 | 300–500 | > 500 |
| Temperature | Celsius | 20–30°C | 15–35°C | Outside range |
| Humidity | Percentage | 50–70% | 40–80% | Outside range |

**Scoring:**
- Each factor: Good = 3 pts, Moderate = 2 pts, Poor = 1 pt
- Maximum = 9 points
- Quality % = ((score - 3) / 6) × 100

**Labels:**
- **High** (Green): Score ≥ 70%
- **Medium** (Yellow): Score 40–69%
- **Low** (Red): Score < 40%

---

## 🔌 API Reference

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | /api/auth/register | Public | Create account |
| POST | /api/auth/login | Public | Login |
| GET | /api/crops | Auth | Browse all crops |
| POST | /api/crops | Farmer | Add crop listing |
| GET | /api/crops/my | Farmer | My crops + stats |
| GET | /api/crops/:id | Auth | Crop details |
| DELETE | /api/crops/:id | Farmer | Remove listing |
| GET | /api/sensor/latest | Auth | Arduino data + quality |
| POST | /api/chat/send | Auth | Send message |
| GET | /api/chat/conversation/:id | Auth | Load conversation |
| GET | /api/chat/contacts | Auth | Chat contacts list |
| GET | /api/profile | Auth | My profile |
| PUT | /api/profile | Auth | Update profile |

---

## 🛠️ Troubleshooting

### "Cannot open serial port" error
- Make sure Arduino is connected via USB
- Check the port in `.env` matches what Arduino IDE shows
- On Linux, add your user to the `dialout` group:
  ```bash
  sudo usermod -a -G dialout $USER
  # Then log out and log back in
  ```

### MongoDB connection failed
- Make sure MongoDB service is running
- Check `MONGO_URI` in `.env` is correct

### "Token expired" error on frontend
- Click Logout and login again
- JWT tokens expire after 7 days

### DHT11 reads "nan" values
- Check your wiring (especially the pull-up resistor)
- Try changing DHT_PIN in the sketch
- Make sure the DHT library is correctly installed

---

## 🔒 Security Notes for Production

1. Change `JWT_SECRET` to a long random string (32+ chars)
2. Use HTTPS (get SSL certificate)
3. Enable MongoDB authentication
4. Add rate limiting: `npm install express-rate-limit`
5. Add input validation: `npm install express-validator`
6. Remove `.env` from version control (add to `.gitignore`)

---

## 📦 Dependencies

### Backend
```json
{
  "express": "^4.18.2",
  "mongoose": "^7.3.1",
  "bcryptjs": "^2.4.3",
  "jsonwebtoken": "^9.0.0",
  "serialport": "^12.0.0",
  "@serialport/parser-readline": "^12.0.0",
  "cors": "^2.8.5",
  "dotenv": "^16.0.3"
}
```

### Frontend
- No build tool required — plain HTML/CSS/JS
- Chart.js loaded from CDN (category donut chart)
- Google Fonts loaded from CDN

### Arduino Libraries
- DHT sensor library by Adafruit
- Adafruit Unified Sensor (dependency)

---

Made with 🌾 for Smart Agriculture | Final Year Project

const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const ALARMS_FILE = path.join(__dirname, 'alarms.json');

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Explicit PWA static asset routes
app.get('/manifest.json', (req, res) => {
  res.setHeader('Content-Type', 'application/manifest+json');
  res.sendFile(path.join(__dirname, 'manifest.json'));
});

app.get('/service-worker.js', (req, res) => {
  res.setHeader('Content-Type', 'application/javascript');
  res.setHeader('Service-Worker-Allowed', '/');
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(__dirname, 'service-worker.js'));
});

app.use(express.static(__dirname));

// Helper: read alarms from alarms.json
function readAlarms() {
  try {
    if (!fs.existsSync(ALARMS_FILE)) {
      fs.writeFileSync(ALARMS_FILE, JSON.stringify([], null, 2), 'utf8');
      return [];
    }
    const data = fs.readFileSync(ALARMS_FILE, 'utf8');
    if (!data || !data.trim()) {
      return [];
    }
    return JSON.parse(data);
  } catch (err) {
    console.error('Error reading alarms file:', err);
    return [];
  }
}

// Helper: write alarms to alarms.json
function writeAlarms(alarms) {
  try {
    fs.writeFileSync(ALARMS_FILE, JSON.stringify(alarms, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error('Error writing alarms file:', err);
    return false;
  }
}

// GET /api/alarms - Returns list of alarms
app.get('/api/alarms', (req, res) => {
  try {
    const alarms = readAlarms();
    res.json(alarms);
  } catch (err) {
    console.error('Error fetching alarms:', err);
    res.status(500).json({ error: 'Failed to fetch alarms' });
  }
});

// POST /api/alarms - Adds a new alarm
app.post('/api/alarms', (req, res) => {
  try {
    const { time, label, enabled } = req.body || {};

    if (!time) {
      return res.status(400).json({ error: 'Time is required' });
    }

    const alarms = readAlarms();
    const newAlarm = {
      id: (req.body && req.body.id) ? String(req.body.id) : Date.now().toString(),
      time,
      label: label || 'Alarm',
      enabled: enabled !== undefined ? enabled : true
    };

    alarms.push(newAlarm);
    writeAlarms(alarms);

    return res.status(201).json(newAlarm);
  } catch (err) {
    console.error('Error creating alarm:', err);
    return res.status(500).json({ error: 'Failed to create alarm' });
  }
});

// DELETE /api/alarms/:id - Removes an alarm
app.delete('/api/alarms/:id', (req, res) => {
  try {
    const { id } = req.params;
    let alarms = readAlarms();

    const initialLength = alarms.length;
    alarms = alarms.filter(alarm => String(alarm.id) !== String(id));

    if (alarms.length === initialLength) {
      return res.status(404).json({ error: 'Alarm not found' });
    }

    writeAlarms(alarms);
    res.json({ message: 'Alarm deleted successfully', id });
  } catch (err) {
    console.error('Error deleting alarm:', err);
    res.status(500).json({ error: 'Failed to delete alarm' });
  }
});

// Start Express server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on all network interfaces at http://0.0.0.0:${PORT}`);
});

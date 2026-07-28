// Audio Object
const alarmSound = new Audio('alarm.mp3');
alarmSound.loop = true; // Alarm continuously baje ga jab tak user stop na kare

let activeAlarms = [];
let ringingAlarm = null;
let isAudioUnlocked = false;

// Register Service Worker for PWA
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/service-worker.js')
            .then(reg => console.log('[PWA] Service Worker registered with scope:', reg.scope))
            .catch(err => console.error('[PWA] Service Worker registration failed:', err));
    });
}

// Request Notification Permission on initial load & user gesture
function requestNotificationPermission() {
    if ('Notification' in window && Notification.permission !== 'granted' && Notification.permission !== 'denied') {
        Notification.requestPermission().then(permission => {
            console.log('[Notification] Permission status:', permission);
        }).catch(err => console.warn('[Notification] Permission error:', err));
    }
}

document.addEventListener('DOMContentLoaded', requestNotificationPermission);

// Pre-warm / unlock audio context on first user interaction to bypass autoplay blocking policy
function unlockAudio() {
    if (isAudioUnlocked) return;
    
    alarmSound.play()
        .then(() => {
            alarmSound.pause();
            alarmSound.currentTime = 0;
            isAudioUnlocked = true;
            console.log("Audio unlocked successfully for autoplay.");
        })
        .catch(err => {
            console.warn("Audio unlock attempt failed (waiting for direct interaction):", err);
        });
}

// Invisible / subtle user interaction listeners
['click', 'touchstart', 'keydown'].forEach(eventType => {
    window.addEventListener(eventType, () => {
        unlockAudio();
        requestNotificationPermission();
    }, { once: true });
});

// Trigger Mobile Web / Push Notification
function sendMobileNotification(alarm) {
    if ('Notification' in window && Notification.permission === 'granted') {
        const title = `⏰ ALARM: ${alarm.label || 'CyberAlarm'}`;
        const options = {
            body: `Alarm ringing for ${alarm.time}! Click to open CyberAlarm and stop alarm.`,
            icon: 'icon-192.png',
            badge: 'icon-192.png',
            tag: `cyber-alarm-${alarm.id || alarm.time}`,
            renotify: true,
            requireInteraction: true,
            vibrate: [300, 100, 300, 100, 300]
        };

        if (navigator.serviceWorker && navigator.serviceWorker.ready) {
            navigator.serviceWorker.ready.then(registration => {
                registration.showNotification(title, options);
            }).catch(() => {
                new Notification(title, options);
            });
        } else {
            new Notification(title, options);
        }
    }
}

// Live Clock & Alarm Checker
function updateClock() {
    const now = new Date();
    const currentHours = String(now.getHours()).padStart(2, '0');
    const currentMinutes = String(now.getMinutes()).padStart(2, '0');
    const currentTimeString = `${currentHours}:${currentMinutes}`; // HH:MM format

    document.getElementById('current-time').innerText = now.toLocaleTimeString('en-US', { hour12: false });
    document.getElementById('current-date').innerText = now.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });

    // Check if any alarm matches current time
    activeAlarms.forEach(alarm => {
        if (alarm.time === currentTimeString && !ringingAlarm) {
            triggerAlarm(alarm);
        }
    });
}

// Trigger Sound & Notification (Non-blocking HTML modal & UI notification)
function triggerAlarm(alarm) {
    ringingAlarm = alarm;

    // Update modal & main banner UI labels
    const labelText = alarm.label || 'Alarm';
    const timeText = alarm.time || '';

    const modalLabel = document.getElementById('modal-alarm-label');
    const modalTime = document.getElementById('modal-alarm-time');
    const bannerTitle = document.getElementById('banner-alarm-title');
    const bannerTime = document.getElementById('banner-alarm-time');

    if (modalLabel) modalLabel.innerText = labelText;
    if (modalTime) modalTime.innerText = timeText;
    if (bannerTitle) bannerTitle.innerText = `Alarm Ringing: ${labelText}`;
    if (bannerTime) bannerTime.innerText = timeText;

    // Show non-blocking modal and main card ringing banner
    const alarmModal = document.getElementById('alarm-modal');
    const ringingBanner = document.getElementById('ringing-banner');

    if (alarmModal) alarmModal.classList.remove('hidden');
    if (ringingBanner) ringingBanner.classList.remove('hidden');

    // Trigger Mobile / Desktop Web Notification
    sendMobileNotification(alarm);

    // Promise-handled audio play
    alarmSound.play()
        .then(() => {
            console.log("Alarm sound playing successfully.");
        })
        .catch(err => {
            console.error("Audio playback error or blocked by autoplay policy:", err);
        });
}

function stopAlarm() {
    alarmSound.pause();
    alarmSound.currentTime = 0;
    ringingAlarm = null;

    // Hide non-blocking modal and ringing banner
    const alarmModal = document.getElementById('alarm-modal');
    const ringingBanner = document.getElementById('ringing-banner');

    if (alarmModal) alarmModal.classList.add('hidden');
    if (ringingBanner) ringingBanner.classList.add('hidden');
}

// Attach explicit Stop Alarm button click listeners
document.addEventListener('DOMContentLoaded', () => {
    const modalStopBtn = document.getElementById('modal-stop-btn');
    const mainStopBtn = document.getElementById('main-stop-btn');

    if (modalStopBtn) modalStopBtn.addEventListener('click', stopAlarm);
    if (mainStopBtn) mainStopBtn.addEventListener('click', stopAlarm);
});

setInterval(updateClock, 1000);
updateClock();

const API_URL = `${window.location.protocol}//${window.location.hostname}:3000/api/alarms`;

// Fetch Alarms from Backend
async function fetchAlarms() {
    try {
        const res = await fetch(API_URL);
        activeAlarms = await res.json();
        renderAlarms(activeAlarms);
    } catch (err) {
        console.log('Backend offline or connecting...');
    }
}

function renderAlarms(alarms) {
    const list = document.getElementById('alarms-list');
    list.innerHTML = '';

    if (alarms.length === 0) {
        list.innerHTML = `<li style="text-align:center; color: var(--text-muted); font-size:0.85rem; padding: 10px;">No active alarms set</li>`;
        return;
    }

    alarms.forEach(alarm => {
        const li = document.createElement('li');
        li.className = 'alarm-item';
        li.innerHTML = `
      <div class="alarm-info">
        <h4>${alarm.time}</h4>
        <p>${alarm.label || 'Alarm'}</p>
      </div>
      <button class="delete-btn" onclick="deleteAlarm('${alarm.id}')">Delete</button>
    `;
        list.appendChild(li);
    });
}

// Add Alarm
document.getElementById('add-alarm-btn').addEventListener('click', async () => {
    unlockAudio();
    const time = document.getElementById('alarm-time').value;
    const label = document.getElementById('alarm-label').value;
    if (!time) return alert('Please select a time!');

    try {
        await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ time, label })
        });
        document.getElementById('alarm-time').value = '';
        document.getElementById('alarm-label').value = '';
        fetchAlarms();
    } catch (err) {
        alert('Failed to connect to backend.');
    }
});

// Delete Alarm
async function deleteAlarm(id) {
    try {
        await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
        fetchAlarms();
    } catch (err) {
        alert('Error deleting alarm');
    }
}

fetchAlarms();
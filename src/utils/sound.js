let _ctx = null;

function getCtx() {
  if (_ctx) return _ctx;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  _ctx = new AudioContext();
  return _ctx;
}

let _alarmAudio = null;

export async function playAlarm() {
  if (_alarmAudio) {
    _alarmAudio.pause();
    _alarmAudio = null;
  }
  
  return new Promise((resolve) => {
    _alarmAudio = new Audio('/notification.mp3');
    _alarmAudio.loop = true; // Make it loop like an alarm
    _alarmAudio.onerror = resolve; // Resolve anyway to avoid blocking
    _alarmAudio.play().catch(resolve);
  });
}

export function stopAlarm() {
  if (_alarmAudio) {
    _alarmAudio.pause();
    _alarmAudio.currentTime = 0;
    _alarmAudio = null;
  }
}


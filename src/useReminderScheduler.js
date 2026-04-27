import { useEffect, useMemo, useRef, useState } from 'react';
import { loadJson, saveJson } from './utils/storage';
import { playAlarm, stopAlarm } from './utils/sound';
import { toHHMM } from './utils/time';

const FIRED_KEY = 'medreminder:fired:v1';

async function notify(title, body) {
  if (!('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg) {
        await reg.showNotification(title, {
          body,
          icon: '/logo192.png',
          badge: '/logo192.png',
          vibrate: [200, 100, 200, 100, 200, 100, 400],
          requireInteraction: true
        });
        return;
      }
    }
    // eslint-disable-next-line no-new
    new Notification(title, { body, icon: '/logo192.png' });
  } catch {
    // ignore
  }
}

function nowKey(date) {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export default function useReminderScheduler(medicines) {
  const [permission, setPermission] = useState(() =>
    'Notification' in window ? Notification.permission : 'unsupported'
  );
  
  const [activeAlarm, setActiveAlarm] = useState(null);

  const firedRef = useRef(loadJson(FIRED_KEY, {}));

  const today = useMemo(() => nowKey(new Date()), []);

  useEffect(() => {
    // Clean fired map daily (keeps storage small)
    const fired = firedRef.current || {};
    const keys = Object.keys(fired);
    for (const k of keys) {
      if (!k.startsWith(today)) delete fired[k];
    }
    firedRef.current = fired;
    saveJson(FIRED_KEY, firedRef.current);
  }, [today]);

  useEffect(() => {
    const tick = async () => {
      const now = new Date();
      const hhmm = toHHMM(now);
      const dayKey = nowKey(now);

      for (const med of medicines) {
        const times = Array.isArray(med.times) ? med.times : [];
        if (!times.includes(hhmm)) continue;

        const firedId = `${dayKey}|${med.id}|${hhmm}`;
        if (firedRef.current[firedId]) continue;

        firedRef.current[firedId] = Date.now();
        saveJson(FIRED_KEY, firedRef.current);

        notify('Medicine reminder', `${med.name}${med.dose ? ` — ${med.dose}` : ''} (${hhmm})`);
        
        setActiveAlarm({ med, time: hhmm });
        await playAlarm();
      }
    };

    // check often enough to catch minute changes even if tab sleeps a bit
    const id = window.setInterval(tick, 10_000);
    tick();
    return () => window.clearInterval(id);
  }, [medicines]);

  useEffect(() => {
    if (!('Notification' in window)) return undefined;
    const onVis = () => setPermission(Notification.permission);
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('focus', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('focus', onVis);
    };
  }, []);

  const requestPermission = async () => {
    if (!('Notification' in window)) {
      setPermission('unsupported');
      return;
    }
    if (window.isSecureContext === false) {
      setPermission(Notification.permission);
      return;
    }
    try {
      const p = await Notification.requestPermission();
      setPermission(p);
    } catch {
      setPermission(Notification.permission);
    }
  };

  const dismissAlarm = () => {
    stopAlarm();
    setActiveAlarm(null);
  };

  return { permission, requestPermission, activeAlarm, dismissAlarm };
}


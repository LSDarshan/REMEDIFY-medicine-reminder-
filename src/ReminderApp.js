import { useEffect, useState, useRef } from 'react';
import { motion, useScroll, useTransform, useInView, AnimatePresence } from 'framer-motion';
import './ReminderApp.css';
import { loadJson, saveJson } from './utils/storage';
import useReminderScheduler from './useReminderScheduler';
import { isValidHHMM, toHHMM } from './utils/time';
import { getProfile, replaceMedicines, serverHealth, setProfilePhone } from './api';

const STORAGE_KEY = 'medreminder:medicines:v1';
const PHONE_KEY = 'medreminder:phone:v1';
const TUTORIAL_KEY = 'medreminder:tutorial:v1';

function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function sortTimes(times) {
  return [...new Set(times.filter(isValidHHMM))].sort();
}

export default function ReminderApp() {
  const [screen, setScreen] = useState('home'); // 'home' | 'app'
  const [medicines, setMedicines] = useState(() => loadJson(STORAGE_KEY, []));
  const [phone, setPhone] = useState(() => loadJson(PHONE_KEY, ''));

  const [name, setName] = useState('');
  const [dose, setDose] = useState('');
  const [timeInput, setTimeInput] = useState('08:00');
  const [times, setTimes] = useState(['08:00']);
  const [nowHHMM, setNowHHMM] = useState(() => toHHMM(new Date()));
  const [permMsg, setPermMsg] = useState('');
  
  // Tutorial State
  const [showTutorial, setShowTutorial] = useState(() => {
    return localStorage.getItem(TUTORIAL_KEY) !== 'done';
  });
  const [tutorialStep, setTutorialStep] = useState(1);

  const completeTutorial = () => {
    localStorage.setItem(TUTORIAL_KEY, 'done');
    setShowTutorial(false);
  };
  const [serverOk, setServerOk] = useState(false);
  const [serverMsg, setServerMsg] = useState('');

  useEffect(() => {
    saveJson(STORAGE_KEY, medicines);
  }, [medicines]);

  useEffect(() => {
    saveJson(PHONE_KEY, phone);
  }, [phone]);

  const { permission, requestPermission, activeAlarm, dismissAlarm } = useReminderScheduler(medicines);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await serverHealth();
        const p = await getProfile();
        if (cancelled) return;
        setServerOk(true);
        setServerMsg('Server connected.');
        if (p?.phone && !phone) setPhone(p.phone);
      } catch {
        if (cancelled) return;
        setServerOk(false);
        setServerMsg('Phone SMS server not running (local only).');
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!serverOk) return;
    const id = window.setTimeout(() => {
      replaceMedicines(medicines).catch(() => {});
    }, 400);
    return () => window.clearTimeout(id);
  }, [medicines, serverOk]);

  useEffect(() => {
    if (!serverOk) return;
    const id = window.setTimeout(() => {
      setProfilePhone(phone).catch(() => {});
    }, 400);
    return () => window.clearTimeout(id);
  }, [phone, serverOk]);

  useEffect(() => {
    const id = window.setInterval(() => setNowHHMM(toHHMM(new Date())), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (permission === 'granted') setPermMsg('Notifications enabled.');
    else if (permission === 'denied') setPermMsg('Notifications blocked in browser settings.');
    else if (permission === 'default') setPermMsg('Click “Enable notifications” to allow reminders.');
    else setPermMsg('');
  }, [permission]);

  useEffect(() => {
    document.title = screen === 'home' ? 'Remedify — Welcome' : 'Remedify — Reminders';
  }, [screen]);

  const addTime = () => {
    if (!isValidHHMM(timeInput)) return;
    setTimes(prev => sortTimes([...prev, timeInput]));
  };

  const removeTime = t => setTimes(prev => prev.filter(x => x !== t));

  const addMedicine = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const med = {
      id: uid(),
      name: trimmed,
      dose: dose.trim(),
      times: sortTimes(times),
      createdAt: Date.now(),
    };
    setMedicines(prev => [med, ...prev]);
    setName('');
    setDose('');
    setTimeInput('08:00');
    setTimes(['08:00']);
  };

  const deleteMedicine = id => setMedicines(prev => prev.filter(m => m.id !== id));

  const clearAll = () => {
    setMedicines([]);
  };

  const onEnableNotifications = async () => {
    await requestPermission();
  };

  const phoneHelp =
    'For phone SMS reminders, keep the server running and add your number here (with country code).';

  const { scrollYProgress } = useScroll();
  const heroOpacity = useTransform(scrollYProgress, [0, 0.15], [1, 0]);
  const heroScale = useTransform(scrollYProgress, [0, 0.15], [1, 0.9]);
  const heroY = useTransform(scrollYProgress, [0, 0.15], [0, 80]);

  // Parallax offsets for the graphics
  const graphicY1 = useTransform(scrollYProgress, [0, 0.4], [100, -50]);
  const graphicY2 = useTransform(scrollYProgress, [0.3, 0.7], [100, -50]);

  // Text animation variants
  const staggerContainer = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.15 }
    }
  };
  
  const textVariant = {
    hidden: { opacity: 0, y: 30 },
    show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] } }
  };

  if (screen === 'home') {
    return (
      <div className="LandingPage">
        <motion.div 
          className="LandingSection HeroSection"
          style={{ opacity: heroOpacity, scale: heroScale, y: heroY }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
          >
            <div className="BrandPill" style={{ marginBottom: 24 }}>
              <span className="BrandDot" />
              <span className="BrandText">Remedify</span>
            </div>
            <h1 className="HeroTitle">
              Your health,<br />
              <span className="GradientText">beautifully managed.</span>
            </h1>
            <p className="HeroSub">
              Set multiple daily medicine times, get native phone reminders, and stay consistent.
            </p>
            <div className="HeroCtas">
              <button className="Btn BtnPrimary BtnBig" type="button" onClick={() => setScreen('app')}>
                Enter dashboard
              </button>
              <button className="Btn BtnGhost BtnBig" type="button" onClick={onEnableNotifications}>
                Enable notifications
              </button>
            </div>
          </motion.div>
        </motion.div>

        <div className="LandingSection FeatureSection">
          <motion.div 
            className="SplitSection"
            variants={staggerContainer}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-100px" }}
          >
            <div className="TextSide">
              <motion.h2 className="FeatureTitle" variants={textVariant}>
                Never miss a <span className="GradientText">single dose.</span>
              </motion.h2>
              <motion.p className="FeatureText" variants={textVariant}>
                Experience clear, native push notifications that grab your attention and require interaction to dismiss, exactly when you need them.
              </motion.p>
            </div>
            <motion.div className="GraphicSide" style={{ y: graphicY1 }}>
              <img src="/notification_graphic.png" alt="Notification Graphic" className="FeatureGraphic" />
            </motion.div>
          </motion.div>
        </div>

        <div className="LandingSection FeatureSection">
          <motion.div 
            className="SplitSection Reverse"
            variants={staggerContainer}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-100px" }}
          >
            <div className="TextSide">
              <motion.h2 className="FeatureTitle" variants={textVariant}>
                Syncs <span className="GradientText">flawlessly.</span>
              </motion.h2>
              <motion.p className="FeatureText" variants={textVariant}>
                Add your phone number to get SMS reminders as a fallback. Remedify keeps your schedule perfectly in sync everywhere.
              </motion.p>
              <motion.div style={{ marginTop: 32 }} variants={textVariant}>
                <input
                  className="Input"
                  style={{ width: '100%', maxWidth: 360, padding: '14px 18px', fontSize: 16 }}
                  inputMode="tel"
                  placeholder="Phone e.g., +1 234 567 8900"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                />
                <div className="Sub" style={{ marginTop: 12 }}>{serverMsg}</div>
              </motion.div>
            </div>
            <motion.div className="GraphicSide" style={{ y: graphicY2 }}>
              <img src="/sync_graphic.png" alt="Sync Graphic" className="FeatureGraphic" />
            </motion.div>
          </motion.div>
        </div>

        <motion.div 
          className="LandingSection FeatureSection"
          initial={{ opacity: 0, y: 80 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
        >
          <h2 className="FeatureTitle" style={{ marginBottom: 0 }}>At a <span className="GradientText">glance.</span></h2>
          <p className="FeatureText" style={{ textAlign: 'center', marginBottom: 40, maxWidth: 600 }}>
            Everything you need to know about your routine, front and center.
          </p>
          <div className="HeroStats">
            <div className="Stat">
              <div className="StatNum" style={{ fontSize: 42, background: 'linear-gradient(135deg, #fff, #aaa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>{medicines.length}</div>
              <div className="StatLabel">Medicines Saved</div>
            </div>
            <div className="Stat">
              <div className="StatNum" style={{ fontSize: 42, background: 'linear-gradient(135deg, #fff, #aaa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>{permission === 'granted' ? 'ON' : 'OFF'}</div>
              <div className="StatLabel">Notifications</div>
            </div>
            <div className="Stat">
              <div className="StatNum" style={{ fontSize: 42, background: 'linear-gradient(135deg, #fff, #aaa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>{nowHHMM}</div>
              <div className="StatLabel">Current Time</div>
            </div>
          </div>
          
          <div style={{ marginTop: 80, paddingBottom: 80 }}>
            <button className="Btn BtnPrimary BtnBig" type="button" onClick={() => setScreen('app')} style={{ fontSize: 18, padding: '16px 32px' }}>
              Get Started Now
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <motion.div 
      className="Card"
      initial={{ opacity: 0, scale: 0.95, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="TitleRow">
        <div>
          <div className="Title">
            Remedify <span style={{ opacity: 0.6, fontWeight: 700 }}>•</span> Reminders
          </div>
          <div className="Sub">
            Set multiple daily times. Keep this tab open for reminders. Current minute: <b>{nowHHMM}</b>
          </div>
        </div>
        <div className="Badge">Notifications: {permission}</div>
      </div>

      <div className="Grid">
        <div className="Panel">
          <p className="PanelTitle">Add medicine</p>

          <div className="Row">
            <div className="Field">
              <div className="Label">Medicine name</div>
              <input
                className="Input"
                placeholder="e.g., Paracetamol"
                value={name}
                onChange={e => setName(e.target.value)}
              />
            </div>
            <div className="Field">
              <div className="Label">Dose (optional)</div>
              <input
                className="Input"
                placeholder="e.g., 500mg / 1 tablet"
                value={dose}
                onChange={e => setDose(e.target.value)}
              />
            </div>
          </div>

          <div style={{ height: 10 }} />

          <div className="Row3">
            <div className="Field">
              <div className="Label">Time (24-hour)</div>
              <input
                className="Input"
                type="time"
                value={timeInput}
                onChange={e => setTimeInput(e.target.value)}
              />
            </div>
            <div className="Field" style={{ justifyContent: 'flex-end' }}>
              <div className="Label">&nbsp;</div>
              <button className="Btn BtnPrimary" type="button" onClick={addTime}>
                Add time
              </button>
            </div>
            <div className="Field" style={{ justifyContent: 'flex-end' }}>
              <div className="Label">&nbsp;</div>
              <button className="Btn" type="button" onClick={onEnableNotifications}>
                Enable notifications
              </button>
            </div>
          </div>

          <div className="Times" aria-label="selected-times">
            {times.map(t => (
              <span className="Chip" key={t}>
                <span className="ChipTime">{t}</span>
                <button className="Btn BtnSmall BtnDanger" type="button" onClick={() => removeTime(t)}>
                  Remove
                </button>
              </span>
            ))}
          </div>

          <div className="BtnRow">
            <button className="Btn BtnPrimary" type="button" onClick={addMedicine}>
              Save medicine
            </button>
            <button className="Btn" type="button" onClick={() => setScreen('home')}>
              Back to home
            </button>
            <button className="Btn BtnDanger" type="button" onClick={clearAll} disabled={medicines.length === 0}>
              Clear all
            </button>
          </div>
        </div>

        <div className="Panel">
          <p className="PanelTitle">Your reminders</p>

          {medicines.length === 0 ? (
            <div className="Sub">No medicines yet. Add one on the left.</div>
          ) : (
            <div className="List">
              <AnimatePresence>
                {medicines.map(m => (
                  <motion.div 
                    className="Item" 
                    key={m.id}
                    layout
                    initial={{ opacity: 0, x: -20, scale: 0.95 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: 20, scale: 0.95 }}
                    transition={{ duration: 0.3, ease: "easeOut" }}
                  >
                    <div>
                      <div className="ItemTitle">{m.name}</div>
                      <div className="ItemMeta">
                        {m.dose ? `${m.dose} • ` : ''}
                        Times: <b>{(m.times || []).join(', ')}</b>
                      </div>
                    </div>
                    <button className="Btn BtnSmall BtnDanger" type="button" onClick={() => deleteMedicine(m.id)}>
                      Delete
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {activeAlarm && (
          <motion.div 
            className="AlarmOverlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div 
              className="AlarmModal"
              initial={{ scale: 0.8, y: 50, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.8, y: 50, opacity: 0 }}
              transition={{ type: "spring", damping: 20, stiffness: 300 }}
            >
              <div className="AlarmIcon">🔔</div>
              <h2 className="AlarmTitle">Time for Medicine</h2>
              <div className="AlarmMedName">{activeAlarm.med.name}</div>
              {activeAlarm.med.dose && <div className="AlarmMedDose">{activeAlarm.med.dose}</div>}
              <div className="AlarmTime">Scheduled for {activeAlarm.time}</div>
              
              <button className="Btn BtnPrimary BtnBig" style={{ marginTop: 32, width: '100%' }} onClick={dismissAlarm}>
                Dismiss Alarm
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showTutorial && screen === 'app' && (
          <motion.div 
            className="AlarmOverlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div 
              className="AlarmModal"
              initial={{ scale: 0.9, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.9, y: 20, opacity: 0 }}
              transition={{ type: "spring", damping: 20, stiffness: 300 }}
              style={{ padding: '60px 40px', maxWidth: 600 }}
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={tutorialStep}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                >
                  {tutorialStep === 1 && (
                    <>
                      <div className="TutorialIcon">👋</div>
                      <h2 className="AlarmTitle" style={{ fontSize: 32 }}>Welcome to Remedify</h2>
                      <p className="TutorialText">We are going to help you remember your medicines. Let's do a quick setup!</p>
                    </>
                  )}
                  {tutorialStep === 2 && (
                    <>
                      <div className="TutorialIcon">📝</div>
                      <h2 className="AlarmTitle" style={{ fontSize: 32 }}>Step 1: The Name</h2>
                      <p className="TutorialText">First, type the exact name of your medicine in the box on the left side of your screen.</p>
                    </>
                  )}
                  {tutorialStep === 3 && (
                    <>
                      <div className="TutorialIcon">⏰</div>
                      <h2 className="AlarmTitle" style={{ fontSize: 32 }}>Step 2: The Time</h2>
                      <p className="TutorialText">Next, pick the exact time of day you need to take it, and click the yellow <b>"Add time"</b> button.</p>
                    </>
                  )}
                  {tutorialStep === 4 && (
                    <>
                      <div className="TutorialIcon">💾</div>
                      <h2 className="AlarmTitle" style={{ fontSize: 32 }}>Step 3: Save It</h2>
                      <p className="TutorialText">Finally, click <b>"Save medicine"</b>. It will magically appear in your list on the right!</p>
                    </>
                  )}
                  {tutorialStep === 5 && (
                    <>
                      <div className="TutorialIcon">⚠️</div>
                      <h2 className="AlarmTitle" style={{ fontSize: 32, color: '#ffd163' }}>Crucial Rule</h2>
                      <p className="TutorialText">To hear the alarm, you MUST keep this website tab open on your phone or computer. Do not close it!</p>
                    </>
                  )}
                </motion.div>
              </AnimatePresence>

              <div style={{ marginTop: 40, display: 'flex', gap: 16 }}>
                {tutorialStep < 5 ? (
                  <button className="Btn BtnPrimary BtnBig" style={{ width: '100%', fontSize: 24, padding: '20px' }} onClick={() => setTutorialStep(prev => prev + 1)}>
                    Next Step ➔
                  </button>
                ) : (
                  <button className="Btn BtnPrimary BtnBig" style={{ width: '100%', fontSize: 24, padding: '20px' }} onClick={completeTutorial}>
                    I Understand. Let's Go!
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}


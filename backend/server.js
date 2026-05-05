require('dotenv').config();
const express  = require('express');
const mongoose = require('mongoose');
const jwt      = require('jsonwebtoken');
const cors     = require('cors');
const webpush  = require('web-push');

const app = express();
app.use(express.json());
app.use(cors({ origin: '*' }));

// ─── DB Connect ───────────────────────────────────────────────────────────────
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB error:', err));

if (process.env.VAPID_PUBLIC && process.env.VAPID_PRIVATE) {
  webpush.setVapidDetails('mailto:admin@habitos.app', process.env.VAPID_PUBLIC, process.env.VAPID_PRIVATE);
}

// ─── Schemas ──────────────────────────────────────────────────────────────────
const DayLogSchema = new mongoose.Schema({
  date:           { type: String, required: true, unique: true },
  tasks:          { type: mongoose.Schema.Types.Mixed, default: {} },
  catPrepSeconds: { type: Number, default: 0 },
  scores: {
    knowledge:            { type: Number, default: 0 },
    health:               { type: Number, default: 0 },
    hygiene:              { type: Number, default: 0 },
    social:               { type: Number, default: 0 },
    total:                { type: Number, default: 0 },
    plusUltra:            { type: Number, default: 0 },
    isPlusUltra:          { type: Boolean, default: false },
    entertainmentPenalty: { type: Number, default: 0 },
    toiletBonus:          { type: Number, default: 0 },
    sleepDurationPts:     { type: Number, default: 0 },
    sleepBedtimePts:      { type: Number, default: 0 },
  },
  isRestDay:    { type: Boolean, default: false },
  isLocked:     { type: Boolean, default: false },
  journal:      { type: String, default: '' },
  skillLearned: { type: String, default: '' },
  timerSessions:  { type: mongoose.Schema.Types.Mixed, default: [] },
  timerIsRunning: { type: Boolean, default: false },
  timerIsPaused:  { type: Boolean, default: false },
  timerStartedAt: { type: Date,    default: null },
  createdAt:      { type: Date,    default: Date.now },
  updatedAt:      { type: Date,    default: Date.now },
});

const CatScoreSchema = new mongoose.Schema({
  date: { type: String, required: true }, examName: { type: String, required: true },
  lrdi: { type: Number, default: 0 }, lrdiMax: { type: Number, default: 100 },
  quant: { type: Number, default: 0 }, quantMax: { type: Number, default: 100 },
  varc: { type: Number, default: 0 }, varcMax: { type: Number, default: 100 },
  total: { type: Number, default: 0 }, totalMax: { type: Number, default: 300 },
  notes: { type: String, default: '' }, createdAt: { type: Date, default: Date.now },
});

const SkillSchema = new mongoose.Schema({
  date: { type: String, required: true }, description: { type: String, required: true },
  category: { type: String, default: 'General', enum: ['General','Tech','Finance','Language','Fitness','Creative','Other'] },
  createdAt: { type: Date, default: Date.now },
});

const PushSubSchema = new mongoose.Schema({
  subscription: { type: Object, required: true }, createdAt: { type: Date, default: Date.now },
});

const UserMetricsSchema = new mongoose.Schema({
  date: { type: String, required: true }, weight: Number, height: Number,
  bmi: Number, bmr: Number, createdAt: { type: Date, default: Date.now },
});

const CountdownSchema = new mongoose.Schema({
  title:       { type: String, required: true },
  targetDate:  { type: String, required: true },
  targetTime:  { type: String, default: '00:00' },
  description: { type: String, default: '' },
  emoji:       { type: String, default: '⏳' },
  color:       { type: String, default: '#0a84ff' },
  showOnOpen:  { type: Boolean, default: false },
  isSystem:    { type: Boolean, default: false },
  triggered:   { type: Boolean, default: false },
  createdAt:   { type: Date, default: Date.now },
});

const UserSettingsSchema = new mongoose.Schema({
  key:   { type: String, required: true, unique: true },
  value: { type: mongoose.Schema.Types.Mixed },
});

const ToiletLogSchema = new mongoose.Schema({
  cleanedAt:  { type: String, required: true },
  nextDueAt:  { type: String, required: true },
  createdAt:  { type: Date, default: Date.now },
});

const DreamSchema = new mongoose.Schema({
  title:       { type: String, required: true },
  description: { type: String, default: '' },
  completed:   { type: Boolean, default: false },
  completedAt: { type: String, default: null },
  createdAt:   { type: Date, default: Date.now },
});

const MotivationSchema = new mongoose.Schema({
  type:    { type: String, enum: ['quote', 'motivation'], default: 'quote' },
  content: { type: String, required: true },
  starred: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

const OwnedItemSchema = new mongoose.Schema({
  name:     { type: String, required: true },
  boughtAt: { type: String, required: true },
  status:   { type: String, enum: ['owned', 'upgraded'], default: 'owned' },
  notes:    { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});

const WishlistItemSchema = new mongoose.Schema({
  name:     { type: String, required: true },
  notes:    { type: String, default: '' },
  priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
  createdAt: { type: Date, default: Date.now },
});

// ─── Models ───────────────────────────────────────────────────────────────────
const DayLog      = mongoose.model('DayLog',      DayLogSchema);
const CatScore    = mongoose.model('CatScore',    CatScoreSchema);
const Skill       = mongoose.model('Skill',       SkillSchema);
const PushSub     = mongoose.model('PushSub',     PushSubSchema);
const UserMetrics = mongoose.model('UserMetrics', UserMetricsSchema);
const Countdown   = mongoose.model('Countdown',   CountdownSchema);
const UserSettings   = mongoose.model('UserSettings',  UserSettingsSchema);
const ToiletLog      = mongoose.model('ToiletLog',     ToiletLogSchema);
const Dream          = mongoose.model('Dream',         DreamSchema);
const Motivation     = mongoose.model('Motivation',    MotivationSchema);
const OwnedItem      = mongoose.model('OwnedItem',     OwnedItemSchema);
const WishlistItem   = mongoose.model('WishlistItem',  WishlistItemSchema);

// ─── Auth Middleware ──────────────────────────────────────────────────────────
function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token' });
  try { req.user = jwt.verify(token, process.env.JWT_SECRET || 'secret'); next(); }
  catch { return res.status(401).json({ error: 'Invalid token' }); }
}

// ─── Settings Helper ──────────────────────────────────────────────────────────
const SETTINGS_DEFAULTS = {
  targetSleepMinutes: 480,
  height: 172,
  toiletFrequencyDays: 7,
};

async function getSettings() {
  try {
    const rows = await UserSettings.find({});
    const out  = { ...SETTINGS_DEFAULTS };
    rows.forEach(r => { out[r.key] = r.value; });
    return out;
  } catch {
    return { ...SETTINGS_DEFAULTS };
  }
}

// ─── Score Computation ────────────────────────────────────────────────────────
// Weights summary:
//   Knowledge (max 54): catPrep 40 | leetcode 8 | news 6
//   Health    (max 31): gym 10 | sleep 7 [5 duration + 2 bedtime] | social 2 |
//                       calories 4 | dogWalk 3 | morningWalk 2 | supplements 1 | bmiLogged 1
//   Hygiene   (max 15): brushTeeth 7 | bathe 5 | faceWash 3
//
// Sleep scoring (7 pts total):
//   - Duration component (5 pts): ratio of actual sleep to target sleep
//   - Bedtime discipline (2 pts): +2 if slept before midnight (20:00–23:59)
//                                  -1 if slept after midnight (00:00–05:59)

function computeScores(tasks, catPrepSeconds, isRestDay, targetSleepMinutes, toiletBonus) {
  const catMins     = Math.max(0, catPrepSeconds || 0) / 60;
  const sleepTarget = targetSleepMinutes || 480;
  const tBonus      = toiletBonus || 0;

  let knowledge = 0, health = 0, hygiene = 0;
  let plusUltraBonus = 0, entertainmentPenalty = 0;
  let sleepDurationPts = 0, sleepBedtimePts = 0;

  // ── Knowledge ──────────────────────────────────────────────────────────────
  const catGoal = 420; // 7 hours
  if (catMins > 0) {
    knowledge += Math.min(catMins / catGoal, 1) * 40;
    if (catMins > catGoal) plusUltraBonus += ((catMins - catGoal) / catGoal) * 20;
  }
  const leet = tasks.leetcode || 0;
  if (leet > 0) { knowledge += Math.min(leet, 1) * 8; if (leet > 1) plusUltraBonus += (leet - 1) * 2; }
  knowledge += Math.min((tasks.news || 0) / 30, 1) * 6;

  // ── Health ─────────────────────────────────────────────────────────────────
  if (isRestDay) {
    health += 10;
  } else {
    const gym = tasks.gym || 0;
    health += Math.min(gym / 60, 1) * 10;
    if (gym > 60) plusUltraBonus += ((gym - 60) / 60) * 5;
  }

  // Sleep — 7 pts: 5 for duration completion, 2 for bedtime discipline
  const sleptMinutes = tasks.sleepDuration || 0;
  if (sleptMinutes > 0) {
    // Duration component: proportional to target, capped at 5 pts
    const durationRatio = Math.min(sleptMinutes / sleepTarget, 1);
    sleepDurationPts = parseFloat((durationRatio * 5).toFixed(2));
    health += sleepDurationPts;

    // Bedtime discipline component: 2 pts for sleeping before midnight
    const sleepStart = tasks.sleepStart || '';
    if (sleepStart) {
      const hour = parseInt(sleepStart.split(':')[0], 10);
      if (hour >= 20 && hour <= 23) {
        // Healthy bedtime: 8 pm – midnight window earns full discipline bonus
        sleepBedtimePts = 2;
        health += 2;
      } else if (hour >= 0 && hour < 6) {
        // Past midnight: no discipline bonus, -1 penalty
        sleepBedtimePts = -1;
        health -= 1;
      }
      // Hours 6–19: neutral (nap/unusual schedule — no bonus or penalty)
    }
  }

  // Social interaction
  const girl = tasks.talkedToGirl || 0;
  if (girl >= 1) { health += 2; if (girl > 1) plusUltraBonus += (girl - 1) * 1; }

  // Calories
  const bmrVal = tasks.bmr || 2000;
  const cals = tasks.calories || 0;
  if (cals > 0) {
    const diff = cals - bmrVal;
    if (diff < 0) { health += 4 + Math.min(Math.abs(diff) / bmrVal * 4, 4); plusUltraBonus += Math.min(Math.abs(diff) / 500, 3); }
    else health += Math.max(4 - (diff / bmrVal * 8), 0);
  }

  const dogWalk = tasks.dogWalk || 0;
  health += Math.min(dogWalk / 2, 1) * 3;
  if (dogWalk > 2) plusUltraBonus += (dogWalk - 2) * 0.5;

  health += Math.min((tasks.morningWalk || 0) / 20, 1) * 2;
  if (tasks.supplements) health += 1;
  if (tasks.bmiLogged)   health += 1;

  // Gooning penalty (after 2)
  const goon = tasks.gooning || 0;
  if (goon > 2) health -= (goon - 2) * 3;

  // Social time bonus
  if ((tasks.socialTime || 0) > 0) plusUltraBonus += Math.min((tasks.socialTime || 0) / 60, 3);

  // ── Hygiene ────────────────────────────────────────────────────────────────
  const brush = tasks.brushTeeth || 0;
  if (brush >= 2) hygiene += 7; else if (brush === 1) hygiene += 3.5;
  if (tasks.bathe)    hygiene += 5;
  if (tasks.faceWash) hygiene += 3;

  // ── Entertainment penalties ────────────────────────────────────────────────
  let entertainmentExceeded = false;
  const yt  = tasks.youtube    || 0;
  const inf = tasks.infuse     || 0;
  const pc  = tasks.pcGaming   || 0;
  const bs  = tasks.brawlStars || 0;

  if (yt  > 35)  { entertainmentPenalty += (yt  - 35)  * 0.1;  entertainmentExceeded = true; }
  if (inf > 150) { entertainmentPenalty += (inf - 150) * 0.05; entertainmentExceeded = true; }
  if (pc  > 90)  { entertainmentPenalty += (pc  - 90)  * 0.1;  entertainmentExceeded = true; }
  if (bs  > 100) { entertainmentPenalty += (bs  - 100) * 0.1;  entertainmentExceeded = true; }
  if (pc + bs > 160) { entertainmentPenalty += (pc + bs - 160) * 0.05; entertainmentExceeded = true; }

  const totalEnt = yt + inf + pc + bs;
  if (totalEnt > 240) {
    entertainmentPenalty += (totalEnt - 240) * 0.3;
    entertainmentExceeded = true;
  }

  // ── Clamp sections ────────────────────────────────────────────────────────
  knowledge = Math.max(0, Math.min(knowledge, 54));
  health    = Math.max(0, Math.min(health,    31));
  hygiene   = Math.max(0, Math.min(hygiene,   15));

  const safeToiletBonus = Math.min(tBonus, 1);
  const total = Math.max(0, Math.min(knowledge + health + hygiene + safeToiletBonus - entertainmentPenalty, 100));

  let isPlusUltra = false, finalPlusUltra = 0;
  if (total >= 100 && !entertainmentExceeded && plusUltraBonus > 0) {
    isPlusUltra = true; finalPlusUltra = Math.min(total + plusUltraBonus, 200);
  }

  return {
    knowledge:            parseFloat(knowledge.toFixed(2)),
    health:               parseFloat(health.toFixed(2)),
    hygiene:              parseFloat(hygiene.toFixed(2)),
    social:               0,
    total:                parseFloat(total.toFixed(2)),
    plusUltra:            parseFloat(finalPlusUltra.toFixed(2)),
    isPlusUltra,
    entertainmentPenalty: parseFloat(entertainmentPenalty.toFixed(2)),
    toiletBonus:          parseFloat(safeToiletBonus.toFixed(2)),
    sleepDurationPts:     parseFloat(sleepDurationPts.toFixed(2)),
    sleepBedtimePts:      parseFloat(sleepBedtimePts.toFixed(2)),
  };
}

// ─── Timer Helpers ────────────────────────────────────────────────────────────
function normalizeSessions(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.map(s => ({
    startedAt:        s.startedAt  ? new Date(s.startedAt)  : new Date(),
    endedAt:          s.endedAt    ? new Date(s.endedAt)     : null,
    pausedAt:         s.pausedAt   ? new Date(s.pausedAt)    : null,
    committedSeconds: Number(s.committedSeconds) || 0,
    durationSeconds:  Number(s.durationSeconds)  || 0,
    label:            s.label || null,
  }));
}

function sessionElapsed(session, now = new Date()) {
  if (!session) return 0;
  if (session.endedAt) return Number(session.durationSeconds) || 0;
  if (session.pausedAt) return Number(session.committedSeconds) || 0;
  const runStart = session.startedAt || now;
  const delta = Math.max(0, Math.min(Math.floor((now - runStart) / 1000), 86400));
  return (Number(session.committedSeconds) || 0) + delta;
}

function totalElapsed(log, sessions) {
  const sess = sessions || normalizeSessions(log.timerSessions);
  const now = new Date();
  return sess.reduce((sum, s) => sum + sessionElapsed(s, now), 0);
}

function committedSeconds(sessions) {
  return (sessions || [])
    .filter(s => s.endedAt != null)
    .reduce((sum, s) => sum + Math.max(0, Number(s.durationSeconds) || 0), 0);
}

function timerPayload(log, sessions) {
  const sess = sessions || normalizeSessions(log.timerSessions);
  const activeSession = sess.find(s => !s.endedAt) || null;
  const isRunning = !!(activeSession && !activeSession.pausedAt);
  const isPaused  = !!(activeSession && activeSession.pausedAt);
  const liveSecs  = totalElapsed(log, sess);
  return {
    isRunning,
    isPaused,
    elapsedSeconds: liveSecs,
    catPrepSeconds: liveSecs,
    sessions: sess.map(s => ({
      startedAt:        s.startedAt ? new Date(s.startedAt).toISOString() : null,
      endedAt:          s.endedAt   ? new Date(s.endedAt).toISOString()   : null,
      pausedAt:         s.pausedAt  ? new Date(s.pausedAt).toISOString()  : null,
      committedSeconds: Number(s.committedSeconds) || 0,
      durationSeconds:  Number(s.durationSeconds)  || 0,
      label:            s.label || null,
    })),
  };
}

async function ensureLog(date) {
  let log = await DayLog.findOne({ date });
  if (!log) {
    try { log = await DayLog.create({ date }); }
    catch (e) {
      if (e.code === 11000) log = await DayLog.findOne({ date });
      else throw e;
    }
  }
  return log;
}

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

// ─── Auth ─────────────────────────────────────────────────────────────────────
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  if (username === (process.env.APP_USERNAME || 'admin69') &&
      password === (process.env.APP_PASSWORD || 'admin69')) {
    return res.json({ token: jwt.sign({ username }, process.env.JWT_SECRET || 'secret', { expiresIn: '30d' }) });
  }
  return res.status(401).json({ error: 'Invalid credentials' });
});

// ─── Settings Routes ──────────────────────────────────────────────────────────
app.get('/api/settings', authMiddleware, async (req, res) => {
  try { res.json(await getSettings()); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/settings', authMiddleware, async (req, res) => {
  try {
    const updates = req.body;
    for (const [key, value] of Object.entries(updates)) {
      await UserSettings.findOneAndUpdate({ key }, { $set: { value } }, { upsert: true });
    }
    res.json({ success: true, settings: await getSettings() });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ─── Day Log Routes ───────────────────────────────────────────────────────────
app.get('/api/daylogs', authMiddleware, async (req, res) => {
  try {
    const { from, to } = req.query;
    const filter = {};
    if (from || to) { filter.date = {}; if (from) filter.date.$gte = from; if (to) filter.date.$lte = to; }
    const logs = await DayLog.find(filter).sort({ date: -1 });
    const settings = await getSettings();
    const result = logs.map(log => {
      const sess = normalizeSessions(log.timerSessions);
      const liveSecs = totalElapsed(log, sess);
      const tBonus = log.scores?.toiletBonus || 0;
      const scores = computeScores(log.tasks || {}, liveSecs, log.isRestDay || false, settings.targetSleepMinutes, tBonus);
      const obj = log.toObject();
      obj.catPrepSeconds = liveSecs;
      obj.scores = scores;
      return obj;
    });
    res.json(result);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/daylogs/:date', authMiddleware, async (req, res) => {
  try {
    const log = await DayLog.findOne({ date: req.params.date });
    if (!log) return res.json(null);
    const settings = await getSettings();
    const sess = normalizeSessions(log.timerSessions);
    const liveSecs = totalElapsed(log, sess);
    const tBonus = log.scores?.toiletBonus || 0;
    const scores = computeScores(log.tasks || {}, liveSecs, log.isRestDay || false, settings.targetSleepMinutes, tBonus);
    const obj = log.toObject();
    obj.catPrepSeconds = liveSecs;
    obj.scores = scores;
    obj.timerState = timerPayload(log, sess);
    res.json(obj);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/daylogs/:date', authMiddleware, async (req, res) => {
  try {
    const { date } = req.params;
    const { tasks, isRestDay, journal, skillLearned } = req.body;

    const lockTime = new Date(date + 'T00:00:00');
    lockTime.setDate(lockTime.getDate() + 1);
    lockTime.setHours(12, 0, 0, 0);
    const isLocked = new Date() > lockTime;

    const existing = await DayLog.findOne({ date });
    if (existing?.isLocked) return res.status(403).json({ error: 'This entry is locked and cannot be modified.' });

    const settings = await getSettings();
    const sess = existing ? normalizeSessions(existing.timerSessions) : [];
    const catPrepSecs = existing ? totalElapsed(existing, sess) : 0;
    const tBonus = existing?.scores?.toiletBonus || 0;
    const scores = computeScores(tasks || {}, catPrepSecs, isRestDay || false, settings.targetSleepMinutes, tBonus);

    const log = await DayLog.findOneAndUpdate(
      { date },
      {
        $set: {
          tasks:          tasks || {},
          catPrepSeconds: catPrepSecs,
          isRestDay:      isRestDay || false,
          isLocked,
          journal:        journal || '',
          skillLearned:   skillLearned || '',
          scores,
          updatedAt:      new Date(),
        },
        $setOnInsert: { date },
      },
      { upsert: true, new: true },
    );

    if (skillLearned?.trim()) {
      await Skill.findOneAndUpdate(
        { date, description: skillLearned.trim() },
        { $setOnInsert: { date, description: skillLearned.trim(), category: 'General' } },
        { upsert: true },
      );
    }

    const finalSess = normalizeSessions(log.timerSessions);
    const obj = log.toObject();
    obj.catPrepSeconds = catPrepSecs;
    obj.timerState = timerPayload(log, finalSess);
    res.json(obj);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/daylogs/:date/sync', authMiddleware, async (req, res) => {
  try {
    const { date } = req.params;
    const log = await DayLog.findOne({ date });
    if (!log) return res.json({
      catPrepSeconds: 0, scores: {},
      timerState: { isRunning: false, isPaused: false, elapsedSeconds: 0, sessions: [] },
    });
    const settings = await getSettings();
    const sess = normalizeSessions(log.timerSessions);
    const liveSecs = totalElapsed(log, sess);
    const tBonus = log.scores?.toiletBonus || 0;
    const scores = computeScores(log.tasks || {}, liveSecs, log.isRestDay || false, settings.targetSleepMinutes, tBonus);
    res.json({
      catPrepSeconds: liveSecs,
      scores,
      timerState: timerPayload(log, sess),
      tasks: log.tasks || {},
      updatedAt: log.updatedAt,
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ─── Timer Routes ─────────────────────────────────────────────────────────────
app.get('/api/daylogs/:date/timer', authMiddleware, async (req, res) => {
  try {
    const log = await DayLog.findOne({ date: req.params.date });
    if (!log) return res.json({ isRunning: false, isPaused: false, elapsedSeconds: 0, sessions: [] });
    res.json(timerPayload(log, normalizeSessions(log.timerSessions)));
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/daylogs/:date/timer/start', authMiddleware, async (req, res) => {
  try {
    const { date } = req.params;
    const { label } = req.body;
    const log = await ensureLog(date);
    const sessions = normalizeSessions(log.timerSessions);
    const activeSession = sessions.find(s => !s.endedAt);

    if (activeSession && !activeSession.pausedAt) {
      return res.json(timerPayload(log, sessions));
    }

    if (activeSession && activeSession.pausedAt) {
      const now = new Date();
      const updatedSessions = sessions.map(s => {
        if (!s.endedAt && s.pausedAt) return { ...s, pausedAt: null };
        return s;
      });
      await DayLog.findOneAndUpdate({ date }, {
        $set: { timerSessions: updatedSessions, timerIsRunning: true, timerIsPaused: false, timerStartedAt: now, updatedAt: now },
      });
      const updated = await DayLog.findOne({ date });
      return res.json(timerPayload(updated, updatedSessions));
    }

    const now = new Date();
    const newSession = { startedAt: now, endedAt: null, pausedAt: null, committedSeconds: 0, durationSeconds: 0, label: label || null };
    const updatedSessions = [...sessions, newSession];
    await DayLog.findOneAndUpdate({ date }, {
      $set: { timerSessions: updatedSessions, timerIsRunning: true, timerIsPaused: false, timerStartedAt: now, updatedAt: now },
    });
    const updated = await DayLog.findOne({ date });
    res.json(timerPayload(updated, updatedSessions));
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/daylogs/:date/timer/pause', authMiddleware, async (req, res) => {
  try {
    const { date } = req.params;
    const log = await DayLog.findOne({ date });
    if (!log) return res.json({ isRunning: false, isPaused: false, elapsedSeconds: 0, sessions: [] });

    const sessions = normalizeSessions(log.timerSessions);
    const activeSession = sessions.find(s => !s.endedAt);

    if (!activeSession || activeSession.pausedAt) {
      return res.json(timerPayload(log, sessions));
    }

    const now = new Date();
    const runStart = log.timerStartedAt ? new Date(log.timerStartedAt) : activeSession.startedAt;
    const liveDelta = Math.max(0, Math.min(Math.floor((now - runStart) / 1000), 86400));
    const newCommitted = (activeSession.committedSeconds || 0) + liveDelta;

    const updatedSessions = sessions.map(s => {
      if (!s.endedAt && !s.pausedAt) return { ...s, pausedAt: now, committedSeconds: newCommitted };
      return s;
    });

    const settings = await getSettings();
    const liveSecs = totalElapsed({ timerIsRunning: false, timerStartedAt: null }, updatedSessions);
    const tBonus = log.scores?.toiletBonus || 0;
    const scores = computeScores(log.tasks || {}, liveSecs, log.isRestDay || false, settings.targetSleepMinutes, tBonus);

    await DayLog.findOneAndUpdate({ date }, {
      $set: { timerSessions: updatedSessions, timerIsRunning: false, timerIsPaused: true, timerStartedAt: null, catPrepSeconds: liveSecs, scores, updatedAt: now },
    });
    const updated = await DayLog.findOne({ date });
    res.json(timerPayload(updated, updatedSessions));
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/daylogs/:date/timer/end', authMiddleware, async (req, res) => {
  try {
    const { date } = req.params;
    const log = await DayLog.findOne({ date });
    if (!log) return res.status(404).json({ error: 'No log found' });

    const sessions = normalizeSessions(log.timerSessions);
    const now = new Date();
    let updatedSessions = sessions;

    const activeSession = sessions.find(s => !s.endedAt);
    if (activeSession) {
      let finalDuration = activeSession.committedSeconds || 0;
      if (!activeSession.pausedAt && log.timerIsRunning && log.timerStartedAt) {
        const runStart = new Date(log.timerStartedAt);
        const delta = Math.max(0, Math.min(Math.floor((now - runStart) / 1000), 86400));
        finalDuration += delta;
      }
      updatedSessions = sessions.map(s => {
        if (!s.endedAt) return { ...s, endedAt: now, pausedAt: null, durationSeconds: finalDuration };
        return s;
      });
    }

    const settings = await getSettings();
    const catPrepSecs = committedSeconds(updatedSessions);
    const tBonus = log.scores?.toiletBonus || 0;
    const scores = computeScores(log.tasks || {}, catPrepSecs, log.isRestDay || false, settings.targetSleepMinutes, tBonus);

    await DayLog.findOneAndUpdate({ date }, {
      $set: { timerSessions: updatedSessions, timerIsRunning: false, timerIsPaused: false, timerStartedAt: null, catPrepSeconds: catPrepSecs, scores, updatedAt: now },
    });
    const updated = await DayLog.findOne({ date });
    res.json({ timerState: timerPayload(updated, updatedSessions), scores, catPrepSeconds: catPrepSecs });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/daylogs/:date/timer/reset', authMiddleware, async (req, res) => {
  try {
    const { date } = req.params;
    const log = await DayLog.findOne({ date });
    if (!log) return res.json({ isRunning: false, isPaused: false, elapsedSeconds: 0, sessions: [] });

    const settings = await getSettings();
    const tBonus = log.scores?.toiletBonus || 0;
    const scores = computeScores(log.tasks || {}, 0, log.isRestDay || false, settings.targetSleepMinutes, tBonus);

    await DayLog.findOneAndUpdate({ date }, {
      $set: { timerSessions: [], timerIsRunning: false, timerIsPaused: false, timerStartedAt: null, catPrepSeconds: 0, scores, updatedAt: new Date() },
    });
    res.json({ isRunning: false, isPaused: false, elapsedSeconds: 0, sessions: [] });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ─── Total CAT study hours ────────────────────────────────────────────────────
app.get('/api/cat/total-hours', authMiddleware, async (req, res) => {
  try {
    const logs = await DayLog.find({ catPrepSeconds: { $gt: 0 } })
      .select('date catPrepSeconds timerSessions timerIsRunning timerStartedAt timerIsPaused');
    let totalSecs = 0;
    for (const log of logs) {
      const sess = normalizeSessions(log.timerSessions);
      totalSecs += totalElapsed(log, sess);
    }
    res.json({
      totalSeconds: totalSecs,
      totalHours:   parseFloat((totalSecs / 3600).toFixed(2)),
      totalMinutes: Math.floor(totalSecs / 60),
      daysStudied:  logs.length,
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ─── Stats ────────────────────────────────────────────────────────────────────
app.get('/api/stats', authMiddleware, async (req, res) => {
  try {
    const logs = await DayLog.find({}).sort({ date: 1 });
    if (!logs.length) return res.json({ totalDays: 0 });
    const scores = logs.map(l => l.scores?.total || 0);
    const avg    = scores.reduce((a, b) => a + b, 0) / scores.length;
    const best   = Math.max(...scores), worst = Math.min(...scores);
    const plusUltraDays = logs.filter(l => l.scores?.isPlusUltra).length;
    let streak = 0, currentStreak = 0, longestStreak = 0;
    for (let i = logs.length - 1; i >= 0; i--) {
      if ((logs[i].scores?.total || 0) >= 50) {
        streak++;
        if (i === logs.length - 1) currentStreak = streak;
      } else {
        longestStreak = Math.max(longestStreak, streak);
        streak = 0;
      }
    }
    longestStreak = Math.max(longestStreak, streak);
    if (currentStreak === 0) currentStreak = streak;
    res.json({
      totalDays:    logs.length,
      averageScore: parseFloat(avg.toFixed(2)),
      bestDay:      { date: logs.find(l => l.scores?.total === best)?.date,  score: best  },
      worstDay:     { date: logs.find(l => l.scores?.total === worst)?.date, score: worst },
      plusUltraDays, currentStreak, longestStreak,
      scoreHistory: logs.map(l => ({ date: l.date, score: l.scores?.total || 0, isPlusUltra: l.scores?.isPlusUltra || false })),
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ─── CAT Scores ───────────────────────────────────────────────────────────────
app.get('/api/catscores', authMiddleware, async (req, res) => {
  try { res.json(await CatScore.find({}).sort({ date: -1 })); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/catscores', authMiddleware, async (req, res) => {
  try {
    const { date, examName, lrdi, lrdiMax, quant, quantMax, varc, varcMax, notes } = req.body;
    const s = new CatScore({
      date, examName, lrdi, lrdiMax, quant, quantMax, varc, varcMax, notes,
      total:    (lrdi||0)    + (quant||0)    + (varc||0),
      totalMax: (lrdiMax||100) + (quantMax||100) + (varcMax||100),
    });
    await s.save(); res.json(s);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.delete('/api/catscores/:id', authMiddleware, async (req, res) => {
  try { await CatScore.findByIdAndDelete(req.params.id); res.json({ success: true }); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

// ─── Skills ───────────────────────────────────────────────────────────────────
app.get('/api/skills', authMiddleware, async (req, res) => {
  try { res.json(await Skill.find({}).sort({ date: -1 })); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/skills', authMiddleware, async (req, res) => {
  try {
    const s = new Skill({ date: req.body.date, description: req.body.description, category: req.body.category || 'General' });
    await s.save(); res.json(s);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ─── Metrics ──────────────────────────────────────────────────────────────────
app.get('/api/metrics', authMiddleware, async (req, res) => {
  try { res.json(await UserMetrics.find({}).sort({ date: -1 })); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/metrics', authMiddleware, async (req, res) => {
  try {
    const settings = await getSettings();
    const { date, weight } = req.body;
    const height = req.body.height || settings.height || 172;
    const bmi = parseFloat((weight / ((height / 100) ** 2)).toFixed(2));
    const bmr = parseFloat((10 * weight + 6.25 * height - 5 * 22 + 5).toFixed(2));
    res.json(await UserMetrics.findOneAndUpdate(
      { date },
      { $set: { weight, height, bmi, bmr } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ));
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ─── Countdowns ───────────────────────────────────────────────────────────────
app.get('/api/countdowns', authMiddleware, async (req, res) => {
  try { res.json(await Countdown.find({}).sort({ isSystem: -1, targetDate: 1, targetTime: 1 })); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/countdowns', authMiddleware, async (req, res) => {
  try {
    const { title, targetDate, targetTime, description, emoji, color, showOnOpen } = req.body;
    const c = new Countdown({
      title, targetDate, targetTime: targetTime || '00:00',
      description: description || '', emoji: emoji || '⏳', color: color || '#00C8FF',
      showOnOpen: showOnOpen || false,
    });
    await c.save(); res.json(c);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.put('/api/countdowns/:id', authMiddleware, async (req, res) => {
  try {
    const c = await Countdown.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
    if (!c) return res.status(404).json({ error: 'Countdown not found' });
    res.json(c);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.delete('/api/countdowns/:id', authMiddleware, async (req, res) => {
  try { await Countdown.findByIdAndDelete(req.params.id); res.json({ success: true }); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

// ─── Toilet Routes ────────────────────────────────────────────────────────────
app.get('/api/toilet/status', authMiddleware, async (req, res) => {
  try {
    const today = todayStr();
    const latest = await ToiletLog.findOne({}).sort({ cleanedAt: -1 });
    if (!latest) return res.json({ needsCleaning: true, lastCleaned: null, nextDue: null });
    const needsCleaning = today >= latest.nextDueAt;
    res.json({ needsCleaning, lastCleaned: latest.cleanedAt, nextDue: latest.nextDueAt });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/toilet/clean', authMiddleware, async (req, res) => {
  try {
    const settings = await getSettings();
    const freq = settings.toiletFrequencyDays || 7;
    const today = todayStr();

    const nextDueDate = new Date();
    nextDueDate.setDate(nextDueDate.getDate() + freq);
    const nextDueStr = nextDueDate.toISOString().slice(0, 10);

    const log = await ToiletLog.create({ cleanedAt: today, nextDueAt: nextDueStr });

    for (let i = 1; i <= freq; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      const dateStr = d.toISOString().slice(0, 10);
      await DayLog.findOneAndUpdate(
        { date: dateStr },
        { $set: { 'scores.toiletBonus': 1, updatedAt: new Date() }, $setOnInsert: { date: dateStr } },
        { upsert: true },
      );
    }

    res.json({ success: true, log, nextDue: nextDueStr, daysApplied: freq });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ─── Dreams Routes ────────────────────────────────────────────────────────────
app.get('/api/dreams', authMiddleware, async (req, res) => {
  try { res.json(await Dream.find({}).sort({ completed: 1, createdAt: -1 })); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/dreams', authMiddleware, async (req, res) => {
  try {
    const { title, description } = req.body;
    const d = new Dream({ title, description: description || '' });
    await d.save(); res.json(d);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.put('/api/dreams/:id', authMiddleware, async (req, res) => {
  try {
    const d = await Dream.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
    if (!d) return res.status(404).json({ error: 'Not found' });
    res.json(d);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.delete('/api/dreams/:id', authMiddleware, async (req, res) => {
  try { await Dream.findByIdAndDelete(req.params.id); res.json({ success: true }); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

// ─── Motivations Routes ───────────────────────────────────────────────────────
app.get('/api/motivations', authMiddleware, async (req, res) => {
  try { res.json(await Motivation.find({}).sort({ starred: -1, createdAt: -1 })); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/motivations', authMiddleware, async (req, res) => {
  try {
    const { type, content, starred } = req.body;
    const m = new Motivation({ type: type || 'quote', content, starred: starred || false });
    await m.save(); res.json(m);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.put('/api/motivations/:id', authMiddleware, async (req, res) => {
  try {
    const m = await Motivation.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
    if (!m) return res.status(404).json({ error: 'Not found' });
    res.json(m);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.delete('/api/motivations/:id', authMiddleware, async (req, res) => {
  try { await Motivation.findByIdAndDelete(req.params.id); res.json({ success: true }); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

// ─── Owned Items ──────────────────────────────────────────────────────────────
app.get('/api/owned', authMiddleware, async (req, res) => {
  try { res.json(await OwnedItem.find({}).sort({ boughtAt: -1 })); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/owned', authMiddleware, async (req, res) => {
  try {
    const { name, boughtAt, status, notes } = req.body;
    const item = new OwnedItem({ name, boughtAt, status: status || 'owned', notes: notes || '' });
    await item.save(); res.json(item);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.put('/api/owned/:id', authMiddleware, async (req, res) => {
  try {
    const item = await OwnedItem.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
    if (!item) return res.status(404).json({ error: 'Not found' });
    res.json(item);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.delete('/api/owned/:id', authMiddleware, async (req, res) => {
  try { await OwnedItem.findByIdAndDelete(req.params.id); res.json({ success: true }); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

// ─── Wishlist ─────────────────────────────────────────────────────────────────
app.get('/api/wishlist', authMiddleware, async (req, res) => {
  try { res.json(await WishlistItem.find({}).sort({ createdAt: -1 })); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/wishlist', authMiddleware, async (req, res) => {
  try {
    const { name, notes, priority } = req.body;
    const item = new WishlistItem({ name, notes: notes || '', priority: priority || 'medium' });
    await item.save(); res.json(item);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.put('/api/wishlist/:id', authMiddleware, async (req, res) => {
  try {
    const item = await WishlistItem.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
    if (!item) return res.status(404).json({ error: 'Not found' });
    res.json(item);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.delete('/api/wishlist/:id', authMiddleware, async (req, res) => {
  try { await WishlistItem.findByIdAndDelete(req.params.id); res.json({ success: true }); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

// ─── Push ─────────────────────────────────────────────────────────────────────
app.get('/api/push/vapid-key', (req, res) => res.json({ publicKey: process.env.VAPID_PUBLIC || '' }));

app.post('/api/push/subscribe', authMiddleware, async (req, res) => {
  try {
    await PushSub.findOneAndUpdate(
      { 'subscription.endpoint': req.body.subscription.endpoint },
      { $set: { subscription: req.body.subscription } },
      { upsert: true },
    );
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ─── Insights ─────────────────────────────────────────────────────────────────
app.get('/api/insights', authMiddleware, async (req, res) => {
  try {
    const logs = await DayLog.find({}).sort({ date: 1 });
    if (logs.length < 7) return res.json({ insufficient: true, count: logs.length });
    const avg = (arr, fn) => arr.length ? arr.reduce((a, l) => a + fn(l), 0) / arr.length : 0;
    const sleepOn  = logs.filter(l =>  l.tasks?.sleepDuration >= (l.tasks?.targetSleepMinutes || 480));
    const sleepOff = logs.filter(l =>  l.tasks?.sleepDuration > 0 && l.tasks?.sleepDuration < (l.tasks?.targetSleepMinutes || 480));
    const gymOn    = logs.filter(l => (l.tasks?.gym || 0) >= 30);
    const gymOff   = logs.filter(l => (l.tasks?.gym || 0) <  30);
    const hiCat    = logs.filter(l => (l.catPrepSeconds || 0) >= 360 * 60);
    const loCat    = logs.filter(l => (l.catPrepSeconds || 0) > 0 && (l.catPrepSeconds || 0) < 360 * 60);
    const catScores = await CatScore.find({}).sort({ date: 1 });
    res.json({
      insufficient: false, totalLogs: logs.length,
      insights: [
        { id: 'sleep_cat', title: 'Sleep vs. Study Output',
          description: `Hitting sleep targets correlates with ${avg(sleepOn, l => (l.catPrepSeconds||0)/60).toFixed(0)} min avg study vs ${avg(sleepOff, l => (l.catPrepSeconds||0)/60).toFixed(0)} min when under-slept.`,
          a: parseFloat(avg(sleepOn,  l => (l.catPrepSeconds||0)/60).toFixed(1)),
          b: parseFloat(avg(sleepOff, l => (l.catPrepSeconds||0)/60).toFixed(1)),
          aLabel: 'Sleep target met', bLabel: 'Sleep deficit' },
        { id: 'gym_score', title: 'Exercise vs. Daily Score',
          description: `Gym days average ${avg(gymOn, l => l.scores?.total||0).toFixed(1)}% vs ${avg(gymOff, l => l.scores?.total||0).toFixed(1)}% on rest days.`,
          a: parseFloat(avg(gymOn,  l => l.scores?.total||0).toFixed(1)),
          b: parseFloat(avg(gymOff, l => l.scores?.total||0).toFixed(1)),
          aLabel: 'Gym completed', bLabel: 'Gym skipped' },
        { id: 'cat_prep_score', title: 'Study Depth vs. Performance',
          description: `6h+ sessions average ${avg(hiCat, l => l.scores?.total||0).toFixed(1)}% daily score vs ${avg(loCat, l => l.scores?.total||0).toFixed(1)}% on shorter days.`,
          a: parseFloat(avg(hiCat, l => l.scores?.total||0).toFixed(1)),
          b: parseFloat(avg(loCat, l => l.scores?.total||0).toFixed(1)),
          aLabel: '6h+ study sessions', bLabel: 'Under 6h' },
      ],
      catTrend: catScores.map(s => ({ date: s.date, examName: s.examName, total: s.total, totalMax: s.totalMax, lrdi: s.lrdi, quant: s.quant, varc: s.varc })),
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ─── Weekly Review ────────────────────────────────────────────────────────────
app.get('/api/weekly-review/:weekStart', authMiddleware, async (req, res) => {
  try {
    const { weekStart } = req.params;
    const start = new Date(weekStart + 'T00:00:00');
    const days  = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start); d.setDate(d.getDate() + i);
      return d.toISOString().split('T')[0];
    });
    const logs   = await DayLog.find({ date: { $in: days } });
    const logMap = Object.fromEntries(logs.map(l => [l.date, l]));
    const week   = days.map(date => ({
      date,
      score:                 logMap[date]?.scores?.total             || 0,
      isPlusUltra:           logMap[date]?.scores?.isPlusUltra       || false,
      entertainmentExceeded: (logMap[date]?.scores?.entertainmentPenalty || 0) > 0,
    }));
    const avgScore = week.reduce((a, d) => a + d.score, 0) / 7;
    res.json({
      week,
      avgScore:          parseFloat(avgScore.toFixed(2)),
      best:              week.reduce((a, b) => a.score > b.score ? a : b),
      worst:             week.reduce((a, b) => a.score < b.score ? a : b),
      plusUltraDays:     week.filter(d => d.isPlusUltra).length,
      entertainmentDays: week.filter(d => d.entertainmentExceeded),
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ─── Seed System Countdowns ───────────────────────────────────────────────────
async function seedCatCountdown() {
  try {
    const existing = await Countdown.findOne({ isSystem: true, title: /CAT 2026/ });
    if (!existing) {
      await Countdown.create({
        title: 'CAT 2026 Exam', targetDate: '2026-11-29', targetTime: '08:30',
        description: 'Common Admission Test 2026 — IIM Admissions',
        emoji: '🎓', color: '#F5C518', showOnOpen: true, isSystem: true,
      });
      console.log('Seeded CAT 2026 countdown');
    }
  } catch (e) { console.error('Failed to seed CAT countdown:', e.message); }
}

// ─── Start ────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, async () => {
  console.log(`HabitOS backend running on port ${PORT}`);
  await seedCatCountdown();
});
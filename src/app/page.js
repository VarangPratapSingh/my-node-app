'use client';
import React, { useState, useEffect, useRef, useCallback } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

// Define 'now' globally so all your components can use it
const now = Date.now();

async function apiFetch(path, method = 'GET', body = null) {
  const token = localStorage.getItem('habitos_token');
  try {
    const res = await fetch(`${API}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const text = await res.text();
    const data = text ? JSON.parse(text) : {};
    if (!res.ok) return { error: data?.error || data?.message || `Request failed (${res.status})` };
    return data;
  } catch (err) {
    return { error: err?.message || 'Network error' };
  }
}

function dateKey(date) {
  const d = new Date(date);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}
function getToday(now) { return dateKey(new Date(now)); }
function getYesterday(now) {
  const d = new Date(now); d.setDate(d.getDate() - 1); return dateKey(d);
}
function formatDate(d) {
  const dt = new Date(d + 'T00:00:00');
  return `${dt.getDate()}-${dt.getMonth()+1}-${dt.getFullYear()}`;
}
function fmtSecs(s) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`;
}
function scoreColor(score) {
  if (score >= 100) return '#F5C518';
  if (score >= 80)  return '#00FF94';
  if (score >= 50)  return '#00C8FF';
  if (score >= 25)  return '#FF8C00';
  return '#FF3366';
}
function daysSince(dateStr, now) {
  const diff = now - new Date(dateStr + 'T00:00:00').getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

const CAT_EXAM_DATE = new Date('2026-11-29T08:30:00+05:30');

function getCatCountdown() {
  const diff = CAT_EXAM_DATE.getTime() - Date.now();
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, past: true };
  return {
    days:    Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours:   Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
    minutes: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
    seconds: Math.floor((diff % (1000 * 60)) / 1000),
    past: false,
  };
}

function getCountdownLeft(targetDate, targetTime = '00:00') {
  const dt = new Date(`${targetDate}T${targetTime}:00`);
  const diff = dt.getTime() - Date.now();
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, past: true };
  return {
    days:    Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours:   Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
    minutes: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
    seconds: Math.floor((diff % (1000 * 60)) / 1000),
    past: false,
  };
}

// ── DESIGN SYSTEM ─────────────────────────────────────────────────────────────
const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Oxanium:wght@300;400;500;600;700;800&family=Space+Grotesk:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --void:      #020408;
    --deep:      #050C14;
    --s1:        #080F1A;
    --s2:        #0C1522;
    --s3:        #111D2C;
    --s4:        #162234;
    --s5:        #1C2A3E;
    --b1:        rgba(0,200,255,0.055);
    --b2:        rgba(0,200,255,0.11);
    --b3:        rgba(0,200,255,0.20);
    --bhot:      rgba(0,200,255,0.42);
    --cyan:      #00C8FF;
    --cyan-d:    rgba(0,200,255,0.16);
    --cyan-g:    rgba(0,200,255,0.32);
    --green:     #00FF94;
    --green-d:   rgba(0,255,148,0.13);
    --yellow:    #F5C518;
    --yellow-d:  rgba(245,197,24,0.13);
    --red:       #FF3366;
    --red-d:     rgba(255,51,102,0.13);
    --orange:    #FF8C00;
    --orange-d:  rgba(255,140,0,0.13);
    --purple:    #B44FFF;
    --purple-d:  rgba(180,79,255,0.13);
    --teal:      #00E5CC;
    --t1:        #E8F4FF;
    --t2:        rgba(200,225,255,0.62);
    --t3:        rgba(160,200,240,0.36);
    --t4:        rgba(120,170,220,0.20);
    --glass:     rgba(8,15,26,0.72);
    --glass2:    rgba(12,21,34,0.90);
    --shine:     rgba(255,255,255,0.025);
    --r-xs: 4px; --r-sm: 8px; --r: 12px; --r-lg: 16px; --r-xl: 22px; --r-2xl: 30px;
    --ease: cubic-bezier(0.4,0,0.2,1);
    --spring: cubic-bezier(0.34,1.56,0.64,1);
    --fast: 100ms; --base: 180ms; --slow: 320ms;
    --font-hud:  'Oxanium', monospace;
    --font-body: 'Space Grotesk', sans-serif;
    --font-mono: 'JetBrains Mono', monospace;
    --sh-sm: 0 2px 8px rgba(0,0,0,0.45);
    --sh:    0 4px 24px rgba(0,0,0,0.55), 0 0 1px rgba(0,200,255,0.08);
    --sh-lg: 0 12px 48px rgba(0,0,0,0.65), 0 0 2px rgba(0,200,255,0.12);
    --sh-xl: 0 24px 80px rgba(0,0,0,0.75), 0 0 40px rgba(0,200,255,0.05);
    --glow-c:  0 0 20px rgba(0,200,255,0.28),  0 0 60px rgba(0,200,255,0.09);
    --glow-g:  0 0 20px rgba(0,255,148,0.28),  0 0 60px rgba(0,255,148,0.07);
    --glow-y:  0 0 20px rgba(245,197,24,0.28), 0 0 60px rgba(245,197,24,0.07);
    --glow-r:  0 0 20px rgba(255,51,102,0.28), 0 0 60px rgba(255,51,102,0.07);
  }

  html, body {
    height: 100%;
    background: var(--void);
    background-image:
      radial-gradient(ellipse 80% 50% at 0% 0%,   rgba(0,200,255,0.04)  0%, transparent 60%),
      radial-gradient(ellipse 80% 50% at 100% 100%,rgba(180,79,255,0.04) 0%, transparent 60%),
      radial-gradient(ellipse 60% 40% at 50% 0%,   rgba(0,255,148,0.02)  0%, transparent 50%);
    color: var(--t1);
    font-family: var(--font-body);
    font-size: 14px;
    line-height: 1.5;
    -webkit-font-smoothing: antialiased;
    overflow-x: hidden;
  }
  body::after {
    content: '';
    position: fixed; inset: 0; pointer-events: none; z-index: 9998;
    background: repeating-linear-gradient(
      0deg, transparent, transparent 2px,
      rgba(0,0,0,0.018) 2px, rgba(0,0,0,0.018) 4px
    );
  }
  button, input, textarea, select { font: inherit; }
  button { cursor: pointer; }
  svg { display: block; flex-shrink: 0; }
  button:disabled { cursor: not-allowed; opacity: 0.32; }
  ::-webkit-scrollbar { width: 3px; height: 3px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: var(--b3); border-radius: 99px; }

  /* ── Boot screen ── */
  .boot-screen {
    min-height: 100vh;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 28px; background: var(--void);
    background-image:
      linear-gradient(rgba(0,200,255,0.012) 1px, transparent 1px),
      linear-gradient(90deg, rgba(0,200,255,0.012) 1px, transparent 1px);
    background-size: 52px 52px;
  }
  .boot-logo {
    font-family: var(--font-hud); font-size: 34px; font-weight: 800;
    letter-spacing: 0.28em; text-transform: uppercase;
    color: var(--cyan);
    text-shadow: 0 0 24px rgba(0,200,255,0.65), 0 0 70px rgba(0,200,255,0.22);
    animation: logoPulse 2.2s ease-in-out infinite;
  }
  @keyframes logoPulse { 0%,100%{opacity:1} 50%{opacity:0.6} }
  .boot-dots { display: flex; gap: 7px; }
  .boot-dot {
    width: 5px; height: 5px; border-radius: 50%; background: var(--cyan);
    animation: dotBounce 1.4s ease-in-out infinite;
  }
  .boot-dot:nth-child(2) { animation-delay: 0.2s; background: var(--purple); }
  .boot-dot:nth-child(3) { animation-delay: 0.4s; background: var(--green); }
  @keyframes dotBounce { 0%,80%,100%{transform:scale(0.55);opacity:0.35} 40%{transform:scale(1.25);opacity:1} }
  .boot-track { width: 224px; height: 2px; background: var(--s3); border-radius: 99px; overflow: hidden; }
  .boot-fill {
    height: 100%; background: linear-gradient(90deg, var(--cyan), var(--green));
    box-shadow: 0 0 10px var(--cyan); border-radius: 99px;
    animation: bootScan 1.9s ease-in-out infinite; transform-origin: left;
  }
  @keyframes bootScan { 0%{width:0%;margin-left:0} 50%{width:72%;margin-left:0} 100%{width:0%;margin-left:100%} }
  .boot-status {
    font-family: var(--font-hud); font-size: 10px; font-weight: 600;
    color: var(--t3); letter-spacing: 0.3em; text-transform: uppercase; text-align: center;
  }
  .boot-retry {
    font-family: var(--font-hud); font-size: 10px; font-weight: 700;
    letter-spacing: 0.15em; text-transform: uppercase;
    color: var(--red); background: rgba(255,51,102,0.07);
    border: 1px solid rgba(255,51,102,0.22); border-radius: var(--r-sm);
    padding: 8px 22px; cursor: pointer; transition: all 0.15s;
  }
  .boot-retry:hover { background: rgba(255,51,102,0.14); box-shadow: 0 0 14px rgba(255,51,102,0.18); }

  /* ── Loading bar ── */
  .load-bar { position: fixed; top: 0; left: 0; right: 0; height: 1px; z-index: 9999; pointer-events: none; }
  .load-bar-fill {
    height: 100%; background: linear-gradient(90deg, var(--cyan), var(--green));
    box-shadow: 0 0 8px var(--cyan);
    transition: width 0.3s var(--ease), opacity 0.3s var(--ease);
  }

  /* ── Splash ── */
  .splash { min-height: 100vh; display: flex; align-items: center; justify-content: center; }
  .splash-logo { font-family: var(--font-hud); font-size: 28px; font-weight: 700; letter-spacing: 0.18em; color: var(--t3); text-transform: uppercase; }
  .splash-logo span { color: var(--cyan); text-shadow: var(--glow-c); }

  /* ── App shell ── */
  .app { display: flex; min-height: 100vh; }

  /* ── Sidebar ── */
  .sidebar {
    width: 224px; min-height: 100vh;
    background: var(--glass); border-right: 1px solid var(--b2);
    backdrop-filter: blur(48px) saturate(160%);
    display: flex; flex-direction: column;
    position: fixed; top: 0; left: 0; z-index: 100; overflow: hidden;
  }
  .sidebar::before {
    content: ''; position: absolute; top: 0; left: 0; right: 0; height: 1px;
    background: linear-gradient(90deg, transparent, var(--cyan), var(--purple), transparent);
    opacity: 0.55;
  }
  .sidebar-header { padding: 22px 18px 16px; border-bottom: 1px solid var(--b1); }
  .wordmark { display: flex; align-items: center; gap: 11px; }
  .wordmark-icon {
    width: 34px; height: 34px;
    background: linear-gradient(135deg, rgba(0,200,255,0.18), rgba(180,79,255,0.18));
    border: 1px solid var(--b3); border-radius: var(--r-sm);
    display: flex; align-items: center; justify-content: center; flex-shrink: 0;
    box-shadow: inset 0 1px 0 rgba(255,255,255,0.06);
  }
  .wordmark-icon svg { width: 16px; height: 16px; color: var(--cyan); }
  .wordmark-text {
    font-family: var(--font-hud); font-size: 15px; font-weight: 700;
    letter-spacing: 0.22em; text-transform: uppercase; color: var(--t1);
  }
  .sidebar-nav { flex: 1; padding: 8px 10px; overflow-y: auto; }
  .nav-group { margin-bottom: 2px; }
  .nav-group-label {
    font-family: var(--font-hud); font-size: 9px; font-weight: 600;
    text-transform: uppercase; letter-spacing: 0.22em; color: var(--t4);
    padding: 14px 10px 5px;
  }
  .nav-item {
    display: flex; align-items: center; gap: 9px;
    padding: 7px 10px; color: var(--t3);
    border-radius: var(--r-sm); border: 1px solid transparent;
    background: none; width: 100%; text-align: left;
    font-size: 12.5px; font-weight: 500; cursor: pointer;
    transition: all var(--fast) var(--ease);
    margin-bottom: 1px; letter-spacing: 0.01em; position: relative;
  }
  .nav-icon {
    width: 26px; height: 26px; border-radius: var(--r-xs);
    background: transparent;
    display: flex; align-items: center; justify-content: center; flex-shrink: 0;
    transition: all var(--fast) var(--ease);
  }
  .nav-icon svg { width: 13px; height: 13px; opacity: 0.42; transition: opacity var(--fast); }
  .nav-item:hover { color: var(--t2); background: rgba(0,200,255,0.038); border-color: var(--b1); }
  .nav-item:hover .nav-icon svg { opacity: 0.65; }
  .nav-item.active { color: var(--cyan); background: rgba(0,200,255,0.065); border-color: var(--b2); }
  .nav-item.active::before {
    content: ''; position: absolute; left: 0; top: 22%; bottom: 22%;
    width: 2px; background: var(--cyan); border-radius: 0 2px 2px 0;
    box-shadow: 0 0 8px var(--cyan);
  }
  .nav-item.active .nav-icon svg { opacity: 1; color: var(--cyan); }
  .nav-item.active .nav-icon { background: rgba(0,200,255,0.09); }
  .sidebar-footer { padding: 12px 18px; border-top: 1px solid var(--b1); }

  /* ── Main ── */
  .main { flex: 1; margin-left: 224px; min-height: 100vh; padding: 40px 48px; max-width: calc(100vw - 224px); }
  .main-inner { max-width: 720px; margin: 0 auto; }

  /* ── Bottom nav (mobile) ── */
  .bottom-nav {
    display: none; position: fixed; bottom: 0; left: 0; right: 0;
    background: var(--glass2); backdrop-filter: blur(28px) saturate(200%);
    border-top: 1px solid var(--b2); z-index: 100;
    padding: 8px 0 calc(8px + env(safe-area-inset-bottom));
  }
  .bottom-nav::before {
    content: ''; position: absolute; top: 0; left: 0; right: 0; height: 1px;
    background: linear-gradient(90deg, transparent, var(--cyan), var(--purple), transparent);
    opacity: 0.45;
  }
  .bnav-items { display: flex; justify-content: space-around; }
  .bnav-item {
    display: flex; flex-direction: column; align-items: center; gap: 2px;
    padding: 4px 8px; color: var(--t4); cursor: pointer;
    background: none; border: none;
    font-family: var(--font-hud); font-size: 9px; font-weight: 600;
    letter-spacing: 0.1em; text-transform: uppercase;
    transition: color var(--fast) var(--ease);
  }
  .bnav-item.active { color: var(--cyan); }
  .bnav-item svg { width: 16px; height: 16px; }

  @media (max-width: 768px) {
    .sidebar { display: none; }
    .main { margin-left: 0; max-width: 100vw; padding: 18px 16px 104px; }
    .main-inner { max-width: none; }
    .bottom-nav { display: block; }
  }

  /* ── Cards ── */
  .card {
    background: var(--glass); border: 1px solid var(--b2);
    border-radius: var(--r-lg); padding: 18px 20px;
    transition: border-color var(--base) var(--ease), box-shadow var(--base) var(--ease);
    position: relative; overflow: hidden; backdrop-filter: blur(20px);
  }
  .card::before {
    content: ''; position: absolute; inset: 0;
    background: linear-gradient(135deg, var(--shine) 0%, transparent 55%);
    pointer-events: none;
  }
  .card:hover { border-color: var(--b3); }
  .card + .card { margin-top: 10px; }
  .card-cyan   { box-shadow: 0 0 32px rgba(0,200,255,0.06); }
  .card-yellow { box-shadow: 0 0 32px rgba(245,197,24,0.06); }
  .card-red    { box-shadow: 0 0 24px rgba(255,51,102,0.08); }

  .g2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .g3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; }
  @media (max-width: 640px) { .g2,.g3 { grid-template-columns: 1fr; } }
  @media (min-width: 641px) and (max-width: 900px) { .g3 { grid-template-columns: 1fr 1fr; } }

  /* ── Typography ── */
  .page-title {
    font-family: var(--font-hud); font-size: 22px; font-weight: 700;
    letter-spacing: 0.06em; text-transform: uppercase;
    color: var(--t1); margin-bottom: 22px; line-height: 1.1;
  }
  .sec-label {
    font-family: var(--font-hud); font-size: 9px; font-weight: 600;
    text-transform: uppercase; letter-spacing: 0.22em; color: var(--t4); margin-bottom: 10px;
  }
  .mono { font-family: var(--font-mono); }

  /* ── Utilities ── */
  .row   { display: flex; align-items: center; }
  .jb    { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
  .jc    { display: flex; align-items: center; justify-content: center; }
  .wrap  { flex-wrap: wrap; }
  .g4{gap:4px}.g6{gap:6px}.g8{gap:8px}.g10{gap:10px}.g12{gap:12px}.g16{gap:16px}
  .mb4{margin-bottom:4px}.mb8{margin-bottom:8px}.mb12{margin-bottom:12px}.mb16{margin-bottom:16px}.mb20{margin-bottom:20px}.mb24{margin-bottom:24px}.mb32{margin-bottom:32px}
  .mt4{margin-top:4px}.mt6{margin-top:6px}.mt8{margin-top:8px}.mt12{margin-top:12px}.mt16{margin-top:16px}
  .w100{width:100%}
  .fs11{font-size:11px}.fs12{font-size:12.5px}
  .t2{color:var(--t2)}.t3{color:var(--t3)}.t4{color:var(--t4)}
  .fw5{font-weight:500}.fw6{font-weight:600}.fw7{font-weight:700}
  .tc{color:var(--cyan)}.tg{color:var(--green)}.ty{color:var(--yellow)}.tr{color:var(--red)}.to{color:var(--orange)}.tp{color:var(--purple)}
  .divider { height: 1px; background: var(--b1); margin: 14px 0; }

  /* ── Badges ── */
  .badge {
    display: inline-flex; align-items: center; gap: 4px; border-radius: 3px;
    padding: 2px 7px; font-family: var(--font-hud); font-size: 9px;
    font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase;
  }
  .bc  { background: rgba(0,200,255,0.1);  color: var(--cyan);   border: 1px solid rgba(0,200,255,0.22); }
  .bg  { background: rgba(0,255,148,0.09); color: var(--green);  border: 1px solid rgba(0,255,148,0.20); }
  .by  { background: rgba(245,197,24,0.09);color: var(--yellow); border: 1px solid rgba(245,197,24,0.20); }
  .br  { background: rgba(255,51,102,0.09);color: var(--red);    border: 1px solid rgba(255,51,102,0.20); }
  .bo  { background: rgba(255,140,0,0.09); color: var(--orange); border: 1px solid rgba(255,140,0,0.20); }
  .bp  { background: rgba(180,79,255,0.09);color: var(--purple); border: 1px solid rgba(180,79,255,0.20); }
  .bn  { background: rgba(255,255,255,0.04); color: var(--t3); border: 1px solid var(--b2); }

  /* ── Buttons ── */
  .btn {
    display: inline-flex; align-items: center; justify-content: center; gap: 5px;
    border-radius: var(--r-sm); font-size: 12px; font-weight: 600;
    letter-spacing: 0.04em; padding: 7px 16px; min-height: 32px;
    white-space: nowrap; transition: all var(--fast) var(--ease);
    position: relative; overflow: hidden;
  }
  .btn:active:not(:disabled) { transform: scale(0.96); }
  .btn-p {
    background: linear-gradient(135deg, rgba(0,200,255,0.22), rgba(0,200,255,0.09));
    border: 1px solid var(--b3); color: var(--cyan);
    box-shadow: 0 0 14px rgba(0,200,255,0.08);
  }
  .btn-p:hover:not(:disabled) {
    background: linear-gradient(135deg, rgba(0,200,255,0.32), rgba(0,200,255,0.16));
    border-color: var(--bhot); box-shadow: var(--glow-c);
  }
  .btn-s { background: var(--s3); border: 1px solid var(--b2); color: var(--t2); }
  .btn-s:hover { background: var(--s4); border-color: var(--b3); color: var(--t1); }
  .btn-ok {
    background: linear-gradient(135deg, rgba(0,255,148,0.22), rgba(0,255,148,0.09));
    border: 1px solid rgba(0,255,148,0.28); color: var(--green);
  }
  .btn-ok:hover { box-shadow: var(--glow-g); border-color: rgba(0,255,148,0.48); }
  .btn-danger { background: rgba(255,51,102,0.07); border: 1px solid rgba(255,51,102,0.18); color: var(--red); }
  .btn-danger:hover { background: rgba(255,51,102,0.14); box-shadow: 0 0 14px rgba(255,51,102,0.18); }
  .btn-ghost {
    background: none; border: none; color: var(--cyan);
    font-family: var(--font-hud); font-size: 9px; font-weight: 600;
    letter-spacing: 0.1em; text-transform: uppercase;
    padding: 4px 8px; border-radius: var(--r-xs); opacity: 0.65;
  }
  .btn-ghost:hover { opacity: 1; background: rgba(0,200,255,0.07); }
  .btn-icon {
    width: 28px; height: 28px; border-radius: var(--r-xs);
    background: var(--s3); border: 1px solid var(--b2);
    color: var(--t3); display: inline-flex; align-items: center; justify-content: center;
    font-size: 14px; line-height: 1; padding: 0;
    transition: all var(--fast) var(--ease); flex-shrink: 0;
  }
  .btn-icon:hover { background: var(--s4); color: var(--t1); border-color: var(--b3); }
  .btn-icon:active { transform: scale(0.9); }
  .btn-icon svg { width: 13px; height: 13px; }

  /* ── Date nav ── */
  .date-nav {
    display: inline-flex; align-items: center;
    background: var(--s2); border: 1px solid var(--b2);
    border-radius: var(--r-sm); padding: 2px;
  }
  .dnav-btn {
    background: none; border: none; padding: 5px 13px; border-radius: 6px;
    font-family: var(--font-hud); font-size: 10px; font-weight: 600;
    letter-spacing: 0.1em; text-transform: uppercase;
    color: var(--t4); cursor: pointer; transition: all var(--fast) var(--ease);
    white-space: nowrap;
  }
  .dnav-btn.active { background: rgba(0,200,255,0.09); color: var(--cyan); border: 1px solid var(--b2); box-shadow: 0 0 10px rgba(0,200,255,0.08); }
  .dnav-btn:hover:not(.active) { color: var(--t2); }

  /* ── Toggle ── */
  .toggle {
    width: 40px; height: 22px; border-radius: 99px;
    background: var(--s4); border: 1px solid var(--b2);
    position: relative; cursor: pointer; padding: 0;
    transition: all var(--base) var(--ease); flex-shrink: 0;
  }
  .toggle.on { background: rgba(0,255,148,0.18); border-color: rgba(0,255,148,0.38); box-shadow: 0 0 12px rgba(0,255,148,0.22); }
  .toggle::after {
    content: ''; position: absolute; top: 2px; left: 2px;
    width: 16px; height: 16px; border-radius: 99px;
    background: var(--t3); box-shadow: 0 1px 4px rgba(0,0,0,0.5);
    transition: all var(--base) var(--spring);
  }
  .toggle.on::after { transform: translateX(18px); background: var(--green); box-shadow: 0 0 8px var(--green); }

  /* ── Inputs ── */
  .input {
    background: var(--s2); border: 1px solid var(--b2);
    border-radius: var(--r-sm); padding: 9px 13px;
    color: var(--t1); font-size: 13px; width: 100%;
    transition: all var(--fast) var(--ease); outline: none;
  }
  .input:focus {
    border-color: var(--bhot);
    box-shadow: 0 0 0 3px rgba(0,200,255,0.09), 0 0 16px rgba(0,200,255,0.09);
    background: var(--s3);
  }
  .input::placeholder { color: var(--t4); }
  .input-sm {
    width: 64px; background: var(--s2); border: 1px solid var(--b2);
    border-radius: var(--r-xs); padding: 5px 6px;
    color: var(--t1); font-family: var(--font-mono); font-size: 12px;
    text-align: center; outline: none; transition: all var(--fast) var(--ease);
  }
  .input-sm:focus { border-color: var(--bhot); box-shadow: 0 0 0 2px rgba(0,200,255,0.09); }
  input[type="time"] {
    background: var(--s2); border: 1px solid var(--b2);
    border-radius: var(--r-xs); padding: 6px 10px;
    color: var(--t1); font-size: 12px; width: 110px; outline: none; min-height: 32px;
    font-family: var(--font-mono); transition: border-color var(--fast);
  }
  input[type="time"]:focus { border-color: var(--bhot); }
  input[type="time"]::-webkit-calendar-picker-indicator { filter: invert(0.5) sepia(1) hue-rotate(170deg); }
  textarea.input { resize: vertical; min-height: 80px; line-height: 1.6; }
  select.input {
    appearance: none;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2300C8FF' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E");
    background-repeat: no-repeat; background-position: right 11px center; padding-right: 32px;
  }
  .f-group { margin-bottom: 14px; }
  .f-label {
    display: block; font-family: var(--font-hud); font-size: 9px; font-weight: 600;
    text-transform: uppercase; letter-spacing: 0.15em; color: var(--t3); margin-bottom: 6px;
  }

  /* ── Toilet alert ── */
  .toilet-alert {
    border-radius: var(--r-lg); padding: 14px 18px; margin-bottom: 16px;
    background: rgba(255,51,102,0.05); border: 1px solid rgba(255,51,102,0.32);
    display: flex; justify-content: space-between; align-items: center; gap: 12px;
    position: relative; overflow: hidden;
    animation: toiletPulse 3s ease-in-out infinite;
  }
  @keyframes toiletPulse { 0%,100%{box-shadow:0 0 14px rgba(255,51,102,0.08)} 50%{box-shadow:0 0 28px rgba(255,51,102,0.22)} }
  .toilet-alert::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 1px; background: linear-gradient(90deg, transparent, var(--red), transparent); }
  .toilet-title { font-family: var(--font-hud); font-weight: 700; font-size: 12px; color: var(--red); letter-spacing: 0.12em; text-transform: uppercase; text-shadow: 0 0 14px rgba(255,51,102,0.5); }
  .toilet-sub  { font-family: var(--font-mono); font-size: 10px; color: var(--t4); margin-top: 3px; }

  /* ── Task sections ── */
  .task-sec {
    border: 1px solid var(--b2); border-radius: var(--r-lg); overflow: hidden;
    margin-bottom: 10px; background: var(--s1);
    transition: border-color var(--base) var(--ease); position: relative;
  }
  .task-sec:hover { border-color: var(--b3); }
  .task-sec-head {
    display: flex; justify-content: space-between; align-items: center;
    padding: 12px 18px; background: rgba(0,0,0,0.22); border-bottom: 1px solid var(--b1);
  }
  .task-sec-title {
    font-family: var(--font-hud); font-size: 10px; font-weight: 700;
    text-transform: uppercase; letter-spacing: 0.16em;
    display: flex; align-items: center; gap: 8px;
  }
  .task-sec-score { font-family: var(--font-mono); font-size: 10px; color: var(--t4); }
  .task-row {
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
    padding: 12px 18px; border-bottom: 1px solid var(--b1);
    transition: background var(--fast) var(--ease);
  }
  .task-row:last-child { border-bottom: none; }
  .task-row:hover { background: rgba(0,200,255,0.018); }
  .task-left { flex: 1; min-width: 0; }
  .task-name { font-size: 13px; font-weight: 500; color: var(--t1); line-height: 1.35; }
  .task-meta { font-family: var(--font-mono); font-size: 10px; color: var(--t4); margin-top: 2px; }
  .task-ctrl { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
  .task-prog { margin-top: 6px; }
  .prog-track { height: 2px; background: rgba(255,255,255,0.04); border-radius: 99px; overflow: hidden; }
  .prog-fill  { height: 100%; border-radius: 99px; transition: width 0.55s var(--ease); }
  .pf-cyan    { background: var(--cyan); box-shadow: 0 0 6px var(--cyan-g); }
  .pf-green   { background: var(--green); box-shadow: 0 0 6px rgba(0,255,148,0.45); }
  .pf-teal    { background: var(--teal); box-shadow: 0 0 6px rgba(0,229,204,0.38); }
  .pf-done    { background: var(--green); box-shadow: 0 0 9px rgba(0,255,148,0.55); }
  .pf-over    { background: var(--red); box-shadow: 0 0 6px rgba(255,51,102,0.45); }
  .pf-penalty { background: var(--red); }
  .pf-ach {
    background: linear-gradient(90deg, var(--yellow), var(--orange), var(--green), var(--cyan), var(--yellow));
    background-size: 300% 100%; animation: achShift 2.5s linear infinite;
    box-shadow: 0 0 10px rgba(245,197,24,0.45); height: 3px; margin-top: -1px;
  }
  @keyframes achShift { 0%{background-position:0% 50%} 100%{background-position:300% 50%} }

  /* ── Sleep scoring badges ── */
  .sleep-wrap { display: flex; flex-direction: column; gap: 8px; }
  .sleep-row  { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .sleep-score-row { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; margin-top: 2px; }
  .sleep-badge {
    display: inline-flex; align-items: center; gap: 4px;
    font-family: var(--font-hud); font-size: 9px; font-weight: 700;
    letter-spacing: 0.1em; text-transform: uppercase;
    border-radius: 3px; padding: 2px 8px; border: 1px solid;
  }

  /* ── Counter ── */
  .counter { display: flex; align-items: center; gap: 6px; }
  .counter-val {
    font-family: var(--font-mono); font-size: 15px; font-weight: 700;
    min-width: 26px; text-align: center; color: var(--t1);
  }

  /* ── Score Ring ── */
  .ring-wrap { position: relative; width: 112px; height: 112px; }
  .ring-svg  { position: absolute; inset: 0; transform: rotate(-90deg); overflow: visible; }
  .ring-text { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
  .ring-score { font-family: var(--font-hud); font-size: 22px; font-weight: 700; line-height: 1; letter-spacing: 0.02em; }
  .ring-label { font-family: var(--font-hud); font-size: 8px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.16em; color: var(--t4); margin-top: 3px; }
  .score-card { display: grid; grid-template-columns: auto 1fr; gap: 22px; align-items: center; padding: 20px 22px; }
  @media (max-width: 480px) { .score-card { grid-template-columns: 1fr; justify-items: center; } .score-card > div:last-child { width: 100%; } }
  .cat-bar { display: grid; grid-template-columns: 76px 1fr 40px; gap: 8px; align-items: center; margin-bottom: 7px; }
  .cat-bar-label { font-family: var(--font-hud); font-size: 10px; color: var(--t3); font-weight: 600; letter-spacing: 0.05em; text-transform: uppercase; }
  .cat-bar-val   { font-family: var(--font-mono); font-size: 10px; color: var(--t4); text-align: right; }

  /* ── Stopwatch ── */
  .sw-wrap {
    padding: 14px 18px; display: flex; align-items: center; gap: 12px;
    background: rgba(0,0,0,0.18); border-bottom: 1px solid var(--b1);
  }
  .sw-left { flex: 1; }
  .sw-time {
    font-family: var(--font-hud); font-size: 26px; font-weight: 700;
    color: var(--t2); letter-spacing: 0.08em; transition: color var(--base) var(--ease); line-height: 1;
  }
  .sw-time.run  { color: var(--green); text-shadow: 0 0 22px rgba(0,255,148,0.5); }
  .sw-time.paus { color: var(--orange); text-shadow: 0 0 22px rgba(255,140,0,0.4); }
  .sw-status {
    font-family: var(--font-hud); font-size: 9px; color: var(--t4);
    margin-top: 4px; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase;
  }
  .sw-status.run  { color: var(--green); }
  .sw-status.paus { color: var(--orange); }
  .sw-btns { display: flex; gap: 5px; align-items: center; flex-wrap: wrap; }

  /* ── Session dot ── */
  .s-dot {
    width: 5px; height: 5px; border-radius: 50%; background: var(--green);
    display: inline-block; box-shadow: 0 0 7px var(--green);
    animation: sdotPulse 1.5s ease-in-out infinite;
  }
  .s-dot.paus { background: var(--orange); box-shadow: 0 0 7px var(--orange); animation: none; }
  @keyframes sdotPulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.38;transform:scale(0.55)} }

  /* ── Fullscreen timer ── */
  .timer-fs {
    position: fixed; inset: 0; z-index: 500;
    background: rgba(2,4,8,0.97); display: flex; flex-direction: column;
    align-items: center; justify-content: center; gap: 28px;
    animation: fadeIn 0.2s var(--ease); backdrop-filter: blur(64px);
  }
  .timer-fs::before {
    content: ''; position: absolute; inset: 0; pointer-events: none;
    background-image:
      linear-gradient(rgba(0,200,255,0.012) 1px, transparent 1px),
      linear-gradient(90deg, rgba(0,200,255,0.012) 1px, transparent 1px);
    background-size: 64px 64px;
  }
  .timer-ambient { position: absolute; inset: 0; pointer-events: none; transition: background 0.5s var(--ease); }
  .timer-ambient.run  { background: radial-gradient(ellipse at 50% 50%, rgba(0,255,148,0.055) 0%, transparent 65%); }
  .timer-ambient.paus { background: radial-gradient(ellipse at 50% 50%, rgba(255,140,0,0.045) 0%, transparent 65%); }
  .timer-close { position: absolute; top: 22px; right: 22px; z-index: 2; }
  .timer-big {
    font-family: var(--font-hud); font-size: clamp(58px, 14vw, 98px); font-weight: 700;
    letter-spacing: 0.07em; color: var(--t2); transition: color 0.3s var(--ease);
    position: relative; z-index: 1; text-align: center; line-height: 1;
  }
  .timer-big.run  { color: var(--green); text-shadow: 0 0 44px rgba(0,255,148,0.38), 0 0 90px rgba(0,255,148,0.14); }
  .timer-big.paus { color: var(--orange); text-shadow: 0 0 44px rgba(255,140,0,0.38); }
  .timer-goal-wrap { width: 100%; max-width: 440px; padding: 0 28px; position: relative; z-index: 1; }
  .timer-goal-labels { display: flex; justify-content: space-between; margin-bottom: 9px; font-family: var(--font-mono); font-size: 10px; color: var(--t4); }
  .timer-goal-track { height: 3px; background: rgba(255,255,255,0.05); border-radius: 99px; overflow: hidden; }
  .timer-goal-fill { height: 100%; border-radius: 99px; transition: width 1s linear; background: var(--cyan); box-shadow: 0 0 9px var(--cyan); }
  .timer-goal-fill.done { background: linear-gradient(90deg, var(--yellow),var(--orange),var(--green),var(--cyan),var(--yellow)); background-size: 300%; animation: achShift 2.5s linear infinite; box-shadow: 0 0 14px rgba(245,197,24,0.5); }
  .timer-btns { display: flex; gap: 9px; position: relative; z-index: 1; flex-wrap: wrap; justify-content: center; }
  .timer-btn {
    display: flex; align-items: center; justify-content: center; gap: 7px;
    padding: 13px 32px; border-radius: var(--r-sm); border: 1px solid;
    font-family: var(--font-hud); font-size: 13px; font-weight: 700;
    letter-spacing: 0.1em; text-transform: uppercase; cursor: pointer;
    min-width: 136px; transition: all var(--fast) var(--ease);
  }
  .timer-btn:active { transform: scale(0.96); }

  /* ── Achievement banner ── */
  .ach-banner {
    border-radius: var(--r-lg); padding: 14px 18px; margin-bottom: 14px;
    background: rgba(245,197,24,0.045); border: 1px solid rgba(245,197,24,0.18);
    position: relative; overflow: hidden;
  }
  .ach-banner::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 1px; background: linear-gradient(90deg, transparent, var(--yellow), transparent); }
  .ach-title { font-family: var(--font-hud); font-size: 12px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: var(--yellow); display: flex; align-items: center; gap: 8px; text-shadow: 0 0 18px rgba(245,197,24,0.42); }
  .ach-val { font-family: var(--font-mono); font-size: 10px; color: var(--t4); margin-top: 3px; }

  /* ── CAT countdown ── */
  .cat-cd {
    border-radius: var(--r-lg); padding: 18px 20px; background: var(--s1);
    border: 1px solid rgba(245,197,24,0.14); position: relative; overflow: hidden; margin-bottom: 16px;
  }
  .cat-cd::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 1px; background: linear-gradient(90deg, transparent, var(--yellow), transparent); opacity: 0.55; }
  .cat-cd::after  { content: ''; position: absolute; inset: 0; background: radial-gradient(ellipse at 0% 0%, rgba(245,197,24,0.035) 0%, transparent 60%); pointer-events: none; }
  .cat-cd-inner { position: relative; z-index: 1; }
  .cat-cd-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
  .cat-cd-label { font-family: var(--font-hud); font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.22em; color: var(--yellow); text-shadow: 0 0 14px rgba(245,197,24,0.3); }
  .cat-cd-date  { font-family: var(--font-mono); font-size: 10px; color: var(--t4); }
  .cat-cd-grid  { display: grid; grid-template-columns: repeat(4,1fr); gap: 7px; }
  .cat-cd-unit  {
    text-align: center; background: rgba(0,0,0,0.28);
    border-radius: var(--r-sm); padding: 11px 4px;
    border: 1px solid rgba(245,197,24,0.09);
  }
  .cat-cd-val   { font-family: var(--font-hud); font-size: 24px; font-weight: 700; color: var(--yellow); line-height: 1; text-shadow: 0 0 18px rgba(245,197,24,0.5); }
  .cat-cd-lbl   { font-family: var(--font-hud); font-size: 8px; color: var(--t4); text-transform: uppercase; letter-spacing: 0.14em; font-weight: 600; margin-top: 3px; }
  .cat-total-row { margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--b1); display: flex; justify-content: space-between; align-items: center; }

  /* ── Heatmap ── */
  .heat-cell { width: 10px; height: 10px; border-radius: 2px; cursor: pointer; transition: transform 0.1s var(--ease); }
  .heat-cell:hover { transform: scale(1.9); z-index: 10; position: relative; }
  .heat-cell.ach { animation: cellPulse 2.5s ease-in-out infinite; }
  @keyframes cellPulse { 0%,100%{box-shadow:0 0 4px rgba(245,197,24,0.55)} 50%{box-shadow:0 0 12px rgba(245,197,24,0.9)} }

  /* ── Bar chart ── */
  .bar-chart { display: flex; align-items: flex-end; gap: 2px; height: 72px; }
  .bar-el { flex: 1; border-radius: 2px 2px 0 0; min-width: 2px; transition: opacity 0.2s var(--ease); cursor: pointer; position: relative; }
  .bar-el:hover { opacity: 1 !important; }
  .bar-el:hover::after { content: attr(data-tip); position: absolute; bottom: calc(100% + 5px); left: 50%; transform: translateX(-50%); background: var(--s4); border: 1px solid var(--b3); border-radius: var(--r-xs); padding: 2px 8px; font-family: var(--font-mono); font-size: 10px; white-space: nowrap; pointer-events: none; color: var(--t1); z-index: 50; }

  /* ── Sparkline ── */
  .spark { width: 100%; height: 36px; display: block; }

  /* ── Tabs ── */
  .tabs {
    display: flex; gap: 0; background: var(--s2); border: 1px solid var(--b2);
    border-radius: var(--r-sm); padding: 2px; overflow-x: auto;
    scrollbar-width: none; margin-bottom: 14px;
  }
  .tabs::-webkit-scrollbar { display: none; }
  .tab {
    flex: 0 0 auto; padding: 5px 12px; border-radius: 5px;
    font-family: var(--font-hud); font-size: 9px; font-weight: 700;
    letter-spacing: 0.12em; color: var(--t4); background: none; border: none;
    cursor: pointer; transition: all var(--fast) var(--ease); white-space: nowrap;
    min-height: 26px; text-transform: uppercase;
  }
  .tab.active { background: rgba(0,200,255,0.09); color: var(--cyan); border: 1px solid var(--b2); }
  .tab:hover:not(.active) { color: var(--t3); }

  /* ── Week grid ── */
  .week-grid { display: grid; grid-template-columns: repeat(7,1fr); gap: 7px; }
  .week-day { border-radius: var(--r-sm); padding: 10px 4px; text-align: center; border: 1px solid var(--b1); background: var(--s2); }
  .week-day-name  { font-family: var(--font-hud); font-size: 8px; color: var(--t4); text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 6px; font-weight: 600; }
  .week-day-score { font-family: var(--font-hud); font-size: 13px; font-weight: 700; }
  @media (max-width: 480px) { .week-day { padding: 6px 2px; } .week-day-score { font-size: 11px; } }

  /* ── Stat cards ── */
  .stat-card { padding: 16px 18px; }
  .stat-val   { font-family: var(--font-hud); font-size: 26px; font-weight: 700; line-height: 1; margin-bottom: 4px; letter-spacing: 0.02em; }
  .stat-label { font-family: var(--font-hud); font-size: 8px; color: var(--t4); font-weight: 600; text-transform: uppercase; letter-spacing: 0.14em; }

  /* ── Toast ── */
  .toast {
    position: fixed; bottom: 84px; left: 50%; transform: translateX(-50%);
    background: var(--s4); border: 1px solid var(--b3);
    border-radius: var(--r-sm); padding: 8px 20px;
    font-family: var(--font-hud); font-size: 11px; font-weight: 600;
    letter-spacing: 0.08em; text-transform: uppercase; color: var(--cyan);
    z-index: 999; box-shadow: var(--glow-c); white-space: nowrap;
    animation: toastIn 0.2s var(--ease);
  }
  @keyframes toastIn { from{opacity:0;transform:translateX(-50%) translateY(8px)} to{opacity:1;transform:translateX(-50%) translateY(0)} }
  @media (min-width: 769px) { .toast { bottom: 28px; } }

  /* ── Modal ── */
  .modal-bg {
    position: fixed; inset: 0; background: rgba(0,0,0,0.82);
    backdrop-filter: blur(18px); z-index: 200;
    display: flex; align-items: flex-end; justify-content: center;
    animation: fadeIn 0.18s var(--ease);
  }
  @media (min-width: 600px) { .modal-bg { align-items: center; } }
  .modal-box {
    background: var(--glass2); border: 1px solid var(--b2);
    border-radius: var(--r-xl) var(--r-xl) 0 0;
    padding: 24px; width: 100%; max-width: 490px; max-height: 90vh;
    overflow-y: auto; animation: slideUp 0.28s cubic-bezier(0.4,0,0.2,1);
    box-shadow: var(--sh-xl); position: relative;
  }
  .modal-box::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 1px; background: linear-gradient(90deg, transparent, var(--cyan), transparent); opacity: 0.48; }
  @media (min-width: 600px) { .modal-box { border-radius: var(--r-xl); max-height: 82vh; } }
  @keyframes slideUp  { from{transform:translateY(26px);opacity:0} to{transform:translateY(0);opacity:1} }
  @keyframes fadeIn   { from{opacity:0} to{opacity:1} }
  .modal-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
  .modal-title { font-family: var(--font-hud); font-size: 14px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: var(--t1); }
  .modal-x { width: 26px; height: 26px; border-radius: var(--r-xs); background: var(--s4); border: 1px solid var(--b2); color: var(--t3); display: flex; align-items: center; justify-content: center; font-size: 18px; line-height: 1; cursor: pointer; }
  .modal-x:hover { background: var(--s5); color: var(--t1); }

  /* ── Login ── */
  .login-bg {
    min-height: 100vh; background: var(--void);
    display: flex; align-items: center; justify-content: center; padding: 24px;
    background-image:
      radial-gradient(ellipse at 20% 50%, rgba(0,200,255,0.055) 0%, transparent 55%),
      radial-gradient(ellipse at 80% 20%, rgba(180,79,255,0.045) 0%, transparent 50%),
      radial-gradient(ellipse at 60% 80%, rgba(0,255,148,0.025) 0%, transparent 45%);
  }
  .login-bg::before {
    content: ''; position: fixed; inset: 0;
    background-image:
      linear-gradient(rgba(0,200,255,0.016) 1px, transparent 1px),
      linear-gradient(90deg, rgba(0,200,255,0.016) 1px, transparent 1px);
    background-size: 52px 52px; pointer-events: none;
  }
  .login-card {
    background: var(--glass2); border: 1px solid var(--b2);
    border-radius: var(--r-xl); padding: 42px 38px;
    width: 100%; max-width: 364px;
    box-shadow: var(--sh-xl); position: relative; overflow: hidden;
    backdrop-filter: blur(44px);
  }
  .login-card::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 1px; background: linear-gradient(90deg, transparent, var(--cyan), var(--purple), transparent); opacity: 0.68; }
  .login-icon { width: 50px; height: 50px; background: linear-gradient(135deg, rgba(0,200,255,0.18), rgba(180,79,255,0.18)); border: 1px solid var(--b3); border-radius: var(--r); display: flex; align-items: center; justify-content: center; margin-bottom: 26px; box-shadow: 0 0 22px rgba(0,200,255,0.14); }
  .login-icon svg { width: 24px; height: 24px; color: var(--cyan); }
  .login-h { font-family: var(--font-hud); font-size: 27px; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; line-height: 1.1; margin-bottom: 6px; color: var(--t1); }
  .login-sub { font-size: 12.5px; color: var(--t3); margin-bottom: 30px; }
  .btn-login {
    width: 100%; padding: 13px;
    background: linear-gradient(135deg, rgba(0,200,255,0.24), rgba(0,200,255,0.07));
    border: 1px solid var(--b3); color: var(--cyan);
    border-radius: var(--r-sm); font-family: var(--font-hud);
    font-size: 12px; font-weight: 700; letter-spacing: 0.22em; text-transform: uppercase;
    cursor: pointer; margin-top: 6px; transition: all var(--fast) var(--ease);
    min-height: 46px; box-shadow: 0 0 22px rgba(0,200,255,0.09);
  }
  .btn-login:hover { background: linear-gradient(135deg, rgba(0,200,255,0.34), rgba(0,200,255,0.14)); box-shadow: var(--glow-c); border-color: var(--bhot); }

  /* ── Timeline ── */
  .timeline { position: relative; padding-left: 18px; }
  .timeline::before { content: ''; position: absolute; left: 5px; top: 0; bottom: 0; width: 1px; background: linear-gradient(to bottom, var(--cyan), var(--purple)); opacity: 0.18; }
  .tl-item  { position: relative; margin-bottom: 18px; }
  .tl-dot   { position: absolute; left: -15px; top: 5px; width: 6px; height: 6px; border-radius: 50%; background: var(--cyan); box-shadow: 0 0 9px var(--cyan); }
  .tl-date  { font-family: var(--font-mono); font-size: 10px; color: var(--t4); margin-bottom: 2px; }
  .tl-text  { font-size: 13px; font-weight: 500; color: var(--t1); }
  .tl-cat   { display: inline-block; font-family: var(--font-hud); font-size: 9px; font-weight: 600; background: rgba(0,200,255,0.07); color: var(--cyan); border: 1px solid rgba(0,200,255,0.18); border-radius: 3px; padding: 1px 6px; margin-top: 4px; letter-spacing: 0.08em; text-transform: uppercase; }

  /* ── BMI bar ── */
  .bmi-bar-wrap { display: flex; height: 4px; border-radius: 99px; overflow: hidden; margin: 7px 0; }
  .bmi-bar-seg  { flex: 1; }

  /* ── 3D bar chart ── */
  .bar3d-container { perspective: 520px; display: flex; gap: 18px; align-items: flex-end; height: 136px; justify-content: center; padding: 0 14px; }
  .bar3d { width: 42px; transform-origin: bottom center; border-radius: 4px 4px 0 0; position: relative; transform: rotateX(8deg); transition: transform 0.2s var(--ease); opacity: 0.82; }
  .bar3d:hover { transform: rotateX(0deg) scale(1.05); opacity: 1; }
  .bar3d-label { text-align: center; font-family: var(--font-hud); font-size: 9px; color: var(--t4); margin-top: 9px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; }

  /* ── Skeleton ── */
  .skel { background: linear-gradient(90deg, var(--s2) 25%, var(--s3) 50%, var(--s2) 75%); background-size: 200% 100%; animation: skelAnim 1.6s infinite; border-radius: var(--r-xs); }
  @keyframes skelAnim { 0%{background-position:200% 0} 100%{background-position:-200% 0} }

  /* ── Countdown cards ── */
  .cd-card {
    background: var(--s1); border: 1px solid var(--b2);
    border-radius: var(--r-lg); padding: 16px 18px; margin-bottom: 10px;
    position: relative; overflow: hidden;
    transition: border-color var(--base) var(--ease), box-shadow var(--base) var(--ease);
  }
  .cd-card:hover { border-color: var(--b3); }
  .cd-mini-grid  { display: grid; grid-template-columns: repeat(4,1fr); gap: 8px; }
  .cd-mini-unit  { text-align: center; background: rgba(0,0,0,0.28); border-radius: var(--r-sm); padding: 10px 4px; }
  .cd-mini-val   { font-family: var(--font-hud); font-size: 20px; font-weight: 700; }
  .cd-mini-label { font-family: var(--font-hud); font-size: 8px; color: var(--t4); text-transform: uppercase; letter-spacing: 0.1em; font-weight: 600; margin-top: 3px; }

  /* ── Dreams ── */
  .dream-card {
    border-radius: var(--r-lg); padding: 16px 18px; margin-bottom: 10px;
    background: var(--s1); border: 1px solid rgba(245,197,24,0.14);
    position: relative; overflow: hidden; transition: all var(--base) var(--ease);
  }
  .dream-card::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 1px; background: linear-gradient(90deg, transparent, rgba(245,197,24,0.5), transparent); }
  .dream-card:hover { border-color: rgba(245,197,24,0.32); box-shadow: 0 0 22px rgba(245,197,24,0.055); }
  .dream-card.done { opacity: 0.42; border-color: var(--b1); }
  .dream-card.done::before { display: none; }
  .dream-star { font-size: 18px; line-height: 1; animation: dreamFloat 4.5s ease-in-out infinite; }
  @keyframes dreamFloat { 0%,100%{transform:translateY(0) rotate(-5deg)} 50%{transform:translateY(-4px) rotate(5deg)} }

  /* ── Motivation ── */
  .motiv-card { border-radius: var(--r-lg); padding: 16px 18px; margin-bottom: 10px; background: var(--s1); border: 1px solid var(--b2); transition: all var(--base) var(--ease); position: relative; overflow: hidden; }
  .motiv-card.starred { border-color: rgba(245,197,24,0.22); box-shadow: 0 0 22px rgba(245,197,24,0.045); }
  .motiv-card.starred::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 1px; background: linear-gradient(90deg, transparent, var(--yellow), transparent); opacity: 0.55; }

  /* ── Inventory ── */
  .inv-card { border-radius: var(--r-lg); padding: 15px 18px; margin-bottom: 9px; background: var(--s1); border: 1px solid var(--b2); transition: all var(--base) var(--ease); }
  .inv-card:hover { border-color: var(--b3); }

  /* ── Inline progress ── */
  .iprog-labels { display: flex; justify-content: space-between; font-family: var(--font-mono); font-size: 10px; color: var(--t4); margin-bottom: 5px; }

  /* ── Insight bars ── */
  .ins-bar-wrap { height: 20px; background: rgba(255,255,255,0.028); border-radius: 4px; overflow: hidden; }
  .ins-bar-fill { height: 100%; border-radius: 4px; display: flex; align-items: center; padding-left: 9px; font-family: var(--font-mono); font-size: 10px; font-weight: 700; transition: width 0.8s var(--ease); }

  /* ── Triggered countdown modal ── */
  .cd-trig-bg { position: fixed; inset: 0; background: rgba(0,0,0,0.92); backdrop-filter: blur(18px); z-index: 600; display: flex; align-items: center; justify-content: center; padding: 24px; animation: fadeIn 0.3s var(--ease); }
  .cd-trig-box { background: var(--glass2); border: 1px solid var(--b3); border-radius: var(--r-xl); padding: 38px; max-width: 365px; width: 100%; text-align: center; box-shadow: var(--sh-xl); }

  /* ── Color picker swatches ── */
  .color-swatch { width: 24px; height: 24px; border-radius: 50%; cursor: pointer; border: 2px solid transparent; transition: all var(--fast) var(--ease); }
  .color-swatch.sel { border-color: white; box-shadow: 0 0 8px rgba(255,255,255,0.5); transform: scale(1.15); }
`;

// ── ICONS ─────────────────────────────────────────────────────────────────────
const IC = {
  today:     () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
  calendar:  () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><circle cx="8" cy="15" r="1" fill="currentColor"/><circle cx="12" cy="15" r="1" fill="currentColor"/><circle cx="16" cy="15" r="1" fill="currentColor"/></svg>,
  chart:     () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>,
  cat:       () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M2 20h20M12 4l8 12H4z"/></svg>,
  insights:  () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/></svg>,
  skills:    () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>,
  review:    () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/></svg>,
  settings:  () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>,
  countdown: () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  more:      () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="5" cy="12" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="19" cy="12" r="1" fill="currentColor"/></svg>,
  expand:    () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>,
  collapse:  () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="10" y1="14" x2="21" y2="3"/><line x1="3" y1="21" x2="14" y2="10"/></svg>,
  play:      () => <svg viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>,
  pause:     () => <svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>,
  stop:      () => <svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>,
  reset:     () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>,
  app:       () => <svg viewBox="0 0 24 24" fill="currentColor"><rect x="2" y="2" width="9" height="9" rx="2"/><rect x="13" y="2" width="9" height="9" rx="2"/><rect x="2" y="13" width="9" height="9" rx="2"/><rect x="13" y="13" width="9" height="9" rx="2"/></svg>,
  star:      () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>,
  heart:     () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>,
  box:       () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>,
  edit:      () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>,
  trash:     () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>,
  check:     () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>,
  plus:      () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
};

// ── TASK DEFINITIONS ──────────────────────────────────────────────────────────
const SECTIONS = {
  knowledge: {
    label: 'Knowledge', emoji: '◈', maxScore: 54,
    color: 'var(--cyan)', colorClass: 'pf-cyan',
    tasks: [
      { key: 'catPrep',      label: 'CAT Prep Study',        type: 'stopwatch', goal: 420, weight: 40, unit: 'min' },
      { key: 'leetcode',     label: 'LeetCode Problems',     type: 'counter',   goal: 1,   max: 99,   weight: 8,  unit: 'solved' },
      { key: 'news',         label: 'News & Reading',        type: 'manual',    goal: 30,  weight: 6,  unit: 'min' },
      { key: 'skillLearned', label: 'Skill Learned',         type: 'text',      goal: null, weight: 0, unit: '' },
    ],
  },
  health: {
    label: 'Health', emoji: '◉', maxScore: 31,
    color: 'var(--green)', colorClass: 'pf-green',
    tasks: [
      { key: 'gym',          label: 'Gym Session',           type: 'manual',      goal: 60,   weight: 10, unit: 'min' },
      { key: 'sleep',        label: 'Sleep',                 type: 'sleep',       goal: 1,    weight: 7,  unit: '' },
      { key: 'talkedToGirl', label: 'Social Interaction',    type: 'counter',     goal: 1,    max: 99,   weight: 2,  unit: 'interactions' },
      { key: 'calories',     label: 'Calories Tracked',      type: 'calories',    goal: null, weight: 4,  unit: 'kcal' },
      { key: 'dogWalk',      label: 'Dog Walk ×2',           type: 'counter',     goal: 2,    max: 99,   weight: 3,  unit: 'walks' },
      { key: 'morningWalk',  label: 'Morning Walk',          type: 'manual',      goal: 20,   weight: 2,  unit: 'min' },
      { key: 'supplements',  label: 'Supplements',           type: 'toggle',      goal: 1,    weight: 1,  unit: '' },
      { key: 'bmiLogged',    label: 'Log Body Weight',       type: 'bmi_trigger', goal: 1,    weight: 1,  unit: '' },
      { key: 'gooning',      label: 'Gooning',               type: 'counter',     goal: 0,    max: 12,  weight: 0, unit: 'times', penalty: true },
    ],
  },
  hygiene: {
    label: 'Hygiene', emoji: '◇', maxScore: 15,
    color: 'var(--teal)', colorClass: 'pf-teal',
    tasks: [
      { key: 'brushTeeth', label: 'Brush Teeth', type: 'counter', goal: 2, max: 3,  weight: 7, unit: 'times' },
      { key: 'bathe',      label: 'Bathe',        type: 'toggle',  goal: 1,         weight: 5, unit: '' },
      { key: 'faceWash',   label: 'Face Wash',    type: 'toggle',  goal: 1,         weight: 3, unit: '' },
    ],
  },
  entertainment: {
    label: 'Entertainment', emoji: '◆',
    color: 'var(--red)',
    badge: { label: 'Penalty Zone', cls: 'br' },
    tasks: [
      { key: 'youtube',    label: 'YouTube',       type: 'manual', cap: 35,  unit: 'min' },
      { key: 'infuse',     label: 'Infuse / Plex', type: 'manual', cap: 150, unit: 'min' },
      { key: 'pcGaming',   label: 'PC Gaming',     type: 'manual', cap: 90,  unit: 'min' },
      { key: 'brawlStars', label: 'Brawl Stars',   type: 'manual', cap: 100, unit: 'min' },
    ],
  },
  social: {
    label: 'Social', emoji: '◎',
    color: 'var(--yellow)',
    badge: { label: 'Plus-Ultra Bonus', cls: 'by' },
    tasks: [
      { key: 'socialTime', label: 'Time with Family & Friends', type: 'manual', goal: 0, unit: 'min' },
    ],
  },
};

function getTaskProgress(task, taskValues, catSecs) {
  if (task.type === 'stopwatch') {
    const val = Math.floor(catSecs / 60);
    const pct = task.goal ? (val / task.goal) * 100 : 0;
    return { val, pct: Math.min(pct, 100), isAchievement: pct > 100, isAllForOne: false };
  }
  const val = taskValues[task.key] || 0;
  if (task.penalty) return { val, pct: Math.min((val / Math.max(task.max || 10, 1)) * 100, 100), isAchievement: false, isAllForOne: val > 2 };
  if (task.type === 'toggle' || task.type === 'bmi_trigger' || task.type === 'sleep') {
    const done = task.type === 'sleep' ? (taskValues.sleepDuration > 0 ? 1 : 0) : val;
    return { val: done, pct: done ? 100 : 0, isAchievement: false, isAllForOne: false };
  }
  if (!task.goal) return null;
  const pct = (val / task.goal) * 100;
  return { val, pct: Math.min(pct, 100), isAchievement: pct > 100, isAllForOne: false };
}

function getEntProgress(task, taskValues) {
  const val = taskValues[task.key] || 0;
  return { val, pct: Math.min((val / task.cap) * 100, 100), isOver: val > task.cap };
}

// ── SHARED COMPONENTS ─────────────────────────────────────────────────────────
function LoadingBar({ loading }) {
  return (
    <div className="load-bar">
      <div className="load-bar-fill" style={{ width: loading ? '80%' : '100%', opacity: loading ? 1 : 0 }} />
    </div>
  );
}
function Toast({ msg }) {
  if (!msg) return null;
  return <div className="toast">{msg}</div>;
}
function Modal({ open, onClose, title, children }) {
  if (!open) return null;
  return (
    <div className="modal-bg" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-box">
        <div className="modal-head">
          <div className="modal-title">{title}</div>
          <button className="modal-x" onClick={onClose}>×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function ScoreRing({ score, isAchievement }) {
  const R = 46, cx = 55, cy = 55, circ = 2 * Math.PI * R;
  const dash = Math.min(score / 100, 1) * circ;
  const color = scoreColor(score);
  return (
    <div className="ring-wrap">
      <svg viewBox="0 0 110 110" className="ring-svg">
        <circle cx={cx} cy={cy} r={R} stroke="rgba(255,255,255,0.038)" strokeWidth="6" fill="none" />
        {isAchievement ? (
          <>
            <defs>
              <linearGradient id="achRing" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#F5C518"><animate attributeName="stop-color" values="#F5C518;#FF8C00;#00FF94;#00C8FF;#F5C518" dur="2.5s" repeatCount="indefinite"/></stop>
                <stop offset="100%" stopColor="#FF8C00"><animate attributeName="stop-color" values="#FF8C00;#00FF94;#00C8FF;#F5C518;#FF8C00" dur="2.5s" repeatCount="indefinite"/></stop>
              </linearGradient>
            </defs>
            <circle cx={cx} cy={cy} r={R} stroke="url(#achRing)" strokeWidth="7" fill="none" strokeDasharray={`${circ} 0`} strokeLinecap="round" />
          </>
        ) : (
          <circle cx={cx} cy={cy} r={R} stroke={color} strokeWidth="6" fill="none"
            strokeDasharray={`${dash} ${circ - dash}`} strokeLinecap="round"
            style={{ filter: `drop-shadow(0 0 8px ${color}80)`, transition: 'stroke-dasharray 0.6s cubic-bezier(0.4,0,0.2,1)' }} />
        )}
      </svg>
      <div className="ring-text">
        <div className="ring-score" style={{ color }}>{score.toFixed(0)}<span style={{ fontSize: '0.5em', opacity: 0.55 }}>%</span></div>
        <div className="ring-label">{isAchievement ? 'achieved' : 'today'}</div>
      </div>
    </div>
  );
}

function SparkLine({ data, color = 'var(--cyan)' }) {
  if (!data || data.length < 2) return null;
  const max = Math.max(...data, 1);
  const w = 400, h = 36, pad = 3;
  const pts = data.map((v, i) => {
    const x = pad + (i / (data.length - 1)) * (w - pad * 2);
    const y = h - pad - (v / max) * (h - pad * 2);
    return `${x},${y}`;
  }).join(' ');
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="spark" preserveAspectRatio="none">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" opacity="0.82" />
    </svg>
  );
}

function Heatmap({ logs, onCellClick }) {
  function heatColor(score) {
    if (!score || score <= 0) return 'rgba(255,255,255,0.028)';
    if (score >= 100) return '#F5C518';
    if (score >= 80)  return 'rgba(0,255,148,0.72)';
    if (score >= 50)  return 'rgba(0,200,255,0.62)';
    if (score >= 25)  return 'rgba(255,140,0,0.52)';
    return 'rgba(255,51,102,0.42)';
  }
  const today = new Date(); today.setHours(0,0,0,0);
  const startDate = new Date(today);
  startDate.setDate(startDate.getDate() - 364);
  startDate.setDate(startDate.getDate() - startDate.getDay());
  const cells = [];
  const d = new Date(startDate);
  while (d <= today) {
    const dateStr = dateKey(d);
    const log = logs[dateStr];
    const score = log?.scores?.total || 0;
    cells.push({ date: dateStr, score, isAchievement: log?.scores?.isPlusUltra || false, future: d > today });
    d.setDate(d.getDate() + 1);
  }
  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  const monthLabels = [];
  let lastMonth = -1;
  weeks.forEach((week, wi) => {
    const firstCell = week.find((c) => c.date);
    if (firstCell) {
      const month = new Date(firstCell.date + 'T00:00:00').getMonth();
      if (month !== lastMonth) { monthLabels.push({ wi, label: new Date(firstCell.date + 'T00:00:00').toLocaleString('en', { month: 'short' }) }); lastMonth = month; }
    }
  });
  return (
    <div style={{ overflowX: 'auto', paddingBottom: 4 }}>
      <div style={{ display: 'flex', gap: 2, marginBottom: 4, minWidth: weeks.length * 12 }}>
        {weeks.map((_, wi) => {
          const ml = monthLabels.find((m) => m.wi === wi);
          return <div key={wi} style={{ width: 10, fontFamily: 'var(--font-hud)', fontSize: 8, color: 'var(--t4)', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'visible', letterSpacing: '0.08em', textTransform: 'uppercase' }}>{ml ? ml.label : ''}</div>;
        })}
      </div>
      <div style={{ display: 'flex', gap: 2, minWidth: weeks.length * 12 }}>
        {weeks.map((week, wi) => (
          <div key={wi} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {week.map((cell, di) => (
              <div key={di} className={`heat-cell${cell.isAchievement ? ' ach' : ''}`}
                style={{ background: cell.isAchievement ? 'linear-gradient(135deg,#F5C518,#FF8C00,#00FF94)' : heatColor(cell.score), opacity: cell.future ? 0.07 : 1, cursor: cell.date && !cell.future ? 'pointer' : 'default' }}
                title={cell.date ? `${cell.date}: ${cell.score.toFixed(0)}%` : ''}
                onClick={() => cell.date && !cell.future && onCellClick?.({ date: cell.date })}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function Counter({ value, onChange, min = 0, max = 999 }) {
  return (
    <div className="counter">
      <button className="btn-icon" onClick={() => onChange(Math.max(min, value - 1))}>−</button>
      <span className="counter-val">{value}</span>
      <button className="btn-icon" onClick={() => onChange(Math.min(max, value + 1))}>+</button>
    </div>
  );
}

function TaskProgressBar({ task, taskValues, catSecs, colorClass }) {
  const progress = getTaskProgress(task, taskValues, catSecs);
  if (!progress) return null;
  const { pct, isAchievement, isAllForOne } = progress;
  if (pct === 0 && !isAllForOne) return null;
  let fillClass = colorClass || 'pf-cyan';
  let label = null;
  if (isAllForOne) {
    fillClass = 'pf-penalty';
    label = <span style={{ fontSize: 9, color: 'var(--red)', fontWeight: 700, letterSpacing: '0.12em', fontFamily: 'var(--font-hud)', textTransform: 'uppercase' }}>Threshold Exceeded</span>;
  } else if (isAchievement) {
    fillClass = 'pf-ach';
    label = <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.12em', color: 'var(--yellow)', fontFamily: 'var(--font-hud)', textTransform: 'uppercase' }}>Beyond Target</span>;
  } else if (pct >= 100) {
    fillClass = 'pf-done';
  }
  return (
    <div className="task-prog">
      <div className="prog-track">
        <div className={`prog-fill ${fillClass}`} style={{ width: `${isAchievement ? 100 : pct}%` }} />
      </div>
      {label && <div style={{ marginTop: 3 }}>{label}</div>}
    </div>
  );
}

function TaskHistory({ taskKey, logMap }) {
  const [period, setPeriod] = useState('month');
  const PERIODS = { week: 7, month: 30, quarter: 90, '6mo': 180, year: 365, all: 9999 };
  const cutoff = new Date(); cutoff.setDate(cutoff.getDate() - (PERIODS[period] || 9999));
  const data = Object.entries(logMap)
    .filter(([d]) => new Date(d) >= cutoff)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, log]) => ({ date, val: taskKey === 'catPrep' ? Math.floor((log.catPrepSeconds || 0) / 60) : (log.tasks?.[taskKey] || 0) }));
  const maxVal = Math.max(...data.map((d) => d.val), 1);
  const avg = data.length ? (data.reduce((a, b) => a + b.val, 0) / data.length).toFixed(1) : 0;
  const pb = Math.max(...data.map((d) => d.val));
  const pbDate = data.find((d) => d.val === pb)?.date;
  return (
    <div>
      <div className="tabs">{Object.keys(PERIODS).map(p => <button key={p} className={`tab${period === p ? ' active' : ''}`} onClick={() => setPeriod(p)}>{p}</button>)}</div>
      <div className="g3 mb16">
        <div className="card stat-card"><div className="stat-val ty">{pb}</div><div className="stat-label">Best</div></div>
        <div className="card stat-card"><div className="stat-val">{avg}</div><div className="stat-label">Average</div></div>
        <div className="card stat-card"><div className="stat-val tc">{data.filter((d) => d.val > 0).length}</div><div className="stat-label">Active Days</div></div>
      </div>
      <div className="bar-chart">
        {data.map((d, i) => <div key={i} className="bar-el" data-tip={`${d.date}: ${d.val}`} style={{ height: `${(d.val / maxVal) * 100}%`, background: d.val === pb ? 'var(--yellow)' : 'var(--cyan)', opacity: d.val === pb ? 1 : 0.38 }} />)}
      </div>
      {pbDate && <div className="fs11 t4 mt8" style={{ fontFamily: 'var(--font-mono)' }}>Personal best on {formatDate(pbDate)}</div>}
    </div>
  );
}

// ── CAT COUNTDOWN BANNER ──────────────────────────────────────────────────────
function CatCountdownBanner({ totalHours }) {
  const [cd, setCd] = useState(getCatCountdown());
  useEffect(() => { const t = setInterval(() => setCd(getCatCountdown()), 1000); return () => clearInterval(t); }, []);
  return (
    <div className="cat-cd mb16">
      <div className="cat-cd-inner">
        <div className="cat-cd-head">
          <div className="cat-cd-label">◈ CAT 2026</div>
          <div className="cat-cd-date">Nov 29, 2026 · 08:30 IST</div>
        </div>
        <div className="cat-cd-grid">
          {[{ val: cd.days, label: 'Days' },{ val: cd.hours, label: 'Hrs' },{ val: cd.minutes, label: 'Min' },{ val: cd.seconds, label: 'Sec' }].map(({ val, label }) => (
            <div key={label} className="cat-cd-unit">
              <div className="cat-cd-val">{String(val).padStart(2,'0')}</div>
              <div className="cat-cd-lbl">{label}</div>
            </div>
          ))}
        </div>
        {totalHours != null && (
          <div className="cat-total-row">
            <span className="fs11 t3" style={{ fontFamily: 'var(--font-hud)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Total Study Invested</span>
            <span style={{ fontFamily: 'var(--font-hud)', fontWeight: 700, color: 'var(--yellow)', fontSize: 15, textShadow: '0 0 14px rgba(245,197,24,0.5)' }}>{totalHours.toFixed(1)} HRS</span>
          </div>
        )}
      </div>
    </div>
  );
}

// ── FULLSCREEN TIMER ──────────────────────────────────────────────────────────
function FullscreenTimer({ seconds, running, paused, sessions, onStart, onPause, onEnd, onReset, onClose }) {
  const catMins = Math.floor(seconds / 60);
  const goal = 420;
  const pct = Math.min((catMins / goal) * 100, 100);
  const isOver = catMins >= goal;
  const activeSession = sessions.find((s) => !s.endedAt);
  const completedSessions = sessions.filter((s) => s.endedAt);
  const tClass = running ? 'run' : paused ? 'paus' : '';
  return (
    <div className="timer-fs">
      <div className={`timer-ambient${tClass ? ' ' + tClass : ''}`} />
      <button className="btn-icon timer-close" onClick={onClose} style={{ width: 36, height: 36 }}>{IC.collapse()}</button>
      <div style={{ position: 'relative', zIndex: 1, textAlign: 'center' }}>
        <div style={{ fontFamily: 'var(--font-hud)', fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.28em', color: 'var(--t4)' }}>◈ CAT Study Session</div>
      </div>
      <div className={`timer-big${tClass ? ' ' + tClass : ''}`}>{fmtSecs(seconds)}</div>
      <div className="timer-goal-wrap">
        <div className="timer-goal-labels">
          <span>{catMins} / {goal} min</span>
          <span style={{ color: isOver ? 'var(--yellow)' : 'var(--t4)' }}>{isOver ? `+${catMins - goal} min beyond target` : `${pct.toFixed(0)}%`}</span>
        </div>
        <div className="timer-goal-track">
          <div className={`timer-goal-fill${isOver ? ' done' : ''}`} style={{ width: `${pct}%` }} />
        </div>
      </div>
      {activeSession && (
        <div style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: 440, padding: '0 28px' }}>
          <div style={{ background: 'rgba(0,0,0,0.42)', border: `1px solid ${running ? 'rgba(0,255,148,0.18)' : 'rgba(255,140,0,0.18)'}`, borderRadius: 14, padding: '11px 16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontFamily: 'var(--font-hud)', fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: running ? 'var(--green)' : 'var(--orange)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className={`s-dot${paused ? ' paus' : ''}`} />
                  {running ? 'Session Active' : 'Session Paused'}
                </div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--t4)', marginTop: 2 }}>
                  Started {new Date(activeSession.startedAt).toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' })}
                  {completedSessions.length > 0 && ` · ${completedSessions.length} prior session(s)`}
                </div>
              </div>
              <div style={{ fontFamily: 'var(--font-hud)', fontSize: 12, fontWeight: 700, color: running ? 'var(--green)' : 'var(--orange)' }}>
                {fmtSecs(seconds - completedSessions.reduce((a, s) => a + (s.durationSeconds || 0), 0))}
              </div>
            </div>
          </div>
        </div>
      )}
      {completedSessions.length > 0 && (
        <div style={{ position: 'relative', zIndex: 1, fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--t4)' }}>
          {completedSessions.length} completed · {fmtSecs(completedSessions.reduce((a, s) => a + (s.durationSeconds || 0), 0))} logged
        </div>
      )}
      <div className="timer-btns">
        {!activeSession ? (
          <button className="timer-btn" style={{ background: 'rgba(0,200,255,0.13)', borderColor: 'rgba(0,200,255,0.32)', color: 'var(--cyan)', minWidth: 164 }} onClick={onStart}>{IC.play()} Begin Session</button>
        ) : running ? (
          <>
            <button className="timer-btn" style={{ background: 'rgba(255,140,0,0.09)', borderColor: 'rgba(255,140,0,0.28)', color: 'var(--orange)' }} onClick={onPause}>{IC.pause()} Pause</button>
            <button className="timer-btn" style={{ background: 'rgba(255,51,102,0.09)', borderColor: 'rgba(255,51,102,0.22)', color: 'var(--red)' }} onClick={onEnd}>{IC.stop()} End Session</button>
          </>
        ) : (
          <>
            <button className="timer-btn" style={{ background: 'rgba(0,255,148,0.13)', borderColor: 'rgba(0,255,148,0.32)', color: 'var(--green)' }} onClick={onStart}>{IC.play()} Resume</button>
            <button className="timer-btn" style={{ background: 'rgba(255,51,102,0.09)', borderColor: 'rgba(255,51,102,0.22)', color: 'var(--red)' }} onClick={onEnd}>{IC.stop()} End Session</button>
          </>
        )}
        <button className="btn btn-s" style={{ minHeight: 42, fontFamily: 'var(--font-hud)', fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', gap: 5 }} onClick={onReset}>{IC.reset()} Reset</button>
      </div>
    </div>
  );
}

// ── LOGIN PAGE ────────────────────────────────────────────────────────────────
function LoginPage({ onLogin }) {
  const [u, setU] = useState('');
  const [p, setP] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  async function submit(e) {
    e.preventDefault(); setLoading(true); setErr('');
    const res = await apiFetch('/api/auth/login', 'POST', { username: u, password: p });
    setLoading(false);
    if (res.token) { localStorage.setItem('habitos_token', res.token); onLogin(res.token); }
    else setErr(res.error || 'Invalid credentials');
  }
  return (
    <div className="login-bg">
      <div className="login-card">
        <div className="login-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </div>
        <div className="login-h">Habitos</div>
        <div className="login-sub">Precision habit tracking. Compound your potential.</div>
        <form onSubmit={submit}>
          <div className="f-group"><label className="f-label">Username</label><input className="input" value={u} onChange={(e) => setU(e.target.value)} autoComplete="username" /></div>
          <div className="f-group"><label className="f-label">Passphrase</label><input className="input" type="password" value={p} onChange={(e) => setP(e.target.value)} autoComplete="current-password" /></div>
          {err && <div style={{ color: 'var(--red)', fontSize: 12, marginBottom: 12, fontFamily: 'var(--font-mono)' }}>{err}</div>}
          <button className="btn-login" type="submit" disabled={loading}>{loading ? 'Authenticating…' : 'Access System'}</button>
        </form>
      </div>
    </div>
  );
}

// ── DASHBOARD PAGE ────────────────────────────────────────────────────────────
function DashboardPage({ logMap, setLogMap, metrics, totalCatHours, settings }) {
  const todayStr = getToday(now);
  const yesterdayStr = getYesterday(now);
  const [viewDate, setViewDate] = useState(todayStr);
  const isToday = viewDate === todayStr;
  const isYesterday = viewDate === yesterdayStr;
  const [tasks, setTasks] = useState({});
  const [catSecs, setCatSecs] = useState(0);
  const [catRunning, setCatRunning] = useState(false);
  const [catPaused, setCatPaused] = useState(false);
  const [timerSessions, setTimerSessions] = useState([]);
  const [isRestDay, setIsRestDay] = useState(false);
  const [journal, setJournal] = useState('');
  const [skillText, setSkillText] = useState('');
  const [scores, setScores] = useState({});
  const [saving, setSaving] = useState(false);
  const [historyModal, setHistoryModal] = useState(null);
  const [bmiModal, setBmiModal] = useState(false);
  const [timerFullscreen, setTimerFullscreen] = useState(false);
  const [toast, setToast] = useState('');
  const [toiletStatus, setToiletStatus] = useState(null);
  const timerRef = useRef(null);
  const syncRef  = useRef(null);
  const latestMetric = metrics[0];
  const bmr = latestMetric?.bmr || 2000;

  useEffect(() => {
    apiFetch('/api/toilet/status').then((d) => { if (!d.error) setToiletStatus(d); });
  }, []);

  useEffect(() => {
    const l = logMap[viewDate] || {};
    setTasks(l.tasks || {});
    setCatSecs(l.catPrepSeconds || 0);
    setIsRestDay(l.isRestDay || false);
    setJournal(l.journal || '');
    setSkillText(l.skillLearned || '');
    setScores(l.scores || {});
    setCatRunning(false); setCatPaused(false);
    const doFetch = async () => {
      const [timerData, syncData] = await Promise.all([
        apiFetch(`/api/daylogs/${viewDate}/timer`),
        apiFetch(`/api/daylogs/${viewDate}/sync`),
      ]);
      if (!timerData.error) { setCatSecs(timerData.elapsedSeconds || 0); setCatRunning(timerData.isRunning || false); setCatPaused(timerData.isPaused || false); setTimerSessions(timerData.sessions || []); }
      if (!syncData.error) { if (syncData.tasks && Object.keys(syncData.tasks).length > 0) setTasks(syncData.tasks); setScores(syncData.scores || {}); setCatSecs(syncData.catPrepSeconds || timerData.elapsedSeconds || 0); }
    };
    doFetch();
  }, [viewDate]);

  useEffect(() => {
    if (catRunning) { timerRef.current = setInterval(() => setCatSecs((s) => s + 1), 1000); }
    else { clearInterval(timerRef.current); }
    return () => clearInterval(timerRef.current);
  }, [catRunning]);

  useEffect(() => {
    if (viewDate !== todayStr) return;
    syncRef.current = setInterval(async () => {
      const data = await apiFetch(`/api/daylogs/${viewDate}/sync`);
      if (!data.error) {
        setScores(data.scores || {});
        if (data.timerState) { const ts = data.timerState; if (ts.isRunning !== catRunning) setCatRunning(ts.isRunning); if (ts.isPaused !== catPaused) setCatPaused(ts.isPaused); setTimerSessions(ts.sessions || []); }
        if (data.tasks && Object.keys(data.tasks).length > 0) setTasks((prev) => { const ps = JSON.stringify(prev); const ns = JSON.stringify(data.tasks); return ps === ns ? prev : data.tasks; });
        setLogMap((m) => ({ ...m, [viewDate]: { ...m[viewDate], scores: data.scores, catPrepSeconds: data.catPrepSeconds, tasks: data.tasks || m[viewDate]?.tasks || {} } }));
      }
    }, 10000);
    return () => clearInterval(syncRef.current);
  }, [viewDate, catRunning, catPaused]);

  const setTask = useCallback((key, val) => setTasks((t) => ({ ...t, [key]: val })), []);
  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2500); };

  async function save(overrideTasks) {
    setSaving(true);
    const t = { ...(overrideTasks ?? tasks), bmr };
    const res = await apiFetch(`/api/daylogs/${viewDate}`, 'POST', { tasks: t, isRestDay, journal, skillLearned: skillText });
    setSaving(false);
    if (res.error) { showToast(`Error: ${res.error}`); return; }
    if (res.scores) { setScores(res.scores); setCatSecs(res.catPrepSeconds || catSecs); setLogMap((m) => ({ ...m, [viewDate]: res })); showToast('Saved'); }
  }

  async function handleTimerStart() {
    const res = await apiFetch(`/api/daylogs/${viewDate}/timer/start`, 'POST');
    if (!res.error) { setCatRunning(true); setCatPaused(false); setCatSecs(res.elapsedSeconds || catSecs); setTimerSessions(res.sessions || []); }
  }
  async function handleTimerPause() {
    setCatRunning(false); clearInterval(timerRef.current);
    const res = await apiFetch(`/api/daylogs/${viewDate}/timer/pause`, 'POST');
    if (!res.error) {
      setCatPaused(true); setCatSecs(res.elapsedSeconds || catSecs); setTimerSessions(res.sessions || []);
      const sync = await apiFetch(`/api/daylogs/${viewDate}/sync`);
      if (!sync.error) { setScores(sync.scores || {}); setLogMap((m) => ({ ...m, [viewDate]: { ...m[viewDate], scores: sync.scores, catPrepSeconds: sync.catPrepSeconds } })); }
    }
  }
  async function handleTimerEnd() {
    setCatRunning(false); setCatPaused(false); clearInterval(timerRef.current);
    const res = await apiFetch(`/api/daylogs/${viewDate}/timer/end`, 'POST');
    if (!res.error) {
      setCatSecs(res.catPrepSeconds || catSecs); setTimerSessions(res.timerState?.sessions || []);
      if (res.scores) { setScores(res.scores); setLogMap((m) => ({ ...m, [viewDate]: { ...m[viewDate], scores: res.scores, catPrepSeconds: res.catPrepSeconds } })); }
      showToast('Session concluded');
    }
  }
  async function handleTimerReset() {
    setCatRunning(false); setCatPaused(false);
    const res = await apiFetch(`/api/daylogs/${viewDate}/timer/reset`, 'POST');
    if (!res.error) { setCatSecs(0); setTimerSessions([]); const sync = await apiFetch(`/api/daylogs/${viewDate}/sync`); if (!sync.error) setScores(sync.scores || {}); }
  }

  const catMins = Math.floor(catSecs / 60);
  const isAchievement = scores.isPlusUltra;
  const total = scores.total || 0;

  function calcSleepDuration(start, end) {
    if (!start || !end) return 0;
    const [sh, sm] = start.split(':').map(Number);
    const [eh, em] = end.split(':').map(Number);
    let startMins = sh * 60 + sm, endMins = eh * 60 + em;
    if (endMins <= startMins) endMins += 24 * 60;
    return endMins - startMins;
  }

  function getSleepBedtimeInfo(sleepStart) {
    if (!sleepStart) return null;
    const hour = parseInt(sleepStart.split(':')[0], 10);
    if (hour >= 20 && hour <= 23) return { pts: '+2 pts', label: 'Healthy bedtime window', color: 'var(--green)', bg: 'rgba(0,255,148,0.09)', border: 'rgba(0,255,148,0.28)' };
    if (hour >= 0  && hour <  6)  return { pts: '−1 pt',  label: 'Slept past midnight',    color: 'var(--red)',   bg: 'rgba(255,51,102,0.09)', border: 'rgba(255,51,102,0.28)' };
    return { pts: '±0 pts', label: 'Irregular schedule', color: 'var(--t3)', bg: 'rgba(255,255,255,0.04)', border: 'rgba(255,255,255,0.1)' };
  }

  function renderControl(task) {
    const val = tasks[task.key] || 0;
    switch (task.type) {
      case 'stopwatch': {
        const completedSessions = timerSessions.filter((s) => s.endedAt);
        const tClass = catRunning ? 'run' : catPaused ? 'paus' : '';
        return (
          <div>
            <div className="sw-wrap">
              <div className="sw-left">
                <div className={`sw-time${tClass ? ' ' + tClass : ''}`}>{fmtSecs(catSecs)}</div>
                <div className={`sw-status${tClass ? ' ' + tClass : ''}`}>
                  {catRunning
                    ? <span style={{ display:'flex', alignItems:'center', gap:5 }}><span className="s-dot" /> Recording</span>
                    : catPaused
                      ? <span style={{ display:'flex', alignItems:'center', gap:5 }}><span className="s-dot paus" /> Paused</span>
                      : completedSessions.length > 0 ? `${completedSessions.length} session(s) · ${catMins} min` : 'Ready to begin'}
                </div>
              </div>
              <div className="sw-btns">
                {catRunning ? (
                  <><button className="btn btn-s" style={{ fontSize: 11, padding: '5px 11px', minHeight: 28 }} onClick={handleTimerPause}>Pause</button><button className="btn btn-danger" style={{ fontSize: 11, padding: '5px 11px', minHeight: 28 }} onClick={handleTimerEnd}>End</button></>
                ) : catPaused ? (
                  <><button className="btn btn-ok" style={{ fontSize: 11, padding: '5px 13px', minHeight: 28 }} onClick={handleTimerStart}>Resume</button><button className="btn btn-danger" style={{ fontSize: 11, padding: '5px 11px', minHeight: 28 }} onClick={handleTimerEnd}>End</button></>
                ) : (
                  <button className="btn btn-p" style={{ fontSize: 11, padding: '5px 13px', minHeight: 28 }} onClick={handleTimerStart}>Begin</button>
                )}
                <button className="btn-icon" onClick={() => setTimerFullscreen(true)} title="Fullscreen">{IC.expand()}</button>
                <button className="btn-icon" onClick={handleTimerReset} title="Reset" style={{ color: 'var(--red)' }}>{IC.reset()}</button>
              </div>
            </div>
            <div style={{ padding: '9px 18px 12px' }}>
              <div className="iprog-labels"><span>{catMins} / 420 min</span>{catPaused && <span style={{ color:'var(--orange)' }}>⏸ paused</span>}</div>
              <div className="prog-track" style={{ height: 3 }}>
                <div className="prog-fill" style={{ width: `${Math.min((catMins/420)*100, 100)}%`, background: catMins >= 420 ? 'var(--yellow)' : catMins > 0 ? 'var(--cyan)' : 'transparent', boxShadow: catMins > 0 ? '0 0 7px var(--cyan)' : 'none' }} />
              </div>
            </div>
          </div>
        );
      }
      case 'toggle':
        return <button className={`toggle${val ? ' on' : ''}`} onClick={() => setTask(task.key, val ? 0 : 1)} />;
      case 'counter':
        return <Counter value={val} min={0} max={task.max || 999} onChange={(v) => setTask(task.key, v)} />;
      case 'manual':
        return (
          <div className="task-ctrl">
            <input className="input-sm" type="number" min="0" value={val || ''} placeholder="0" onChange={(e) => setTask(task.key, parseInt(e.target.value) || 0)} />
            <span className="fs11 t4">min</span>
          </div>
        );
      case 'sleep': {
        const sleepStart = tasks.sleepStart || '';
        const sleepEnd   = tasks.sleepEnd  || '';
        const duration   = calcSleepDuration(sleepStart, sleepEnd);
        const targetMins = settings?.targetSleepMinutes || 480;
        const metTarget  = duration >= targetMins;
        const pct        = targetMins > 0 ? Math.min((duration / targetMins) * 100, 100) : 0;
        const durationPts = parseFloat((Math.min(duration / targetMins, 1) * 5).toFixed(1));
        const bedtimeInfo = getSleepBedtimeInfo(sleepStart);
        return (
          <div className="sleep-wrap">
            <div className="sleep-row">
              <span className="fs11 t4">Slept</span>
              <input type="time" value={sleepStart} onChange={(e) => { const v = e.target.value; setTask('sleepStart', v); setTask('sleepDuration', calcSleepDuration(v, sleepEnd)); }} />
              <span className="fs11 t4">Woke</span>
              <input type="time" value={sleepEnd} onChange={(e) => { const v = e.target.value; setTask('sleepEnd', v); setTask('sleepDuration', calcSleepDuration(sleepStart, v)); }} />
            </div>
            {duration > 0 && (
              <>
                <div className="sleep-score-row">
                  {/* Duration badge */}
                  <span className="sleep-badge" style={{ color: metTarget ? 'var(--green)' : 'var(--orange)', background: metTarget ? 'rgba(0,255,148,0.09)' : 'rgba(255,140,0,0.09)', borderColor: metTarget ? 'rgba(0,255,148,0.28)' : 'rgba(255,140,0,0.28)' }}>
                    {Math.floor(duration/60)}h {duration%60}m — {durationPts}/5 pts
                  </span>
                  {!metTarget && <span className="fs11" style={{ color:'var(--t4)', fontFamily:'var(--font-mono)' }}>target {Math.floor(targetMins/60)}h</span>}
                </div>
                {/* Bedtime discipline badge */}
                {bedtimeInfo && (
                  <div className="sleep-score-row">
                    <span className="sleep-badge" style={{ color: bedtimeInfo.color, background: bedtimeInfo.bg, borderColor: bedtimeInfo.border }}>
                      {bedtimeInfo.pts} bedtime
                    </span>
                    <span className="fs11 t4">{bedtimeInfo.label}</span>
                  </div>
                )}
                {/* Duration progress bar */}
                <div className="prog-track">
                  <div className="prog-fill" style={{ width: `${pct}%`, background: metTarget ? 'var(--green)' : 'var(--orange)', boxShadow: `0 0 6px ${metTarget ? 'rgba(0,255,148,0.45)' : 'rgba(255,140,0,0.45)'}` }} />
                </div>
                {/* Sleep score breakdown in score card */}
              </>
            )}
          </div>
        );
      }
      case 'calories':
        return (
          <div className="task-ctrl">
            <input className="input-sm" type="number" min="0" value={val || ''} placeholder={bmr} onChange={(e) => setTask(task.key, parseInt(e.target.value) || 0)} style={{ width: 76 }} />
            {val > 0 && <span className="fs11" style={{ fontFamily:'var(--font-mono)', color: val > bmr ? 'var(--red)' : 'var(--green)' }}>{val > bmr ? `+${val-bmr}` : `−${bmr-val}`}</span>}
          </div>
        );
      case 'bmi_trigger':
        return <button className="btn btn-s" style={{ fontSize: 11 }} onClick={() => setBmiModal(true)}>{val ? '✓ Logged' : 'Log Weight'}</button>;
      case 'text':
        return (
          <input className="input-sm" style={{ width: 164, textAlign: 'left', paddingLeft: 9, fontFamily: 'var(--font-body)', fontSize: 11 }} placeholder="What did you learn?" value={skillText} onChange={(e) => setSkillText(e.target.value)} />
        );
      default: return null;
    }
  }

  const totalEntMins = (tasks.youtube || 0) + (tasks.infuse || 0) + (tasks.pcGaming || 0) + (tasks.brawlStars || 0);

  function renderSection(sectionKey) {
    const sec = SECTIONS[sectionKey];
    if (!sec) return null;
    const sScore = scores[sectionKey] || 0;
    const isEnt   = sectionKey === 'entertainment';
    const isSocial = sectionKey === 'social';
    return (
      <div className="task-sec" key={sectionKey}>
        <div className="task-sec-head" style={{ color: sec.color }}>
          <div className="task-sec-title">
            <span style={{ fontSize: 14 }}>{sec.emoji}</span>
            <span>{sec.label}</span>
            {sec.badge && <span className={`badge ${sec.badge.cls}`}>{sec.badge.label}</span>}
            {isEnt && totalEntMins > 240 && <span className="badge br">Daily Cap Exceeded</span>}
          </div>
          {sec.maxScore && <div className="task-sec-score">{sScore.toFixed(1)} / {sec.maxScore} pts</div>}
        </div>
        {sec.tasks.map((task) => {
          if (task.type === 'stopwatch') return <div key={task.key}>{renderControl(task)}</div>;
          const entProg = isEnt ? getEntProgress(task, tasks) : null;
          return (
            <div key={task.key} style={{ flexDirection: 'column', alignItems: 'stretch' }}>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:12, padding:'11px 18px' }}>
                <div className="task-left">
                  <div className="task-name">{task.label}</div>
                  <div className="task-meta">
                    {task.weight > 0 ? `${task.weight} pts` : ''}
                    {task.goal > 0 && task.weight > 0 ? ' · ' : ''}
                    {task.goal > 0 ? `Target: ${task.goal} ${task.unit}` : ''}
                    {isEnt ? `Cap: ${task.cap} ${task.unit}` : ''}
                    {isSocial ? 'Plus-Ultra bonus' : ''}
                    {task.penalty ? <span style={{ color:'var(--red)' }}> · Penalty applies</span> : ''}
                  </div>
                </div>
                <div className="task-ctrl">
                  {renderControl(task)}
                  {!isEnt && !isSocial && task.type !== 'text' && task.type !== 'bmi_trigger' && task.type !== 'sleep' && (
                    <button className="btn-ghost" onClick={() => setHistoryModal(task)}>History</button>
                  )}
                </div>
              </div>
              {!isSocial && task.type !== 'text' && (
                <div style={{ padding:'0 18px 11px' }}>
                  {isEnt ? (
                    <div>
                      <div className="task-prog">
                        <div className="prog-track">
                          <div className={`prog-fill${entProg.isOver ? ' pf-over' : ''}`} style={{ width:`${entProg.pct}%`, background: entProg.isOver ? 'var(--red)' : 'rgba(255,51,102,0.38)' }} />
                        </div>
                        {entProg.isOver && <div style={{ marginTop:3, fontFamily:'var(--font-hud)', fontSize:9, color:'var(--red)', fontWeight:700, letterSpacing:'0.1em', textTransform:'uppercase' }}>Cap exceeded</div>}
                      </div>
                      <div className="fs11 t4 mt4" style={{ fontFamily:'var(--font-mono)' }}>{tasks[task.key]||0} / {task.cap} min</div>
                    </div>
                  ) : (
                    <TaskProgressBar task={task} taskValues={tasks} catSecs={catSecs} colorClass={sec.colorClass} />
                  )}
                </div>
              )}
            </div>
          );
        })}
        {isEnt && (
          <div style={{ padding:'11px 18px', borderTop:'1px solid var(--b1)', background: totalEntMins>240 ? 'rgba(255,51,102,0.035)' : 'transparent' }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:6 }}>
              <span style={{ fontFamily:'var(--font-hud)', fontSize:10, fontWeight:600, letterSpacing:'0.1em', textTransform:'uppercase', color: totalEntMins>240 ? 'var(--red)' : 'var(--t4)' }}>Total Entertainment</span>
              <span style={{ fontFamily:'var(--font-mono)', fontSize:12, fontWeight:700, color: totalEntMins>240 ? 'var(--red)' : 'var(--t2)' }}>{totalEntMins} / 240 min</span>
            </div>
            <div className="prog-track">
              <div style={{ height:'100%', borderRadius:99, background: totalEntMins>240 ? 'var(--red)' : 'rgba(255,51,102,0.45)', width:`${Math.min((totalEntMins/240)*100,100)}%`, boxShadow: totalEntMins>240 ? '0 0 9px var(--red)' : 'none', transition:'width 0.5s' }} />
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <LoadingBar loading={saving} />
      <Toast msg={toast} />
      {timerFullscreen && (
        <FullscreenTimer seconds={catSecs} running={catRunning} paused={catPaused} sessions={timerSessions}
          onStart={handleTimerStart} onPause={handleTimerPause} onEnd={handleTimerEnd}
          onReset={handleTimerReset} onClose={() => setTimerFullscreen(false)} />
      )}

      {isToday && <CatCountdownBanner totalHours={totalCatHours} />}

      {toiletStatus?.needsCleaning && (
        <div className="toilet-alert">
          <div>
            <div className="toilet-title">🚽 Sanitation Required</div>
            <div className="toilet-sub">{toiletStatus.lastCleaned ? `Last cleaned: ${toiletStatus.lastCleaned}` : 'No record — overdue for cleaning'}</div>
          </div>
          <button className="btn btn-danger" style={{ fontSize: 11, flexShrink: 0 }} onClick={async () => {
            const res = await apiFetch('/api/toilet/clean', 'POST');
            if (!res.error) { setToiletStatus({ needsCleaning: false, lastCleaned: getToday(now) }); showToast('✓ Sanitation logged — +1% for next 7 days'); }
          }}>Mark Complete</button>
        </div>
      )}

      <div className="jb mb24">
        <div>
          <div className="page-title" style={{ marginBottom: 3 }}>{isToday ? 'Today' : isYesterday ? 'Yesterday' : formatDate(viewDate)}</div>
          <div className="fs12 t2 row g8" style={{ fontFamily:'var(--font-mono)' }}>
            <span>{formatDate(viewDate)}</span>
            {isRestDay && <span className="badge bc">Rest Day</span>}
          </div>
        </div>
        <div style={{ display:'flex', flexDirection:'column', alignItems:'flex-end', gap:10 }}>
          <div className="date-nav">
            <button className={`dnav-btn${isYesterday ? ' active' : ''}`} onClick={() => setViewDate(yesterdayStr)}>Yesterday</button>
            <button className={`dnav-btn${isToday ? ' active' : ''}`} onClick={() => setViewDate(todayStr)}>Today</button>
          </div>
          <div className="row g10" style={{ alignItems:'center' }}>
            <span className="fs11 t4" style={{ fontFamily:'var(--font-hud)', letterSpacing:'0.1em', textTransform:'uppercase', fontSize:9 }}>Rest Day</span>
            <button className={`toggle${isRestDay ? ' on' : ''}`} onClick={() => setIsRestDay((r) => !r)} />
            <button className="btn btn-p" onClick={() => save()} disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
          </div>
        </div>
      </div>

      {isAchievement && (
        <div className="ach-banner">
          <div className="ach-title">◈ Outstanding Performance — {(scores.plusUltra || scores.total || 0).toFixed(0)}%</div>
          <div className="ach-val">All targets surpassed. Plus-Ultra achieved.</div>
        </div>
      )}

      <div className="card mb16 card-cyan">
        <div className="score-card">
          <ScoreRing score={total} isAchievement={isAchievement} />
          <div style={{ flex: 1 }}>
            {[
              { label: 'Knowledge', val: scores.knowledge || 0, max: 54, color: 'var(--cyan)' },
              { label: 'Health',    val: scores.health    || 0, max: 31, color: 'var(--green)' },
              { label: 'Hygiene',   val: scores.hygiene   || 0, max: 15, color: 'var(--teal)' },
            ].map(seg => (
              <div className="cat-bar" key={seg.label}>
                <div className="cat-bar-label">{seg.label}</div>
                <div className="prog-track" style={{ height: 2 }}>
                  <div className="prog-fill" style={{ width:`${(seg.val/seg.max)*100}%`, background:seg.color, boxShadow:`0 0 6px ${seg.color}55` }} />
                </div>
                <div className="cat-bar-val">{seg.val.toFixed(1)}</div>
              </div>
            ))}
            {(scores.entertainmentPenalty||0) > 0 && (
              <div className="fs11 mt4" style={{ color:'var(--red)', fontFamily:'var(--font-mono)' }}>Entertainment penalty −{scores.entertainmentPenalty.toFixed(1)} pts</div>
            )}
            {(scores.toiletBonus||0) > 0 && (
              <div className="fs11 mt4" style={{ color:'var(--teal)', fontFamily:'var(--font-mono)' }}>Sanitation bonus +{scores.toiletBonus.toFixed(1)} pt</div>
            )}
            {/* Sleep score breakdown */}
            {(scores.sleepDurationPts !== undefined && (tasks.sleepDuration||0) > 0) && (
              <div className="fs11 mt4" style={{ color:'var(--t4)', fontFamily:'var(--font-mono)' }}>
                Sleep: {(scores.sleepDurationPts||0).toFixed(1)}/5 duration
                {(scores.sleepBedtimePts||0) > 0 ? ` · +${scores.sleepBedtimePts} bedtime` : (scores.sleepBedtimePts||0) < 0 ? ` · ${scores.sleepBedtimePts} bedtime` : ' · ±0 bedtime'}
              </div>
            )}
          </div>
        </div>
      </div>

      {['knowledge','health','hygiene','entertainment','social'].map(renderSection)}

      <div className="card mb16" style={{ marginTop:12 }}>
        <div className="sec-label">◇ Daily Reflection</div>
        <textarea className="input w100" style={{ minHeight:80 }} placeholder="Capture your wins, losses, and lessons from today." value={journal} onChange={(e) => setJournal(e.target.value)} />
      </div>

      <div className="jb">
        <span className="fs11 t4" style={{ fontFamily:'var(--font-mono)' }}>{isYesterday ? "Editing yesterday's log" : 'Entry locks at noon tomorrow'}</span>
        <button className="btn btn-p" onClick={() => save()} disabled={saving}>{saving ? 'Saving…' : 'Save Day'}</button>
      </div>

      <Modal open={bmiModal} onClose={() => setBmiModal(false)} title="Log Body Weight">
        <BMIModal metrics={metrics} settings={settings} onSave={() => { setTask('bmiLogged', 1); setBmiModal(false); showToast('Weight logged'); }} />
      </Modal>
      <Modal open={!!historyModal} onClose={() => setHistoryModal(null)} title={historyModal?.label || ''}>
        {historyModal && <TaskHistory taskKey={historyModal.key} logMap={logMap} />}
      </Modal>
    </div>
  );
}

function BMIModal({ metrics, settings, onSave }) {
  const height = settings?.height || 172;
  const last = metrics[0];
  const [w, setW] = useState(last?.weight || '');
  const bmi = w ? (w / ((height/100)**2)).toFixed(1) : null;
  const bmr = w ? (10*w + 6.25*height - 5*22 + 5).toFixed(0) : null;
  const bmiCat = !bmi ? null : Number(bmi)<18.5 ? ['Underweight','var(--cyan)'] : Number(bmi)<25 ? ['Normal','var(--green)'] : Number(bmi)<30 ? ['Overweight','var(--orange)'] : ['Obese','var(--red)'];
  async function saveBmi() {
    const res = await apiFetch('/api/metrics', 'POST', { date: getToday(now), weight: parseFloat(w), height });
    if (res.bmi) onSave(res);
  }
  return (
    <div>
      <div className="f-group mb16">
        <label className="f-label">Weight (kg)</label>
        <input className="input" type="number" value={w} onChange={(e) => setW(e.target.value)} />
        <div className="fs11 t4 mt4" style={{ fontFamily:'var(--font-mono)' }}>Height configured at {height} cm · adjust in Settings</div>
      </div>
      {bmi && bmiCat && (
        <div className="card" style={{ padding:'14px 16px', marginBottom:16 }}>
          <div className="jb mb8"><span className="fs12 t2">BMI</span><span style={{ fontFamily:'var(--font-hud)', fontWeight:700, color:bmiCat[1], fontSize:15 }}>{bmi} — {bmiCat[0]}</span></div>
          <div className="bmi-bar-wrap">{['var(--cyan)','var(--green)','var(--orange)','var(--red)'].map((c,i) => <div key={i} className="bmi-bar-seg" style={{ background:c, opacity:0.55 }} />)}</div>
          <div className="jb fs11 t4 mt4" style={{ fontFamily:'var(--font-mono)' }}><span>15</span><span>18.5</span><span>25</span><span>30</span><span>40</span></div>
          <div className="divider" />
          <div className="jb"><span className="fs12 t2">Daily BMR</span><span style={{ fontFamily:'var(--font-mono)', fontSize:13, fontWeight:600 }}>{bmr} kcal</span></div>
        </div>
      )}
      <button className="btn btn-p w100" onClick={saveBmi}>Confirm Weight</button>
    </div>
  );
}

// ── CALENDAR PAGE ─────────────────────────────────────────────────────────────
function CalendarPage({ logMap }) {
  const [selected, setSelected] = useState(null);
  return (
    <div>
      <div className="page-title">Calendar</div>
      <div className="card mb12">
        <div className="sec-label mb12">◈ Activity — Last 12 Months</div>
        <Heatmap logs={logMap} onCellClick={setSelected} />
        <div className="jb mt12 wrap g6">
          {[{color:'rgba(255,51,102,0.42)',label:'1–24%'},{color:'rgba(255,140,0,0.52)',label:'25–49%'},{color:'rgba(0,200,255,0.62)',label:'50–79%'},{color:'rgba(0,255,148,0.72)',label:'80–99%'},{color:'#F5C518',label:'100%+'}].map(l => (
            <div key={l.label} className="row g6">
              <div style={{ width:10, height:10, borderRadius:2, background:l.color }} />
              <span style={{ fontFamily:'var(--font-hud)', fontSize:9, color:'var(--t4)', fontWeight:600, letterSpacing:'0.08em', textTransform:'uppercase' }}>{l.label}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="card mb12"><div className="sec-label mb10">◇ Score Trajectory</div><SparkLine data={Object.entries(logMap).sort(([a],[b])=>a.localeCompare(b)).map(([,l])=>l.scores?.total||0)} /></div>
      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected ? formatDate(selected.date) : ''}>
        {selected && <DayDetailModal log={logMap[selected.date]} />}
      </Modal>
    </div>
  );
}

function DayDetailModal({ log }) {
  if (!log) return <div className="fs12 t2">No data recorded for this day.</div>;
  const s = log.scores || {};
  const bars = [{label:'Knowledge',val:s.knowledge||0,max:54,color:'var(--cyan)'},{label:'Health',val:s.health||0,max:31,color:'var(--green)'},{label:'Hygiene',val:s.hygiene||0,max:15,color:'var(--teal)'}];
  const maxH = Math.max(...bars.map(b=>b.val), 1);
  return (
    <div>
      <div className="jb mb16"><div style={{ fontFamily:'var(--font-hud)', fontSize:34, fontWeight:700, color:scoreColor(s.total||0), textShadow:`0 0 22px ${scoreColor(s.total||0)}55`, letterSpacing:'0.02em' }}>{(s.total||0).toFixed(1)}<span style={{ fontSize:'0.5em', opacity:0.55 }}>%</span></div>{s.isPlusUltra && <span className="badge by">◈ Achieved</span>}</div>
      <div className="bar3d-container mb16">{bars.map(b => (<div key={b.label} style={{ textAlign:'center' }}><div className="bar3d" style={{ height:`${(b.val/maxH)*120}px`, background:b.color, boxShadow:`0 0 14px ${b.color}55` }} /><div className="bar3d-label">{b.label}<br/>{b.val.toFixed(1)} pts</div></div>))}</div>
      {log.journal && <div className="card" style={{ padding:'13px 15px', marginBottom:9 }}><div className="sec-label mb6">Reflection</div><div className="fs12">{log.journal}</div></div>}
      {log.skillLearned && <div className="card" style={{ padding:'13px 15px', borderColor:'rgba(245,197,24,0.18)' }}><span className="ty">◈ </span><span className="fs12">{log.skillLearned}</span></div>}
    </div>
  );
}

// ── STATS PAGE ────────────────────────────────────────────────────────────────
function StatsPage({ logMap }) {
  const [stats, setStats] = useState(null);
  const [period, setPeriod] = useState('all');
  const [loading, setLoading] = useState(true);
  const PERIODS = { week:7, month:30, '3mo':90, '6mo':180, year:365, all:9999 };
  useEffect(() => { setLoading(true); apiFetch('/api/stats').then((d) => { setStats(d); setLoading(false); }); }, []);
  if (loading) return <div><LoadingBar loading /><div className="page-title">Statistics</div></div>;
  if (!stats) return <div className="fs12 t2">Failed to load statistics.</div>;
  const cutoff = new Date(); cutoff.setDate(cutoff.getDate() - (PERIODS[period]||9999));
  const history = (stats.scoreHistory||[]).filter((d) => new Date(d.date) >= cutoff);
  return (
    <div>
      <div className="page-title">Statistics</div>
      <div className="tabs mb16">{Object.keys(PERIODS).map(p => <button key={p} className={`tab${period===p?' active':''}`} onClick={()=>setPeriod(p)}>{p}</button>)}</div>
      <div className="g3 mb12">
        {[
          {val:stats.totalDays,         label:'Days Logged',        color:''},
          {val:`${stats.averageScore}%`,label:'Average Score',      color:'var(--cyan)'},
          {val:`${stats.bestDay?.score}%`,label:'Personal Best',    color:'var(--green)'},
          {val:stats.currentStreak,     label:'Current Streak',     color:'var(--orange)'},
          {val:stats.longestStreak,     label:'Longest Streak',     color:''},
          {val:stats.plusUltraDays,     label:'Achievement Days',   color:'var(--yellow)'},
        ].map(({ val, label, color }) => (
          <div className="card stat-card" key={label}><div className="stat-val" style={{ color:color||'var(--t1)' }}>{val}</div><div className="stat-label">{label}</div></div>
        ))}
      </div>
      <div className="card mb12"><div className="sec-label mb10">Score Trajectory</div><SparkLine data={history.map((d)=>d.score)} /><div className="jb mt6"><span className="fs11 t4 mono">{history[0]?.date}</span><span className="fs11 t4 mono">{history[history.length-1]?.date}</span></div></div>
      <div className="card"><div className="sec-label mb10">Activity Heatmap</div><Heatmap logs={logMap} onCellClick={() => {}} /></div>
    </div>
  );
}

// ── CAT TRACKER ───────────────────────────────────────────────────────────────
function CatTrackerPage() {
  const [scores, setScores] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [loading, setLoading] = useState(true);
  const [catHours, setCatHours] = useState(null);
  const [form, setForm] = useState({ date:getToday(now), examName:'', lrdi:'', lrdiMax:100, quant:'', quantMax:100, varc:'', varcMax:100, notes:'' });
  const COLORS = { lrdi:'var(--cyan)', quant:'var(--green)', varc:'var(--yellow)', total:'var(--orange)' };
  useEffect(() => {
    setLoading(true);
    Promise.all([apiFetch('/api/catscores'), apiFetch('/api/cat/total-hours')]).then(([sc,hrs]) => {
      setScores(Array.isArray(sc)?sc:[]); if (!hrs.error) setCatHours(hrs); setLoading(false);
    });
  }, []);
  async function add() {
    const res = await apiFetch('/api/catscores','POST',{ ...form, lrdi:Number(form.lrdi), lrdiMax:Number(form.lrdiMax), quant:Number(form.quant), quantMax:Number(form.quantMax), varc:Number(form.varc), varcMax:Number(form.varcMax) });
    if (res._id) { setScores((s) => [res,...s]); setShowAdd(false); }
  }
  async function del(id) { await apiFetch(`/api/catscores/${id}`,'DELETE'); setScores((s) => s.filter((x) => x._id!==id)); }
  function sectionStats(key) {
    if (!scores.length) return { best:0, avg:0, latest:0 };
    const vals = scores.map((s) => s[key]||0);
    return { best:Math.max(...vals), avg:(vals.reduce((a,b)=>a+b,0)/vals.length).toFixed(1), latest:vals[0] };
  }
  return (
    <div>
      <LoadingBar loading={loading} />
      <div className="jb mb24"><div className="page-title" style={{ marginBottom:0 }}>CAT Tracker</div><button className="btn btn-p" onClick={()=>setShowAdd(true)}>+ Add Score</button></div>
      {catHours && (
        <div className="card mb12 card-yellow" style={{ borderColor:'rgba(245,197,24,0.18)' }}>
          <div className="jb">
            <div><div className="sec-label mb4">Total Study Investment</div><div style={{ fontFamily:'var(--font-hud)', fontWeight:700, fontSize:30, color:'var(--yellow)', textShadow:'0 0 22px rgba(245,197,24,0.42)', letterSpacing:'0.02em' }}>{catHours.totalHours?.toFixed(1)} <span style={{ fontSize:14, opacity:0.65 }}>HRS</span></div></div>
            <div style={{ textAlign:'right' }}><div className="fs11 t4 mb4 mono">{catHours.daysStudied} days active</div><div className="fs11 t4 mono">{catHours.totalMinutes?.toLocaleString()} min total</div></div>
          </div>
        </div>
      )}
      <div className="g2 mb12">
        {['lrdi','quant','varc','total'].map(k => { const st=sectionStats(k); return (
          <div className="card stat-card" key={k}>
            <div className="sec-label mb6">{k.toUpperCase()}</div>
            <div className="jb">
              <div><div className="stat-val" style={{ color:COLORS[k] }}>{st.latest}</div><div className="stat-label">Latest</div></div>
              <div style={{ textAlign:'right' }}><div className="stat-val ty" style={{ fontSize:20 }}>{st.best}</div><div className="stat-label">Best</div></div>
            </div>
            <div className="mt8"><SparkLine data={scores.map((s)=>s[k]||0).reverse()} color={COLORS[k]} /></div>
          </div>
        ); })}
      </div>
      {!loading && scores.length===0
        ? <div className="card" style={{ textAlign:'center', padding:48 }}><div className="fs12 t2">No mock scores recorded yet.</div></div>
        : scores.map((s) => (
          <div className="card mb8" key={s._id}>
            <div className="jb">
              <div><div style={{ fontWeight:600, fontSize:13 }}>{s.examName}</div><div className="fs11 t4 mt4 mono">{formatDate(s.date)}</div></div>
              <div className="row g8"><div style={{ fontFamily:'var(--font-hud)', fontWeight:700, fontSize:20, color:'var(--orange)' }}>{s.total}/{s.totalMax}</div><button className="btn-icon" style={{ color:'var(--red)' }} onClick={()=>del(s._id)}>×</button></div>
            </div>
            <div style={{ display:'flex', borderTop:'1px solid var(--b1)', marginTop:11, paddingTop:11 }}>
              {[['lrdi','LRDI'],['quant','Quant'],['varc','VARC']].map(([k,label]) => (
                <div key={k} style={{ flex:1, textAlign:'center' }}>
                  <div style={{ fontFamily:'var(--font-hud)', fontWeight:700, fontSize:15, color:COLORS[k] }}>{s[k]}</div>
                  <div style={{ fontFamily:'var(--font-hud)', fontSize:9, color:'var(--t4)', marginTop:2, textTransform:'uppercase', letterSpacing:'0.08em', fontWeight:600 }}>{label} / {s[k+'Max']}</div>
                </div>
              ))}
            </div>
            {s.notes && <div className="fs11 t2 mt8">{s.notes}</div>}
          </div>
        ))}
      <Modal open={showAdd} onClose={()=>setShowAdd(false)} title="Add Mock Score">
        <div className="g2 mb12">
          <div className="f-group"><label className="f-label">Date</label><input className="input" type="date" value={form.date} onChange={(e)=>setForm((f)=>({...f,date:e.target.value}))} /></div>
          <div className="f-group"><label className="f-label">Exam Name</label><input className="input" placeholder="AIMCAT 2025" value={form.examName} onChange={(e)=>setForm((f)=>({...f,examName:e.target.value}))} /></div>
        </div>
        {[['lrdi','LRDI'],['quant','Quant'],['varc','VARC']].map(([k,label]) => (
          <div key={k} className="g2 mb8">
            <div className="f-group"><label className="f-label">{label} Score</label><input className="input" type="number" value={form[k]} onChange={(e)=>setForm((f)=>({...f,[k]:e.target.value}))} /></div>
            <div className="f-group"><label className="f-label">{label} Max</label><input className="input" type="number" value={form[k+'Max']} onChange={(e)=>setForm((f)=>({...f,[k+'Max']:e.target.value}))} /></div>
          </div>
        ))}
        <div className="f-group mb14"><label className="f-label">Notes</label><textarea className="input w100" value={form.notes} onChange={(e)=>setForm((f)=>({...f,notes:e.target.value}))} /></div>
        <button className="btn btn-p w100" onClick={add}>Save Score</button>
      </Modal>
    </div>
  );
}

// ── INSIGHTS PAGE ─────────────────────────────────────────────────────────────
function InsightsPage() {
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => { setLoading(true); apiFetch('/api/insights').then((d) => { setInsights(d); setLoading(false); }); }, []);
  if (loading) return <div><LoadingBar loading /><div className="page-title">Insights</div><div className="card"><div className="skel" style={{ height:72 }} /></div></div>;
  if (insights?.insufficient) return <div><div className="page-title">Insights</div><div className="card"><div className="fs12 t2">Log at least 7 days to unlock correlation insights. You have {insights.count} so far.</div></div></div>;
  return (
    <div>
      <div className="page-title">Insights</div>
      {(insights?.insights||[]).map((ins) => (
        <div className="card mb12" key={ins.id}>
          <div style={{ fontWeight:600, fontSize:14, letterSpacing:'-0.01em', marginBottom:5 }}>{ins.title}</div>
          <div className="fs11 t2 mb12 mono">{ins.description}</div>
          {[{label:ins.aLabel,val:ins.a,color:'var(--cyan)'},{label:ins.bLabel,val:ins.b,color:'rgba(255,255,255,0.07)'}].map((bar) => (
            <div key={bar.label} style={{ marginBottom:8 }}>
              <div className="fs11 t4 mb4 mono">{bar.label}</div>
              <div className="ins-bar-wrap"><div className="ins-bar-fill" style={{ width:`${Math.min((bar.val/600)*100,100)}%`, background:bar.color, color:'var(--t1)' }}>{bar.val}</div></div>
            </div>
          ))}
        </div>
      ))}
      {insights?.catTrend?.length>0 && <div className="card"><div className="sec-label mb10">CAT Score Trajectory</div><SparkLine data={insights.catTrend.map((d)=>d.total)} color="var(--orange)" /><div className="fs11 t4 mt6 mono">{insights.catTrend.length} mocks</div></div>}
    </div>
  );
}

// ── SKILLS PAGE ───────────────────────────────────────────────────────────────
function SkillsPage() {
  const [skills, setSkills] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ date:getToday(now), description:'', category:'General' });
  const [filter, setFilter] = useState('all');
  const CATS = ['General','Tech','Finance','Language','Fitness','Creative','Other'];
  useEffect(() => { setLoading(true); apiFetch('/api/skills').then((d) => { setSkills(Array.isArray(d)?d:[]); setLoading(false); }); }, []);
  async function add() { const res = await apiFetch('/api/skills','POST',form); if (res._id) { setSkills((s) => [res,...s]); setShowAdd(false); } }
  const filtered = skills.filter((s) => filter==='all'||s.category===filter);
  const grouped = {};
  filtered.forEach((s) => { const m=s.date.slice(0,7); if(!grouped[m]) grouped[m]=[]; grouped[m].push(s); });
  return (
    <div>
      <LoadingBar loading={loading} />
      <div className="jb mb24"><div className="page-title" style={{ marginBottom:0 }}>Skills Log</div><button className="btn btn-p" onClick={()=>setShowAdd(true)}>+ Log Skill</button></div>
      <div className="tabs mb16">{['all',...CATS].map(c => <button key={c} className={`tab${filter===c?' active':''}`} onClick={()=>setFilter(c)}>{c}</button>)}</div>
      {Object.keys(grouped).sort((a,b)=>b.localeCompare(a)).map(month => (
        <div key={month} className="mb20">
          <div className="sec-label" style={{ marginBottom:10 }}>{new Date(month+'-01T00:00:00').toLocaleString('en',{month:'long',year:'numeric'})}</div>
          <div className="timeline">
            {grouped[month].map((skill) => (
              <div key={skill._id} className="tl-item">
                <div className="tl-dot" />
                <div className="tl-date">{formatDate(skill.date)}</div>
                <div className="tl-text">{skill.description}</div>
                <div className="tl-cat">{skill.category}</div>
              </div>
            ))}
          </div>
        </div>
      ))}
      {!loading && skills.length===0 && <div className="card" style={{ textAlign:'center', padding:48 }}><div className="fs12 t2">Nothing logged yet. Start capturing what you learn.</div></div>}
      <Modal open={showAdd} onClose={()=>setShowAdd(false)} title="Log a Skill">
        <div className="f-group"><label className="f-label">Date</label><input className="input" type="date" value={form.date} onChange={(e)=>setForm((f)=>({...f,date:e.target.value}))} /></div>
        <div className="f-group"><label className="f-label">What did you learn?</label><textarea className="input w100" value={form.description} onChange={(e)=>setForm((f)=>({...f,description:e.target.value}))} /></div>
        <div className="f-group mb14"><label className="f-label">Category</label><select className="input" value={form.category} onChange={(e)=>setForm((f)=>({...f,category:e.target.value}))}>{CATS.map(c=><option key={c} value={c}>{c}</option>)}</select></div>
        <button className="btn btn-p w100" onClick={add}>Save Skill</button>
      </Modal>
    </div>
  );
}

// ── WEEKLY REVIEW ─────────────────────────────────────────────────────────────
function WeeklyReviewPage() {
  function getMondayOfCurrentWeek() { const d=new Date(); const day=d.getDay(); const diff=d.getDate()-day+(day===0?-6:1); d.setDate(diff); return dateKey(d); }
  const [weekStart, setWeekStart] = useState(getMondayOfCurrentWeek);
  const [review, setReview] = useState(null);
  const [loading, setLoading] = useState(false);
  const DAYS = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  useEffect(() => { setLoading(true); apiFetch(`/api/weekly-review/${weekStart}`).then((r)=>{ setReview(r); setLoading(false); }); }, [weekStart]);
  function shift(delta) { const d=new Date(weekStart+'T00:00:00'); d.setDate(d.getDate()+delta*7); setWeekStart(dateKey(d)); }
  return (
    <div>
      <LoadingBar loading={loading} />
      <div className="jb mb24">
        <div className="page-title" style={{ marginBottom:0 }}>Weekly Review</div>
        <div className="row g8">
          <button className="btn-icon" onClick={()=>shift(-1)}>←</button>
          <span className="fs11 t2 mono">{weekStart}</span>
          <button className="btn-icon" onClick={()=>shift(1)}>→</button>
        </div>
      </div>
      {review && !loading && (
        <div>
          <div className="week-grid mb16">
            {(review.week||[]).map((day, i) => (
              <div key={i} className="week-day" style={{ background:`${scoreColor(day.score)}07`, borderColor:`${scoreColor(day.score)}18` }}>
                <div className="week-day-name">{DAYS[i]}</div>
                <div className="week-day-score" style={{ color:scoreColor(day.score) }}>{day.score.toFixed(0)}</div>
                {day.isPlusUltra && <div style={{ fontSize:9, textAlign:'center', marginTop:3, color:'var(--yellow)' }}>◈</div>}
                {day.entertainmentExceeded && <div style={{ fontSize:9, textAlign:'center', color:'var(--red)', marginTop:2 }}>!</div>}
              </div>
            ))}
          </div>
          <div className="g2 mb12">
            <div className="card stat-card"><div className="stat-val">{review.avgScore?.toFixed(1)}%</div><div className="stat-label">Weekly Average</div></div>
            <div className="card stat-card"><div className="stat-val ty">{review.plusUltraDays}</div><div className="stat-label">Achievement Days</div></div>
            <div className="card stat-card"><div className="stat-val tg">{review.best?.score?.toFixed(0)}%</div><div className="stat-label">Peak · {review.best?.date}</div></div>
            <div className="card stat-card"><div className="stat-val tr">{review.worst?.score?.toFixed(0)}%</div><div className="stat-label">Lowest · {review.worst?.date}</div></div>
          </div>
          {review.entertainmentDays?.length>0 && <div className="card" style={{ borderColor:'rgba(255,51,102,0.18)' }}><div className="fs12 fw6 tr mb6">Entertainment cap exceeded</div><div className="fs12 t2">{review.entertainmentDays.map((d)=>d.date).join(', ')}</div></div>}
        </div>
      )}
    </div>
  );
}

// ── COUNTDOWNS PAGE ───────────────────────────────────────────────────────────
function CountdownsPage() {
  const [countdowns, setCountdowns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [editingCd, setEditingCd] = useState(null);
  const [tick, setTick] = useState(0);
  const emptyForm = { title:'', targetDate:getToday(now), targetTime:'00:00', description:'', emoji:'⏳', color:'#00C8FF', showOnOpen:false };
  const [form, setForm] = useState(emptyForm);
  const EMOJIS = ['⏳','🎯','🎓','💪','🔥','⚡','🚀','🏆','📅','🎉','💡','🌟','📚','💻','🧠','🎖'];
  const COLOR_OPTS = ['#00C8FF','#00FF94','#F5C518','#FF8C00','#FF3366','#B44FFF','#00E5CC','#FF6B6B'];

  useEffect(() => {
    apiFetch('/api/countdowns').then((d) => {
      if (Array.isArray(d)) {
        // Sort: system pinned first, then by targetDate ascending, past ones last
        const sorted = [...d].sort((a, b) => {
          if (a.isSystem && !b.isSystem) return -1;
          if (!a.isSystem && b.isSystem) return 1;
          const aLeft = getCountdownLeft(a.targetDate, a.targetTime);
          const bLeft = getCountdownLeft(b.targetDate, b.targetTime);
          if (aLeft.past && !bLeft.past) return 1;
          if (!aLeft.past && bLeft.past) return -1;
          return `${a.targetDate}T${a.targetTime}`.localeCompare(`${b.targetDate}T${b.targetTime}`);
        });
        setCountdowns(sorted);
      }
      setLoading(false);
    });
  }, []);

  useEffect(() => { const t = setInterval(() => setTick((n) => n + 1), 1000); return () => clearInterval(t); }, []);

  function sortCds(arr) {
    return [...arr].sort((a, b) => {
      if (a.isSystem && !b.isSystem) return -1;
      if (!a.isSystem && b.isSystem) return 1;
      const aLeft = getCountdownLeft(a.targetDate, a.targetTime);
      const bLeft = getCountdownLeft(b.targetDate, b.targetTime);
      if (aLeft.past && !bLeft.past) return 1;
      if (!aLeft.past && bLeft.past) return -1;
      return `${a.targetDate}T${a.targetTime}`.localeCompare(`${b.targetDate}T${b.targetTime}`);
    });
  }

  async function addCd() {
    const res = await apiFetch('/api/countdowns', 'POST', form);
    if (res._id) { setCountdowns((c) => sortCds([...c, res])); setShowAdd(false); setForm(emptyForm); }
  }
  async function updateCd() {
    if (!editingCd) return;
    const res = await apiFetch(`/api/countdowns/${editingCd._id}`, 'PUT', form);
    if (res._id) { setCountdowns((c) => sortCds(c.map((x) => x._id === res._id ? res : x))); setEditingCd(null); }
  }
  async function deleteCd(id) {
    await apiFetch(`/api/countdowns/${id}`, 'DELETE');
    setCountdowns((c) => c.filter((x) => x._id !== id));
  }
  function openEdit(cd) {
    setForm({ title:cd.title, targetDate:cd.targetDate, targetTime:cd.targetTime||'00:00', description:cd.description||'', emoji:cd.emoji||'⏳', color:cd.color||'#00C8FF', showOnOpen:cd.showOnOpen||false });
    setEditingCd(cd);
  }

  const systemCds = countdowns.filter((c) => c.isSystem);
  const userCds   = countdowns.filter((c) => !c.isSystem);

  const CdForm = ({ onSubmit, submitLabel }) => (
    <>
      <div className="f-group"><label className="f-label">Title</label><input className="input" placeholder="e.g. Final Exam Day" value={form.title} onChange={(e)=>setForm((f)=>({...f,title:e.target.value}))} /></div>
      <div className="g2 mb12">
        <div className="f-group"><label className="f-label">Target Date</label><input className="input" type="date" value={form.targetDate} onChange={(e)=>setForm((f)=>({...f,targetDate:e.target.value}))} /></div>
        <div className="f-group"><label className="f-label">Time</label><input type="time" className="input" value={form.targetTime} onChange={(e)=>setForm((f)=>({...f,targetTime:e.target.value}))} /></div>
      </div>
      <div className="f-group"><label className="f-label">Description</label><input className="input" placeholder="Optional note" value={form.description} onChange={(e)=>setForm((f)=>({...f,description:e.target.value}))} /></div>
      <div className="f-group">
        <label className="f-label">Icon</label>
        <div style={{ display:'flex', flexWrap:'wrap', gap:6, marginTop:6 }}>
          {EMOJIS.map(e => <button key={e} onClick={() => setForm((f)=>({...f,emoji:e}))} style={{ fontSize:18, background:form.emoji===e?'rgba(0,200,255,0.1)':'none', border:`1px solid ${form.emoji===e?'var(--b3)':'transparent'}`, borderRadius:6, padding:'3px 7px', cursor:'pointer', transition:'all 0.1s' }}>{e}</button>)}
        </div>
      </div>
      <div className="f-group">
        <label className="f-label">Accent Color</label>
        <div style={{ display:'flex', gap:8, marginTop:6, flexWrap:'wrap' }}>
          {COLOR_OPTS.map(c => (
            <button key={c} onClick={() => setForm((f)=>({...f,color:c}))}
              className={`color-swatch${form.color===c?' sel':''}`}
              style={{ background:c, boxShadow: form.color===c ? `0 0 10px ${c}` : 'none' }}
            />
          ))}
        </div>
      </div>
      <div className="f-group mb16" style={{ display:'flex', alignItems:'center', gap:10 }}>
        <button className={`toggle${form.showOnOpen?' on':''}`} onClick={() => setForm((f)=>({...f,showOnOpen:!f.showOnOpen}))} />
        <label className="f-label" style={{ margin:0 }}>Alert when countdown completes</label>
      </div>
      <button className="btn btn-p w100" onClick={onSubmit} disabled={!form.title||!form.targetDate}>{submitLabel}</button>
    </>
  );

  function CdCard({ cd }) {
    const left = getCountdownLeft(cd.targetDate, cd.targetTime);
    const color = cd.color || 'var(--cyan)';
    return (
      <div className="cd-card" style={{ borderColor: left.past ? 'var(--b2)' : `${color}30` }}>
        <div style={{ position:'absolute', inset:0, background:`${color}04`, borderRadius:'inherit', pointerEvents:'none' }} />
        <div style={{ position:'relative', zIndex:1 }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:12 }}>
            <div style={{ flex:1 }}>
              <div style={{ fontSize:13, fontWeight:600, display:'flex', alignItems:'center', gap:8, marginBottom:3 }}>
                <span style={{ fontSize:18 }}>{cd.emoji}</span>
                <span>{cd.title}</span>
                {cd.isSystem && <span className="badge bc" style={{ fontSize:8 }}>Pinned</span>}
                {left.past && <span className="badge bg">Completed</span>}
              </div>
              {cd.description && <div className="fs11 t4 mb4">{cd.description}</div>}
              <div className="fs11 t4 mono">{cd.targetDate} · {cd.targetTime}</div>
            </div>
            {!cd.isSystem && (
              <div style={{ display:'flex', gap:4, marginLeft:12 }}>
                <button className="btn-icon" onClick={() => openEdit(cd)} title="Edit">{IC.edit()}</button>
                <button className="btn-icon" style={{ color:'var(--red)' }} onClick={() => deleteCd(cd._id)} title="Delete">{IC.trash()}</button>
              </div>
            )}
          </div>
          {left.past
            ? <div style={{ fontFamily:'var(--font-hud)', fontSize:11, fontWeight:700, color:color, letterSpacing:'0.1em', textTransform:'uppercase', textShadow:`0 0 10px ${color}80` }}>✓ Reached</div>
            : <div className="cd-mini-grid">
                {[{val:left.days,label:'Days'},{val:left.hours,label:'Hrs'},{val:left.minutes,label:'Min'},{val:left.seconds,label:'Sec'}].map(({val,label}) => (
                  <div key={label} className="cd-mini-unit">
                    <div className="cd-mini-val" style={{ color, textShadow:`0 0 12px ${color}60` }}>{String(val).padStart(2,'0')}</div>
                    <div className="cd-mini-label">{label}</div>
                  </div>
                ))}
              </div>
          }
        </div>
      </div>
    );
  }

  return (
    <div>
      <LoadingBar loading={loading} />
      <div className="jb mb24">
        <div className="page-title" style={{ marginBottom:0 }}>Countdowns</div>
        <button className="btn btn-p" onClick={() => { setForm(emptyForm); setShowAdd(true); }}>+ New Countdown</button>
      </div>

      {systemCds.length > 0 && (
        <div className="mb20">
          <div className="sec-label mb10">◈ Pinned</div>
          {systemCds.map((cd) => <CdCard key={cd._id} cd={cd} />)}
        </div>
      )}

      {userCds.length > 0 ? (
        <div>
          <div className="sec-label mb10">◇ Your Countdowns</div>
          {userCds.map((cd) => <CdCard key={cd._id} cd={cd} />)}
        </div>
      ) : !loading && (
        <div className="card" style={{ textAlign:'center', padding:40 }}>
          <div className="fs12 t2">No countdowns configured yet.</div>
        </div>
      )}

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="New Countdown">
        <CdForm onSubmit={addCd} submitLabel="Create Countdown" />
      </Modal>
      <Modal open={!!editingCd} onClose={() => setEditingCd(null)} title="Edit Countdown">
        {editingCd && <CdForm onSubmit={updateCd} submitLabel="Save Changes" />}
      </Modal>
    </div>
  );
}

// ── DREAMS PAGE ───────────────────────────────────────────────────────────────
function DreamsPage() {
  const [dreams, setDreams] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ title:'', description:'' });
  const [loading, setLoading] = useState(true);
  useEffect(() => { apiFetch('/api/dreams').then((d) => { setDreams(Array.isArray(d)?d:[]); setLoading(false); }); }, []);
  async function add() { const res = await apiFetch('/api/dreams','POST',form); if (res._id) { setDreams((d) => [res,...d]); setShowAdd(false); setForm({title:'',description:''}); } }
  async function toggle(dream) { const res = await apiFetch(`/api/dreams/${dream._id}`,'PUT',{ completed:!dream.completed, completedAt:!dream.completed?getToday(now):null }); if (res._id) setDreams((d) => d.map((x) => x._id===res._id?res:x)); }
  async function remove(id) { await apiFetch(`/api/dreams/${id}`,'DELETE'); setDreams((d) => d.filter((x) => x._id!==id)); }
  const active    = dreams.filter((d) => !d.completed);
  const completed = dreams.filter((d) =>  d.completed);
  return (
    <div>
      <LoadingBar loading={loading} />
      <div className="jb mb8">
        <div>
          <div className="page-title" style={{ color:'var(--yellow)', textShadow:'0 0 30px rgba(245,197,24,0.4)', marginBottom:2 }}>Dreams</div>
          <div className="fs11 t4" style={{ fontFamily:'var(--font-hud)', letterSpacing:'0.15em', textTransform:'uppercase' }}>Bucket List & Life Goals</div>
        </div>
        <button className="btn btn-p" onClick={()=>setShowAdd(true)}>+ Add Dream</button>
      </div>
      <div style={{ height:1, background:'linear-gradient(90deg, transparent, var(--yellow), transparent)', opacity:0.3, marginBottom:20 }} />

      {active.length===0 && !loading && <div className="card mb10" style={{ textAlign:'center', padding:32, borderColor:'rgba(245,197,24,0.15)' }}><div style={{ fontSize:32, marginBottom:8 }}>✨</div><div className="fs12 t2">Add your first dream or life goal.</div></div>}

      {active.map((dream) => (
        <div key={dream._id} className="dream-card">
          <div style={{ position:'absolute', inset:0, background:'radial-gradient(ellipse at 0% 0%, rgba(245,197,24,0.04) 0%, transparent 60%)', pointerEvents:'none' }} />
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:12, position:'relative' }}>
            <div style={{ display:'flex', gap:12, alignItems:'flex-start', flex:1 }}>
              <span className="dream-star">⭐</span>
              <div style={{ flex:1 }}>
                <div style={{ fontWeight:600, fontSize:14, color:'var(--t1)', marginBottom:dream.description?4:0 }}>{dream.title}</div>
                {dream.description && <div className="fs12 t2" style={{ lineHeight:1.5 }}>{dream.description}</div>}
              </div>
            </div>
            <div style={{ display:'flex', gap:4, flexShrink:0 }}>
              <button className="btn-icon" style={{ color:'var(--green)', width:30, height:30 }} onClick={()=>toggle(dream)} title="Mark complete">{IC.check()}</button>
              <button className="btn-icon" style={{ color:'var(--red)' }} onClick={()=>remove(dream._id)} title="Delete">{IC.trash()}</button>
            </div>
          </div>
        </div>
      ))}

      {completed.length > 0 && (
        <div className="mt24">
          <div className="sec-label mb12" style={{ color:'var(--t4)' }}>✓ Fulfilled Dreams ({completed.length})</div>
          {completed.map((dream) => (
            <div key={dream._id} className="dream-card done">
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', gap:12 }}>
                <div style={{ display:'flex', gap:10, alignItems:'center', flex:1 }}>
                  <span style={{ fontSize:16 }}>✅</span>
                  <div>
                    <div style={{ fontWeight:500, fontSize:13, color:'var(--t3)', textDecoration:'line-through' }}>{dream.title}</div>
                    {dream.completedAt && <div className="fs11 t4 mt4 mono">Fulfilled {formatDate(dream.completedAt)}</div>}
                  </div>
                </div>
                <button className="btn-icon" style={{ fontSize:11 }} onClick={()=>toggle(dream)} title="Restore">↩</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={showAdd} onClose={()=>setShowAdd(false)} title="Add Dream">
        <div className="f-group"><label className="f-label">Dream / Goal</label><input className="input" placeholder="e.g. Get into IIM Ahmedabad" value={form.title} onChange={(e)=>setForm((f)=>({...f,title:e.target.value}))} /></div>
        <div className="f-group mb14"><label className="f-label">Description (optional)</label><textarea className="input w100" value={form.description} onChange={(e)=>setForm((f)=>({...f,description:e.target.value}))} /></div>
        <button className="btn btn-p w100" onClick={add} disabled={!form.title}>Add Dream</button>
      </Modal>
    </div>
  );
}

// ── MOTIVATION PAGE ───────────────────────────────────────────────────────────
function MotivationPage() {
  const [items, setItems] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ type:'quote', content:'', starred:false });
  const [loading, setLoading] = useState(true);
  useEffect(() => { apiFetch('/api/motivations').then((d) => { setItems(Array.isArray(d)?d:[]); setLoading(false); }); }, []);
  async function add() { const res = await apiFetch('/api/motivations','POST',form); if (res._id) { setItems((d) => [res,...d].sort((a,b)=>b.starred-a.starred)); setShowAdd(false); setForm({type:'quote',content:'',starred:false}); } }
  async function toggleStar(item) { const res = await apiFetch(`/api/motivations/${item._id}`,'PUT',{ starred:!item.starred }); if (res._id) setItems((d) => d.map((x) => x._id===res._id?res:x).sort((a,b)=>b.starred-a.starred)); }
  async function remove(id) { await apiFetch(`/api/motivations/${id}`,'DELETE'); setItems((d) => d.filter((x) => x._id!==id)); }
  return (
    <div>
      <LoadingBar loading={loading} />
      <div className="jb mb24"><div className="page-title" style={{ marginBottom:0 }}>Motivation</div><button className="btn btn-p" onClick={()=>setShowAdd(true)}>+ Add</button></div>
      {items.length===0 && !loading && <div className="card" style={{ textAlign:'center', padding:40 }}><div style={{ fontSize:32, marginBottom:8 }}>💡</div><div className="fs12 t2">Add quotes and motivations to fuel your focus.</div></div>}
      {items.map((item) => (
        <div key={item._id} className={`motiv-card${item.starred?' starred':''}`}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:10 }}>
            <div style={{ flex:1 }}>
              <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:8 }}>
                <span className={`badge ${item.type==='quote'?'bc':'bo'}`}>{item.type}</span>
                {item.starred && <span style={{ fontFamily:'var(--font-hud)', fontSize:9, color:'var(--yellow)', fontWeight:700, letterSpacing:'0.1em', textTransform:'uppercase' }}>★ Featured</span>}
              </div>
              <div className="fs12" style={{ lineHeight:1.7, whiteSpace:'pre-wrap', color:'var(--t1)', fontStyle:item.type==='quote'?'italic':'normal' }}>
                {item.type==='quote' ? `"${item.content}"` : item.content}
              </div>
            </div>
            <div style={{ display:'flex', flexDirection:'column', gap:4, flexShrink:0 }}>
              <button className="btn-icon" onClick={()=>toggleStar(item)} style={{ color:item.starred?'var(--yellow)':'var(--t4)', fontSize:16, width:30, height:30 }}>{item.starred?'★':'☆'}</button>
              <button className="btn-icon" style={{ color:'var(--red)' }} onClick={()=>remove(item._id)}>{IC.trash()}</button>
            </div>
          </div>
        </div>
      ))}
      <Modal open={showAdd} onClose={()=>setShowAdd(false)} title="Add Motivation">
        <div className="f-group"><label className="f-label">Type</label><select className="input" value={form.type} onChange={(e)=>setForm((f)=>({...f,type:e.target.value}))}><option value="quote">Quote</option><option value="motivation">Motivation</option></select></div>
        <div className="f-group mb14"><label className="f-label">Content</label><textarea className="input w100" style={{ minHeight:120 }} placeholder={form.type==='quote'?'"The journey of a thousand miles begins with a single step"':'Write your motivation here...'} value={form.content} onChange={(e)=>setForm((f)=>({...f,content:e.target.value}))} /></div>
        <div className="f-group mb16" style={{ display:'flex', alignItems:'center', gap:10 }}>
          <button className={`toggle${form.starred?' on':''}`} onClick={()=>setForm((f)=>({...f,starred:!f.starred}))} />
          <span className="f-label" style={{ margin:0 }}>Feature at top</span>
        </div>
        <button className="btn btn-p w100" onClick={add} disabled={!form.content}>Save</button>
      </Modal>
    </div>
  );
}

// ── INVENTORY PAGE ────────────────────────────────────────────────────────────
function InventoryPage() {
  const [owned, setOwned] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [tab, setTab] = useState('owned');
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name:'', boughtAt:getToday(now), notes:'', status:'owned', priority:'medium' });
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    Promise.all([apiFetch('/api/owned'), apiFetch('/api/wishlist')]).then(([o,w]) => {
      setOwned(Array.isArray(o)?o:[]); setWishlist(Array.isArray(w)?w:[]); setLoading(false);
    });
  }, []);
  async function addOwned() { const res = await apiFetch('/api/owned','POST',{ name:form.name, boughtAt:form.boughtAt, notes:form.notes, status:form.status }); if (res._id) { setOwned((o) => [res,...o]); setShowAdd(false); } }
  async function addWishlist() { const res = await apiFetch('/api/wishlist','POST',{ name:form.name, notes:form.notes, priority:form.priority }); if (res._id) { setWishlist((w) => [res,...w]); setShowAdd(false); } }
  async function removeOwned(id) { await apiFetch(`/api/owned/${id}`,'DELETE'); setOwned((o) => o.filter((x)=>x._id!==id)); }
  async function removeWish(id) { await apiFetch(`/api/wishlist/${id}`,'DELETE'); setWishlist((w) => w.filter((x)=>x._id!==id)); }
  async function buyItem(item) {
    await apiFetch(`/api/wishlist/${item._id}`,'DELETE');
    const res = await apiFetch('/api/owned','POST',{ name:item.name, boughtAt:getToday(now), notes:item.notes, status:'owned' });
    setWishlist((w) => w.filter((x)=>x._id!==item._id));
    if (res._id) setOwned((o) => [res,...o]);
    setTab('owned');
  }
  const PRIORITY_COLORS = { high:'var(--red)', medium:'var(--orange)', low:'var(--t3)' };
  return (
    <div>
      <LoadingBar loading={loading} />
      <div className="jb mb24"><div className="page-title" style={{ marginBottom:0 }}>Inventory</div><button className="btn btn-p" onClick={()=>setShowAdd(true)}>+ Add Item</button></div>
      <div className="tabs mb16">
        <button className={`tab${tab==='owned'?' active':''}`} onClick={()=>setTab('owned')}>Owned ({owned.length})</button>
        <button className={`tab${tab==='wishlist'?' active':''}`} onClick={()=>setTab('wishlist')}>Wishlist ({wishlist.length})</button>
      </div>

      {tab==='owned' && (
        <>
          {owned.length===0 && !loading && <div className="card" style={{ textAlign:'center', padding:40 }}><div style={{ fontSize:32, marginBottom:8 }}>📦</div><div className="fs12 t2">No items logged yet.</div></div>}
          {owned.map((item) => (
            <div key={item._id} className="inv-card">
              <div className="jb">
                <div style={{ flex:1 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:3 }}>
                    <span style={{ fontWeight:600, fontSize:13 }}>{item.name}</span>
                    <span className={`badge ${item.status==='upgraded'?'by':'bc'}`}>{item.status}</span>
                  </div>
                  <div className="fs11 t4 mono">Acquired {formatDate(item.boughtAt)} · <span style={{ color:'var(--cyan)' }}>{daysSince(item.boughtAt)} days ago</span></div>
                  {item.notes && <div className="fs11 t2 mt4">{item.notes}</div>}
                </div>
                <button className="btn-icon" style={{ color:'var(--red)' }} onClick={()=>removeOwned(item._id)}>{IC.trash()}</button>
              </div>
            </div>
          ))}
        </>
      )}

      {tab==='wishlist' && (
        <>
          {wishlist.length===0 && !loading && <div className="card" style={{ textAlign:'center', padding:40 }}><div style={{ fontSize:32, marginBottom:8 }}>🛒</div><div className="fs12 t2">Your wishlist is empty.</div></div>}
          {wishlist.map((item) => (
            <div key={item._id} className="inv-card" style={{ borderColor:`${PRIORITY_COLORS[item.priority]}30` }}>
              <div className="jb">
                <div style={{ flex:1 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:3 }}>
                    <span style={{ fontWeight:600, fontSize:13 }}>{item.name}</span>
                    <span style={{ fontFamily:'var(--font-hud)', fontSize:9, fontWeight:700, color:PRIORITY_COLORS[item.priority], letterSpacing:'0.1em', textTransform:'uppercase' }}>{item.priority}</span>
                  </div>
                  {item.notes && <div className="fs11 t2">{item.notes}</div>}
                </div>
                <div style={{ display:'flex', gap:4 }}>
                  <button className="btn btn-ok" style={{ fontSize:11, padding:'5px 10px', minHeight:28 }} onClick={()=>buyItem(item)}>Acquired</button>
                  <button className="btn-icon" style={{ color:'var(--red)' }} onClick={()=>removeWish(item._id)}>{IC.trash()}</button>
                </div>
              </div>
            </div>
          ))}
        </>
      )}

      <Modal open={showAdd} onClose={()=>setShowAdd(false)} title={tab==='owned'?'Add Owned Item':'Add to Wishlist'}>
        <div className="f-group"><label className="f-label">Item Name</label><input className="input" placeholder="e.g. MacBook Pro" value={form.name} onChange={(e)=>setForm((f)=>({...f,name:e.target.value}))} /></div>
        {tab==='owned' ? (
          <>
            <div className="f-group"><label className="f-label">Date Acquired</label><input className="input" type="date" value={form.boughtAt} onChange={(e)=>setForm((f)=>({...f,boughtAt:e.target.value}))} /></div>
            <div className="f-group"><label className="f-label">Status</label><select className="input" value={form.status} onChange={(e)=>setForm((f)=>({...f,status:e.target.value}))}><option value="owned">Owned</option><option value="upgraded">Upgraded</option></select></div>
          </>
        ) : (
          <div className="f-group"><label className="f-label">Priority</label><select className="input" value={form.priority} onChange={(e)=>setForm((f)=>({...f,priority:e.target.value}))}><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select></div>
        )}
        <div className="f-group mb14"><label className="f-label">Notes</label><input className="input" placeholder="Optional note" value={form.notes} onChange={(e)=>setForm((f)=>({...f,notes:e.target.value}))} /></div>
        <button className="btn btn-p w100" onClick={tab==='owned'?addOwned:addWishlist} disabled={!form.name}>Add Item</button>
      </Modal>
    </div>
  );
}

// ── SETTINGS PAGE ─────────────────────────────────────────────────────────────
function SettingsPage({ metrics, settings, onSettingsUpdate }) {
  const [localSettings, setLocalSettings] = useState({ targetSleepMinutes:480, height:172, toiletFrequencyDays:7, ...settings });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const latestMetric = metrics[0];
  useEffect(() => { setLocalSettings((s) => ({ ...s, ...settings })); }, [settings]);
  async function saveSettings() {
    setSaving(true);
    await apiFetch('/api/settings', 'POST', localSettings);
    setSaving(false); setSaved(true);
    onSettingsUpdate?.(localSettings);
    setTimeout(() => setSaved(false), 2000);
  }
  const sleepHours = Math.round((localSettings.targetSleepMinutes || 480) / 60);
  return (
    <div>
      <div className="page-title">Settings</div>

      <div className="card mb12">
        <div className="sec-label mb14">Preferences</div>
        <div className="f-group">
          <label className="f-label">Target Sleep Duration</label>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <input className="input-sm" type="number" min="4" max="12" value={sleepHours} onChange={(e) => setLocalSettings((s) => ({ ...s, targetSleepMinutes: parseInt(e.target.value)*60 }))} />
            <span className="fs12 t2">{sleepHours} hours = {sleepHours*60} min / night</span>
          </div>
          <div className="fs11 t4 mt4">Sleep scoring: 5 pts for duration, 2 pts for bedtime discipline (sleeping before midnight)</div>
        </div>
        <div className="f-group">
          <label className="f-label">Height</label>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <input className="input-sm" type="number" min="140" max="220" value={localSettings.height||172} onChange={(e) => setLocalSettings((s) => ({ ...s, height: parseInt(e.target.value) }))} />
            <span className="fs12 t2">cm · used for BMI & BMR calculations</span>
          </div>
        </div>
        <div className="f-group mb16">
          <label className="f-label">Toilet Clean Frequency</label>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <input className="input-sm" type="number" min="1" max="30" value={localSettings.toiletFrequencyDays||7} onChange={(e) => setLocalSettings((s) => ({ ...s, toiletFrequencyDays: parseInt(e.target.value) }))} />
            <span className="fs12 t2">days · alert after this interval</span>
          </div>
        </div>
        <button className="btn btn-p" onClick={saveSettings} disabled={saving}>{saving ? 'Saving…' : saved ? '✓ Saved' : 'Save Preferences'}</button>
      </div>

      <div className="card mb12">
        <div className="sec-label mb12">Account</div>
        <div className="jb mb12"><span className="fs12 t2">Username</span><span style={{ fontFamily:'var(--font-mono)', fontSize:12, color:'var(--cyan)' }}>admin69</span></div>
        <div className="jb"><span className="fs12 t2">Session</span><button className="btn btn-danger" onClick={() => { localStorage.removeItem('habitos_token'); window.location.reload(); }}>Sign Out</button></div>
      </div>

      <div className="card mb12">
        <div className="sec-label mb12">Body Metrics</div>
        {latestMetric ? (
          <div>
            {[['Last logged', formatDate(latestMetric.date)],['Weight', `${latestMetric.weight} kg`],['Height', `${latestMetric.height} cm`],['BMI', String(latestMetric.bmi)],['BMR', `${latestMetric.bmr} kcal / day`]].map(([label, val]) => (
              <div className="jb mb8" key={label}><span className="fs12 t2">{label}</span><span style={{ fontFamily:'var(--font-mono)', fontSize:12 }}>{val}</span></div>
            ))}
            <div className="divider" />
            <div className="sec-label mb8">BMI Trend</div>
            <SparkLine data={metrics.map((m)=>m.bmi).reverse()} color="var(--green)" />
          </div>
        ) : <div className="fs12 t2">No body metrics recorded yet.</div>}
      </div>

      <div className="card"><div className="sec-label mb6">System</div><div className="fs12 t2 mono">Habitos v2.3 · All systems nominal</div></div>
    </div>
  );
}

// ── NAV CONFIG ────────────────────────────────────────────────────────────────
const NAV_ITEMS = [
  { id:'dashboard',  label:'Today',          icon:'today',     section:'main' },
  { id:'calendar',   label:'Calendar',       icon:'calendar',  section:'main' },
  { id:'weekly',     label:'Weekly Review',  icon:'review',    section:'main' },
  { id:'countdowns', label:'Countdowns',     icon:'countdown', section:'main' },
  { id:'cat',        label:'CAT Tracker',    icon:'cat',       section:'study' },
  { id:'stats',      label:'Statistics',     icon:'chart',     section:'study' },
  { id:'insights',   label:'Insights',       icon:'insights',  section:'study' },
  { id:'skills',     label:'Skills Log',     icon:'skills',    section:'study' },
  { id:'dreams',     label:'Dreams',         icon:'star',      section:'life' },
  { id:'motivation', label:'Motivation',     icon:'heart',     section:'life' },
  { id:'inventory',  label:'Inventory',      icon:'box',       section:'life' },
  { id:'settings',   label:'Settings',       icon:'settings',  section:'account' },
];
const BOTTOM_NAV = [
  { id:'dashboard',  label:'Today',    icon:'today' },
  { id:'calendar',   label:'Calendar', icon:'calendar' },
  { id:'cat',        label:'CAT',      icon:'cat' },
  { id:'dreams',     label:'Dreams',   icon:'star' },
  { id:'settings',   label:'More',     icon:'more' },
];

function TriggeredCountdownModal({ countdown, onDismiss }) {
  if (!countdown) return null;
  return (
    <div className="cd-trig-bg">
      <div className="cd-trig-box">
        <div style={{ fontSize:44, marginBottom:14 }}>{countdown.emoji}</div>
        <div style={{ fontFamily:'var(--font-hud)', fontSize:20, fontWeight:700, marginBottom:6, letterSpacing:'0.05em', textTransform:'uppercase' }}>{countdown.title}</div>
        <div style={{ color:'var(--green)', fontFamily:'var(--font-hud)', fontWeight:700, fontSize:12, marginBottom:14, letterSpacing:'0.15em', textTransform:'uppercase' }}>Target Reached</div>
        {countdown.description && <div style={{ color:'var(--t3)', fontSize:13, marginBottom:22 }}>{countdown.description}</div>}
        <button className="btn btn-p w100" onClick={onDismiss}>Dismiss</button>
      </div>
    </div>
  );
}

// ── APP ROOT ──────────────────────────────────────────────────────────────────
function AppRoot() {
  const [token, setToken]   = useState(null);
  const [page, setPage]     = useState('dashboard');
  const [logMap, setLogMap] = useState({});
  const [metrics, setMetrics] = useState([]);
  const [settings, setSettings] = useState({ targetSleepMinutes:480, height:172, toiletFrequencyDays:7 });
  const [totalCatHours, setTotalCatHours] = useState(null);
  const [triggeredCountdown, setTriggeredCountdown] = useState(null);
  const [backendReady, setBackendReady] = useState(false);
  const [backendStatus, setBackendStatus] = useState('Initialising systems…');
  const [backendFailed, setBackendFailed] = useState(false);
  const [appLoading, setAppLoading] = useState(false);
  const pollRef = useRef(null);
  const attemptRef = useRef(0);

  useEffect(() => {
    const t = localStorage.getItem('habitos_token');
    if (t) setToken(t);
  }, []);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    const messages = ['Initialising systems…','Waking up backend…','Connecting to database…','Loading your data…'];
    async function poll() {
      if (cancelled) return;
      attemptRef.current += 1;
      setBackendStatus(messages[Math.min(attemptRef.current - 1, messages.length - 1)]);
      if (attemptRef.current > 8) { setBackendFailed(true); return; }
      const res = await apiFetch('/api/stats');
      if (cancelled) return;
      if (!res.error) { setBackendReady(true); loadData(); }
      else { pollRef.current = setTimeout(poll, 3500); }
    }
    poll();
    return () => { cancelled = true; clearTimeout(pollRef.current); };
  }, [token]);

  async function loadData() {
    setAppLoading(true);
    const todayStr = getToday(now);
    const from = new Date(); from.setFullYear(from.getFullYear() - 1);
    const [logs, m, hrs, cds, sett] = await Promise.all([
      apiFetch(`/api/daylogs?from=${dateKey(from)}&to=${todayStr}`),
      apiFetch('/api/metrics'),
      apiFetch('/api/cat/total-hours'),
      apiFetch('/api/countdowns'),
      apiFetch('/api/settings'),
    ]);
    const map = {};
    if (Array.isArray(logs)) logs.forEach((l) => { map[l.date] = l; });
    setLogMap(map);
    setMetrics(Array.isArray(m) ? m : []);
    if (!hrs.error) setTotalCatHours(hrs.totalHours);
    if (!sett.error) setSettings(sett);
    if (Array.isArray(cds)) {
      const triggered = cds.find((c) => c.showOnOpen && !c.isSystem && !c.triggered && getCountdownLeft(c.targetDate, c.targetTime).past);
      if (triggered) setTriggeredCountdown(triggered);
    }
    setAppLoading(false);
  }

  if (!token) return <LoginPage onLogin={(t) => setToken(t)} />;

  if (!backendReady) {
    return (
      <div className="boot-screen">
        <div className="boot-logo">HABITOS</div>
        <div className="boot-dots"><div className="boot-dot"/><div className="boot-dot"/><div className="boot-dot"/></div>
        <div className="boot-track"><div className="boot-fill" /></div>
        <div className="boot-status">{backendStatus}</div>
        {backendFailed && (
          <div style={{ textAlign:'center' }}>
            <div className="boot-status" style={{ color:'var(--red)', marginBottom:12 }}>Backend unreachable — check your connection</div>
            <button className="boot-retry" onClick={() => { setBackendFailed(false); attemptRef.current=0; setToken((t) => t); }}>Retry Connection</button>
          </div>
        )}
      </div>
    );
  }

  function renderPage() {
    switch (page) {
      case 'dashboard':  return <DashboardPage logMap={logMap} setLogMap={setLogMap} metrics={metrics} totalCatHours={totalCatHours} settings={settings} />;
      case 'calendar':   return <CalendarPage  logMap={logMap} />;
      case 'stats':      return <StatsPage     logMap={logMap} />;
      case 'cat':        return <CatTrackerPage />;
      case 'insights':   return <InsightsPage />;
      case 'skills':     return <SkillsPage />;
      case 'weekly':     return <WeeklyReviewPage />;
      case 'countdowns': return <CountdownsPage />;
      case 'dreams':     return <DreamsPage />;
      case 'motivation': return <MotivationPage />;
      case 'inventory':  return <InventoryPage />;
      case 'settings':   return <SettingsPage metrics={metrics} settings={settings} onSettingsUpdate={(s) => setSettings(s)} />;
      default:           return <DashboardPage logMap={logMap} setLogMap={setLogMap} metrics={metrics} totalCatHours={totalCatHours} settings={settings} />;
    }
  }

  const NAV_GROUPS = {
    '':       NAV_ITEMS.filter(i => i.section === 'main'),
    'Study':  NAV_ITEMS.filter(i => i.section === 'study'),
    'Life':   NAV_ITEMS.filter(i => i.section === 'life'),
    'Account':NAV_ITEMS.filter(i => i.section === 'account'),
  };

  return (
    <div className="app">
      <LoadingBar loading={appLoading} />
      {triggeredCountdown && (
        <TriggeredCountdownModal countdown={triggeredCountdown} onDismiss={() => {
          apiFetch(`/api/countdowns/${triggeredCountdown._id}`,'PUT',{ triggered:true });
          setTriggeredCountdown(null);
        }} />
      )}

      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="wordmark">
            <div className="wordmark-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </div>
            <div className="wordmark-text">Habitos</div>
          </div>
        </div>
        <nav className="sidebar-nav">
          {Object.entries(NAV_GROUPS).map(([label, items], gi) => (
            <div key={gi} className="nav-group">
              {label && <div className="nav-group-label">{label}</div>}
              {items.map(item => (
                <button key={item.id} className={`nav-item${page === item.id ? ' active' : ''}`} onClick={() => setPage(item.id)}>
                  <div className="nav-icon">{IC[item.icon]?.()}</div>
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div style={{ fontFamily:'var(--font-hud)', fontSize:9, color:'var(--t4)', letterSpacing:'0.15em', textTransform:'uppercase' }}>v2.3</div>
        </div>
      </aside>

      <main className="main">
        <div className="main-inner">{renderPage()}</div>
      </main>

      <nav className="bottom-nav">
        <div className="bnav-items">
          {BOTTOM_NAV.map(item => (
            <button key={item.id} className={`bnav-item${page === item.id ? ' active' : ''}`} onClick={() => setPage(item.id)}>
              {IC[item.icon]?.()}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

// ── PAGE EXPORT ───────────────────────────────────────────────────────────────
export default function Page() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  return (
    <>
      <style>{STYLES}</style>
      {!mounted
        ? <div className="splash"><div className="splash-logo">Habitos <span>◆</span></div></div>
        : <AppRoot />}
    </>
  );
}
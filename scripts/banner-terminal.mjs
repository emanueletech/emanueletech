// Generates assets/banner-terminal-{dark,light}.svg: brand title on the left, a terminal on the right that
// types "make things --open-source" and lists the projects. Animated with SMIL (plays inside GitHub's <img>).
// Run once after editing: node scripts/banner-terminal.mjs
import { writeFileSync, mkdirSync } from 'node:fs';

const THEMES = {
  dark: { bg1: '#0d1117', bg2: '#0f2a1a', grid: '#1f2937', title: '#ffffff', sub: '#9ca3af', accent: '#00d455',
    term: '#010409', termBar: '#161b22', termBorder: '#30363d', text: '#e6edf3', muted: '#8b949e' },
  light: { bg1: '#f6f8fa', bg2: '#dcfce7', grid: '#e5e7eb', title: '#111827', sub: '#4b5563', accent: '#00AE42',
    term: '#0d1117', termBar: '#161b22', termBorder: '#d0d7de', text: '#e6edf3', muted: '#8b949e' },
};

const PROJECTS = [
  ['3d-print-cost', 'maker tools'],
  ['makerpulse', 'MakerWorld'],
  ['telegram-ai-secretary', 'Telegram bot'],
  ['santas-workshop', 'CyberBrick'],
  ['pari', 'Telegram Mini App'],
  ['caricaqui', 'EV chargers map'],
  ['tesla-charging-3d-card', 'Home Assistant'],
  ['ha-netatmo-schedules', 'Home Assistant'],
];
const COMMAND = 'make things --open-source';

const TX = 712, TY = 22, TW = 448, TH = 236;            // terminal window
const PAD = 20, LINE = 18, FONT = 14, CHAR = FONT * 0.6;
const T_TYPE0 = 0.5, PER_CHAR = 0.055;
const T_TYPED = T_TYPE0 + COMMAND.length * PER_CHAR;
const T_LINE0 = T_TYPED + 0.45, PER_LINE = 0.4;
const T_DONE = T_LINE0 + PROJECTS.length * PER_LINE;
const T_CLEAR = T_DONE + 4.5, CYCLE = +(T_CLEAR + 0.6).toFixed(2);

const kt = (t) => +(t / CYCLE).toFixed(4);
// Visible from t until the screen clears; discrete so it pops in like terminal output.
const showFrom = (t) => `<animate attributeName="opacity" dur="${CYCLE}s" repeatCount="indefinite" calcMode="discrete" keyTimes="0;${kt(t)};${kt(T_CLEAR)}" values="0;1;0" />`;

function typing() {
  const keyTimes = [0], values = [0];
  for (let i = 1; i <= COMMAND.length; i++) { keyTimes.push(kt(T_TYPE0 + i * PER_CHAR)); values.push(+(i * CHAR).toFixed(1)); }
  keyTimes.push(kt(T_CLEAR)); values.push(0);
  return `<animate attributeName="width" dur="${CYCLE}s" repeatCount="indefinite" calcMode="discrete" keyTimes="${keyTimes.join(';')}" values="${values.join(';')}" />`;
}

function banner(theme) {
  const t = THEMES[theme];
  const mono = `class="mono" font-size="${FONT}"`;
  const x0 = TX + PAD, y0 = TY + 30 + 23;
  const cmdX = x0 + 2 * CHAR;
  const nameW = Math.max(...PROJECTS.map(([n]) => n.length)) + 2;
  const lines = PROJECTS.map(([name, tag], i) => `
    <g opacity="0">${showFrom(T_LINE0 + i * PER_LINE)}
      <text x="${x0}" y="${y0 + (i + 1) * LINE}" fill="${t.accent}">✔</text>
      <text x="${x0 + 2 * CHAR}" y="${y0 + (i + 1) * LINE}" fill="${t.text}">${name}</text>
      <text x="${x0 + (2 + nameW) * CHAR}" y="${y0 + (i + 1) * LINE}" fill="${t.muted}">${tag}</text>
    </g>`).join('');
  const lastY = y0 + (PROJECTS.length + 1) * LINE;
  // Cursor: after the prompt while typing, then on the final prompt line.
  const cursorX = `<animate attributeName="x" dur="${CYCLE}s" repeatCount="indefinite" calcMode="discrete" keyTimes="${[0, ...Array.from({ length: COMMAND.length }, (_, i) => kt(T_TYPE0 + (i + 1) * PER_CHAR)), kt(T_DONE)].join(';')}" values="${[cmdX, ...Array.from({ length: COMMAND.length }, (_, i) => +(cmdX + (i + 1) * CHAR + 2).toFixed(1)), cmdX].join(';')}" />`;
  const cursorY = `<animate attributeName="y" dur="${CYCLE}s" repeatCount="indefinite" calcMode="discrete" keyTimes="0;${kt(T_DONE)}" values="${y0 - FONT + 3};${lastY - FONT + 3}" />`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="280" viewBox="0 0 1200 280" role="img">
  <title>Emanuele Tech: 3D printing, digital innovation &amp; AI, electric vehicles</title>
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.bg1}" /><stop offset="1" stop-color="${t.bg2}" /></linearGradient>
    <pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="${t.grid}" stroke-width="1" /></pattern>
    <clipPath id="typed"><rect x="${cmdX}" y="${y0 - FONT - 2}" width="0" height="${LINE + 4}">${typing()}</rect></clipPath>
    <filter id="shadow" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="8" stdDeviation="10" flood-opacity="0.25" /></filter>
  </defs>
  <style>text { font-family: 'Segoe UI', Ubuntu, 'Helvetica Neue', Arial, sans-serif; } .mono text { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace; }</style>
  <rect width="1200" height="280" rx="14" fill="url(#bg)" />
  <rect width="1200" height="280" rx="14" fill="url(#grid)" opacity="0.6" />

  <text x="70" y="118" font-size="64" font-weight="800" fill="${t.title}">Emanuele Tech</text>
  <text x="72" y="160" font-size="22" fill="${t.sub}">3D printing · Digital innovation &amp; AI · Electric vehicles</text>
  <text x="72" y="210" font-size="18" fill="${t.accent}" font-weight="600">Made in Rome · open-source tools for makers</text>

  <!-- terminal -->
  <g filter="url(#shadow)">
    <rect x="${TX}" y="${TY}" width="${TW}" height="${TH}" rx="10" fill="${t.term}" stroke="${t.termBorder}" />
  </g>
  <path d="M${TX} ${TY + 30} V${TY + 10} a10 10 0 0 1 10 -10 H${TX + TW - 10} a10 10 0 0 1 10 10 V${TY + 30} Z" fill="${t.termBar}" />
  <circle cx="${TX + 18}" cy="${TY + 15}" r="6" fill="#ff5f57" />
  <circle cx="${TX + 38}" cy="${TY + 15}" r="6" fill="#febc2e" />
  <circle cx="${TX + 58}" cy="${TY + 15}" r="6" fill="#28c840" />
  <text x="${TX + TW / 2}" y="${TY + 20}" text-anchor="middle" font-size="13" fill="${t.muted}">~/emanueletech</text>

  <g ${mono}>
    <text x="${x0}" y="${y0}" fill="${t.accent}">$</text>
    <text x="${cmdX}" y="${y0}" fill="${t.text}" textLength="${(COMMAND.length * CHAR).toFixed(1)}" clip-path="url(#typed)">${COMMAND}</text>
    ${lines}
    <g opacity="0">${showFrom(T_DONE)}<text x="${x0}" y="${lastY}" fill="${t.accent}">$</text></g>
    <rect x="${cmdX}" y="${y0 - FONT + 3}" width="${CHAR}" height="${FONT + 2}" fill="${t.accent}">${cursorX}${cursorY}
      <animate attributeName="opacity" dur="1s" repeatCount="indefinite" calcMode="discrete" keyTimes="0;0.5" values="1;0" />
    </rect>
  </g>
</svg>`;
}

mkdirSync('assets', { recursive: true });
for (const theme of Object.keys(THEMES)) writeFileSync(`assets/banner-terminal-${theme}.svg`, banner(theme));
console.log('terminal banners written, cycle', CYCLE, 's');

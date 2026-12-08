// Contribution graph "3D printed" layer by layer: a hotend sweeps each weekday row (bottom to top,
// alternating direction like a slicer) and the cells appear as it passes, glowing hot orange and then
// cooling to green. Animated with SMIL so it plays inside GitHub's <img>. Writes assets/print-graph-{dark,light}.svg.

const THEMES = {
  dark: {
    bg1: '#0d1117', bg2: '#0f2a1a', border: '#1f2937', title: '#ffffff', sub: '#9ca3af',
    levels: ['#1b222c', '#0b4a24', '#00782f', '#00a844', '#00d455'],
    frame: '#4b5563', frame2: '#374151', block: '#00a844', bed: '#1f2937', bedEdge: '#374151',
  },
  light: {
    bg1: '#f6f8fa', bg2: '#dcfce7', border: '#d0d7de', title: '#111827', sub: '#4b5563',
    levels: ['#e5e7eb', '#b7ebc8', '#6fd696', '#00AE42', '#007a2f'],
    frame: '#6b7280', frame2: '#9ca3af', block: '#00AE42', bed: '#d1d5db', bedEdge: '#9ca3af',
  },
};
const HOT = '#FF5A1F';

const CELL = 15, GAP = 4, PITCH = CELL + GAP;
const X0 = 97, Y0 = 150;                     // top-left of the grid
const SWEEP = 1.1, TRAVEL = 0.25, HOLD = 3.2, RESET_GAP = 0.6;

const fmt = (n) => +n.toFixed(4);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// One SMIL <animate>/<animateTransform> from a list of [time, value] pairs over the whole cycle.
function smil(tag, attrs, points, cycle) {
  const keyTimes = points.map(([t]) => fmt(Math.min(1, Math.max(0, t / cycle))));
  keyTimes[0] = 0; keyTimes[keyTimes.length - 1] = 1;
  for (let i = 1; i < keyTimes.length; i++) if (keyTimes[i] < keyTimes[i - 1]) keyTimes[i] = keyTimes[i - 1];
  const values = points.map(([, v]) => v).join(';');
  return `<${tag} ${attrs} dur="${cycle}s" repeatCount="indefinite" calcMode="linear" keyTimes="${keyTimes.join(';')}" values="${values}" />`;
}

// days: [{ date: 'YYYY-MM-DD', level: 0..4 }] for the last year, oldest first.
export function printGraphSvg(days, total, theme) {
  const t = THEMES[theme];
  const first = new Date(days[0].date + 'T00:00:00Z');
  const offset = first.getUTCDay();          // weekday of the first day = its row
  const cells = days.map((d, i) => ({ col: Math.floor((i + offset) / 7), row: (i + offset) % 7, level: d.level }));
  const cols = cells[cells.length - 1].col + 1;
  const W = cols * PITCH - GAP;
  const width = X0 * 2 + W;
  const bedY = Y0 + 7 * PITCH + 4;
  const height = bedY + 80;

  // Layer k is weekday row 6-k: Saturday is printed first, on the bed.
  const start = (k) => k * (SWEEP + TRAVEL);
  const printEnd = start(6) + SWEEP;
  const reset = printEnd + HOLD;
  const cycle = +(reset + RESET_GAP).toFixed(2);
  const E = 0.01;

  const layers = [];
  for (let k = 0; k < 7; k++) {
    const row = 6 - k, y = Y0 + row * PITCH;
    const t0 = start(k), t1 = t0 + SWEEP;
    const ltr = k % 2 === 0;
    const widthAnim = smil('animate', 'attributeName="width"',
      [[0, 0], [t0, 0], [t1, W + GAP], [reset, W + GAP], [reset + E, 0], [cycle, 0]], cycle);
    const xAnim = ltr ? '' : smil('animate', 'attributeName="x"',
      [[0, X0 + W], [t0, X0 + W], [t1, X0 - GAP], [reset, X0 - GAP], [reset + E, X0 + W], [cycle, X0 + W]], cycle);
    const rowCells = cells.filter((c) => c.row === row);
    const rects = (fill) => rowCells.map((c) =>
      `<rect x="${X0 + c.col * PITCH}" y="${y}" width="${CELL}" height="${CELL}" rx="3" fill="${fill(c)}" />`).join('');
    const hot = rowCells.filter((c) => c.level > 0).map((c) =>
      `<rect x="${X0 + c.col * PITCH}" y="${y}" width="${CELL}" height="${CELL}" rx="3" />`).join('');
    const glow = smil('animate', 'attributeName="opacity"',
      [[0, 0], [t0, 0], [t0 + E, 0.95], [t1, 0.75], [t1 + 1.1, 0], [cycle, 0]], cycle);
    layers.push(`
  <clipPath id="c${k}"><rect x="${ltr ? X0 - GAP : X0 + W}" y="${y - 2}" width="0" height="${PITCH}">${widthAnim}${xAnim}</rect></clipPath>
  <g clip-path="url(#c${k})">${rects((c) => t.levels[c.level])}<g fill="${HOT}" opacity="0">${glow}${hot}</g></g>`);
  }

  // Hotend: the tip rides just above the row being printed.
  const tip = (k) => Y0 + (6 - k) * PITCH - 1;
  const left = X0 - 2, right = X0 + W + 2;
  const path = [];
  for (let k = 0; k < 7; k++) {
    const [a, b] = k % 2 === 0 ? [left, right] : [right, left];
    path.push([start(k), a, tip(k)], [start(k) + SWEEP, b, tip(k)]);
  }
  const park = [right + 58, tip(6)];
  path.push([printEnd + 0.6, ...park], [reset + 0.1, ...park], [cycle, left, tip(0)]);
  const head = smil('animateTransform', 'attributeName="transform" type="translate"',
    path.map(([tt, x, y]) => [tt, `${fmt(x)} ${fmt(y)}`]), cycle);
  const gantry = smil('animateTransform', 'attributeName="transform" type="translate"',
    path.map(([tt, , y]) => [tt, `0 ${fmt(y)}`]), cycle);

  const totalLabel = `${Number(total).toLocaleString('en-US')} contributions in the last year`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">
  <title>${esc(totalLabel)}, 3D printed layer by layer</title>
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.bg1}" /><stop offset="1" stop-color="${t.bg2}" /></linearGradient>
  </defs>
  <style>
    text { font-family: 'Segoe UI', Ubuntu, 'Helvetica Neue', Arial, sans-serif; }
    .title { font-size: 20px; font-weight: 800; fill: ${t.title}; }
    .sub { font-size: 14px; fill: ${t.sub}; }
    .small { font-size: 12px; fill: ${t.sub}; }
  </style>
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="12" fill="url(#bg)" stroke="${t.border}" />
  <text class="title" x="${X0}" y="44">Printing my year on GitHub</text>
  <text class="sub" x="${X0 + W}" y="44" text-anchor="end">${esc(totalLabel)}</text>

  <!-- gantry rail -->
  <g>${gantry}<rect x="${X0 - 40}" y="-40" width="${W + 125}" height="5" rx="2.5" fill="${t.frame2}" /></g>

  <!-- bed -->
  <rect x="${X0 - 24}" y="${bedY}" width="${W + 48}" height="9" rx="3" fill="${t.bed}" stroke="${t.bedEdge}" />
  <rect x="${X0 - 34}" y="${bedY + 9}" width="${W + 68}" height="5" rx="2" fill="${t.frame2}" />
  ${layers.join('')}

  <!-- hotend (tip at 0,0) -->
  <g>${head}
    <rect x="-17" y="-58" width="34" height="24" rx="4" fill="${t.frame}" />
    <circle cx="0" cy="-46" r="7" fill="none" stroke="${t.bg1}" stroke-width="2" />
    <rect x="-13" y="-34" width="26" height="16" rx="2" fill="${t.block}" />
    <path d="M -6 -18 L 6 -18 L 1.5 -2 L -1.5 -2 Z" fill="#d4a017" />
    <circle cx="0" cy="0" r="2.5" fill="${HOT}" />
  </g>

  <g class="small">
    <text x="${X0}" y="${height - 26}">Less</text>
    ${t.levels.map((c, i) => `<rect x="${X0 + 34 + i * 18}" y="${height - 38}" width="14" height="14" rx="3" fill="${c}" />`).join('')}
    <text x="${X0 + 34 + 5 * 18 + 4}" y="${height - 26}">More</text>
    <text x="${X0 + W}" y="${height - 26}" text-anchor="end">one layer per weekday, printed from the bed up</text>
  </g>
</svg>`;
}

// GitHub GraphQL contribution levels → 0..4.
const LEVEL = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };
export function daysFromCalendar(calendar) {
  return calendar.weeks.flatMap((w) => w.contributionDays)
    .map((d) => ({ date: d.date, level: LEVEL[d.contributionLevel] ?? 0 }))
    .sort((a, b) => (a.date < b.date ? -1 : 1));
}

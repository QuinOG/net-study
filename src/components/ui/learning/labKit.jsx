import React, { createContext, useCallback, useContext, useEffect, useId, useRef } from 'react';

const SVG_NS = 'http://www.w3.org/2000/svg';
export const WIRE = '#72a19c';
export const LIT = '#ffe182';
export const FAILED = '#ff8b8b';

const IdsContext = createContext({ edge: '', glass: '', metal: '' });

export function prefersReducedMotion() {
  try {
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  } catch {
    return false;
  }
}

// Every lab instance gets its own gradient IDs so two labs on one page never collide.
function useSvgIds() {
  const raw = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return { edge: `nq-lab-${raw}-edge`, glass: `nq-lab-${raw}-glass`, metal: `nq-lab-${raw}-metal` };
}

export function roundedPath(points, radius = 12) {
  let d = `M${points[0][0]} ${points[0][1]}`;
  for (let i = 1; i < points.length - 1; i += 1) {
    const [px, py] = points[i - 1];
    const [x, y] = points[i];
    const [nx, ny] = points[i + 1];
    const k1 = Math.min(radius, Math.hypot(x - px, y - py) / 2) / Math.hypot(x - px, y - py);
    const k2 = Math.min(radius, Math.hypot(nx - x, ny - y) / 2) / Math.hypot(nx - x, ny - y);
    d += `L${x - (x - px) * k1} ${y - (y - py) * k1}Q${x} ${y} ${x + (nx - x) * k2} ${y + (ny - y) * k2}`;
  }
  const [lx, ly] = points[points.length - 1];
  return `${d}L${lx} ${ly}`;
}

export function pointAt(points, t) {
  const lengths = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  let remaining = lengths.reduce((a, b) => a + b, 0) * t;
  for (let i = 0; i < lengths.length; i += 1) {
    if (remaining <= lengths[i] || i === lengths.length - 1) {
      const k = lengths[i] ? Math.min(1, remaining / lengths[i]) : 1;
      return [points[i][0] + (points[i + 1][0] - points[i][0]) * k, points[i][1] + (points[i + 1][1] - points[i][1]) * k];
    }
    remaining -= lengths[i];
  }
  return points[points.length - 1];
}

// Animates packets along polylines. Each reset() starts a new run and cancels the old one.
export function usePackets() {
  const layerRef = useRef(null);
  const runRef = useRef(0);
  useEffect(() => () => { runRef.current += 1; }, []);

  const reset = useCallback(() => {
    runRef.current += 1;
    layerRef.current?.replaceChildren();
    return runRef.current;
  }, []);

  const travel = useCallback((points, run, { reverse = false, duration = 650 } = {}) => new Promise((resolve) => {
    const path = reverse ? [...points].reverse() : points;
    const layer = layerRef.current;
    const raf = window.requestAnimationFrame;
    if (!layer || prefersReducedMotion() || typeof raf !== 'function') {
      Promise.resolve().then(() => resolve(runRef.current === run));
      return;
    }
    const dot = document.createElementNS(SVG_NS, 'circle');
    Object.entries({ r: 8, fill: '#fff2ab', stroke: '#d18700', 'stroke-width': 3, cx: path[0][0], cy: path[0][1] })
      .forEach(([key, value]) => dot.setAttribute(key, value));
    layer.append(dot);
    const start = performance.now();
    const tick = (now) => {
      if (runRef.current !== run) { dot.remove(); resolve(false); return; }
      const k = Math.min(1, Math.max(0, (now - start) / duration));
      const [x, y] = pointAt(path, k);
      dot.setAttribute('cx', x);
      dot.setAttribute('cy', y);
      if (k < 1) raf(tick);
      else { dot.remove(); resolve(true); }
    };
    raf(tick);
  }), []);

  const wait = useCallback((ms, run) => new Promise((resolve) => {
    if (prefersReducedMotion()) Promise.resolve().then(() => resolve(runRef.current === run));
    else setTimeout(() => resolve(runRef.current === run), ms);
  }), []);

  return { layerRef, reset, travel, wait };
}

export function LabShell({ title, intro, kicker, number, toolbar, label, controls, pip, children, headingLevel = 2 }) {
  const ids = useSvgIds();
  const headingId = useId();
  const Heading = `h${headingLevel}`;
  return (
    <section className="nq-lab" aria-labelledby={headingId}>
      <Heading id={headingId} className="nq-lab__title">{title}</Heading>
      <p className="nq-lab__intro">{intro}</p>
      <div className="nq-lab__card">
        <div className="nq-lab__bar">
          <span><span aria-hidden="true">● </span>{kicker} / {number}</span>
          {toolbar}
        </div>
        <svg className="nq-lab__stage" viewBox="0 0 620 282" role="img" aria-label={label}>
          <defs>
            <linearGradient id={ids.edge} x2="0" y2="1"><stop stopColor="#effff7" /><stop offset="1" stopColor="#82c7b7" /></linearGradient>
            <linearGradient id={ids.glass} x2="0" y2="1"><stop stopColor="#b6f7ea" /><stop offset="1" stopColor="#ecfffd" /></linearGradient>
            <linearGradient id={ids.metal} x2="0" y2="1"><stop stopColor="#cbf2ed" /><stop offset="1" stopColor="#689f9e" /></linearGradient>
          </defs>
          <IdsContext.Provider value={ids}>{children}</IdsContext.Provider>
        </svg>
        <div className="nq-lab__controls">{controls}</div>
      </div>
      <aside className="nq-lab__pip">
        <img src="/pip/pip.webp" alt="" width="84" height="84" />
        <div role="status" aria-live="polite">
          <strong>{pip.lead}</strong>
          <span>{pip.tip}</span>
        </div>
      </aside>
    </section>
  );
}

export function Wire({ points, lit = false, state = 'up', width = 4 }) {
  const dash = state === 'radio' ? '3 9' : state === 'failed' ? '8 8' : undefined;
  const stroke = state === 'failed' ? FAILED : lit ? LIT : WIRE;
  return (
    <path
      d={roundedPath(points)}
      fill="none"
      stroke={stroke}
      strokeWidth={width}
      strokeDasharray={dash}
      strokeLinecap="round"
      opacity={state === 'failed' ? 0.75 : 1}
      data-state={state}
      data-lit={lit || undefined}
    />
  );
}

export function Check({ x, y }) {
  return (
    <g data-received="true">
      <circle cx={x} cy={y} r="15" fill="#ffe078" stroke="#123a35" strokeWidth="3" />
      <text x={x} y={y + 7} textAnchor="middle" fontSize="20" fontWeight="bold" fill="#123a35">✓</text>
    </g>
  );
}

export function Cross({ x, y, ...rest }) {
  return (
    <g {...rest}>
      <circle cx={x} cy={y} r="14" fill="#ff8b8b" stroke="#3b1216" strokeWidth="3" />
      <path d={`M${x - 5} ${y - 5}l10 10m0-10-10 10`} stroke="#3b1216" strokeWidth="3.5" strokeLinecap="round" />
    </g>
  );
}

export function Label({ x, y, children, tone = 'plain', anchor = 'middle' }) {
  const fill = { plain: '#d4f6eb', green: '#8ff4cc', gold: '#ffda82', red: '#ffb0b0' }[tone];
  return <text className="nq-lab__label" x={x} y={y} textAnchor={anchor} fill={fill} fontSize="17" fontWeight="700">{children}</text>;
}

export function Laptop({ x, y, received = false }) {
  const { edge, glass } = useContext(IdsContext);
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse rx="53" ry="28" cy="7" fill="#081f24" opacity=".46" />
      <g transform="translate(-40 -35)">
        <rect x="12" y="8" width="56" height="42" rx="7" fill="#194e4a" />
        <rect x="13" y="7" width="54" height="41" rx="6" fill={`url(#${edge})`} />
        <rect x="16" y="10" width="48" height="34" rx="4" fill="#164943" />
        <rect x="19" y="13" width="42" height="28" rx="2.5" fill={`url(#${glass})`} />
        <path d="M19 15q0-2 2-2h38q2 0 2 2v4H19" fill="#fff" />
        <path d="M22 16h.2m3 0h.2m3 0h.2" stroke="#3fa88b" strokeWidth="2" strokeLinecap="round" />
        <path d="M23 36l9-9 6 5 7-8 12 12" fill="#44ae91" />
        <circle cx="29" cy="24" r="2.6" fill="#ffc532" />
        <path d="M5 53h70v1q0 5-6 5H11q-6 0-6-5Z" fill="#44837a" />
        <path d="M13 47h54l8 6q1 2-3 2H8q-4 0-3-2Z" fill={`url(#${edge})`} />
        <path d="M32 54h16" stroke="#64ad9a" strokeWidth="2" />
      </g>
      {received && <Check x={31} y={-18} />}
    </g>
  );
}

export function Switch({ x, y, width = 210, ports = [], label }) {
  const { metal } = useContext(IdsContext);
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M0 23 20 2Q22 0 28 0H${width - 28}Q${width - 22} 0 ${width - 20} 2L${width} 23Z`} fill={`url(#${metal})`} />
      <rect y="19" width={width} height="41" rx="9" fill="#558481" />
      <rect y="17" width={width} height="39" rx="9" fill={`url(#${metal})`} />
      <rect x="6" y="22" width={width - 12} height="29" rx="6" fill="#153e44" />
      {ports.map((color, i) => (
        <g key={i}>
          <rect x={14 + i * 23} y="28" width="18" height="16" rx="2" fill="#071f25" stroke="#568380" />
          <path d={`M${18 + i * 23} 31h10`} stroke={color} strokeWidth="3" />
        </g>
      ))}
      {label && (
        <text x={ports.length ? 14 + ports.length * 23 + 4 : width / 2} y="43" textAnchor={ports.length ? 'start' : 'middle'} fill="#d4f6eb" fontSize="18" fontWeight="700">
          {label}
        </text>
      )}
    </g>
  );
}

export function Router({ x, y, received = false }) {
  const { metal } = useContext(IdsContext);
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cy="16" rx="50" ry="18" fill="#081f24" opacity=".46" />
      <path d="M-42 -6v12a42 14 0 0 0 84 0v-12Z" fill="#558481" />
      <ellipse cy="-6" rx="42" ry="14" fill={`url(#${metal})`} />
      <path d="M-22 -9h14m-4-4 4 4-4 4M22 -3H8m4-4-4 4 4 4" fill="none" stroke="#153e44" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="-30" cy="8" r="2.4" fill="#64f7b7" />
      <circle cx="-22" cy="10" r="2.4" fill="#64f7b7" />
      {received && <Check x={34} y={-24} />}
    </g>
  );
}

export function Server({ x, y, received = false }) {
  const { edge } = useContext(IdsContext);
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cy="30" rx="40" ry="14" fill="#081f24" opacity=".46" />
      <rect x="-24" y="-34" width="48" height="66" rx="7" fill="#194e4a" />
      <rect x="-23" y="-35" width="46" height="64" rx="6" fill={`url(#${edge})`} />
      {[-26, -10, 6].map((row) => (
        <g key={row}>
          <rect x="-17" y={row} width="34" height="11" rx="2.5" fill="#164943" />
          <circle cx="-11" cy={row + 5.5} r="2" fill="#64f7b7" />
          <path d={`M-4 ${row + 5.5}h16`} stroke="#3fa88b" strokeWidth="2" strokeLinecap="round" />
        </g>
      ))}
      {received && <Check x={26} y={-38} />}
    </g>
  );
}

export function Cloud({ x, y, label, received = false }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cy="26" rx="52" ry="10" fill="#081f24" opacity=".4" />
      <g fill="#cbeee8">
        <circle cx="-26" cy="4" r="18" />
        <circle cx="-2" cy="-8" r="24" />
        <circle cx="26" cy="3" r="18" />
        <rect x="-56" y="-7" width="112" height="30" rx="15" />
      </g>
      <text x="0" y="12" textAnchor="middle" fill="#123d38" fontSize="18" fontWeight="800">{label}</text>
      {received && <Check x={40} y={-22} />}
    </g>
  );
}

export function Zone({ x, y, width, height, tone = 'green', hidden = false }) {
  const colors = tone === 'green' ? ['#26df9c18', '#60d6b0'] : ['#ffcb6214', '#f8c46b'];
  return (
    <rect
      className="nq-lab__zone"
      x={x}
      y={y}
      width={width}
      height={height}
      rx="22"
      fill={colors[0]}
      stroke={colors[1]}
      strokeDasharray="5 5"
      style={{ opacity: hidden ? 0 : 1 }}
    />
  );
}

export function Badge({ x, y, children, active = false }) {
  return (
    <g className="nq-lab__badge">
      <rect x={x - 30} y={y - 15} width="60" height="30" rx="15" fill={active ? '#ffcc53' : '#0b3538'} stroke={active ? '#bb8122' : '#63968b'} strokeWidth="2" />
      <text x={x} y={y + 6} textAnchor="middle" fill={active ? '#382900' : '#fff'} fontSize="16" fontWeight="800">{children}</text>
    </g>
  );
}

export function Toggle({ pressed, onClick, children }) {
  return (
    <button type="button" className="nq-lab__toggle" aria-pressed={pressed} onClick={onClick}>{children}</button>
  );
}

export function Segmented({ label, options, value, onChange }) {
  return (
    <div className="nq-lab__seg" role="group" aria-label={label}>
      {options.map((option) => (
        <button key={option.value} type="button" aria-pressed={option.value === value} onClick={() => onChange(option.value)}>
          {option.label}
        </button>
      ))}
    </div>
  );
}

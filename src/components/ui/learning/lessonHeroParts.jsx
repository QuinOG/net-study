import React from 'react';

// Building blocks for the lesson hero scenes. They share the palette and the raised
// "toy device" look of components/dashboard/DashboardArt.jsx. Gradient ids use `nqh-`.

const TONES = {
  // flat gradient, underside, then isometric top, left and right faces
  mint: ['url(#nqh-mint)', '#06674f', '#b9ffde', '#4cd3a0', '#1fa67a'],
  edge: ['url(#nqh-edge)', '#356a63', '#f4fff9', '#b4e0d3', '#7fbfae'],
  sky: ['url(#nqh-sky)', '#2e5f8f', '#d9edff', '#86bdf5', '#5594df'],
  violet: ['url(#nqh-violet)', '#6b54c4', '#efe8ff', '#b5a2f3', '#8a72dc'],
  coral: ['url(#nqh-coral)', '#a24b2d', '#ffd9c8', '#f79a77', '#dc6d47'],
  gold: ['url(#nqh-gold)', '#a46b05', '#fff0b5', '#fbcf5a', '#dc9f1c'],
  dark: ['#164943', '#08302a', '#2f7a6c', '#0f5245', '#0a3d34'],
  white: ['#ffffff', '#9cc9bb', '#ffffff', '#dcefe8', '#b9d8ce'],
};
export const INK = '#0c4d42';
export const fill = (tone) => TONES[tone][0];
const under = (tone) => TONES[tone][1];

export function HeroDefs() {
  const ramps = { edge: ['#effff7', '#82c7b7'], glass: ['#b6f7ea', '#ecfffd'], mint: ['#9bfacc', '#22b682'], gold: ['#ffe48a', '#f2b01e'], coral: ['#ffc2a8', '#f27a52'], sky: ['#c4e4ff', '#5a9ef0'], violet: ['#e2d6ff', '#9179e8'] };
  return (
    <defs>
      {Object.entries(ramps).map(([id, [from, to]]) => (
        <linearGradient key={id} id={`nqh-${id}`} x2="0" y2="1"><stop stopColor={from} /><stop offset="1" stopColor={to} /></linearGradient>
      ))}
      <linearGradient id="nqh-beam" x2="0" y2="1"><stop stopColor="#ffe48a" stopOpacity=".75" /><stop offset="1" stopColor="#ffe48a" stopOpacity="0" /></linearGradient>
    </defs>
  );
}

/** Position, scale and rotate a group. */
export const G = ({ x = 0, y = 0, s = 1, r = 0, children, ...rest }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} {...rest}>{children}</g>
);
export const Shade = ({ x, y, w = 60, o = 0.16 }) => <ellipse cx={x} cy={y} rx={w} ry={w * 0.16} fill="#053b30" opacity={o} />;
export const Txt = ({ children, size = 16, color = INK, ...rest }) => (
  <text textAnchor="middle" dominantBaseline="central" fontFamily="var(--nqr-mono, monospace)" fontWeight="700" fontSize={size} fill={color} {...rest}>{children}</text>
);
export const Line = ({ d, c = INK, w = 4, ...rest }) => <path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" {...rest} />;

/** Raised front-facing slab. x and y are the top left corner. */
export const Slab = ({ x = 0, y = 0, w, h, r = 8, d = 5, t = 'edge', children }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect y={d} width={w} height={h} rx={r} fill={under(t)} />
    <rect width={w} height={h} rx={r} fill={fill(t)} />
    {children}
  </g>
);

/** Screen position of an isometric point. */
export const iso = (a, b, z = 0) => [(a - b) * 0.866, (a + b) * 0.5 - z];
const poly = (...points) => points.map(([a, b, z]) => iso(a, b, z).map((n) => n.toFixed(1)).join(',')).join(' ');
const Face = ({ points, color }) => <polygon points={points} fill={color} stroke={color} strokeWidth="3" strokeLinejoin="round" />;

/** Isometric block centred on its base. top, left and right hold artwork in the plane of that face. */
export function Box({ x = 0, y = 0, w = 60, d = 60, h = 20, t = 'mint', top, left, right, opacity }) {
  const [, , topColor, leftColor, rightColor] = TONES[t];
  const a = w / 2;
  const b = d / 2;
  return (
    <g transform={`translate(${x} ${y})`} opacity={opacity}>
      <Face points={poly([-a, b, 0], [a, b, 0], [a, b, h], [-a, b, h])} color={leftColor} />
      <Face points={poly([a, b, 0], [a, -b, 0], [a, -b, h], [a, b, h])} color={rightColor} />
      <Face points={poly([-a, -b, h], [a, -b, h], [a, b, h], [-a, b, h])} color={topColor} />
      {top && <g transform={`matrix(.866 .5 -.866 .5 0 ${-h})`}>{top}</g>}
      {left && <g transform={`matrix(.866 .5 0 1 ${-b * 0.866} ${b / 2 - h})`}>{left}</g>}
      {right && <g transform={`matrix(.866 -.5 0 1 ${a * 0.866} ${a / 2 - h})`}>{right}</g>}
    </g>
  );
}

export function House({ x, y, s = 1, t = 'edge', roof = 'coral' }) {
  const [, , , slope] = TONES[roof];
  return (
    <G x={x} y={y} s={s}>
      <Box w={70} d={60} h={42} t={t} left={<g><rect x="-24" y="12" width="16" height="15" rx="2" fill="#ffdb57" /><rect x="6" y="12" width="16" height="30" rx="2" fill={INK} /></g>} right={<rect x="-9" y="10" width="18" height="16" rx="2" fill="#ffdb57" />} />
      <Face points={poly([35, 30, 42], [35, -30, 42], [35, 0, 72])} color={TONES[t][4]} />
      <Face points={poly([-39, 34, 39], [39, 34, 39], [39, 0, 74], [-39, 0, 74])} color={slope} />
      <Face points={poly([-39, 0, 74], [39, 0, 74], [39, -5, 69], [-39, -5, 69])} color={TONES[roof][4]} />
    </G>
  );
}
export const Building = ({ x, y, s = 1, h = 90, w = 54, t = 'sky', lit = '#ffe48a' }) => {
  const rows = Array.from({ length: Math.floor((h - 14) / 19) }, (_, i) => 10 + i * 19);
  const windows = rows.map((v) => [-17, 4].map((u) => <rect key={u + v * 99} x={u} y={v} width="12" height="10" rx="1.5" fill={(u + v) % 3 ? lit : '#fff'} />));
  return <G x={x} y={y} s={s}><Box w={w} d={w} h={h} t={t} left={windows} right={windows} /></G>;
};
/** Isometric equipment rack. */
export const IsoRack = ({ x, y, s = 1, h = 100, t = 'edge', led = '#74ffc7' }) => {
  const rows = Array.from({ length: Math.floor((h - 8) / 17) }, (_, i) => 7 + i * 17);
  return (
    <G x={x} y={y} s={s}>
      <Box w={50} d={44} h={h} t={t} left={rows.map((v) => <g key={v}><rect x="-21" y={v} width="42" height="12" rx="2.5" fill="#164943" /><circle cx="-14" cy={v + 6} r="2.6" fill={led} /><circle cx="-6" cy={v + 6} r="2.2" fill="#ffdb57" /><path d={`M3 ${v + 6}h13`} stroke="#7fb2a4" strokeWidth="2.4" strokeLinecap="round" /></g>)} right={<g stroke="#356a63" strokeWidth="2.5" strokeLinecap="round" opacity=".55"><path d="M-12 16h24M-12 24h24M-12 32h24" /></g>} />
    </G>
  );
};
/** A packet is always the gold cube. */
export const Packet = ({ x, y, s = 1, t = 'gold' }) => <G x={x} y={y} s={s}><Box w={24} d={24} h={20} t={t} left={<path d="M-7 8h14M-7 13h8" stroke="#5a3d00" strokeWidth="2.4" strokeLinecap="round" opacity=".7" />} top={<path d="M-12 0h24" stroke="#fff" strokeWidth="4" opacity=".7" />} /></G>;

export function Cable({ d, t = 'gold', w = 9 }) {
  return <g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={d} stroke={under(t)} strokeWidth={w} transform="translate(0 3)" /><path d={d} stroke={TONES[t][3]} strokeWidth={w} /><path d={d} stroke="#fff" strokeWidth={w * 0.22} opacity=".55" transform={`translate(0 ${-w * 0.2})`} /></g>;
}

const FACE = {
  smile: <path d="M-7-58h14q-1 9-7 9t-7-9Z" fill="#fffad9" />,
  think: <path d="M-5-54h11" stroke="#fffad9" strokeWidth="3.4" strokeLinecap="round" />,
  worry: <path d="M-7-51q7-7 14 0" fill="none" stroke="#fffad9" strokeWidth="3.4" strokeLinecap="round" />,
};
/** Pip, the study robot. The origin is between its feet. */
export function Pip({ x, y, s = 1, mood = 'smile', left = [-41, -30], right = [41, -30], tone = 'mint', children }) {
  return (
    <G x={x} y={y} s={s}>
      <Shade x={0} y={2} w={46} />
      <g strokeLinecap="round"><path d="M-21-92-31-124M21-92 33-122" stroke={under(tone)} strokeWidth="15" /><path d="M-21-92-31-122M21-92 32-120" stroke={TONES[tone][3]} strokeWidth="13" /><path d="m-28-112-4-13M28-110l5-13" stroke="#0f6352" strokeWidth="13" /></g>
      <path d={`M-18-28 ${left.join(' ')}M18-28 ${right.join(' ')}`} stroke={TONES[tone][3]} strokeWidth="11" strokeLinecap="round" />
      <rect x="-24" y="-40" width="48" height="36" rx="16" fill={fill(tone)} />
      <ellipse cx="-15" cy="-5" rx="15" ry="9" fill="#0f6352" /><ellipse cx="15" cy="-5" rx="15" ry="9" fill="#0f6352" />
      <Slab x={-47} y={-101} w={94} h={66} r={25} d={5} t={tone} />
      <path d="M-34-88q6-8 18-8h14" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".7" />
      <rect x="-37" y="-91" width="74" height="46" rx="16" fill="#0c3f38" />
      <path d="M-28-82q4-5 12-5" fill="none" stroke="#7fc9cf" strokeWidth="3" strokeLinecap="round" opacity=".7" />
      <ellipse cx="-15" cy="-70" rx="5" ry="8" fill="#fffad9" /><ellipse cx="15" cy="-70" rx="5" ry="8" fill="#fffad9" />
      <path d="m-28-55 3-5m3 5 3-5m38 5 3-5m3 5 3-5" stroke="#ff9b7a" strokeWidth="2.6" strokeLinecap="round" />
      {FACE[mood]}
      {children}
      <circle cx={left[0]} cy={left[1]} r="9" fill="#0f6352" /><circle cx={right[0]} cy={right[1]} r="9" fill="#0f6352" />
    </G>
  );
}

/** Open laptop. Children draw on the screen, which spans -80..80 by -50..44. */
export const Laptop = ({ x, y, s = 1, screen = 'url(#nqh-glass)', children }) => (
  <G x={x} y={y} s={s}>
    <Shade x={0} y={6} w={116} />
    <Slab x={-92} y={-134} w={184} h={122} r={13} d={4} />
    <rect x="-86" y="-128" width="172" height="106" rx="9" fill="#164943" />
    <rect x="-80" y="-122" width="160" height="94" rx="5" fill={screen} />
    <G y={-72}>{children}</G>
    <path d="M-112 0h224v3q0 8-12 8h-200q-12 0-12-8Z" fill="#356a63" />
    <path d="M-90-14H90l22 13q2 4-6 4h-212q-8 0-6-4Z" fill="url(#nqh-edge)" />
    <path d="M-26 0h52" stroke="#64ad9a" strokeWidth="4" strokeLinecap="round" />
    <path d="M-80-9H80M-86-5H86" stroke="#64ad9a" strokeWidth="2" strokeDasharray="7 3" opacity=".75" />
  </G>
);
/** Desktop monitor. Children draw on the screen, which spans -92..92 by -56..56. */
export const Monitor = ({ x, y, s = 1, screen = '#0c3f38', children }) => (
  <G x={x} y={y} s={s}>
    <Shade x={0} y={2} w={70} />
    <path d="M-14-34h28l5 30h-38Z" fill="#7fbfae" /><Slab x={-44} y={-9} w={88} h={9} r={4} d={4} />
    <Slab x={-104} y={-162} w={208} h={132} r={13} d={5} />
    <rect x="-96" y="-154" width="192" height="116" rx="7" fill={screen} />
    <G y={-96}>{children}</G>
  </G>
);
/** Phone. Children draw on the screen, which spans -30..30 by -52..52. */
export const Phone = ({ x, y, s = 1, r = 0, screen = 'url(#nqh-glass)', t = 'edge', children }) => (
  <G x={x} y={y} s={s} r={r}>
    <Slab x={-38} y={-68} w={76} h={136} r={14} d={5} t={t} />
    <rect x="-32" y="-61" width="64" height="122" rx="9" fill="#164943" /><rect x="-30" y="-52" width="60" height="104" rx="4" fill={screen} />
    <path d="M-7-56.500H7" stroke="#7fb2a4" strokeWidth="2.6" strokeLinecap="round" />{children}
  </G>
);
/** Front view of rack units. */
export const Servers = ({ x, y, s = 1, n = 3, t = 'edge', led = '#74ffc7' }) => (
  <G x={x} y={y} s={s}>{Array.from({ length: n }, (_, i) => (
    <Slab key={i} x={-56} y={-(n - i) * 33} w={112} h={27} r={7} d={4} t={t}><rect x="7" y="5" width="98" height="17" rx="4.500" fill="#184f48" /><circle cx="18" cy="13.500" r="3.800" fill={led} /><circle cx="30" cy="13.500" r="3" fill="#ffdb57" /><path d="M58 13.500h36M44 13.500h3" stroke="#7fb2a4" strokeWidth="3.500" strokeLinecap="round" /></Slab>
  ))}</G>
);
export const Router = ({ x, y, s = 1, t = 'mint', mood = 'smile' }) => (
  <G x={x} y={y} s={s}>
    <Shade x={0} y={3} w={64} />
    <g strokeLinecap="round"><path d="M-40-40-50-82M40-40l10-42" stroke={under(t)} strokeWidth="12" /><path d="M-40-42-50-84M40-42l10-42" stroke={TONES[t][3]} strokeWidth="9" /></g>
    <Slab x={-58} y={-52} w={116} h={46} r={16} d={6} t={t} /><rect x="-47" y="-43" width="94" height="28" rx="11" fill={INK} />
    <g stroke="#fffad9" strokeWidth="4.500" strokeLinecap="round" fill="none"><path d="M-16-33v6m32-6v6" /><path d={mood === 'smile' ? 'M-6-25q6 6 12 0' : 'M-6-22q6-6 12 0'} /></g>
    <circle cx="35" cy="-29" r="2.800" fill={mood === 'smile' ? '#74ffc7' : '#ff9b7a'} />
  </G>
);
/** Front view of a switch. lit maps port position to a tone. */
export const Switch = ({ x, y, s = 1, ports = 8, lit = [], t = 'edge' }) => {
  const w = ports * 27 + 46;
  return (
    <G x={x} y={y} s={s}><Shade x={0} y={5} w={w / 2} /><Slab x={-w / 2} y={-50} w={w} h={46} r={10} d={6} t={t}>
      <rect x="7" y="7" width={w - 14} height="32" rx="6" fill="#184f48" /><circle cx="19" cy="17" r="3.500" fill="#74ffc7" /><circle cx="19" cy="29" r="3.500" fill="#ffdb57" />
      {Array.from({ length: ports }, (_, i) => <path key={i} transform={`translate(${33 + i * 27} 13)`} d="M0 5h5V0h10v5h5v16H0Z" fill={lit[i] ? TONES[lit[i]][3] : '#06302a'} stroke="#7fb2a4" strokeWidth="1.800" strokeLinejoin="round" />)}
    </Slab></G>
  );
};
export const AccessPoint = ({ x, y, s = 1, t = 'edge', led = '#22b682', waves = '#059873' }) => (
  <G x={x} y={y} s={s}>
    <Shade x={0} y={3} w={50} />
    <path d="M-52-18q0 20 52 20t52-20v-8h-104Z" fill={under(t)} /><ellipse cy="-28" rx="52" ry="19" fill={fill(t)} /><ellipse cy="-31" rx="34" ry="11" fill="#fff" opacity=".55" /><circle cy="-31" r="5" fill={led} />
    <Line d="M-15-60q15-13 30 0M-29-76q29-25 58 0M-43-92q43-37 86 0" c={waves} w="7" />
  </G>
);
export const Cloud = ({ x, y, s = 1, t = 'white', children }) => {
  const d = 'M-72 30q-30 0-30-27 0-24 25-27 4-34 39-34 14-24 43-18 27 6 31 31 38-3 42 29 24 3 24 25 0 21-27 21Z';
  return <G x={x} y={y} s={s}><path d={d} transform="translate(0 7)" fill={under(t)} opacity={t === 'white' ? 0.75 : 1} /><path d={d} fill={fill(t)} /><path d="M-68-22q6-25 30-25M4-64q24-4 32 14" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".8" />{children}</G>;
};

export const Shield = ({ x, y, s = 1, t = 'mint', children }) => {
  const d = 'M0-52q22 11 44 11v34q0 40-44 58-44-18-44-58v-34q22 0 44-11Z';
  return <G x={x} y={y} s={s}><path d={d} transform="translate(0 6)" fill={under(t)} /><path d={d} fill={fill(t)} /><path d="M-33-31q16-2 30-8" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".75" />{children || <Line d="m-18 0 13 14 25-28" w="9" />}</G>;
};
export const Lock = ({ x, y, s = 1, r = 0, t = 'gold', open }) => (
  <G x={x} y={y} s={s} r={r}>
    <g fill="none" strokeLinecap="round" transform={open ? 'rotate(-28 18 -8)' : undefined}><path d="M-19-6v-18a19 19 0 0 1 38 0v18" stroke="#6d827c" strokeWidth="12" /><path d="M-19-6v-18a19 19 0 0 1 38 0v18" stroke="#dbe8e4" strokeWidth="7" /></g>
    <Slab x={-36} y={-8} w={72} h={50} r={12} d={6} t={t} /><path d="M-26 1h16" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".7" /><circle cy="13" r="7" fill="#4b3300" /><path d="M0 16v11" stroke="#4b3300" strokeWidth="6" strokeLinecap="round" />
  </G>
);
export const Key = ({ x, y, s = 1, r = 0, t = 'gold' }) => <G x={x} y={y} s={s} r={r}>{[[under(t), 4], [TONES[t][3], 0]].map(([c, dy]) => <g key={dy} transform={`translate(0 ${dy})`} fill="none" stroke={c} strokeWidth="10" strokeLinejoin="round"><circle cx="-26" r="16" /><path d="M-10 0h56M28 0v15M44 0v19" strokeLinecap="round" /></g>)}</G>;
export const Badge = ({ x, y, s = 1, r = 0, t = 'sky' }) => (
  <G x={x} y={y} s={s} r={r}><path d="M-6-58-26-130M6-58l20-72" stroke={under('coral')} strokeWidth="8" /><Slab x={-13} y={-66} w={26} h={16} r={5} d={3} t="gold" /><Slab x={-42} y={-54} w={84} h={112} r={12} d={6} t="white" /><path d="M-42-42q0-12 12-12h60q12 0 12 12v14h-84Z" fill={fill(t)} /><circle cy="-8" r="15" fill={TONES[t][3]} /><path d="M-25 29q2-21 25-21t25 21Z" fill={under(t)} /><path d="M-24 42h30" stroke={INK} strokeWidth="5" strokeLinecap="round" /><circle cx="22" cy="42" r="5" fill="#22b682" /></G>
);
/** Paper page, centred. */
export const Doc = ({ x, y, s = 1, r = 0, t = 'white', lines = 4, children }) => (
  <G x={x} y={y} s={s} r={r}><Slab x={-42} y={-54} w={84} h={108} r={9} d={5} t={t} />{children || Array.from({ length: lines }, (_, i) => <path key={i} d={`M-28 ${-34 + i * 19}h${i % 2 ? 38 : 56}`} stroke={i ? '#9cc9bb' : INK} strokeWidth={i ? 6 : 8} strokeLinecap="round" />)}</G>
);
/** Clipboard with one row per mark: 1 is done, 0 is open, -1 is failed. */
export const Clipboard = ({ x, y, s = 1, r = 0, marks = [1, 1, 0], t = 'coral' }) => (
  <G x={x} y={y} s={s} r={r}><Slab x={-54} y={-70} w={108} h={140} r={12} d={7} t={t} /><rect x="-44" y="-56" width="88" height="116" rx="5" fill="#fff" /><Slab x={-22} y={-78} w={44} h={20} r={7} d={3} t="edge" />
    {marks.map((mark, i) => <G key={i} x={-27} y={-34 + i * 27}><rect x="-9" y="-9" width="18" height="18" rx="5" fill={mark > 0 ? '#22b682' : mark < 0 ? '#f27a52' : '#dcefe8'} />{mark !== 0 && <Line d={mark > 0 ? 'm-5 0 4 4 6-8' : 'm-4-4 8 8m0-8-8 8'} c="#fff" w="3" />}<path d={`M19 0h${i % 2 ? 26 : 40}`} stroke="#9cc9bb" strokeWidth="6" strokeLinecap="round" /></G>)}</G>
);
export const Magnifier = ({ x, y, s = 1, r = 0, children }) => (
  <G x={x} y={y} s={s} r={r}><path d="m27 31 34 38" stroke={under('gold')} strokeWidth="17" strokeLinecap="round" /><path d="m27 28 34 38" stroke="#f9c646" strokeWidth="13" strokeLinecap="round" /><circle r="42" fill="#d9fff3" opacity=".86" />{children}<circle r="42" fill="none" stroke="#356a63" strokeWidth="11" cy="2" /><circle r="42" fill="none" stroke="#b4e0d3" strokeWidth="8" /><path d="M-27-8q4-17 20-21" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" /></G>
);
export const Gear = ({ x, y, s = 1, r = 0, t = 'edge' }) => (
  <G x={x} y={y} s={s} r={r}>{[[under(t), 5], [TONES[t][3], 0]].map(([c, dy]) => <g key={dy} transform={`translate(0 ${dy})`}><circle r="27" fill={c} /><g stroke={c} strokeWidth="14" strokeLinecap="round"><path d="M0-32V32M-32 0H32M-23-23 23 23M23-23-23 23" /></g></g>)}<circle r="12" fill={INK} /></G>
);
/** The bug stands for malware. */
export const Bug = ({ x, y, s = 1, r = 0, t = 'coral' }) => (
  <G x={x} y={y} s={s} r={r}><Line d="M-22-8-38-20M-24 8h-18M-22 22l-15 13M22-8l16-12M24 8h18M22 22l15 13M-9-32l-9-15M9-32l9-15" c={under(t)} w="6" /><ellipse cy="12" rx="27" ry="31" fill={under(t)} /><ellipse cy="8" rx="27" ry="31" fill={fill(t)} /><path d="M0-16v54" stroke={under(t)} strokeWidth="4" /><path d="M-23-14q4-23 23-23t23 23q-23 10-46 0Z" fill={INK} /><path d="m-13-25 8 5m18-5-8 5" stroke="#ffe48a" strokeWidth="4" strokeLinecap="round" /></G>
);
export const Clock = ({ x, y, s = 1, t = 'sky', hands = 'M0 0v-25M0 0l17 10' }) => <G x={x} y={y} s={s}><circle r="46" cy="6" fill={under(t)} /><circle r="46" fill={fill(t)} /><circle r="35" fill="#fff" /><path d="M0-29v4M0 25v4M-29 0h4M25 0h4" stroke="#9cc9bb" strokeWidth="4" strokeLinecap="round" /><Line d={hands} w="6" /><circle r="5" fill="#f27a52" /></G>;
export const Mark = ({ x, y, s = 1, ok = true }) => <G x={x} y={y} s={s}><circle r="18" cy="4" fill={under(ok ? 'mint' : 'coral')} /><circle r="18" fill={ok ? '#22b682' : '#f27a52'} /><Line d={ok ? 'm-8 0 6 7 10-13' : 'm-6-6 12 12m0-12L-6 6'} c="#fff" w="5" /></G>;
export const Bubble = ({ x, y, w = 110, h = 60, t = 'white', flip, children }) => <G x={x} y={y}><path d={flip ? `M${w / 2 - 34} ${h / 2 - 4}l22 24 2-26` : `M${34 - w / 2} ${h / 2 - 4}l-22 24-2-26`} fill={under(t)} /><Slab x={-w / 2} y={-h / 2} w={w} h={h} r={18} d={5} t={t} />{children}</G>;
export const Mail = ({ x, y, s = 1, r = 0, t = 'white' }) => <G x={x} y={y} s={s} r={r}><Slab x={-46} y={-31} w={92} h={62} r={9} d={5} t={t} /><Line d="m-38-22 38 30 38-30" c={under(t)} w="5" /></G>;
export const Folder = ({ x, y, s = 1, t = 'gold' }) => <G x={x} y={y} s={s}><path d="M-46-28q0-8 8-8h22l9 10h45q8 0 8 8v46h-92Z" fill={under(t)} /><Slab x={-46} y={-18} w={92} h={50} r={8} d={5} t={t} /></G>;
export const Desk = ({ y = 258 }) => <g><path d={`M70 ${y}h500l34 22H36Z`} fill="#b4e0d3" /><path d={`M36 ${y + 22}h568v10q0 5-6 5H42q-6 0-6-5Z`} fill="#4e9484" /></g>;
export const Person = ({ x, y, s = 1, t = 'violet', skin = '#c98558', hair = '#4a2d22', children }) => (
  <G x={x} y={y} s={s}><Shade x={0} y={2} w={42} /><path d="M-38 0v-24q0-30 38-30t38 30V0Z" fill={under(t)} /><path d="M-38-4v-22q0-30 38-30t38 30v22Z" fill={fill(t)} /><path d="M-11-62h22v12q-11 11-22 0Z" fill={skin} /><rect x="-25" y="-108" width="50" height="50" rx="23" fill={skin} /><path d="M-28-80q-4-34 28-34t28 34q-8-4-10-15-20 11-40-1-1 12-6 16Z" fill={hair} /><path d="M-9-82v4m18-4v4" stroke="#2b1710" strokeWidth="4.500" strokeLinecap="round" /><path d="M-6-70q6 5 12 0" fill="none" stroke="#2b1710" strokeWidth="3" strokeLinecap="round" />{children}</G>
);

export const Arrow = ({ from: [x1, y1], to: [x2, y2], c = '#f27a52', w = 6, dash }) => {
  const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  return <g><path d={`M${x1} ${y1}L${x2} ${y2}`} stroke={c} strokeWidth={w} strokeLinecap="round" strokeDasharray={dash} /><path transform={`translate(${x2} ${y2}) rotate(${angle})`} d="M-9-10 5 0-9 10" fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" /></g>;
};
export const Chip = ({ x, y, s = 1, t = 'dark', label, children }) => (
  <G x={x} y={y} s={s}><path d="M-22-44v88M-7-44v88M8-44v88M23-44v88M-44-22h88M-44-7h88M-44 8h88M-44 23h88" stroke="#dc9f1c" strokeWidth="6" strokeLinecap="round" /><Slab x={-36} y={-36} w={72} h={72} r={9} d={5} t={t} /><rect x="-24" y="-24" width="48" height="48" rx="6" fill="#fff" opacity=".16" />{label && <Txt size="19" color={t === 'dark' ? '#b9ffde' : INK}>{label}</Txt>}{children}</G>
);
export const Ram = ({ x, y, s = 1, r = 0, w = 220, t = 'mint', notch = 0.55 }) => (
  <G x={x} y={y} s={s} r={r}><Slab x={-w / 2} y={-30} w={w} h={54} r={5} d={5} t={t} />{Array.from({ length: Math.floor((w - 20) / 34) }, (_, i) => <rect key={i} x={-w / 2 + 12 + i * 34} y="-20" width="26" height="25" rx="3" fill="#0c3f38" />)}<path d={`M${8 - w / 2} 20h${w - 16}`} stroke="#fbcf5a" strokeWidth="9" strokeDasharray="5 3" /><rect x={-w / 2 + w * notch} y="12" width="9" height="20" rx="3" fill="#e3f5ec" /></G>
);
export const HardDrive = ({ x, y, s = 1, r = 0, children }) => (
  <G x={x} y={y} s={s} r={r}><Slab x={-50} y={-66} w={100} h={132} r={10} d={7} t="edge" /><circle cy="-14" r="42" fill="#356a63" /><circle cy="-16" r="40" fill="#e6f6f1" /><path d="M-30-30q10-18 28-19" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" /><circle cy="-16" r="12" fill="#7fbfae" /><circle cy="-16" r="5" fill={INK} /><path d="M33 46 8-4" stroke={INK} strokeWidth="8" strokeLinecap="round" /><circle cx="33" cy="46" r="9" fill="#f9c646" />{children}</G>
);
export const Ssd = ({ x, y, s = 1, r = 0, t = 'dark' }) => <G x={x} y={y} s={s} r={r}><Slab x={-80} y={-20} w={160} h={40} r={5} d={5} t={t} /><rect x="-62" y="-13" width="38" height="26" rx="3" fill="#86bdf5" /><rect x="-16" y="-13" width="38" height="26" rx="3" fill="#86bdf5" /><rect x="30" y="-10" width="20" height="20" rx="3" fill="#b5a2f3" /><path d="M76-15v30" stroke="#fbcf5a" strokeWidth="9" strokeDasharray="4 2.500" /></G>;
export const Fan = ({ x, y, s = 1, t = 'edge' }) => (
  <G x={x} y={y} s={s}><Slab x={-44} y={-44} w={88} h={88} r={14} d={7} t={t} /><circle r="37" fill="#164943" />{[0, 60, 120, 180, 240, 300].map((r) => <path key={r} transform={`rotate(${r})`} d="M2-8q5-22 20-21 9 10-10 25Z" fill="#86bdf5" />)}<circle r="11" fill="#f9c646" /></G>
);
export const Printer = ({ x, y, s = 1, t = 'edge', paper, children }) => (
  <G x={x} y={y} s={s}><Shade x={0} y={4} w={90} /><path d="M-46-96v-48h92v48Z" fill="#fff" stroke="#b4d8cc" strokeWidth="3" /><Slab x={-80} y={-104} w={160} h={94} r={16} d={8} t={t} /><path d="M-64-92h92" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".7" /><circle cx="56" cy="-86" r="6" fill="#22b682" /><rect x="-56" y="-62" width="112" height="17" rx="8" fill="#0c3f38" /><path d="M-46-54h92v54q-46 12-92 0Z" fill="#fff" stroke="#b4d8cc" strokeWidth="3" />{paper || <path d="M-32-36h54M-32-22h64M-32-8h40" stroke="#86bdf5" strokeWidth="6" strokeLinecap="round" />}{children}</G>
);
export const Camera = ({ x, y, s = 1, flip }) => <G x={x} y={y} s={s}><g transform={flip ? 'scale(-1 1)' : undefined}><path d="M-40-36v52M-40-8h26" stroke="#356a63" strokeWidth="10" strokeLinecap="round" /><g transform="rotate(16)"><Slab x={-28} y={-28} w={78} h={34} r={10} d={5} t="white" /><rect x="40" y="-25" width="18" height="29" rx="6" fill={INK} /><circle cx="-14" cy="-11" r="4" fill="#f27a52" /></g></g></G>;
export const Toolbox = ({ x, y, s = 1, t = 'coral' }) => <G x={x} y={y} s={s}><Shade x={0} y={6} w={90} /><path d="M-28-80v-18q0-10 10-10h36q10 0 10 10v18" fill="none" stroke={INK} strokeWidth="9" /><Slab x={-78} y={-82} w={156} h={78} r={12} d={8} t={t} /><path d="M-78-48H78" stroke={under(t)} strokeWidth="5" /><rect x="-40" y="-57" width="16" height="20" rx="4" fill="#fbcf5a" /><rect x="24" y="-57" width="16" height="20" rx="4" fill="#fbcf5a" /></G>;
export const Battery = ({ x, y, s = 1, r = 0, level = 0.7, t = 'mint', bolt }) => <G x={x} y={y} s={s} r={r}><rect x="50" y="-12" width="12" height="26" rx="4" fill="#356a63" /><Slab x={-54} y={-28} w={106} h={56} r={12} d={5} t="edge" /><rect x="-45" y="-19" width="88" height="38" rx="6" fill={INK} /><rect x="-41" y="-15" width={80 * level} height="30" rx="4" fill={TONES[t][3]} />{bolt && <path d="M4-24-14 4H0l-5 22L16-5H2Z" fill="#ffe48a" stroke={INK} strokeWidth="3" strokeLinejoin="round" />}</G>;
export const Rj45 = ({ x, y, s = 1, r = 0, t = 'glass', cable = 'sky' }) => <G x={x} y={y} s={s} r={r}><Cable d="M0 26v60" t={cable} w={22} /><rect x="-27" y="-34" width="54" height="70" rx="7" fill="#7fbfae" /><rect x="-27" y="-38" width="54" height="70" rx="7" fill={t === 'glass' ? 'url(#nqh-glass)' : fill(t)} />{['#f7a277', '#ffdb57', '#4cd3a0', '#86bdf5', '#b5a2f3', '#f27a52', '#fbcf5a', '#1fa67a'].map((c, i) => <path key={c} d={`M${-21 + i * 6}-34v42`} stroke={c} strokeWidth="4" />)}<rect x="-14" y="10" width="28" height="18" rx="4" fill="#fff" opacity=".8" /></G>;
/** Handheld tester. Children draw on the screen, which spans -32..32 by -24..24. */
export const Tester = ({ x, y, s = 1, r = 0, t = 'gold', children }) => <G x={x} y={y} s={s} r={r}><Slab x={-46} y={-76} w={92} h={152} r={18} d={8} t={t} /><rect x="-36" y="-64" width="72" height="56" rx="8" fill="#0c3f38" /><G y={-36}>{children}</G><circle cy="28" r="23" fill={INK} /><path d="M0 28 12 13" stroke="#ffe48a" strokeWidth="6" strokeLinecap="round" /><circle cx="-30" cy="60" r="6" fill="#f27a52" /><circle cx="30" cy="60" r="6" fill="#0c3f38" /></G>;
export const Bars = ({ x = 0, y = 0, s = 1, v = [20, 34, 26, 48], t = ['mint', 'sky', 'gold', 'coral'], w = 18, gap = 8 }) => <G x={x} y={y} s={s}>{v.map((h, i) => <rect key={i} x={i * (w + gap)} y={-h} width={w} height={h} rx="4" fill={TONES[t[i % t.length]][3]} />)}</G>;
/** Application window, centred. Children draw from its centre. */
export const Window = ({ x = 0, y = 0, s = 1, w = 150, h = 100, t = 'sky', body = '#fff', children }) => <G x={x} y={y} s={s}><Slab x={-w / 2} y={-h / 2} w={w} h={h} r={10} d={6} t={t} /><path d={`M${-w / 2 + 4} ${22 - h / 2}h${w - 8}v${h - 33}q0 7-7 7h${22 - w}q-7 0-7-7Z`} fill={body} /><g transform={`translate(${12 - w / 2} ${11 - h / 2})`}><circle r="4" fill="#f27a52" /><circle cx="12" r="4" fill="#ffdb57" /><circle cx="24" r="4" fill="#22b682" /></g>{children}</G>;
export const Toggle = ({ x, y, on = true }) => <G x={x} y={y}><rect x="-20" y="-11" width="40" height="22" rx="11" fill={on ? '#22b682' : '#9cb5ad'} /><circle cx={on ? 9 : -9} r="8" fill="#fff" /></G>;
export const Calendar = ({ x, y, s = 1, r = 0, day = 8, t = 'coral' }) => <G x={x} y={y} s={s} r={r}><Slab x={-48} y={-46} w={96} h={96} r={12} d={6} t="white" /><path d="M-48-34q0-12 12-12h72q12 0 12 12v14h-96Z" fill={fill(t)} /><path d="M-24-54v16M24-54v16" stroke={INK} strokeWidth="7" strokeLinecap="round" />{Array.from({ length: 12 }, (_, i) => <rect key={i} x={-38 + (i % 4) * 20} y={-10 + Math.floor(i / 4) * 18} width="14" height="12" rx="3" fill={i === day ? '#22b682' : '#dcefe8'} />)}</G>;
export const Bin = ({ x, y, s = 1, t = 'mint', children }) => <G x={x} y={y} s={s}><Shade x={0} y={4} w={48} /><path d="M-42-76h84l-8 78h-68Z" fill={under(t)} /><path d="M-42-80h84l-8 78h-68Z" fill={fill(t)} /><Slab x={-50} y={-92} w={100} h={14} r={6} d={4} t={t} />{children || <path d="M-16-60v42M0-60v42M16-60v42" stroke={under(t)} strokeWidth="5" strokeLinecap="round" />}</G>;
export const Extinguisher = ({ x, y, s = 1 }) => <G x={x} y={y} s={s}><Shade x={0} y={3} w={30} /><path d="M6-96q34 0 32 44" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" /><path d="m31-54 14 0 4 18-22 0Z" fill={INK} /><path d="M-14-94h30M-12-104h26" stroke="#356a63" strokeWidth="8" strokeLinecap="round" /><Slab x={-24} y={-86} w={48} h={84} r={18} d={5} t="coral" /><rect x="-16" y="-58" width="32" height="28" rx="4" fill="#fff" /><path d="M0-53q10 9 5 16-5 5-10 0-5-7 5-16Z" fill="#f27a52" /></G>;
export const Code = ({ x = 0, y = 0, s = 1, rows = [[30, 50], [10, 60, 20], [40, 24], [16, 40]] }) => <G x={x} y={y} s={s}>{rows.map((row, i) => { let at = 0; return row.map((w, k) => { const start = at; at += w + 8; return <path key={`${i}-${k}`} d={`M${start} ${i * 15}h${w}`} stroke={['#74ffc7', '#ffdb57', '#86bdf5', '#f7a277'][(i + k) % 4]} strokeWidth="6" strokeLinecap="round" />; }); })}</G>;
export const Gauge = ({ x = 0, y = 0, s = 1, v = 0.6 }) => <G x={x} y={y} s={s}><path d="M-40 0a40 40 0 0 1 80 0" fill="none" stroke="#0c3f38" strokeWidth="22" strokeLinecap="round" /><path d="M-40 0a40 40 0 0 1 20-34.600" fill="none" stroke="#22b682" strokeWidth="14" strokeLinecap="round" /><path d="M-16-36.700a40 40 0 0 1 32 0" fill="none" stroke="#ffdb57" strokeWidth="14" /><path d="M20-34.600a40 40 0 0 1 20 34.600" fill="none" stroke="#f27a52" strokeWidth="14" strokeLinecap="round" /><path d="M0 0v-30" transform={`rotate(${v * 180 - 90})`} stroke={INK} strokeWidth="7" strokeLinecap="round" /><circle r="8" fill={INK} /></G>;
export const Scale = ({ x, y, s = 1, tilt = 0, left, right }) => { const dy = tilt * 2; return <G x={x} y={y} s={s}><Shade x={0} y={4} w={60} /><Slab x={-42} y={-12} w={84} h={12} r={6} d={5} t="edge" /><path d="M0-8v-120" stroke="#356a63" strokeWidth="11" strokeLinecap="round" /><path d={`M-96 ${-118 + dy}L96 ${-118 - dy}`} stroke="#dc9f1c" strokeWidth="11" strokeLinecap="round" /><circle cy="-118" r="10" fill="#fbcf5a" />{[[-96, dy, left], [96, -dy, right]].map(([cx, o, item]) => <G key={cx} x={cx} y={-118 + o}><path d="m0 0-32 56M0 0l32 56" stroke="#7fbfae" strokeWidth="4" /><path d="M-42 56h84q-8 24-42 24t-42-24Z" fill="url(#nqh-gold)" /><G y={54}>{item}</G></G>)}</G>; };
/** Brick wall, standing on y. */
export const Wall = ({ x, y, s = 1, w = 90, h = 120 }) => { const rows = Math.floor(h / 24); return <G x={x} y={y} s={s}><Shade x={0} y={6} w={w * 0.7} /><Slab x={-w / 2} y={-h} w={w} h={h} r={6} d={7} t="dark" />{Array.from({ length: rows }, (_, i) => { const cut = i % 2 ? w * 0.3 : w * 0.6; return <g key={i}><rect x={-w / 2 + 4} y={-h + 4 + i * 24} width={cut - 6} height="18" rx="4" fill={i % 3 ? '#f79a77' : '#ffc2a8'} /><rect x={-w / 2 + cut + 2} y={-h + 4 + i * 24} width={w - cut - 6} height="18" rx="4" fill={i % 2 ? '#ffc2a8' : '#f27a52'} /></g>; })}</G>; };
export const Door = ({ x, y, s = 1, t = 'sky', open, children }) => <G x={x} y={y} s={s}><Shade x={0} y={5} w={60} /><Slab x={-50} y={-152} w={100} h={150} r={10} d={6} t="dark" />{open ? <><rect x="-40" y="-142" width="80" height="140" rx="4" fill="#ffe48a" /><path d="M-40-142 4-126V10l-44-12Z" fill={fill(t)} /><circle cx="-5" cy="-58" r="5" fill="#fbcf5a" /></> : <><rect x="-40" y="-142" width="80" height="140" rx="4" fill={fill(t)} /><rect x="-26" y="-128" width="52" height="46" rx="5" fill="#ecfffd" /><circle cx="27" cy="-58" r="6" fill="#fbcf5a" /></>}{children}</G>;
export const Dish = ({ x, y, s = 1 }) => <G x={x} y={y} s={s}><path d="M-6-34-26 0h52Z" fill="#356a63" /><g transform="translate(0 -52) rotate(-35)"><ellipse rx="50" ry="22" cy="4" fill="#356a63" /><ellipse rx="50" ry="22" fill="#f4fff9" /><ellipse rx="34" ry="12" fill="#b4e0d3" /><path d="M0 0v-44" stroke="#356a63" strokeWidth="6" /><circle cy="-46" r="8" fill="#f27a52" /></g></G>;
export const Tower = ({ x, y, s = 1 }) => <G x={x} y={y} s={s}><Shade x={0} y={3} w={40} /><path d="M0-150-28 0M0-150 28 0M-9-100h18M-16-64 22-32M16-64-22-32M-22-32h44" stroke="#356a63" strokeWidth="7" strokeLinecap="round" /><circle cy="-152" r="9" fill="#f27a52" /><Line d="M18-172q14 20 0 40M-18-172q-14 20 0 40M34-186q24 34 0 68M-34-186q-24 34 0 68" c="#059873" w="6" /></G>;
export const Tag = ({ x, y, children, t = 'white', size = 18, w }) => { const width = w || String(children).length * size * 0.62 + 22; return <G x={x} y={y}><Slab x={-width / 2} y={-size * 0.85} w={width} h={size * 1.7} r={size * 0.6} d={4} t={t} /><Txt size={size} color={t === 'dark' ? '#b9ffde' : INK}>{children}</Txt></G>; };
export const Mug = ({ x, y, s = 1, t = 'coral' }) => <G x={x} y={y} s={s}><path d="M17-24q20 0 18 12T14-2" fill="none" stroke={under(t)} strokeWidth="7" /><Slab x={-20} y={-32} w={40} h={32} r={8} d={3} t={t} /></G>;

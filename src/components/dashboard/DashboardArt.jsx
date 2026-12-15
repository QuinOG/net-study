import React from 'react';

// Device artwork from docs/redesign/dashboard/index.html (direction B).
// Gradient ids carry an `nqd-` prefix so they never collide with other page art.

const LAPTOP = '<rect x="12" y="8" width="56" height="42" rx="7" fill="#194e4a"/><rect x="13" y="7" width="54" height="41" rx="6" fill="url(#nqd-edge)"/><rect x="16" y="10" width="48" height="34" rx="4" fill="#164943"/><rect x="19" y="13" width="42" height="28" rx="2.5" fill="url(#nqd-glass)"/><path d="M19 15q0-2 2-2h38q2 0 2 2v4H19" fill="#fff"/><g stroke="#3fa88b" stroke-width="2" stroke-linecap="round"><path d="M22 16h.2m3 0h.2m3 0h.2"/></g><path d="M23 36l9-9 6 5 7-8 12 12" fill="#44ae91"/><circle cx="29" cy="24" r="2.6" fill="#ffc532"/><path d="M5 53h70v1q0 5-6 5H11q-6 0-6-5Z" fill="#44837a"/><path d="M13 47h54l8 6q1 2-3 2H8q-4 0-3-2Z" fill="url(#nqd-edge)"/><path d="M32 54h16" stroke="#64ad9a" stroke-width="2"/>';
const ROUTER = '<g stroke="#13735a" stroke-linecap="round" stroke-width="6"><path d="M19 38 13 14m48 24 6-24"/></g><g stroke="#4bd59c" stroke-width="5" stroke-linecap="round"><path d="m19 37-4-16m46 16 4-16"/></g><rect x="9" y="31" width="62" height="27" rx="10" fill="#06674f"/><rect x="9" y="27" width="62" height="28" rx="10" fill="url(#nqd-mint)"/><rect x="14" y="33" width="52" height="17" rx="7" fill="#0c4d42"/><g stroke="#fffad9" stroke-width="3" stroke-linecap="round" fill="none"><path d="M29 39v4m22-4v4m-14 0q3 4 6 0"/></g><path d="M29 11q11-10 22 0M34 17q6-6 12 0m-6 5h.2" fill="none" stroke="#059873" stroke-width="3.7" stroke-linecap="round"/>';
const SERVER = [4, 22, 40].map((y) => `<g transform="translate(13 ${y})"><rect y="2" width="54" height="18" rx="5" fill="#356a63"/><rect width="54" height="17" rx="5" fill="url(#nqd-edge)"/><rect x="4" y="3" width="46" height="11" rx="3" fill="#184f48"/><circle cx="11" cy="8.5" r="2.4" fill="#74ffc7"/><circle cx="18" cy="8.5" r="1.8" fill="#ffdb57"/><path d="M33 8.5h11" stroke="#7fb2a4" stroke-width="2" stroke-linecap="round"/></g>`).join('');

const DEVICE = {
  laptop: LAPTOP,
  port: SERVER,
  protocol: ROUTER,
  subnet: '<rect x="8" y="14" width="64" height="46" rx="9" fill="#2e5f8f"/><rect x="8" y="10" width="64" height="46" rx="9" fill="url(#nqd-sky)"/><rect x="13" y="15" width="54" height="36" rx="6" fill="#163e66"/><rect x="17" y="19" width="22" height="13" rx="3" fill="#74ffc7"/><rect x="41" y="19" width="22" height="13" rx="3" fill="#ffdb57"/><rect x="17" y="34" width="22" height="13" rx="3" fill="#ff9b7a"/><rect x="41" y="34" width="22" height="13" rx="3" fill="#b9a6ff"/><path d="M40 4v8" stroke="#2e5f8f" stroke-width="3" stroke-linecap="round"/><circle cx="40" cy="4" r="3" fill="#ffc532"/>',
  acronym: '<rect x="22" y="6" width="44" height="34" rx="6" fill="#a24b2d" transform="rotate(10 44 23)"/><rect x="22" y="4" width="44" height="33" rx="6" fill="url(#nqd-coral)" transform="rotate(10 44 21)"/><rect x="10" y="20" width="50" height="38" rx="7" fill="#356a63"/><rect x="10" y="17" width="50" height="38" rx="7" fill="url(#nqd-edge)"/><rect x="15" y="22" width="40" height="28" rx="4" fill="#fff"/><g stroke-linecap="round"><path d="M20 31h22" stroke="#0c4d42" stroke-width="4"/><path d="M20 39h30M20 45h18" stroke="#9cc9bb" stroke-width="2.5"/></g><circle cx="49" cy="31" r="3" fill="#ffc532"/>',
  command: '<rect x="8" y="10" width="64" height="48" rx="8" fill="#1e3c39"/><rect x="8" y="7" width="64" height="48" rx="8" fill="url(#nqd-edge)"/><rect x="12" y="15" width="56" height="36" rx="5" fill="#0c2f2a"/><path d="M12 15q0-4 4-4h48q4 0 4 4" fill="#d7f3e9"/><g fill="#f27a52"><circle cx="17" cy="11" r="1.6"/></g><circle cx="22" cy="11" r="1.6" fill="#ffc532"/><circle cx="27" cy="11" r="1.6" fill="#44ae91"/><g stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="m19 25 6 5-6 5" stroke="#74ffc7" stroke-width="3"/><path d="M30 36h12" stroke="#ffdb57" stroke-width="3"/><path d="M19 44h26" stroke="#3f7d70" stroke-width="2.5"/></g>',
  'network-topology': '<g stroke="#2c7a68" stroke-width="3.5" stroke-linecap="round"><path d="M40 22 17 46M40 22l23 24M17 46h46"/></g><g><ellipse cx="40" cy="25" rx="13" ry="5" fill="#06674f"/><rect x="27" y="11" width="26" height="14" rx="3" fill="url(#nqd-mint)"/><ellipse cx="40" cy="11" rx="13" ry="5" fill="#c9ffe6"/></g><g><ellipse cx="17" cy="50" rx="11" ry="4.5" fill="#2e5f8f"/><rect x="6" y="38" width="22" height="12" rx="3" fill="url(#nqd-sky)"/><ellipse cx="17" cy="38" rx="11" ry="4.5" fill="#e4f3ff"/></g><g><ellipse cx="63" cy="50" rx="11" ry="4.5" fill="#6b54c4"/><rect x="52" y="38" width="22" height="12" rx="3" fill="url(#nqd-violet)"/><ellipse cx="63" cy="38" rx="11" ry="4.5" fill="#f2edff"/></g><rect x="36" y="43" width="8" height="6" rx="2" transform="rotate(45 40 46)" fill="#ffd455" stroke="#eab031"/>',
  'firewall-rules': '<g transform="translate(6 14)"><rect y="4" width="62" height="42" rx="6" fill="#8f3c22"/><rect width="62" height="42" rx="6" fill="url(#nqd-coral)"/><g stroke="#b9512f" stroke-width="2.2"><path d="M0 14h62M0 28h62M20 0v14M42 0v14M10 14v14M31 14v14M52 14v14M20 28v14M42 28v14"/></g></g><path d="M58 22q8 3 14 3v12q0 11-14 17-14-6-14-17V25q6 0 14-3Z" fill="#06674f"/><path d="M58 20q8 3 14 3v12q0 11-14 17-14-6-14-17V23q6 0 14-3Z" fill="url(#nqd-mint)"/><path d="m52 35 5 5 8-9" stroke="#0c4d42" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  'encryption-challenge': '<path d="M27 30V22a13 13 0 0 1 26 0v8" fill="none" stroke="#7d8f8a" stroke-width="7" stroke-linecap="round"/><path d="M27 30V22a13 13 0 0 1 26 0v8" fill="none" stroke="#d5e3df" stroke-width="4" stroke-linecap="round"/><rect x="16" y="31" width="48" height="31" rx="8" fill="#a46b05"/><rect x="16" y="28" width="48" height="31" rx="8" fill="url(#nqd-gold)"/><circle cx="40" cy="41" r="4.5" fill="#5a3d00"/><path d="M40 43v8" stroke="#5a3d00" stroke-width="4" stroke-linecap="round"/><g fill="#fff8" ><rect x="21" y="32" width="10" height="3" rx="1.5"/></g>',
};

// Lesson keys map to the device that best fits their topic. Unknown keys fall back to the router.
export const LESSON_ART = {
  module1_lesson1: 'laptop',
  module1_lesson2: 'acronym',
  module2_lesson1: 'subnet',
  module2_lesson2: 'protocol',
  module2_lesson3: 'network-topology',
  module2_lesson4: 'command',
  module2_lesson5: 'port',
};

export function DeviceArt({ name, className = 'nq-dash__device' }) {
  const markup = DEVICE[name] || ROUTER;
  // Markup is a static constant above, never user data.
  return <svg aria-hidden="true" className={className} viewBox="0 0 80 68" dangerouslySetInnerHTML={{ __html: markup }} />;
}

export function DeviceDefs() {
  return (
    <svg aria-hidden="true" width="0" height="0" style={{ position: 'absolute' }} focusable="false">
      <defs>
        <linearGradient id="nqd-edge" x2="0" y2="1"><stop stopColor="#effff7" /><stop offset="1" stopColor="#82c7b7" /></linearGradient>
        <linearGradient id="nqd-glass" x2="0" y2="1"><stop stopColor="#b6f7ea" /><stop offset="1" stopColor="#ecfffd" /></linearGradient>
        <linearGradient id="nqd-mint" x2="0" y2="1"><stop stopColor="#9bfacc" /><stop offset="1" stopColor="#22b682" /></linearGradient>
        <linearGradient id="nqd-gold" x2="0" y2="1"><stop stopColor="#ffe48a" /><stop offset="1" stopColor="#f2b01e" /></linearGradient>
        <linearGradient id="nqd-coral" x2="0" y2="1"><stop stopColor="#ffc2a8" /><stop offset="1" stopColor="#f27a52" /></linearGradient>
        <linearGradient id="nqd-sky" x2="0" y2="1"><stop stopColor="#c4e4ff" /><stop offset="1" stopColor="#5a9ef0" /></linearGradient>
        <linearGradient id="nqd-violet" x2="0" y2="1"><stop stopColor="#e2d6ff" /><stop offset="1" stopColor="#9179e8" /></linearGradient>
      </defs>
    </svg>
  );
}

const ICONS = {
  arrow: <path d="M4 12h16m-7-7 7 7-7 7" />,
  check: <path d="m4 12 5 5L20 6" />,
  flame: <path d="M12 3c.5 3.5 5 5.5 5 10.5A5 5 0 0 1 7 13.5c0-2 1-3.5 2-4.5.2 1.6 1 2.6 2 3 0-3.5-.5-6 1-9Z" />,
  shield: <path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6Z" />,
};

export function Icon({ name, className = 'nq-dash__icon' }) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
      {ICONS[name]}
    </svg>
  );
}

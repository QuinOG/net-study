import React, { useState } from 'react';
import BrandMark from '../layout/BrandMark';

// Static SVG artwork copied verbatim from docs/redesign/round-5/index.html.
// Device, gradient and ring markup is constant, so it is injected as-is to stay pixel-identical.

const ICONS = {
  arrow: <path d="M4 12h16m-7-7 7 7-7 7" />,
  book: <path d="M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1ZM12 6v14" />,
  check: <path d="m4 12 5 5L20 6" />,
  mail: (
    <>
      <rect x="2" y="4" width="20" height="16" rx="3" />
      <path d="m3 6 9 7 9-7" />
    </>
  ),
  again: <path d="M3 4v6h6M3.6 10A8.5 8.5 0 1 1 4 17" />,
  star: <path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" />,
};

export function Icon({ name }) {
  return (
    <svg
      aria-hidden="true"
      className="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {ICONS[name]}
    </svg>
  );
}

export function Logo() {
  return <BrandMark className="mark" eyesClassName="eyes" />;
}

export function Underline() {
  return (
    <svg className="underline" viewBox="0 0 300 22" aria-hidden="true">
      <path d="M4 17Q111 -4 287 11" fill="none" stroke="#ffca32" strokeWidth="10" strokeLinecap="round" />
    </svg>
  );
}

const DEVICES = [
  '<rect x="12" y="8" width="56" height="42" rx="7" fill="#194e4a"/><rect x="13" y="7" width="54" height="41" rx="6" fill="url(#edge)"/><rect x="16" y="10" width="48" height="34" rx="4" fill="#164943"/><rect x="19" y="13" width="42" height="28" rx="2.5" fill="url(#glass)"/><path d="M19 15q0-2 2-2h38q2 0 2 2v4H19" fill="#fff"/><g stroke="#3fa88b" stroke-width="2" stroke-linecap="round"><path d="M22 16h.2m3 0h.2m3 0h.2"/></g><path d="M23 36l9-9 6 5 7-8 12 12" fill="#44ae91"/><circle cx="29" cy="24" r="2.6" fill="#ffc532"/><path d="M5 53h70v1q0 5-6 5H11q-6 0-6-5Z" fill="#44837a"/><path d="M13 47h54l8 6q1 2-3 2H8q-4 0-3-2Z" fill="url(#edge)"/><path d="M32 54h16" stroke="#64ad9a" stroke-width="2"/>',
  '<g stroke="#13735a" stroke-linecap="round" stroke-width="6"><path d="M19 38 13 14m48 24 6-24"/></g><g stroke="#4bd59c" stroke-width="5" stroke-linecap="round"><path d="m19 37-4-16m46 16 4-16"/></g><rect x="9" y="31" width="62" height="27" rx="10" fill="#06674f"/><rect x="9" y="27" width="62" height="28" rx="10" fill="url(#mint)"/><rect x="14" y="33" width="52" height="17" rx="7" fill="#0c4d42"/><g stroke="#fffad9" stroke-width="3" stroke-linecap="round" fill="none"><path d="M29 39v4m22-4v4m-14 0q3 4 6 0"/></g><path d="M29 11q11-10 22 0M34 17q6-6 12 0m-6 5h.2" fill="none" stroke="#059873" stroke-width="3.7" stroke-linecap="round"/>',
  [4, 22, 40]
    .map(
      (y) =>
        '<g transform="translate(13 ' +
        y +
        ')"><rect y="2" width="54" height="18" rx="5" fill="#356a63"/><rect width="54" height="17" rx="5" fill="url(#edge)"/><rect x="4" y="3" width="46" height="11" rx="3" fill="#184f48"/><circle cx="11" cy="8.5" r="2.4" fill="#74ffc7"/><circle cx="18" cy="8.5" r="1.8" fill="#ffdb57"/><path d="M33 8.5h11" stroke="#7fb2a4" stroke-width="2" stroke-linecap="round"/></g>',
    )
    .join(''),
];

export function Device({ index }) {
  return (
    <svg
      aria-hidden="true"
      className="device"
      viewBox="0 0 80 68"
      dangerouslySetInnerHTML={{ __html: DEVICES[index] }}
    />
  );
}

const DEFS =
  '<defs>' +
  [
    ['edge', '#effff7', '#82c7b7'],
    ['glass', '#b6f7ea', '#ecfffd'],
    ['mint', '#9bfacc', '#22b682'],
  ]
    .map(
      ([id, a, b]) =>
        '<linearGradient id="' +
        id +
        '" x2="0" y2="1"><stop stop-color="' +
        a +
        '"/><stop offset="1" stop-color="' +
        b +
        '"/></linearGradient>',
    )
    .join('') +
  '</defs>';

// Gradients referenced by the device artwork (url(#edge), url(#glass), url(#mint)).
export function DeviceDefs() {
  return (
    <svg
      aria-hidden="true"
      width="0"
      height="0"
      style={{ position: 'absolute' }}
      dangerouslySetInnerHTML={{ __html: DEFS }}
    />
  );
}

const RINGS =
  '<g stroke="white" stroke-width="2.4"><path d="M30 375h90q30 0 30-30V204q0-30 30-30h121M960 144H785q-26 0-26 26v110q0 24-24 24H570M685 525h105q28 0 28-28v-29q0-28 28-28h151"/><path opacity=".6" d="M120 596h115q30 0 30-30V449q0-24 24-24h118M870 90h-58q-26 0-26 26v102q0 24 24 24h198"/></g><g fill="#f8fffa" stroke="#97e1c8" stroke-width="2"><circle cx="150" cy="275" r="6"/><circle cx="818" cy="481" r="6"/><circle cx="785" cy="144" r="6"/><circle cx="265" cy="508" r="6"/></g>';

export function Rings() {
  return (
    <>
      <div className="mesh" />
      <svg
        className="rings"
        viewBox="0 0 1000 690"
        fill="none"
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: RINGS }}
      />
    </>
  );
}

export function Label({ icon = 'book', children }) {
  return (
    <div className="label">
      <Icon name={icon} />
      {children}
    </div>
  );
}

export function Cta({ children, type = 'button', ...props }) {
  return (
    <button className="cta" type={type} {...props}>
      {children}
      <Icon name="arrow" />
    </button>
  );
}

// Pip waves on mount and again each time the speech bubble is pressed.
export function PipArt({ says }) {
  const [moving, setMoving] = useState(true);
  const [waves, setWaves] = useState(0);
  const wave = () => {
    setWaves((count) => count + 1);
    setMoving(true);
  };
  const settle = (event) => {
    if (event.target.classList.contains('hand')) setMoving(false);
  };
  return (
    <div className={`art${waves ? ' wave' : ''}${moving ? ' moving' : ''}`} onAnimationEnd={settle}>
      <img src="/pip/pip.webp" className="pip face" alt="Pip, a smiling router holding an Ethernet cable" />
      <img key={waves} src="/pip/pip.webp" className="pip hand" alt="" />
      <div className="glint" />
      <button className="talk" type="button" onClick={wave}>
        {says}
      </button>
    </div>
  );
}

export function StudyPip() {
  return <img className="study-pip" src="/pip/pip-reading.webp" alt="Pip reading a networking textbook" />;
}

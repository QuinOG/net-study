import React from 'react';
import { FiFolder, FiGlobe, FiMail, FiServer, FiTerminal } from 'react-icons/fi';
import { PORT_DATA, QUESTION_TYPES } from '../../../constants/gameConstants';

// What each service in PORT_DATA does. `does` completes "It ..." and "..., which ...".
// `portDetail` keeps the port fact accurate where the service has more than one port.
export const SERVICE_NOTES = {
  FTP: { does: 'moves files between hosts', portDetail: ' for file data', icon: 'folder' },
  SSH: { does: 'runs encrypted remote sessions', icon: 'lock' },
  Telnet: { does: 'runs remote sessions in plain text, with no encryption', icon: 'terminal' },
  SMTP: { does: 'sends email between mail servers', icon: 'mail' },
  DNS: { does: 'turns domain names into IP addresses', icon: 'globe' },
  DHCP: { does: 'hands out IP addresses to devices', portDetail: ' on the server side', icon: 'server' },
};

const FALLBACK_NOTE = { does: 'is a common network service', icon: 'server' };

export const getServiceNote = (protocol) => SERVICE_NOTES[protocol] || FALLBACK_NOTE;

export const getPortForProtocol = (protocol) =>
  Object.keys(PORT_DATA).find((port) => PORT_DATA[port].protocol === protocol);

export const getProtocolForPort = (port) => PORT_DATA[port]?.protocol;

/** The protocol a question teaches: the right answer's service. */
export const getQuestionProtocol = (question) =>
  question.type === QUESTION_TYPES.PORT ? question.protocol : question.correctAnswer;

export const getQuestionPort = (question) =>
  question.type === QUESTION_TYPES.PORT ? question.correctAnswer : question.port;

/** The value paired with an answer option, shown on the tile after answering. */
export const getOptionPair = (question, option) =>
  question.type === QUESTION_TYPES.PORT ? getProtocolForPort(option) : getPortForProtocol(option);

/**
 * Teaching copy for an answered question. Returns React nodes so the wrong fact
 * reads in coral (<em>) and the right fact in green (<strong>).
 */
export function getTeachingCopy(question, selected, isCorrect) {
  const protocol = getQuestionProtocol(question);
  const port = getQuestionPort(question);
  const note = getServiceNote(protocol);

  if (isCorrect) {
    return (
      <>
        <strong>Port {port} is {protocol}.</strong> It {note.does}.
      </>
    );
  }

  if (question.type === QUESTION_TYPES.PORT) {
    const pickedProtocol = getProtocolForPort(selected);
    return (
      <>
        <em>Port {selected} is {pickedProtocol}.</em> {protocol} {note.does}. It uses{' '}
        <strong>port {port}</strong>{note.portDetail || ''}.
      </>
    );
  }

  const pickedPort = getPortForProtocol(selected);
  return (
    <>
      <em>{selected} uses port {pickedPort}.</em> Port {port} is <strong>{protocol}</strong>, which{' '}
      {note.does}.
    </>
  );
}

/** Plain-text version for tests and screen reader summaries. */
export function getTeachingText(question, selected, isCorrect) {
  const protocol = getQuestionProtocol(question);
  const port = getQuestionPort(question);
  const note = getServiceNote(protocol);
  if (isCorrect) return `Port ${port} is ${protocol}. It ${note.does}.`;
  if (question.type === QUESTION_TYPES.PORT) {
    return `Port ${selected} is ${getProtocolForPort(selected)}. ${protocol} ${note.does}. It uses port ${port}${note.portDetail || ''}.`;
  }
  return `${selected} uses port ${getPortForProtocol(selected)}. Port ${port} is ${protocol}, which ${note.does}.`;
}

/** B1's brass lock, used for encrypted services. */
function LockArt() {
  return (
    <svg className="pp-feedback__art" viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <linearGradient id="portLockBrass" x2="0.3" y2="1">
          <stop stopColor="#fff3a6" />
          <stop offset=".44" stopColor="#ffca43" />
          <stop offset="1" stopColor="#efa31c" />
        </linearGradient>
        <linearGradient id="portLockSteel">
          <stop stopColor="#6c9792" />
          <stop offset=".24" stopColor="#d6eee9" />
          <stop offset=".72" stopColor="#95bfb7" />
          <stop offset="1" stopColor="#5e9186" />
        </linearGradient>
      </defs>
      <ellipse cx="49" cy="91" rx="31" ry="4" fill="#003d3426" />
      <g transform="rotate(-9 50 50)">
        <path d="M31 50V34a19 19 0 0 1 38 0v16" stroke="url(#portLockSteel)" strokeWidth="12" fill="none" />
        <rect x="17" y="42" width="66" height="45" rx="12" fill="#bb7910" />
        <rect x="17" y="38" width="66" height="44" rx="12" fill="url(#portLockBrass)" />
        <path d="M23 51q0-8 9-8h29" fill="none" stroke="#fff8bd" strokeWidth="4" strokeLinecap="round" />
        <circle cx="50" cy="57" r="7" fill="#72430e" />
        <path d="M47 59h6l2 12H45z" fill="#72430e" />
      </g>
      <path fill="#efad23" d="M83 5q1 11 10 12-9 1-10 12-1-11-10-12Q82 16 83 5M12 25q1 7 7 8-6 1-7 8-1-7-7-8 6-1 7-8" />
    </svg>
  );
}

const ICONS = {
  folder: FiFolder,
  terminal: FiTerminal,
  mail: FiMail,
  globe: FiGlobe,
  server: FiServer,
};

/** Icon for the service the feedback teaches. */
export function ServiceIcon({ protocol }) {
  const { icon } = getServiceNote(protocol);
  if (icon === 'lock') return <LockArt />;
  const Icon = ICONS[icon] || FiServer;
  return (
    <span className="pp-feedback__badge" aria-hidden="true">
      <Icon />
    </span>
  );
}

import React from 'react';
import {
  FiClock, FiDatabase, FiFileText, FiFolder, FiGlobe, FiMail, FiServer, FiTerminal, FiUsers,
} from 'react-icons/fi';
import { PORT_DATA } from '../../../constants/gameConstants';
import { QUESTION_KINDS } from './portQuestions';

const getPortLabel = (port) => [PORT_DATA[port].transport, port].filter(Boolean).join(' ');

const getPortsForProtocol = (protocol) =>
  Object.keys(PORT_DATA).filter((port) => PORT_DATA[port].protocol === protocol);

/** The value paired with an answer option, shown on the tile after answering. */
export const getOptionPair = (question, option) => {
  if (question.type !== QUESTION_KINDS.PROTOCOL) return PORT_DATA[option]?.protocol;
  if (option === question.correctAnswer) return `Port ${question.port}`;
  const ports = getPortsForProtocol(option);
  return `Port${ports.length > 1 ? 's' : ''} ${ports.join(', ')}`;
};

/** Rationale for an answered question: the wrong fact in coral (<em>), the right one in green. */
export function getTeachingCopy(question, selected, isCorrect) {
  const { port, protocol, type } = question;
  const { context, family } = PORT_DATA[port];
  const answer = <><strong>{getPortLabel(port)} is {protocol}.</strong> {context}</>;
  if (isCorrect) return answer;

  if (type === QUESTION_KINDS.PROTOCOL) {
    return <><em>{selected} uses {getPortsForProtocol(selected).map(getPortLabel).join(' and ')}.</em> {answer}</>;
  }

  const picked = PORT_DATA[selected];
  return (
    <>
      <em>{getPortLabel(selected)} is {picked.protocol}.</em>{' '}
      {/* The label alone does not explain a mix-up between two ports of one service. */}
      {picked.family === family && `${picked.context} `}
      {answer}
    </>
  );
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

const CATEGORY_ICONS = {
  'File Transfer': FiFolder,
  'File and Printer Sharing': FiFolder,
  'Remote Access': FiTerminal,
  Email: FiMail,
  'Name Resolution': FiGlobe,
  Web: FiGlobe,
  'Time Synchronization': FiClock,
  'Directory Services': FiUsers,
  Logging: FiFileText,
  Database: FiDatabase,
};

const ENCRYPTED = /SSH|TLS|HTTPS|FTPS|LDAPS|IMAPS|POP3S/;

/** Icon for the service the feedback teaches. */
export function ServiceIcon({ protocol, category }) {
  if (ENCRYPTED.test(protocol)) return <LockArt />;
  const Icon = CATEGORY_ICONS[category] || FiServer;
  return (
    <span className="pp-feedback__badge" aria-hidden="true">
      <Icon />
    </span>
  );
}

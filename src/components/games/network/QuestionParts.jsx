import React from 'react';
import './networkPractice.css';

export const Scenario = ({ text }) => (text ? <p className="net-scenario">{text}</p> : null);

export function Facts({ rows }) {
  if (!rows?.length) return null;
  return (
    <table className="net-facts">
      <tbody>
        {rows.map(([name, value]) => (
          <tr key={name}><th scope="row">{name}</th><td>{value}</td></tr>
        ))}
      </tbody>
    </table>
  );
}

// Worked reasoning. One step reads as a sentence, several as a numbered list.
export function Steps({ steps }) {
  return steps.length === 1
    ? <p>{steps[0]}</p>
    : <ol className="net-steps">{steps.map((step) => <li key={step}>{step}</li>)}</ol>;
}

// Moves keyboard and screen reader users to the new prompt.
export const focusPrompt = (node) => {
  if (!node) return;
  node.tabIndex = -1;
  node.style.outline = 'none';
  node.focus({ preventScroll: true });
};

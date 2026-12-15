import React from 'react';

const WIDTH = 400;
const HEIGHT = 300;

// Evenly spaced on an ellipse, so no link between two nodes passes through a third.
export const ellipse = (labels) => labels.map((label, i) => {
  const angle = (2 * Math.PI * i) / labels.length - Math.PI / 2;
  return { id: label, x: 200 + 160 * Math.cos(angle), y: 150 + 122 * Math.sin(angle) };
});

// Central node surrounded by spokes on an ellipse.
export const star = (center, spokes) => [
  { id: center, x: WIDTH / 2, y: HEIGHT / 2 },
  ...spokes.map((label, i) => {
    const angle = (2 * Math.PI * i) / spokes.length - Math.PI / 2;
    return { id: label, x: WIDTH / 2 + 148 * Math.cos(angle), y: HEIGHT / 2 + 114 * Math.sin(angle) };
  }),
];

// Single horizontal backbone with drop nodes alternating above and below.
export const bus = (labels) => labels.map((label, i) => ({
  id: label,
  x: labels.length === 1 ? WIDTH / 2 : 44 + (i * (WIDTH - 88)) / (labels.length - 1),
  y: i % 2 === 0 ? 96 : 204,
}));

// Rows from top to bottom, for tiered designs.
export const tiers = (rows) => rows.flatMap((row, r) => row.map((label, i) => ({
  id: label,
  x: (WIDTH * (i + 0.5)) / row.length,
  y: rows.length === 1 ? HEIGHT / 2 : 32 + (r * (HEIGHT - 64)) / (rows.length - 1),
})));

export const describeDiagram = ({ nodes, links, failedNodes = [] }) => {
  const list = links.map(([a, b, label, status]) => {
    const tag = status === 'down' ? 'failed link' : status === 'blocked' ? 'blocked' : '';
    const detail = [label, tag].filter(Boolean).join(', ');
    return `${a} to ${b}${detail ? ` (${detail})` : ''}`;
  }).join(', ');
  const downText = failedNodes.length ? ` Failed nodes: ${failedNodes.join(', ')}.` : '';
  return `Network diagram with ${nodes.length} nodes. Links: ${list}.${downText}`;
};

export default function TopologyDiagram({ diagram }) {
  const at = Object.fromEntries(diagram.nodes.map((node) => [node.id, node]));
  const failedSet = new Set(diagram.failedNodes || []);
  return (
    <figure className="topo-play__diagram net-diagram">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={describeDiagram(diagram)}>
        {diagram.links.map(([a, b, , status]) => (
          <line
            key={`${a}-${b}`}
            className={status ? `net-diagram__link--${status}` : undefined}
            x1={at[a].x}
            y1={at[a].y}
            x2={at[b].x}
            y2={at[b].y}
          />
        ))}
        {diagram.links.filter(([, , label]) => label).map(([a, b, label, status]) => {
          // Off-center, so labels on two crossing links stay apart.
          const x = at[a].x * 0.62 + at[b].x * 0.38;
          const y = at[a].y * 0.62 + at[b].y * 0.38;
          const boxWidth = Math.max(26, label.length * 8 + 12);
          return (
            <g key={`${a}-${b}`} className={`net-diagram__cost${status ? ` net-diagram__cost--${status}` : ''}`}>
              <rect x={x - boxWidth / 2} y={y - 10} width={boxWidth} height="20" rx="6" />
              <text x={x} y={y}>{label}</text>
            </g>
          );
        })}
        {diagram.nodes.map(({ id, x, y }) => {
          const width = Math.max(44, id.length * 8.5 + 14);
          const isFailed = failedSet.has(id);
          return (
            <g key={id} className={`net-diagram__node${isFailed ? ' is-failed' : ''}`}>
              <rect x={x - width / 2} y={y - 15} width={width} height="30" rx="9" />
              <text x={x} y={y}>{id}</text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

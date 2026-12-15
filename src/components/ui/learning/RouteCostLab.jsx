import React, { useState } from 'react';
import { Badge, LabShell, Label, Router, Wire, usePackets } from './labKit';

const R = { r1: [90, 141], r2: [310, 52], r3: [310, 230], r4: [530, 141] };
const LINKS = {
  r12: { name: 'R1–R2', points: [R.r1, R.r2], badge: [200, 96] },
  r24: { name: 'R2–R4', points: [R.r2, R.r4], badge: [420, 96] },
  r13: { name: 'R1–R3', points: [R.r1, R.r3], badge: [200, 186] },
  r34: { name: 'R3–R4', points: [R.r3, R.r4], badge: [420, 186] },
};
const PATHS = { top: ['r12', 'r24'], bottom: ['r13', 'r34'] };
const clamp = (value) => Math.min(20, Math.max(1, Math.round(Number(value)) || 1));

export function bestPath(costs) {
  const top = costs.r12 + costs.r24;
  const bottom = costs.r13 + costs.r34;
  return { top, bottom, winner: top < bottom ? 'top' : bottom < top ? 'bottom' : 'both' };
}

export default function RouteCostLab(props) {
  const packets = usePackets();
  const [costs, setCosts] = useState({ r12: 2, r24: 2, r13: 1, r34: 5 });
  const [lit, setLit] = useState([]);
  const [chosen, setChosen] = useState(null);
  const [pip, setPip] = useState({ lead: 'Make a prediction', tip: 'R1 picks the path with the lowest total cost. Add up each path. Which total is lower?' });

  const change = (id, value) => {
    packets.reset();
    setCosts((current) => ({ ...current, [id]: clamp(value) }));
    setLit([]);
    setChosen(null);
    setPip({ lead: 'Costs changed', tip: 'Add up each path again, then send a packet to check.' });
  };

  const send = async () => {
    const run = packets.reset();
    const result = bestPath(costs);
    // A tie makes both routes eligible, but a single packet takes one path.
    const way = result.winner === 'both' ? 'top' : result.winner;
    setChosen(null);
    setLit([]);
    setPip({ lead: 'R1 is choosing a path', tip: 'It compares the total cost of each path to R4.' });
    for (const id of PATHS[way]) {
      setLit((current) => [...current, id]);
      if (!(await packets.travel(LINKS[id].points, run))) return;
    }
    setChosen(way);
    const totals = `Via R2: ${costs.r12} + ${costs.r24} = ${result.top}. Via R3: ${costs.r13} + ${costs.r34} = ${result.bottom}.`;
    setPip(result.winner === 'both'
      ? { lead: 'Equal-cost paths', tip: `${totals} R1 can share traffic across both paths. This packet went via R2.` }
      : { lead: `R1 sent it via ${result.winner === 'top' ? 'R2' : 'R3'}`, tip: `${totals} The lower total wins, even if it uses more links.` });
  };

  const onPath = (id) => chosen && PATHS[chosen].includes(id);

  return (
    <LabShell
      {...props}
      title="Change the route costs"
      intro="R1 has two paths to the network behind R4. Change the link costs and send a packet. R1 always uses the path with the lowest total cost."
      kicker="ROUTING LAB"
      number="04"
      label={`Four routers. Path via R2 costs ${costs.r12} plus ${costs.r24}. Path via R3 costs ${costs.r13} plus ${costs.r34}.${
        chosen ? ` R1 chose the path via ${chosen === 'top' ? 'R2' : 'R3'}.` : ''}`}
      pip={pip}
      controls={(
        <>
          <div className="nq-lab__costs">
            {Object.entries(LINKS).map(([id, link]) => (
              <label key={id} className="nq-lab__cost">
                <span>{link.name}</span>
                <input type="number" min="1" max="20" value={costs[id]} onChange={(e) => change(id, e.target.value)} aria-label={`${link.name} cost`} />
              </label>
            ))}
          </div>
          <button type="button" className="nq-lab__send" onClick={send}>Send packet</button>
        </>
      )}
    >
      {Object.entries(LINKS).map(([id, link]) => <Wire key={id} points={link.points} lit={lit.includes(id)} width={5} />)}
      <g ref={packets.layerRef} />
      {Object.entries(R).map(([id, [x, y]]) => <Router key={id} x={x} y={y} received={id === 'r4' && Boolean(chosen)} />)}
      {Object.entries(LINKS).map(([id, link]) => (
        <Badge key={id} x={link.badge[0]} y={link.badge[1]} active={onPath(id)}>{costs[id]}</Badge>
      ))}
      <Label x={90} y={190} tone="gold">R1</Label>
      <Label x={310} y={100}>R2</Label>
      <Label x={310} y={198}>R3</Label>
      <Label x={530} y={190}>R4</Label>
    </LabShell>
  );
}

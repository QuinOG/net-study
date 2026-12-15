import React, { useState } from 'react';
import { Badge, LabShell, Label, Router, Segmented, Wire, usePackets } from './labKit';

const R = { r1: [80, 200], r2: [200, 62], r3: [420, 62], r4: [540, 200] };
// OSPF cost = 100 Mbps reference bandwidth / link bandwidth, never below 1.
const LINKS = {
  r12: { points: [R.r1, R.r2], badge: [140, 131], ospf: 1 },
  r23: { points: [R.r2, R.r3], badge: [310, 62], ospf: 1 },
  r34: { points: [R.r3, R.r4], badge: [480, 131], ospf: 1 },
  r14: { points: [R.r1, R.r4], badge: [310, 200], ospf: 64 },
};
const PATHS = { fast: ['r12', 'r23', 'r34'], t1: ['r14'] };
const RESULT = {
  rip: {
    path: 't1',
    lead: 'RIP chose the T1 link.',
    tip: 'RIP counts hops. The T1 path is 1 hop and the top path is 3 hops, so RIP picks the slow T1 link.',
  },
  ospf: {
    path: 'fast',
    lead: 'OSPF chose the 1 Gbps path.',
    tip: 'OSPF cost is 100 Mbps divided by link bandwidth. The T1 costs 64. Each 1 Gbps link costs 1, the minimum, so the top path totals 3 and wins.',
  },
};
const OPTIONS = [{ value: 'rip', label: 'RIP' }, { value: 'ospf', label: 'OSPF' }];

export default function RipOspfLab(props) {
  const packets = usePackets();
  const [protocol, setProtocol] = useState('rip');
  const [lit, setLit] = useState([]);
  const [chosen, setChosen] = useState(null);
  const [pip, setPip] = useState({ lead: 'Make a prediction', tip: 'The bottom link is a 1.544 Mbps T1. The three top links are 1 Gbps. Which path will RIP pick?' });

  const pick = (next) => {
    packets.reset();
    setProtocol(next);
    setLit([]);
    setChosen(null);
    setPip({ lead: 'Make a prediction', tip: `Which path will ${next === 'rip' ? 'RIP' : 'OSPF'} pick from R1 to R4?` });
  };

  const send = async () => {
    const run = packets.reset();
    const result = RESULT[protocol];
    setLit([]);
    setChosen(null);
    setPip({ lead: `${protocol === 'rip' ? 'RIP' : 'OSPF'} is choosing`, tip: 'Compare the metric on each path.' });
    for (const id of PATHS[result.path]) {
      setLit((current) => [...current, id]);
      if (!(await packets.travel(LINKS[id].points, run))) return;
    }
    setChosen(result.path);
    setPip({ lead: result.lead, tip: result.tip });
  };

  const metric = (id) => (protocol === 'rip' ? '1 hop' : `${LINKS[id].ospf}`);

  return (
    <LabShell
      {...props}
      title="Compare RIP hops and OSPF costs"
      intro="Two paths lead from R1 to R4. Switch between RIP and OSPF and send a packet with each. The badges show the metric each protocol uses."
      kicker="PROTOCOL LAB"
      number="05"
      label={`Four routers. A direct 1.544 Mbps T1 link joins R1 and R4. A three-link 1 Gbps path goes R1, R2, R3, R4. Protocol: ${protocol === 'rip' ? 'RIP' : 'OSPF'}.${
        chosen ? ` Chosen path: ${chosen === 't1' ? 'the T1 link' : 'the 1 Gbps path'}.` : ''}`}
      pip={pip}
      controls={(
        <>
          <Segmented label="Routing protocol" options={OPTIONS} value={protocol} onChange={pick} />
          <button type="button" className="nq-lab__send" onClick={send}>Send packet</button>
        </>
      )}
    >
      {Object.entries(LINKS).map(([id, link]) => (
        <Wire key={id} points={link.points} lit={lit.includes(id)} width={id === 'r14' ? 3 : 7} />
      ))}
      <Label x={310} y={36}>1 Gbps links</Label>
      <Label x={310} y={240}>T1 · 1.544 Mbps</Label>
      <g ref={packets.layerRef} />
      {Object.entries(R).map(([id, [x, y]]) => <Router key={id} x={x} y={y} received={id === 'r4' && Boolean(chosen)} />)}
      {Object.entries(LINKS).map(([id, link]) => (
        <Badge key={id} x={link.badge[0]} y={link.badge[1]} active={Boolean(chosen) && PATHS[chosen].includes(id)}>{metric(id)}</Badge>
      ))}
      <Label x={80} y={252} tone="gold">R1</Label>
      <Label x={200} y={112}>R2</Label>
      <Label x={420} y={112}>R3</Label>
      <Label x={540} y={252}>R4</Label>
    </LabShell>
  );
}

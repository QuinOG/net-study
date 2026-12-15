import React, { useState } from 'react';
import { Cross, LabShell, Label, Laptop, Switch, Wire, usePackets } from './labKit';

const WIRES = {
  s12: [[255, 36], [120, 36], [120, 125]],
  s13: [[365, 36], [500, 36], [500, 125]],
  s23: [[175, 150], [445, 150]],
  pcA: [[120, 203], [120, 168]],
  pcB: [[500, 203], [500, 168]],
};
const FAIL_MARK = { s12: [190, 36], s13: [430, 36], s23: [310, 150] };
const LINK_NAMES = { none: 'No failure', s12: 'S1–S2', s13: 'S1–S3', s23: 'S2–S3' };

const EXPLAIN = {
  none: 'S1 has the lowest bridge ID, so it is the root bridge. S2 and S3 use their links to S1 as root ports. On the S2–S3 link, S2 has the lower bridge ID, so S3 blocks its port. That breaks the loop.',
  s13: 'S3 lost its root port. Its blocked port toward S2 became the new root port and moved to forwarding.',
  s12: 'S2 lost its root port. S2 now reaches the root through S3, so S3 unblocked its port toward S2.',
  s23: 'The failed link was already blocked, so no traffic moves and the tree stays the same.',
};
const TIMING = 'Classic STP (802.1D) takes 30 to 50 seconds to do this. Rapid STP (802.1w) usually takes a few seconds or less.';

export default function StpLab(props) {
  const packets = usePackets();
  const [failed, setFailed] = useState('none');
  const [phase, setPhase] = useState('stable');
  const [lit, setLit] = useState([]);
  const [delivered, setDelivered] = useState(false);
  const [pip, setPip] = useState({ lead: 'One link is blocked', tip: EXPLAIN.none });

  // The S2–S3 link forwards only when the tree needs it to replace a failed root link.
  const s23Forwarding = phase === 'stable' && (failed === 's12' || failed === 's13');
  const s23State = failed === 's23' ? 'Link down' : phase === 'reconverging' ? 'Reconverging' : s23Forwarding ? 'Forwarding' : 'Blocked';
  const viaRoot = !s23Forwarding;

  const fail = async (link) => {
    const run = packets.reset();
    setFailed(link);
    setLit([]);
    setDelivered(false);
    if (link === 'none' || link === 's23') {
      setPhase('stable');
      setPip({ lead: link === 'none' ? 'All links up' : 'S2–S3 link failed', tip: EXPLAIN[link] });
      return;
    }
    setPhase('reconverging');
    setPip({ lead: `${LINK_NAMES[link]} link failed`, tip: 'STP is reconverging. The switches stop hearing the root on that port and recalculate the tree.' });
    if (!(await packets.wait(1400, run))) return;
    setPhase('stable');
    setPip({ lead: 'STP reconverged', tip: `${EXPLAIN[link]} ${TIMING}` });
  };

  const send = async () => {
    const run = packets.reset();
    if (phase === 'reconverging') {
      setPip({ lead: 'Wait for STP', tip: 'Ports do not forward frames until the tree has reconverged.' });
      return;
    }
    const legs = viaRoot
      ? [['pcA', false], ['s12', true], ['s13', false], ['pcB', true]]
      : [['pcA', false], ['s23', false], ['pcB', true]];
    setLit([]);
    setDelivered(false);
    setPip({ lead: 'Frame on its way', tip: 'Watch which links it uses.' });
    for (const [wire, reverse] of legs) {
      setLit((current) => [...current, wire]);
      if (!(await packets.travel(WIRES[wire], run, { reverse }))) return;
    }
    setDelivered(true);
    setPip(viaRoot
      ? { lead: 'Delivered through S1', tip: 'The frame went S2 → S1 → S3. The blocked S2–S3 link carried nothing.' }
      : { lead: 'Delivered over the S2–S3 link', tip: 'The frame went S2 → S3. The backup link is now part of the tree.' });
  };

  return (
    <LabShell
      {...props}
      title="Fail a link and watch STP"
      intro="Three switches form a loop, so Spanning Tree Protocol blocks one port. Send a frame from PC A to PC B, then fail a link and send it again."
      kicker="STP LAB"
      number="03"
      label={`Three switches in a triangle. S1 is the root bridge. Failed link: ${LINK_NAMES[failed]}. S2–S3 link: ${s23State}.${
        delivered ? ` Last frame went ${viaRoot ? 'S2, S1, S3' : 'S2, S3'}.` : ''}`}
      pip={pip}
      controls={(
        <>
          <select className="nq-lab__select" aria-label="Fail a link" value={failed} onChange={(e) => fail(e.target.value)}>
            {Object.entries(LINK_NAMES).map(([id, name]) => <option key={id} value={id}>{id === 'none' ? 'All links up' : `Fail ${name}`}</option>)}
          </select>
          <button type="button" className="nq-lab__send" onClick={send}>Send frame A → B</button>
        </>
      )}
    >
      {Object.entries(WIRES).map(([id, points]) => (
        <Wire
          key={id}
          points={points}
          lit={lit.includes(id)}
          state={failed === id ? 'failed' : id === 's23' && s23State !== 'Forwarding' ? 'radio' : 'up'}
        />
      ))}
      <Switch x={250} y={8} width={120} ports={['#64f7b7']} label="S1 root" />
      <Switch x={60} y={118} width={120} ports={['#64f7b7']} label="S2" />
      <Switch x={440} y={118} width={120} ports={['#64f7b7']} label="S3" />
      <g data-port={s23State}>
        <circle cx="425" cy="150" r="9" fill={s23State === 'Forwarding' ? '#64f7b7' : '#ffb547'} stroke="#0c3538" strokeWidth="3" />
      </g>
      <Label x={310} y={138} tone={s23State === 'Forwarding' ? 'green' : 'gold'}>{s23State}</Label>
      {failed !== 'none' && <Cross x={FAIL_MARK[failed][0]} y={FAIL_MARK[failed][1]} />}
      <g ref={packets.layerRef} />
      <Laptop x={120} y={228} />
      <Laptop x={500} y={228} received={delivered} />
      <Label x={120} y={276}>PC A</Label>
      <Label x={500} y={276}>PC B</Label>
    </LabShell>
  );
}

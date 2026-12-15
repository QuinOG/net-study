import React, { useState } from 'react';
import { LabShell, Laptop, Switch, Toggle, Wire, Zone, usePackets } from './labKit';

const LAPTOPS = [87, 225, 395, 533];
const NAMES = ['Finance laptop 1', 'Finance laptop 2', 'Sales laptop 1', 'Sales laptop 2'];
const WIRES = [
  [[87, 175], [87, 86], [263, 86], [263, 55]],
  [[225, 175], [225, 103], [289, 103], [289, 55]],
  [[395, 175], [395, 103], [331, 103], [331, 55]],
  [[533, 175], [533, 86], [357, 86], [357, 55]],
];
const PORTS = ['#64f7b7', '#64f7b7', '#64f7b7', '#64f7b7', '#ffc15e', '#ffc15e', '#ffc15e', '#ffc15e'];

const prediction = (sender) => ({
  lead: 'Make a prediction',
  tip: `Will either laptop in ${sender ? 'Finance' : 'Sales'} receive the broadcast?`,
});

export default function VlanLab(props) {
  const packets = usePackets();
  const [on, setOn] = useState(true);
  const [sender, setSender] = useState(0);
  const [lit, setLit] = useState([]);
  const [received, setReceived] = useState([]);
  const [pip, setPip] = useState({ lead: 'What do you think?', tip: 'Will either laptop in Sales receive the broadcast?' });

  const reset = (nextSender = sender) => {
    packets.reset();
    setLit([]);
    setReceived([]);
    setPip(prediction(nextSender));
  };

  const send = async () => {
    const run = packets.reset();
    const s = sender;
    const vlansOn = on;
    setReceived([]);
    setLit([s]);
    setPip({ lead: `Broadcasting from ${s ? 'Sales' : 'Finance'}`, tip: 'The switch checks the incoming port.' });
    if (!(await packets.travel(WIRES[s], run))) return;
    const targets = [0, 1, 2, 3].filter((i) => i !== s && (!vlansOn || i === s + 1));
    setLit([s, ...targets]);
    const done = await Promise.all(targets.map((i) => packets.travel(WIRES[i], run, { reverse: true })));
    if (!done.every(Boolean)) return;
    setReceived(targets);
    setPip(vlansOn
      ? { lead: 'One laptop received it.', tip: `The switch kept the broadcast inside VLAN ${s ? 20 : 10}. Turn VLANs off to compare.` }
      : { lead: 'All three other laptops received it.', tip: 'Both teams now share a broadcast domain. Turn VLANs on to separate them.' });
  };

  const label = `One switch connected to two Finance laptops and two Sales laptops. VLANs are ${on ? 'on' : 'off'}.${
    received.length ? ` Received the broadcast: ${received.map((i) => NAMES[i]).join(', ')}.` : ''}`;

  return (
    <LabShell
      {...props}
      title="Who gets the broadcast?"
      intro="Four laptops share one switch. Send a broadcast from Finance, then turn VLANs off and send it again. Look for a check on each laptop that receives it."
      kicker="SWITCH LAB"
      number="01"
      label={label}
      pip={pip}
      toolbar={<Toggle pressed={on} onClick={() => { setOn(!on); reset(); }}>VLANs {on ? 'on' : 'off'}</Toggle>}
      controls={(
        <>
          <select className="nq-lab__select" aria-label="Send from" value={sender} onChange={(e) => { const next = Number(e.target.value); setSender(next); reset(next); }}>
            <option value={0}>From Finance</option>
            <option value={2}>From Sales</option>
          </select>
          <button type="button" className="nq-lab__send" onClick={send}>Send broadcast</button>
        </>
      )}
    >
      <Zone x={16} y={130} width={284} height={139} hidden={!on} />
      <Zone x={320} y={130} width={284} height={139} tone="gold" hidden={!on} />
      {WIRES.map((points, i) => <Wire key={i} points={points} lit={lit.includes(i)} />)}
      <Switch x={205} y={10} ports={PORTS} />
      <g ref={packets.layerRef} />
      {LAPTOPS.map((x, i) => <Laptop key={x} x={x} y={185} received={received.includes(i)} />)}
      <g textAnchor="middle" fontSize="19" fontWeight="700">
        <text className="nq-lab__label" x="158" y="247" fill="#8ff4cc">{on ? 'Finance · VLAN 10' : 'Finance'}</text>
        <text className="nq-lab__label" x="462" y="247" fill="#ffda82">{on ? 'Sales · VLAN 20' : 'Sales'}</text>
      </g>
    </LabShell>
  );
}

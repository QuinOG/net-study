import React, { useState } from 'react';
import { Cross, LabShell, Label, Laptop, Router, Switch, Toggle, Wire, Zone, usePackets } from './labKit';

const WIRES = {
  finance: [[110, 190], [110, 160], [263, 160], [263, 130]],
  sales: [[510, 190], [510, 160], [357, 160], [357, 130]],
  trunk: [[310, 58], [310, 110]],
};
const TEAMS = {
  finance: { name: 'Finance', vlan: 10, ip: '192.168.10.5', gateway: '192.168.10.1', other: 'sales' },
  sales: { name: 'Sales', vlan: 20, ip: '192.168.20.5', gateway: '192.168.20.1', other: 'finance' },
};
const PORTS = ['#64f7b7', '#64f7b7', '#64f7b7', '#ffe182', '#ffc15e', '#ffc15e', '#ffc15e', '#ffc15e'];

export default function InterVlanLab(props) {
  const packets = usePackets();
  const [routing, setRouting] = useState(true);
  const [sender, setSender] = useState('finance');
  const [lit, setLit] = useState([]);
  const [tag, setTag] = useState(null);
  const [outcome, setOutcome] = useState(null);
  const [pip, setPip] = useState({ lead: 'Make a prediction', tip: 'Finance is VLAN 10 and Sales is VLAN 20. Can a packet cross between them?' });

  const reset = () => {
    packets.reset();
    setLit([]);
    setTag(null);
    setOutcome(null);
    setPip({ lead: 'Make a prediction', tip: 'Will the packet reach the other VLAN this time?' });
  };

  const send = async () => {
    const run = packets.reset();
    const from = TEAMS[sender];
    const to = TEAMS[from.other];
    const routerOn = routing;
    setOutcome(null);
    setTag(null);
    setLit([sender]);
    setPip({ lead: `Sending from ${from.ip}`, tip: `The destination ${to.ip} is on another subnet, so ${from.name} sends the packet to its gateway, ${from.gateway}.` });
    if (!(await packets.travel(WIRES[sender], run))) return;
    if (!routerOn) {
      setOutcome('dropped');
      setPip({ lead: 'The packet stopped at the switch.', tip: `A switch forwards frames only inside a VLAN. With no router, nothing connects VLAN ${from.vlan} to VLAN ${to.vlan}. Turn routing on.` });
      return;
    }
    setLit([sender, 'trunk']);
    setTag(from.vlan);
    if (!(await packets.travel(WIRES.trunk, run, { reverse: true }))) return;
    setTag(to.vlan);
    if (!(await packets.travel(WIRES.trunk, run))) return;
    setLit([sender, 'trunk', from.other]);
    if (!(await packets.travel(WIRES[from.other], run, { reverse: true }))) return;
    setTag(null);
    setOutcome('delivered');
    setPip({
      lead: `Delivered to ${to.name}.`,
      tip: `The frame went up the trunk tagged VLAN ${from.vlan}. The router received it on subinterface G0/0.${from.vlan}, then sent it back down tagged VLAN ${to.vlan} through G0/0.${to.vlan}.`,
    });
  };

  return (
    <LabShell
      {...props}
      title="Route between VLANs"
      intro="Finance and Sales sit in different VLANs on one switch. A router connects to the switch with a single trunk link, a design called router on a stick. Send a packet across, then turn routing off."
      kicker="ROUTING LAB"
      number="02"
      label={`A router on a trunk link above a switch. Finance laptop in VLAN 10 and Sales laptop in VLAN 20. Routing is ${routing ? 'on' : 'off'}.${
        outcome === 'delivered' ? ` The packet reached ${TEAMS[TEAMS[sender].other].name}.` : outcome === 'dropped' ? ' The packet was dropped at the switch.' : ''}`}
      pip={pip}
      toolbar={<Toggle pressed={routing} onClick={() => { setRouting(!routing); reset(); }}>Routing {routing ? 'on' : 'off'}</Toggle>}
      controls={(
        <>
          <select className="nq-lab__select" aria-label="Send from" value={sender} onChange={(e) => { setSender(e.target.value); reset(); }}>
            <option value="finance">Finance to Sales</option>
            <option value="sales">Sales to Finance</option>
          </select>
          <button type="button" className="nq-lab__send" onClick={send}>Send packet</button>
        </>
      )}
    >
      <Zone x={16} y={178} width={188} height={100} />
      <Zone x={416} y={178} width={188} height={100} tone="gold" />
      {Object.entries(WIRES).map(([id, points]) => (
        <Wire key={id} points={points} lit={lit.includes(id)} state={id === 'trunk' && !routing ? 'failed' : 'up'} width={id === 'trunk' ? 7 : 4} />
      ))}
      <Router x={310} y={36} />
      <Label x={362} y={42} anchor="start">{routing ? 'Router' : 'Router off'}</Label>
      <Label x={298} y={84} anchor="end">Trunk</Label>
      {tag && <Label x={322} y={84} anchor="start" tone="gold">VLAN {tag}</Label>}
      <Switch x={205} y={92} ports={PORTS} />
      <g ref={packets.layerRef} />
      {outcome === 'dropped' && <Cross x={310} y={160} data-dropped="true" />}
      <Laptop x={110} y={215} received={outcome === 'delivered' && sender === 'sales'} />
      <Laptop x={510} y={215} received={outcome === 'delivered' && sender === 'finance'} />
      <Label x={110} y={270} tone="green">Finance · VLAN 10</Label>
      <Label x={510} y={270} tone="gold">Sales · VLAN 20</Label>
    </LabShell>
  );
}

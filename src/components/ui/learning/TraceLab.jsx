import React, { useState } from 'react';
import { Cloud, LabShell, Label, Laptop, Router, Server, Switch, Wire, Zone, usePackets } from './labKit';

const WIRES = {
  you: [[95, 175], [95, 50]],
  ana: [[215, 175], [215, 50]],
  uplink: [[245, 38], [350, 38]],
  isp: [[432, 38], [490, 38]],
  server: [[530, 62], [530, 172]],
};

const ROUTES = {
  ana: {
    legs: [['you', false], ['ana', true]],
    hops: 'You → Switch → Ana',
    lead: 'Delivered on the local network.',
    tip: 'Ana is on the same LAN, so the switch delivered the frame straight to her laptop. No router needed.',
  },
  server: {
    legs: [['you', false], ['uplink', false], ['isp', false], ['server', false]],
    hops: 'You → Switch → Router → Internet → Web server',
    lead: 'Delivered across the internet.',
    tip: 'The web server is on another network, so your laptop sent the packet to the router, its default gateway. The router forwarded it toward the internet.',
  },
};

export default function TraceLab(props) {
  const packets = usePackets();
  const [dest, setDest] = useState('ana');
  const [lit, setLit] = useState([]);
  const [arrived, setArrived] = useState(null);
  const [pip, setPip] = useState({ lead: 'Pick a destination', tip: 'Which devices will the message pass through on its way there?' });

  const choose = (next) => {
    packets.reset();
    setDest(next);
    setLit([]);
    setArrived(null);
    setPip({ lead: 'Make a prediction', tip: `Does a message to ${next === 'ana' ? "Ana's laptop" : 'the web server'} need the router?` });
  };

  const trace = async () => {
    const run = packets.reset();
    const route = ROUTES[dest];
    setArrived(null);
    setLit([]);
    setPip({ lead: 'Tracing the message', tip: 'Watch each device it passes through.' });
    for (const [wire, reverse] of route.legs) {
      setLit((current) => [...current, wire]);
      if (!(await packets.travel(WIRES[wire], run, { reverse }))) return;
    }
    setArrived(dest);
    setPip({ lead: route.lead, tip: `${route.tip} Path: ${route.hops}.` });
  };

  return (
    <LabShell
      {...props}
      title="Trace a message"
      intro="Your laptop, Ana's laptop and a switch form a small LAN. A router links that LAN to the internet. Send a message to each destination and compare the paths."
      kicker="NETWORK LAB"
      number="01"
      label={`A LAN with your laptop and Ana's laptop on one switch. The switch connects to a router, the router to the internet, and the internet to a web server.${
        arrived ? ` Last message path: ${ROUTES[arrived].hops}.` : ''}`}
      pip={pip}
      controls={(
        <>
          <select className="nq-lab__select" aria-label="Send to" value={dest} onChange={(e) => choose(e.target.value)}>
            <option value="ana">To Ana's laptop</option>
            <option value="server">To the web server</option>
          </select>
          <button type="button" className="nq-lab__send" onClick={trace}>Trace message</button>
        </>
      )}
    >
      <Zone x={16} y={112} width={272} height={160} />
      <Label x={155} y={140} tone="green">Your LAN</Label>
      {Object.entries(WIRES).map(([id, points]) => <Wire key={id} points={points} lit={lit.includes(id)} />)}
      <Switch x={40} y={10} ports={['#64f7b7', '#64f7b7', '#64f7b7', '#64f7b7', '#64f7b7']} label="Switch" />
      <Router x={390} y={38} />
      <Cloud x={530} y={34} label="Internet" />
      <g ref={packets.layerRef} />
      <Laptop x={95} y={200} />
      <Laptop x={215} y={200} received={arrived === 'ana'} />
      <Server x={530} y={208} received={arrived === 'server'} />
      <Label x={95} y={262}>You</Label>
      <Label x={215} y={262}>Ana</Label>
      <Label x={390} y={88}>Router</Label>
      <Label x={530} y={272}>Web server</Label>
    </LabShell>
  );
}

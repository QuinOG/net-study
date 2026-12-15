import React, { useState } from 'react';
import { Cloud, LabShell, Label, Laptop, Router, Server, Wire, Segmented, usePackets } from './labKit';

const ERAS = {
  1969: {
    title: '1969 · ARPANET',
    about: 'On 29 October 1969, UCLA sent the first ARPANET message to SRI. The system crashed after two letters, so the first message was "LO". By December, four sites were linked.',
    done: 'The packet crossed the UCLA to SRI link, the first ARPANET connection.',
    nodes: [
      { kind: 'server', x: 120, y: 64, name: 'SRI', lx: 120, ly: 124 },
      { kind: 'server', x: 500, y: 64, name: 'Utah', lx: 500, ly: 124 },
      { kind: 'server', x: 200, y: 200, name: 'UCLA', lx: 200, ly: 266, from: true },
      { kind: 'server', x: 400, y: 200, name: 'UCSB', lx: 400, ly: 266 },
    ],
    links: { uclaSri: [[200, 200], [120, 64]], uclaUcsb: [[200, 200], [400, 200]], sriUcsb: [[120, 64], [400, 200]], sriUtah: [[120, 64], [500, 64]] },
    route: [['uclaSri', false]],
    to: 'SRI',
  },
  1983: {
    title: '1983 · TCP/IP',
    about: 'On 1 January 1983, ARPANET switched to TCP/IP. Gateways, which we now call routers, pass IP packets between separate networks. That network of networks became the internet.',
    done: 'The gateway passed the packet from Network A to Network B.',
    nodes: [
      { kind: 'laptop', x: 80, y: 205, name: 'Host A', lx: 80, ly: 266, from: true },
      { kind: 'cloud', x: 170, y: 66, name: 'Network A' },
      { kind: 'router', x: 310, y: 70, name: 'Gateway', lx: 310, ly: 122 },
      { kind: 'cloud', x: 450, y: 66, name: 'Network B' },
      { kind: 'server', x: 540, y: 205, name: 'Host B', lx: 540, ly: 270 },
    ],
    links: { a: [[80, 180], [80, 70], [170, 70]], b: [[170, 70], [310, 70]], c: [[310, 70], [450, 70]], d: [[450, 70], [540, 70], [540, 172]] },
    route: [['a', false], ['b', false], ['c', false], ['d', false]],
    to: 'Host B',
  },
  1991: {
    title: '1991 · World Wide Web',
    about: 'In August 1991, Tim Berners-Lee opened the World Wide Web to the public. The Web is an application that runs over the internet. A browser asks a web server for a page using HTTP.',
    done: 'The browser sent an HTTP request and the web server sent the page back.',
    nodes: [
      { kind: 'laptop', x: 80, y: 205, name: 'Browser', lx: 80, ly: 266, from: true },
      { kind: 'cloud', x: 310, y: 66, name: 'Internet' },
      { kind: 'server', x: 540, y: 205, name: 'Web server', lx: 540, ly: 270 },
    ],
    links: { a: [[80, 180], [80, 70], [310, 70]], b: [[310, 70], [540, 70], [540, 172]] },
    route: [['a', false], ['b', false], ['b', true], ['a', true]],
    to: 'Browser',
  },
  1997: {
    title: '1997 · Wi-Fi',
    about: 'In 1997 the IEEE published 802.11, the standard Wi-Fi is built on. A laptop could join a LAN by radio instead of a cable.',
    done: 'The laptop reached the router by radio, then the router forwarded the packet to the internet.',
    nodes: [
      { kind: 'laptop', x: 90, y: 200, name: 'Laptop', lx: 90, ly: 262, from: true },
      { kind: 'router', x: 310, y: 196, name: 'Wi-Fi router', lx: 310, ly: 252 },
      { kind: 'cloud', x: 480, y: 66, name: 'Internet' },
    ],
    links: { radio: [[140, 190], [262, 190]], up: [[310, 190], [310, 70], [480, 70]] },
    radio: ['radio'],
    route: [['radio', false], ['up', false]],
    to: 'Internet',
  },
};

const OPTIONS = Object.keys(ERAS).map((year) => ({ value: year, label: year }));

export default function TimelineLab(props) {
  const packets = usePackets();
  const [year, setYear] = useState('1969');
  const [lit, setLit] = useState([]);
  const [delivered, setDelivered] = useState(false);
  const era = ERAS[year];
  const [pip, setPip] = useState({ lead: ERAS[1969].title, tip: ERAS[1969].about });

  const pick = (next) => {
    packets.reset();
    setYear(next);
    setLit([]);
    setDelivered(false);
    setPip({ lead: ERAS[next].title, tip: ERAS[next].about });
  };

  const send = async () => {
    const run = packets.reset();
    setLit([]);
    setDelivered(false);
    setPip({ lead: 'Packet on its way', tip: `Follow it through the network of ${year}.` });
    for (const [id, reverse] of era.route) {
      setLit((current) => [...current, id]);
      if (!(await packets.travel(era.links[id], run, { reverse }))) return;
    }
    setDelivered(true);
    setPip({ lead: `${era.title}: delivered`, tip: era.done });
  };

  const isEnd = (node) => delivered && node.name === era.to;
  const names = era.nodes.map((node) => node.name).join(', ');

  return (
    <LabShell
      {...props}
      title="Explore the network timeline"
      intro="Pick a year, read what changed, then send a packet through the network of that time."
      kicker="TIMELINE LAB"
      number="02"
      label={`${era.title} network with ${names}.${delivered ? ` ${era.done}` : ''}`}
      pip={pip}
      controls={(
        <>
          <Segmented label="Year" options={OPTIONS} value={year} onChange={pick} />
          <button type="button" className="nq-lab__send" onClick={send}>Send packet</button>
        </>
      )}
    >
      {Object.entries(era.links).map(([id, points]) => (
        <Wire key={`${year}-${id}`} points={points} lit={lit.includes(id)} state={era.radio?.includes(id) ? 'radio' : 'up'} />
      ))}
      {era.radio && <Label x={200} y={176} tone="gold">802.11 radio</Label>}
      {era.nodes.filter((node) => node.kind === 'cloud').map((node) => <Cloud key={`${year}-${node.name}`} x={node.x} y={node.y} label={node.name} received={isEnd(node)} />)}
      {era.nodes.filter((node) => node.kind === 'router').map((node) => <Router key={`${year}-${node.name}`} x={node.x} y={node.y} received={isEnd(node)} />)}
      <g ref={packets.layerRef} />
      {era.nodes.map((node) => {
        const key = `${year}-${node.name}-${node.x}`;
        if (node.kind === 'laptop') return <Laptop key={key} x={node.x} y={node.y} received={isEnd(node)} />;
        if (node.kind === 'server') return <Server key={key} x={node.x} y={node.y} received={isEnd(node)} />;
        return null;
      })}
      {era.nodes.filter((node) => node.lx).map((node) => (
        <Label key={`${year}-label-${node.name}-${node.x}`} x={node.lx} y={node.ly} tone={node.from ? 'gold' : 'plain'}>{node.name}</Label>
      ))}
    </LabShell>
  );
}

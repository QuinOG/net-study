import React from 'react';
import * as Art from './lessonHeroParts';

const symbols = [
  [/wireless|wifi|wi-fi|radio|antenna/i, Art.AccessPoint],
  [/cloud|saas|iaas|paas/i, Art.Cloud],
  [/printer|print|toner/i, Art.Printer],
  [/battery|power supply/i, Art.Battery],
  [/phone|mobile|tablet/i, Art.Phone],
  [/laptop|client|workstation|endpoint/i, Art.Laptop],
  [/server|hosting|database/i, Art.Servers],
  [/packet|frame|segment/i, Art.Packet],
  [/switch|vlan/i, Art.Switch],
  [/router|routing|gateway|subnet/i, Art.Router],
  [/cable|ethernet|connector/i, Art.Rj45],
  [/memory|\bram\b/i, Art.Ram],
  [/drive|disk|storage|backup/i, Art.HardDrive],
  [/cpu|processor|chip/i, Art.Chip],
  [/key|secret/i, Art.Key],
  [/password|encrypt|cipher|lock/i, Art.Lock],
  [/identity|user|access|account/i, Art.Badge],
  [/firewall|protect|secure|defense/i, Art.Shield],
  [/malware|threat|virus/i, Art.Bug],
  [/mail|phish/i, Art.Mail],
  [/file|folder|directory/i, Art.Folder],
  [/command|script|shell|code/i, Art.Code],
  [/log|inspect|detect|verify|review|test/i, Art.Magnifier],
  [/config|settings|process/i, Art.Gear],
  [/time|latency|delay/i, Art.Clock],
  [/report|policy|record|document/i, Art.Doc],
];

export default function LessonHero({ visual }) {
  if (!visual) return null;
  const flow = visual.kind === 'flow';
  const List = flow ? 'ol' : 'ul';
  return <div className="lesson-hero">
    <svg width="0" height="0" aria-hidden="true" style={{position:'absolute'}}><Art.HeroDefs /></svg>
    <List aria-label={visual.title} data-flow={flow}>
      {visual.items.map(({ label, detail }, i) => {
        const Symbol = symbols.find(([pattern]) => pattern.test(label))?.[1]
          || symbols.find(([pattern]) => pattern.test(detail))?.[1] || [Art.Clipboard, Art.Gear, Art.Doc, Art.Magnifier][i];
        return <li key={i}>
          <svg viewBox="-96 -92 192 166" aria-hidden="true"><Symbol x={0} y={0} /></svg>
          <strong>{label}</strong><span>{detail}</span>
        </li>;
      })}
    </List>
  </div>;
}

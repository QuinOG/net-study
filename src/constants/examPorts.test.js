import { describe, expect, it } from 'vitest';
import { PORT_DATA } from './gameConstants';
import { EXAM_PORTS, SUPPLEMENTAL_PORTS } from './examPorts';

describe('exam port bank traceability', () => {
  it('covers every port listed in the official objectives', () => {
    for (const [exam, ports] of Object.entries(EXAM_PORTS)) {
      for (const port of ports) {
        expect(PORT_DATA[port], `${exam} port ${port}`).toBeDefined();
        expect(PORT_DATA[port].exams).toContain(exam);
      }
    }
  });

  it('keeps exam tags in sync with the traceability manifest', () => {
    for (const [port, entry] of Object.entries(PORT_DATA)) {
      for (const exam of entry.exams) expect(EXAM_PORTS[exam]).toContain(Number(port));
      for (const [exam, ports] of Object.entries(EXAM_PORTS)) {
        expect(entry.exams.includes(exam)).toBe(ports.includes(Number(port)));
      }
    }
  });

  it('marks supplemental services with no exam codes', () => {
    expect(SUPPLEMENTAL_PORTS.length).toBeGreaterThan(0);
    for (const port of SUPPLEMENTAL_PORTS) {
      expect(PORT_DATA[port]).toBeDefined();
      expect(PORT_DATA[port].exams).toEqual([]);
    }
  });

  it('provides the existing game fields and required learning metadata', () => {
    for (const entry of Object.values(PORT_DATA)) {
      expect(entry.protocol).toEqual(expect.any(String));
      expect(entry.category).toEqual(expect.any(String));
      expect(entry.family).toEqual(expect.any(String));
      expect(entry.exams).toEqual(expect.any(Array));
      expect(entry.transport).toEqual(expect.any(String));
      expect(entry.context).toEqual(expect.any(String));
      expect(entry.context.length).toBeGreaterThan(0);
    }
  });
});

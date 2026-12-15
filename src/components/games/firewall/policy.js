// IPv4 policy model: rules run top to bottom, the first match decides,
// and traffic that matches no rule is denied.

const MAX_IP = 2 ** 32 - 1;
const MAX_PORT = 65535;
const MAX_PORT_ITEMS = 10;
export const MAX_RULES = 12;
const ACTIONS = ['allow', 'deny'];
const PROTOCOLS = ['tcp', 'udp', 'icmp', 'any'];

export function ipToNumber(text) {
  const parts = String(text).trim().split('.');
  if (parts.length !== 4 || parts.some(part => !/^(0|[1-9]\d{0,2})$/.test(part) || Number(part) > 255)) return null;
  return parts.reduce((total, part) => total * 256 + Number(part), 0);
}

export function numberToIp(value) {
  return [24, 16, 8, 0].map(shift => Math.floor(value / 2 ** shift) % 256).join('.');
}

/** Returns an inclusive { lo, hi } range, or { error }. */
export function parseAddress(text) {
  const value = String(text ?? '').trim().toLowerCase();
  if (value === 'any') return { lo: 0, hi: MAX_IP };
  const [address, prefixText, ...extra] = value.split('/');
  const base = ipToNumber(address);
  if (base === null || extra.length || (prefixText !== undefined && !/^\d{1,2}$/.test(prefixText))) {
    return { error: `"${text}" is not an IPv4 address or CIDR range.` };
  }
  const prefix = prefixText === undefined ? 32 : Number(prefixText);
  if (prefix > 32) return { error: 'An IPv4 prefix must be from /0 to /32.' };
  const size = 2 ** (32 - prefix);
  if (base % size !== 0) {
    return { error: `${value} starts inside a range. The network address is ${numberToIp(base - (base % size))}/${prefix}.` };
  }
  return { lo: base, hi: base + size - 1 };
}

/** Returns { ranges: [[lo, hi], ...] }, or { error }. */
export function parsePorts(text) {
  const value = String(text ?? '').trim().toLowerCase();
  if (value === 'any') return { ranges: [[0, MAX_PORT]] };
  const items = value.split(',').map(item => item.trim());
  if (items.length > MAX_PORT_ITEMS) return { error: `Use at most ${MAX_PORT_ITEMS} ports or ranges in one rule.` };
  const ranges = [];
  for (const item of items) {
    const match = item.match(/^(\d{1,5})(?:\s*-\s*(\d{1,5}))?$/);
    const lo = match ? Number(match[1]) : NaN;
    const hi = match?.[2] === undefined ? lo : Number(match[2]);
    if (!(lo >= 1 && hi <= MAX_PORT && lo <= hi)) {
      return { error: 'Enter ports from 1 to 65535, such as 443, 80,443 or 8000-8010.' };
    }
    ranges.push([lo, hi]);
  }
  return { ranges };
}

/** Returns an error message, or an empty string for a usable rule. */
export function validateRule(rule) {
  if (!ACTIONS.includes(rule.action)) return 'Choose an action.';
  if (!PROTOCOLS.includes(rule.protocol)) return 'Choose a protocol.';
  const ports = parsePorts(rule.port);
  if (ports.error) return `Port: ${ports.error}`;
  if (!['tcp', 'udp'].includes(rule.protocol) && String(rule.port).trim().toLowerCase() !== 'any') {
    return 'Port: only TCP and UDP use ports. Enter any, or choose TCP or UDP.';
  }
  const source = parseAddress(rule.source);
  if (source.error) return `Source: ${source.error}`;
  const destination = parseAddress(rule.destination);
  return destination.error ? `Destination: ${destination.error}` : '';
}

function compile(rules) {
  return rules.map((rule) => {
    const error = validateRule(rule);
    if (error) throw new Error(error);
    return {
      action: rule.action,
      protocol: rule.protocol,
      ports: parsePorts(rule.port).ranges,
      source: parseAddress(rule.source),
      destination: parseAddress(rule.destination),
    };
  });
}

function firstMatch(compiled, source, destination, protocol, port) {
  return compiled.findIndex(rule => (
    (rule.protocol === 'any' || rule.protocol === protocol)
    && source >= rule.source.lo && source <= rule.source.hi
    && destination >= rule.destination.lo && destination <= rule.destination.hi
    && (protocol === 'icmp' || rule.ports.some(([lo, hi]) => port >= lo && port <= hi))
  ));
}

const decision = (compiled, index) => ({
  action: index < 0 ? 'deny' : compiled[index].action,
  ruleIndex: index,
});

export function evaluatePolicy(rules, flow) {
  const compiled = compile(rules);
  return decision(compiled, firstMatch(
    compiled, ipToNumber(flow.source), ipToNumber(flow.destination), flow.protocol, flow.port,
  ));
}

// Rule edges cut each field into intervals. Every value inside an interval gets
// the same decision, so one sample per interval covers the whole field.
function samples(ranges, max, friendly) {
  const starts = new Set([0]);
  ranges.forEach(([lo, hi]) => {
    starts.add(lo);
    if (hi < max) starts.add(hi + 1);
  });
  const sorted = [...starts].sort((a, b) => a - b);
  const inside = sorted.map((start, index) => {
    const next = sorted[index + 1] ?? max + 1;
    return next - start > 1 ? start + 1 : start;
  });
  return [...new Set([...friendly, ...inside])];
}

/**
 * Compares a policy with the reference across every IPv4 source, destination,
 * protocol and port. Returns one unwanted allow, one missing allow, and rules
 * that never decide any traffic.
 */
export function comparePolicies(rules, reference, flows = []) {
  const user = compile(rules);
  const expected = compile(reference);
  const all = [...user, ...expected];
  const addresses = field => samples(
    all.map(rule => [rule[field].lo, rule[field].hi]),
    MAX_IP,
    [...flows.map(flow => flow[field]), '203.0.113.77', '10.250.250.250'].map(ipToNumber),
  );
  const sources = addresses('source');
  const destinations = addresses('destination');
  const ports = samples(
    all.flatMap(rule => rule.ports),
    MAX_PORT,
    [...flows.map(flow => flow.port).filter(Boolean), 443, 22, 3389],
  ).filter(port => port > 0);
  const services = [
    ...ports.map(port => ['tcp', port]),
    ...ports.map(port => ['udp', port]),
    ['icmp', null],
  ];
  const used = new Set();
  let unwanted = null;
  let missing = null;

  for (const [protocol, port] of services) {
    for (const source of sources) {
      for (const destination of destinations) {
        const index = firstMatch(user, source, destination, protocol, port);
        used.add(index);
        const actual = decision(user, index).action;
        const wanted = decision(expected, firstMatch(expected, source, destination, protocol, port)).action;
        if (actual !== wanted) {
          const flow = { source: numberToIp(source), destination: numberToIp(destination), protocol, port };
          if (actual === 'allow') unwanted ??= flow;
          else missing ??= flow;
        }
      }
    }
  }
  return { unwanted, missing, unusedRules: rules.map((_, index) => index).filter(index => !used.has(index)) };
}

/**
 * Scores required flows and blocked flows separately, then multiplies the shares.
 * Allow-everything and deny-everything both score zero. Only a policy that
 * matches the reference for all traffic scores 100.
 */
export function scorePolicy(rules, scenario) {
  const comparison = comparePolicies(rules, scenario.reference, scenario.flows);
  const check = (flow) => {
    const result = evaluatePolicy(rules, flow);
    return { ...flow, ...result, ok: result.action === flow.expect };
  };
  const flows = scenario.flows.map(check);
  const failed = expect => flows.some(flow => flow.expect === expect && !flow.ok);

  // The listed flows can miss a broad or narrow rule, so add the difference found.
  if (comparison.unwanted && !failed('deny')) {
    flows.push(check({
      ...comparison.unwanted,
      name: 'Extra access found',
      expect: 'deny',
      why: 'No requirement asks for this flow. Narrow the rule that allowed it.',
    }));
  }
  if (comparison.missing && !failed('allow')) {
    flows.push(check({
      ...comparison.missing,
      name: 'Missing access found',
      expect: 'allow',
      why: 'A requirement covers this flow. Check the range, port and rule order.',
    }));
  }

  const share = (expect) => {
    const group = flows.filter(flow => flow.expect === expect);
    return group.filter(flow => flow.ok).length / group.length;
  };
  return {
    score: Math.round(share('allow') * share('deny') * 100),
    flows,
    blockedRequired: flows.filter(flow => flow.expect === 'allow' && !flow.ok).length,
    allowedUnwanted: flows.filter(flow => flow.expect === 'deny' && !flow.ok).length,
    unusedRules: comparison.unusedRules,
  };
}

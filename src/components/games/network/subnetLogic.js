import { shuffle, pick, between } from './questionDeck';

export const SUBNET_PREFIX_POOLS = {
  EASY: [24, 25, 26, 27, 28, 23, 22],
  MEDIUM: [16, 18, 20, 21, 22, 23, 25, 26, 27, 28],
  HARD: [9, 10, 12, 13, 14, 15, 17, 19, 21, 23, 27, 28, 29, 30],
};

const ORDINALS = ['1st', '2nd', '3rd', '4th'];

export function ipToInt(ip) {
  if (!ip) return 0;
  const parts = ip.split('.').map(Number);
  return (((parts[0] << 24) >>> 0) + ((parts[1] << 16) >>> 0) + ((parts[2] << 8) >>> 0) + (parts[3] >>> 0)) >>> 0;
}

export function intToIp(num) {
  return [
    (num >>> 24) & 0xFF,
    (num >>> 16) & 0xFF,
    (num >>> 8) & 0xFF,
    num & 0xFF,
  ].join('.');
}

export function prefixToMaskInt(prefix) {
  if (prefix <= 0) return 0;
  if (prefix >= 32) return 0xFFFFFFFF;
  return (~((1 << (32 - prefix)) - 1)) >>> 0;
}

export function prefixToMask(prefix) {
  return intToIp(prefixToMaskInt(prefix));
}

export function getSubnetDetails(ip, prefix) {
  const ipInt = ipToInt(ip);
  const maskInt = prefixToMaskInt(prefix);
  const hostBits = 32 - prefix;
  const blockSize = 2 ** hostBits;
  const networkInt = (ipInt & maskInt) >>> 0;
  const broadcastInt = (networkInt | ((blockSize - 1) >>> 0)) >>> 0;
  const firstUsableInt = (networkInt + 1) >>> 0;
  const lastUsableInt = (broadcastInt - 1) >>> 0;

  const fixedOctets = Math.floor(prefix / 8);
  const mod = prefix % 8;
  const interestingOctetIndex = Math.min(3, fixedOctets);
  const increment = mod === 0 ? 256 : 2 ** (8 - mod);
  const maskOctets = prefixToMask(prefix).split('.').map(Number);
  const ipOctets = ip.split('.').map(Number);
  const netOctets = intToIp(networkInt).split('.').map(Number);
  const bcastOctets = intToIp(broadcastInt).split('.').map(Number);

  return {
    ip,
    prefix,
    mask: prefixToMask(prefix),
    maskOctet: maskOctets[interestingOctetIndex],
    network: intToIp(networkInt),
    broadcast: intToIp(broadcastInt),
    firstUsable: intToIp(firstUsableInt),
    lastUsable: intToIp(lastUsableInt),
    blockSize,
    usableHosts: Math.max(0, blockSize - 2),
    fixedOctets,
    interestingOctetIndex,
    interestingOctetOrdinal: ORDINALS[interestingOctetIndex],
    increment,
    hostOctet: ipOctets[interestingOctetIndex],
    blockStart: netOctets[interestingOctetIndex],
    blockEnd: bcastOctets[interestingOctetIndex],
  };
}

export function buildSubnetHint(details) {
  const { prefix, mask, interestingOctetOrdinal, increment, blockSize, usableHosts } = details;
  if (prefix % 8 === 0) {
    return `Mask ${mask} · /${prefix} splits on a full octet boundary (${blockSize.toLocaleString()} addresses, ${usableHosts.toLocaleString()} usable)`;
  }
  return `Mask ${mask} · ${interestingOctetOrdinal} octet steps by ${increment} (${blockSize.toLocaleString()} addresses, ${usableHosts.toLocaleString()} usable)`;
}

export function buildSubnetSteps(details, wrongKeys = []) {
  const {
    prefix, mask, maskOctet, interestingOctetOrdinal, increment,
    hostOctet, blockStart, blockEnd, network, broadcast, firstUsable, lastUsable, usableHosts,
  } = details;

  const steps = [];
  if (prefix % 8 === 0) {
    steps.push(`/${prefix} (${mask}) aligns on an octet boundary: host octets run from 0 to 255 (${usableHosts.toLocaleString()} usable hosts).`);
  } else {
    steps.push(`/${prefix} = ${mask}, so the ${interestingOctetOrdinal} octet steps by ${increment} (256 - ${maskOctet}).`);
    steps.push(`In the ${interestingOctetOrdinal} octet, ${hostOctet} sits in ${blockStart}–${blockEnd}, giving network ${network} and broadcast ${broadcast}.`);
  }

  const needsUsable = wrongKeys.length === 0
    || wrongKeys.includes('firstUsable')
    || wrongKeys.includes('lastUsable');
  if (needsUsable) {
    steps.push(`Usable range is network + 1 (${firstUsable}) to broadcast - 1 (${lastUsable}).`);
  }
  return steps;
}

function pickScenarioForPrefix(prefix, rng) {
  if (prefix >= 29) {
    return pick([
      'Point-to-point router transit link',
      'Firewall HA interconnect subnet',
      'ISP handoff /30–/29 link block',
    ], rng);
  }
  if (prefix >= 25) {
    return pick([
      'Server DMZ VLAN segment',
      'Branch office workstation subnet',
      'Voice VLAN address pool',
      'IoT camera segment',
    ], rng);
  }
  if (prefix >= 22) {
    return pick([
      'Floor Wi-Fi client pool',
      'Branch campus LAN block',
      'Data center rack subnet',
      'Remote VPN client pool',
    ], rng);
  }
  return pick([
    'Regional WAN aggregation block',
    'Cloud VPC CIDR allocation',
    'Enterprise campus supernet',
    'Multi-building core allocation',
  ], rng);
}

function generateIpForPrefix(prefix, rng) {
  // Choose realistic enterprise/private or lab address bases appropriate for the prefix length.
  let o1;
  let o2;
  let o3;
  let o4;

  if (prefix >= 24) {
    const family = pick(['192', '172', '10'], rng);
    if (family === '192') {
      o1 = 192;
      o2 = 168;
      o3 = between(1, 250, rng);
    } else if (family === '172') {
      o1 = 172;
      o2 = between(16, 31, rng);
      o3 = between(1, 250, rng);
    } else {
      o1 = 10;
      o2 = between(1, 240, rng);
      o3 = between(1, 250, rng);
    }
    o4 = between(1, 254, rng);
  } else if (prefix >= 16) {
    const family = pick(['172', '10'], rng);
    if (family === '172') {
      o1 = 172;
      o2 = between(16, 31, rng);
    } else {
      o1 = 10;
      o2 = between(1, 240, rng);
    }
    o3 = between(1, 254, rng);
    o4 = between(1, 254, rng);
  } else {
    o1 = pick([10, 100, 172, 198], rng);
    o2 = between(1, 254, rng);
    o3 = between(1, 254, rng);
    o4 = between(1, 254, rng);
  }

  // Ensure the host IP is strictly inside the subnet (not already the network or broadcast address).
  const candidate = `${o1}.${o2}.${o3}.${o4}`;
  const details = getSubnetDetails(candidate, prefix);
  if (candidate === details.network || candidate === details.broadcast) {
    const netInt = ipToInt(details.network);
    const offset = details.blockSize > 4 ? between(1, Math.min(details.blockSize - 2, 200), rng) : 1;
    return intToIp((netInt + offset) >>> 0);
  }
  return candidate;
}

export function createSubnetDeck(difficulty = 'EASY', rng = Math.random) {
  const pool = SUBNET_PREFIX_POOLS[difficulty] || SUBNET_PREFIX_POOLS.EASY;
  let queue = [];
  let lastPrefix = null;

  const draw = () => {
    if (!queue.length) {
      queue = shuffle(pool, rng);
      if (queue.length > 1 && queue[0] === lastPrefix) {
        queue.push(queue.shift());
      }
    }
    const prefix = queue.shift();
    lastPrefix = prefix;
    const ip = generateIpForPrefix(prefix, rng);
    const scenario = pickScenarioForPrefix(prefix, rng);
    return { ip, prefix, scenario };
  };

  return { draw };
}

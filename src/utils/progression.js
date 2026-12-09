export function getLevelProgress(totalXP = 0) {
  let remaining = Math.max(0, Number(totalXP) || 0);
  let level = 1;
  let required = 50;
  while (remaining >= required) {
    remaining -= required;
    level += 1;
    required = Math.floor(required * 1.25);
  }
  return {
    level,
    current: remaining,
    required,
    percent: required ? Math.round((remaining / required) * 100) : 0,
  };
}

export function getRankTitle(level = 1) {
  const n = Math.max(1, Number(level) || 1);
  if (n >= 20) return 'Principal Architect';
  if (n >= 15) return 'Network Architect';
  if (n >= 10) return 'Systems Engineer';
  if (n >= 6) return 'Packet Analyst';
  if (n >= 3) return 'Network Operator';
  return 'Network Novice';
}

export function formatNumber(value = 0) {
  return new Intl.NumberFormat('en-US').format(Number(value) || 0);
}

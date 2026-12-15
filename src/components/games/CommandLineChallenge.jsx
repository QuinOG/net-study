import React, { useMemo } from 'react';
import { FiTerminal } from 'react-icons/fi';
import CasePracticeGame from './CasePracticeGame';
import { resolveCaseBank } from './caseDeck';

const commandBankModules = import.meta.glob('./commandCases.json', { eager: true, import: 'default' });
const loadedCommandCases = commandBankModules['./commandCases.json'];

// Used only before src/components/games/commandCases.json is present.
const FALLBACK_COMMAND_CASES = [
  {
    id: 'cmd-fallback-flushdns',
    question: 'A Windows workstation still resolves an internal intranet host to its old IP address after a DNS A-record update. Which command clears the local resolver cache?',
    choices: ['ipconfig /flushdns', 'ipconfig /release', 'netstat -an', 'arp -a'],
    answer: 0,
    why: 'ipconfig /flushdns purges cached DNS entries so the host queries the DNS server again, while /release drops the DHCP lease, netstat lists sockets, and arp -a displays the ARP table.',
    objective: 'N10-009 5.4',
  },
  {
    id: 'cmd-fallback-traceroute',
    question: 'Users on a branch Linux server report that traffic to a partner API stops somewhere past the campus gateway. Which command identifies the hop where packets stop?',
    choices: ['traceroute', 'ping -c 1', 'ip addr show', 'dig +short'],
    answer: 0,
    why: 'traceroute reveals each Layer 3 hop along the path so you can pinpoint where forwarding stops, whereas ping tests only end-to-end reachability, ip addr shows local interfaces, and dig queries DNS.',
    objective: 'N10-009 5.4',
  },
  {
    id: 'cmd-fallback-ss',
    question: 'You need to verify which local TCP ports a Linux web server is currently listening on without relying on deprecated tools. Which command should you run?',
    choices: ['ss -tuln', 'ip route show', 'arp -n', 'nslookup'],
    answer: 0,
    why: 'ss -tuln lists active listening TCP and UDP sockets with numeric ports, while ip route shows the routing table, arp -n shows neighbor MAC entries, and nslookup queries DNS.',
    objective: 'N10-009 5.4',
  },
  {
    id: 'cmd-fallback-dig',
    question: 'Mail delivery to a domain is failing and you need to inspect its MX records directly from a Linux terminal. Which command queries those records?',
    choices: ['dig example.com MX', 'ping example.com', 'ip link show', 'chmod 600 example.com'],
    answer: 0,
    why: 'dig example.com MX queries DNS specifically for mail exchanger records, whereas ping tests ICMP reachability, ip link shows interface state, and chmod changes file permissions.',
    objective: 'N10-009 5.4',
  },
];

function CommandLineChallenge({ cases } = {}) {
  const bank = useMemo(
    () => resolveCaseBank(cases, loadedCommandCases, FALLBACK_COMMAND_CASES),
    [cases],
  );

  return (
    <CasePracticeGame
      cases={bank}
      topic="Command line"
      gameTitle="Command Line Challenge"
      gameSlug="command"
      soundContext="CommandLineChallenge"
      getStatsKey={() => 'commandLineStats'}
      regionLabel="Command Line Challenge"
      questionLabel="Choose the command"
      className="cmd-play"
      counterNoun="cases"
      idleIcon={FiTerminal}
    />
  );
}

export default CommandLineChallenge;

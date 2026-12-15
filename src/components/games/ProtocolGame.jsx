import React, { useMemo } from 'react';
import { FiZap } from 'react-icons/fi';
import CasePracticeGame from './CasePracticeGame';
import { resolveCaseBank } from './caseDeck';

const protocolBankModules = import.meta.glob('./protocolCases.json', { eager: true, import: 'default' });
const loadedProtocolCases = protocolBankModules['./protocolCases.json'];

// Used only before src/components/games/protocolCases.json is present.
const FALLBACK_PROTOCOL_CASES = [
  {
    id: 'proto-fallback-ssh',
    question: 'An administrator needs encrypted command-line access to a core switch over an untrusted management VLAN. Which protocol fits best?',
    choices: ['SSH', 'Telnet', 'SNMPv2c', 'TFTP'],
    answer: 0,
    why: 'SSH encrypts credentials and session commands, whereas Telnet sends both in cleartext and SNMPv2c or TFTP do not provide interactive terminal sessions.',
    objective: 'N10-009 1.4',
  },
  {
    id: 'proto-fallback-snmpv3',
    question: 'A security audit requires polling router interface counters with both message authentication and payload encryption. Which protocol should you configure?',
    choices: ['SNMPv3', 'SNMPv1', 'ICMP', 'Syslog over UDP'],
    answer: 0,
    why: 'SNMPv3 supports authentication and encryption (authPriv) for device polling, while SNMPv1 uses cleartext community strings and ICMP or UDP Syslog do not poll MIB counters.',
    objective: 'N10-009 3.2',
  },
  {
    id: 'proto-fallback-ntp',
    question: 'Firewalls and switches show timestamps that drift by several minutes, making incident correlation unreliable. Which protocol resolves this?',
    choices: ['NTP', 'DHCP', 'ARP', 'LDAP'],
    answer: 0,
    why: 'NTP synchronizes system clocks across network devices to a common time source, whereas DHCP assigns IP settings, ARP resolves MAC addresses, and LDAP handles directory queries.',
    objective: 'N10-009 1.4',
  },
  {
    id: 'proto-fallback-sftp',
    question: 'A backup script must copy router configuration archives to a remote Linux server without exposing credentials or file contents. Which protocol should it use?',
    choices: ['SFTP', 'FTP', 'TFTP', 'HTTP'],
    answer: 0,
    why: 'SFTP transfers files inside an encrypted SSH session, while standard FTP, TFTP, and HTTP transmit data without transport encryption.',
    objective: 'N10-009 1.4',
  },
];

function ProtocolGame({ cases } = {}) {
  const bank = useMemo(
    () => resolveCaseBank(cases, loadedProtocolCases, FALLBACK_PROTOCOL_CASES),
    [cases],
  );

  return (
    <CasePracticeGame
      cases={bank}
      topic="Ports & Protocols"
      gameTitle="Protocol Decisions"
      gameSlug="protocol"
      gameType="protocols"
      getStatsKey={(user) => `protocolGameStats_${user?.id || user?.guestId || 'guest'}`}
      regionLabel="Protocol decisions"
      questionLabel="Choose the protocol"
      className="proto-play"
      counterNoun="cases"
      idleIcon={FiZap}
    />
  );
}

export default ProtocolGame;

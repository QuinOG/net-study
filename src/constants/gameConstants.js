// Port bank backed by the official objectives and traceability in examPorts.js.
export const PORT_DATA = {
  20: { protocol: "FTP", category: "File Transfer", family: "FTP", exams: ["220-1201", "N10-009"], transport: "TCP", context: "FTP default data channel; active mode uses server TCP 20." },
  21: { protocol: "FTP", category: "File Transfer", family: "FTP", exams: ["220-1201", "N10-009"], transport: "TCP", context: "FTP control connection; file data uses a separate connection." },
  22: { protocol: "SSH / SFTP", category: "Remote Access", family: "SSH", exams: ["220-1201", "N10-009"], transport: "TCP", context: "SSH remote shell and SFTP file transfer both use TCP 22." },
  23: { protocol: "Telnet", category: "Remote Access", family: "Telnet", exams: ["220-1201", "N10-009"], transport: "TCP", context: "Legacy plaintext remote terminal access." },
  25: { protocol: "SMTP", category: "Email", family: "SMTP", exams: ["220-1201", "N10-009"], transport: "TCP", context: "SMTP server-to-server mail transfer; submission commonly uses 587." },
  53: { protocol: "DNS", category: "Name Resolution", family: "DNS", exams: ["220-1201", "N10-009"], transport: "TCP/UDP", context: "DNS queries usually use UDP; TCP is used for zone transfers and large responses." },
  67: { protocol: "DHCP", category: "Network Management", family: "DHCP", exams: ["220-1201", "N10-009"], transport: "UDP", context: "DHCPv4 server receives client requests on UDP 67." },
  68: { protocol: "DHCP", category: "Network Management", family: "DHCP", exams: ["220-1201", "N10-009"], transport: "UDP", context: "DHCPv4 client receives server replies on UDP 68." },
  69: { protocol: "TFTP", category: "File Transfer", family: "TFTP", exams: ["N10-009"], transport: "UDP", context: "Trivial File Transfer Protocol; data uses negotiated transfer identifiers." },
  80: { protocol: "HTTP", category: "Web", family: "HTTP", exams: ["220-1201", "N10-009"], transport: "TCP", context: "Unencrypted web traffic." },
  110: { protocol: "POP3", category: "Email", family: "POP3", exams: ["220-1201"], transport: "TCP", context: "Traditional, unencrypted mailbox retrieval." },
  123: { protocol: "NTP", category: "Time Synchronization", family: "NTP", exams: ["N10-009"], transport: "UDP", context: "Network time synchronization." },
  137: { protocol: "NetBIOS Name Service", category: "File and Printer Sharing", family: "NetBIOS", exams: ["220-1201"], transport: "TCP/UDP", context: "NetBIOS name registration and resolution over NetBT." },
  138: { protocol: "NetBIOS Datagram Service", category: "File and Printer Sharing", family: "NetBIOS", exams: ["220-1201"], transport: "UDP", context: "Connectionless NetBIOS datagrams over NetBT." },
  139: { protocol: "NetBIOS Session Service", category: "File and Printer Sharing", family: "NetBIOS", exams: ["220-1201"], transport: "TCP", context: "Session service for SMB over NetBIOS/NetBT." },
  143: { protocol: "IMAP", category: "Email", family: "IMAP", exams: ["220-1201"], transport: "TCP", context: "Traditional, unencrypted mailbox access and synchronization." },
  161: { protocol: "SNMP", category: "Network Management", family: "SNMP", exams: ["N10-009"], transport: "UDP", context: "SNMP manager queries and agent responses." },
  162: { protocol: "SNMP Trap", category: "Network Management", family: "SNMP", exams: ["N10-009"], transport: "UDP", context: "SNMP agents send traps and informs to a manager." },
  389: { protocol: "LDAP", category: "Directory Services", family: "LDAP", exams: ["220-1201", "N10-009"], transport: "TCP/UDP", context: "Unencrypted LDAP directory access; commonly TCP." },
  443: { protocol: "HTTPS", category: "Web", family: "HTTP", exams: ["220-1201", "N10-009"], transport: "TCP", context: "HTTP protected with TLS; HTTP/3 uses QUIC on UDP 443." },
  445: { protocol: "SMB / CIFS", category: "File and Printer Sharing", family: "SMB", exams: ["220-1201", "N10-009"], transport: "TCP", context: "Direct-hosted SMB file and printer sharing." },
  514: { protocol: "Syslog", category: "Logging", family: "Syslog", exams: ["N10-009"], transport: "UDP", context: "Traditional connectionless syslog; secure syslog commonly uses TCP 6514." },
  587: { protocol: "SMTP Submission", category: "Email", family: "SMTP", exams: ["N10-009"], transport: "TCP", context: "Message submission from mail clients to a server, commonly with STARTTLS." },
  636: { protocol: "LDAPS", category: "Directory Services", family: "LDAP", exams: ["N10-009"], transport: "TCP", context: "LDAP over TLS from connection start." },
  1433: { protocol: "Microsoft SQL Server", category: "Database", family: "SQL Server", exams: ["N10-009"], transport: "TCP", context: "Default Microsoft SQL Server client connection port." },
  3389: { protocol: "RDP", category: "Remote Access", family: "RDP", exams: ["220-1201", "N10-009"], transport: "TCP/UDP", context: "Remote Desktop Protocol; modern RDP can use UDP as well as TCP." },
  990: { protocol: "FTPS", category: "File Transfer", family: "FTP", exams: [], transport: "TCP", context: "Implicit FTP over TLS control connection; distinct from explicit FTPS on TCP 21." },
  993: { protocol: "IMAPS", category: "Email", family: "IMAP", exams: [], transport: "TCP", context: "IMAP over TLS from connection start." },
  995: { protocol: "POP3S", category: "Email", family: "POP3", exams: [], transport: "TCP", context: "POP3 over TLS from connection start." },
  6514: { protocol: "Syslog over TLS", category: "Logging", family: "Syslog", exams: [], transport: "TCP", context: "Syslog messages protected by TLS." },
};

// Question types for the combined game
export const QUESTION_TYPES = {
  PORT: 'port',     // Ask for port number
  PROTOCOL: 'protocol'  // Ask for protocol name
};

// Game modes
export const GAME_MODES = {
  TIME_ATTACK: 'TIME_ATTACK',
  PRACTICE: 'PRACTICE'
};

// Default statistics for new users
export const DEFAULT_STATS = {
  bestScore: 0,
  bestStreak: 0,
  gamesPlayed: 0,
  totalAttempts: 0,
  correctAnswers: 0
};

// Difficulty levels with their settings
export const DIFFICULTY_LEVELS = {
  EASY: {
    name: 'Easy',
    timeLimit: 60,
    timePenalty: 3,
    multiplier: 1,
    showHints: true
  },
  MEDIUM: {
    name: 'Medium',
    timeLimit: 45,
    timePenalty: 5,
    multiplier: 1.5,
    showHints: false
  },
  HARD: {
    name: 'Hard',
    timeLimit: 30,
    timePenalty: 7,
    multiplier: 2,
    showHints: false
  }
};

// Special bonus types for random events
export const BONUS_TYPES = {
  DOUBLE_POINTS: 'doublePoints',
  EXTRA_TIME: 'extraTime',
  POWER_UP: 'powerUp',
  INSTANT_POINTS: 'instantPoints'
};

// Port Game specific settings
export const PORT_GAME_SETTINGS = {
  // Initial power-ups
  INITIAL_POWER_UPS: {
    timeFreeze: 1,
    categoryReveal: 1,
    skipQuestion: 1
  },
  
  // Streak milestones and rewards
  STREAK_MILESTONES: [5, 10, 15],
  STREAK_REWARDS: {
    15: { type: 'timeFreeze', amount: 1 },
    10: { type: 'skipQuestion', amount: 1 },
    5: { type: 'categoryReveal', amount: 1 }
  },
  
  // Scoring settings
  BASE_POINTS: 100,
  BONUS_TIME: 5,
  
  // Challenge types
  CHALLENGE_TYPES: [
    { type: 'streak', target: 10, description: 'Get a streak of 10 correct answers' },
    { type: 'accuracy', target: 90, description: 'Maintain 90% accuracy with at least 20 answers' },
    { type: 'score', target: 1500, description: 'Score 1500+ points in Time Attack mode' },
    { type: 'time', target: 120, description: 'Survive for 120 seconds in Time Attack Hard mode' },
    { type: 'combo', target: 8, description: 'Reach an 8x combo' }
  ],
  
  // Power-up effects
  POWER_UP_EFFECTS: {
    timeFreeze: { duration: 5, type: 'time' },
    categoryReveal: { type: 'reveal' },
    skipQuestion: { type: 'skip' }
  },
  
  // Daily challenge reward
  DAILY_CHALLENGE_XP_REWARD: 500
};

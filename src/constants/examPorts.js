/**
 * Traceability for PORT_DATA.
 *
 * Official objective tables:
 * - 220-1201 objective 1.3, PDF p. 4: https://assets.ctfassets.net/82ripq7fjls2/1oSdlyujpaX3GrM0rir6Ge/91afb2be72785281e8fb4c0d9a70c6f4/CompTIA-A-220-1201-Exam-Objectives-3.0.pdf
 * - 220-1202 objective document: https://assets.ctfassets.net/82ripq7fjls2/6I8WL66IBa1AUovioDGrnM/f74a7eca336fd4e4c8e723a1f893086d/CompTIA-A-220-1202-Exam-Objectives-3.0.pdf . It contains no explicit service port number table.
 * - N10-009 objective 1.4, PDF p. 4: https://assets.ctfassets.net/82ripq7fjls2/113XqW3JHT7AlIU33M63I0/af42da2af7383a38f318bad10aa9afbd/Network_Plus_N10-009_Exam_Objectives.pdf
 * - SY0-801 objective document: https://assets.ctfassets.net/82ripq7fjls2/6TYWUym0Nudqa8nGEnegjG/efe4d00ab0b7980a594b83edf67db802/CompTIA_Security__SY0-801_Exam_Objectives__2.0_.pdf . It mentions ports/services generally but gives no explicit service port numbers.
 *
 * IANA service-name/port registry (current assignments and transport):
 * https://www.iana.org/assignments/service-names-port-numbers
 * Additional behavior/context references: RFC 959 (FTP), RFC 2131 (DHCP),
 * RFC 1035 (DNS), RFC 3501/RFC 8314 (mail TLS), RFC 5425 (syslog TLS).
 *
 * Exam arrays reflect only explicit official objective table membership. In
 * particular, broad security objectives do not imply that every port is a
 * Security+ objective. Supplemental TLS variants are explicitly untagged.
 */

export const EXAM_PORTS = {
  "220-1201": [20, 21, 22, 23, 25, 53, 67, 68, 80, 110, 137, 138, 139, 143, 389, 443, 445, 3389],
  "220-1202": [],
  "N10-009": [20, 21, 22, 23, 25, 53, 67, 68, 69, 80, 123, 161, 162, 389, 443, 445, 514, 587, 636, 1433, 3389],
  "SY0-801": [],
};

export const SUPPLEMENTAL_PORTS = [990, 993, 995, 6514];

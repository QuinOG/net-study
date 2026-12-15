import { ellipse, star, bus, tiers } from './TopologyDiagram';
import { createDeck, pick, shuffle } from './questionDeck';
import { refs } from './objectives';

const fullMeshLinks = (names) => {
  const links = [];
  for (let i = 0; i < names.length; i += 1) {
    for (let j = i + 1; j < names.length; j += 1) {
      links.push([names[i], names[j]]);
    }
  }
  return links;
};

const ringLinks = (names) => names.map((name, i) => [name, names[(i + 1) % names.length]]);

const spineLeafLinks = (spines, leaves) => spines.flatMap((s) => leaves.map((l) => [s, l]));

const CURATED_QUESTIONS = [
  // --- EASY: Diagram identification & basic fault impact ---
  {
    id: 'topo-star-identify',
    topic: 'star',
    difficulty: 'easy',
    mode: 'identify',
    label: 'Interpret the diagram',
    prompt: 'Which topology is shown, and what happens if SW-Core fails?',
    diagram: {
      nodes: star('SW-Core', ['PC-1', 'PC-2', 'PC-3', 'PC-4', 'PRN-1']),
      links: [['SW-Core', 'PC-1'], ['SW-Core', 'PC-2'], ['SW-Core', 'PC-3'], ['SW-Core', 'PC-4'], ['SW-Core', 'PRN-1']],
    },
    answer: 'Star topology; all endpoints lose connectivity to each other',
    wrong: [
      ['Partial mesh; endpoints reroute through neighboring PCs', 'No endpoint has a direct link to another endpoint, so traffic cannot bypass SW-Core.'],
      ['Ring topology; traffic reverses direction around the loop', 'There is no closed loop between endpoints, only point-to-point links to SW-Core.'],
      ['Bus topology; only PC-1 loses connectivity', 'Every node connects to a central switch rather than a shared coaxial trunk.'],
    ],
    steps: [
      'Every endpoint links only to SW-Core, which defines a star topology.',
      'Because SW-Core is the single central point, its failure isolates all five endpoints from one another.',
    ],
    objectives: refs('N 1.2', 'A1 2.7'),
  },
  {
    id: 'topo-ring-single-cut',
    topic: 'ring',
    difficulty: 'easy',
    mode: 'identify',
    label: 'Fault impact',
    prompt: 'The link between S2 and S3 is cut on this unidirectional ring. What is the result?',
    scenario: 'Each switch forwards frames clockwise around the ring with no secondary counter-rotating path.',
    diagram: {
      nodes: ellipse(['S1', 'S2', 'S3', 'S4', 'S5']),
      links: [['S1', 'S2'], ['S2', 'S3', 'CUT', 'down'], ['S3', 'S4'], ['S4', 'S5'], ['S5', 'S1']],
    },
    answer: 'The ring breaks and clockwise traffic cannot complete the loop',
    wrong: [
      ['Only S2 and S3 lose access while S1 and S4 keep a full loop', 'A single break in a unidirectional ring stops frames from circulating past the break.'],
      ['S1 automatically creates a wireless bridge to S3', 'Switches do not build ad-hoc wireless bridges when a wired ring link fails.'],
      ['Throughput doubles because collisions stop', 'Breaking the only path disrupts delivery rather than improving throughput.'],
    ],
    steps: [
      'A single ring gives each node two neighbors but only one clockwise path around the loop.',
      'Without a dual-ring or secondary path, cutting S2-S3 breaks the loop for traffic that must cross that segment.',
    ],
    objectives: refs('N 1.2', 'N 5.2'),
  },
  {
    id: 'topo-full-mesh-identify',
    topic: 'full-mesh',
    difficulty: 'easy',
    mode: 'identify',
    label: 'Interpret the diagram',
    prompt: 'Which topology connects these four routers, and how many direct links does each router hold?',
    diagram: {
      nodes: ellipse(['R1', 'R2', 'R3', 'R4']),
      links: fullMeshLinks(['R1', 'R2', 'R3', 'R4']),
    },
    answer: 'Full mesh with 3 direct links per router (6 links total)',
    wrong: [
      ['Partial mesh with 2 direct links per router (4 links total)', 'Count the diagonals: R1-R3 and R2-R4 are both connected, leaving no missing pair.'],
      ['Ring topology with 2 direct links per router (4 links total)', 'A ring has no crossing links between opposite routers.'],
      ['Star topology with 4 direct links per router (8 links total)', 'No single hub sits in the center, and 4 nodes can have at most 3 peer links each.'],
    ],
    steps: [
      'Every router connects directly to all 3 other routers, which is a full mesh.',
      'For n = 4 nodes, total links equal n(n - 1) / 2 = 4 * 3 / 2 = 6.',
    ],
    objectives: refs('N 1.2'),
  },
  {
    id: 'topo-bus-backbone',
    topic: 'bus',
    difficulty: 'easy',
    mode: 'identify',
    label: 'Fault impact',
    prompt: 'A break occurs between N2 and N3 on this shared bus backbone. What happens?',
    scenario: 'All stations share one linear cable with terminators at each end.',
    diagram: {
      nodes: bus(['N1', 'N2', 'N3', 'N4', 'N5']),
      links: [['N1', 'N2'], ['N2', 'N3', 'BREAK', 'down'], ['N3', 'N4'], ['N4', 'N5']],
    },
    answer: 'Signal reflections from the unterminated break disrupt the entire bus segment',
    wrong: [
      ['Traffic automatically reroutes around the back side of the bus', 'A bus topology has no return loop or alternate path.'],
      ['Only N2 goes offline while N1 reaches N5 normally', 'N1 and N5 are separated by the break and the open cable loses proper termination.'],
      ['The break converts the bus into a full mesh', 'Cutting a shared trunk cannot add new peer-to-peer links.'],
    ],
    steps: [
      'A physical bus relies on a continuous shared medium terminated at both ends.',
      'Cutting the backbone separates the sides and leaves open ends that reflect signals across the segment.',
    ],
    objectives: refs('N 1.2', 'N 5.2'),
  },
  {
    id: 'topo-hub-spoke-spof',
    topic: 'hub-and-spoke',
    difficulty: 'easy',
    mode: 'design',
    label: 'Resilience design',
    prompt: 'All branch sites connect only through HQ in this WAN. Which failure cuts off every branch from every other branch?',
    diagram: {
      nodes: tiers([['HQ-WAN'], ['Br-East', 'Br-West', 'Br-South']]),
      links: [['HQ-WAN', 'Br-East'], ['HQ-WAN', 'Br-West'], ['HQ-WAN', 'Br-South']],
    },
    answer: 'HQ-WAN failing, because it is the single point of failure in a hub-and-spoke WAN',
    wrong: [
      ['Br-East losing power, because branches daisy-chain through it', 'Br-West and Br-South connect directly to HQ-WAN, not through Br-East.'],
      ['The link between HQ-WAN and Br-West failing', 'That isolates only Br-West; Br-East and Br-South still talk through HQ-WAN.'],
      ['None, because hub-and-spoke provides automatic branch-to-branch failover', 'Hub-and-spoke has no direct branch-to-branch links unless you add partial mesh tunnels.'],
    ],
    steps: [
      'In a hub-and-spoke topology, all inter-site traffic traverses the central hub (HQ-WAN).',
      'If HQ-WAN fails, every spoke is isolated from all other spokes.',
    ],
    objectives: refs('N 1.2', 'N 3.2'),
  },
  {
    id: 'topo-star-single-link-fault',
    topic: 'star-fault',
    difficulty: 'easy',
    mode: 'identify',
    label: 'Fault impact',
    prompt: 'Only the cable between SW-1 and PC-3 fails. Which devices lose network access?',
    diagram: {
      nodes: star('SW-1', ['PC-1', 'PC-2', 'PC-3', 'PC-4']),
      links: [['SW-1', 'PC-1'], ['SW-1', 'PC-2'], ['SW-1', 'PC-3', 'DOWN', 'down'], ['SW-1', 'PC-4']],
    },
    answer: 'Only PC-3 loses connectivity; the rest of the star keeps working',
    wrong: [
      ['All four PCs lose connectivity because the star is broken', 'Only the central switch is a shared point of failure; an individual drop cable isolates just its host.'],
      ['PC-2 and PC-3 both lose connectivity', 'PC-2 has its own dedicated link to SW-1.'],
      ['SW-1 shuts down all ports when one access link drops', 'A link loss on one access port does not disable healthy ports.'],
    ],
    steps: [
      'Each host in a star topology has a dedicated link to the switch.',
      'Fault isolation is a key advantage of a star: one bad drop cable affects only PC-3.',
    ],
    objectives: refs('N 1.2', 'N 5.2'),
  },
  {
    id: 'topo-hybrid-identify',
    topic: 'hybrid',
    difficulty: 'easy',
    mode: 'identify',
    label: 'Interpret the diagram',
    prompt: 'Two star access switches connect through a central backbone switch. What topology is this?',
    diagram: {
      nodes: tiers([['Core-1'], ['SW-A', 'SW-B'], ['A1', 'A2', 'B1', 'B2']]),
      links: [
        ['Core-1', 'SW-A'], ['Core-1', 'SW-B'],
        ['SW-A', 'A1'], ['SW-A', 'A2'],
        ['SW-B', 'B1'], ['SW-B', 'B2'],
      ],
    },
    answer: 'Extended star (tree / hybrid) topology',
    wrong: [
      ['Full mesh topology', 'Access hosts A1-B2 only connect to their local switch, not to every other node.'],
      ['Ring topology', 'There is no closed loop anywhere in the diagram.'],
      ['Point-to-point topology', 'A point-to-point topology contains only two endpoints on a single link.'],
    ],
    steps: [
      'Each access switch forms a star with its hosts, and those stars connect up to Core-1.',
      'Combining star segments into a hierarchy creates an extended star (tree) topology.',
    ],
    objectives: refs('N 1.2', 'A1 2.7'),
  },
  {
    id: 'topo-dmz-placement',
    topic: 'dmz',
    difficulty: 'easy',
    mode: 'design',
    label: 'Security architecture',
    prompt: 'Where should a public HTTPS web server sit in this three-zone layout to protect the internal LAN?',
    diagram: {
      nodes: tiers([['Internet'], ['FW-Edge'], ['DMZ', 'LAN-Users', 'DB-Core']]),
      links: [['Internet', 'FW-Edge'], ['FW-Edge', 'DMZ'], ['FW-Edge', 'LAN-Users'], ['FW-Edge', 'DB-Core']],
    },
    answer: 'In the DMZ (screened subnet), isolated from LAN-Users and DB-Core by firewall policy',
    wrong: [
      ['Directly in DB-Core so web queries skip the firewall', 'Putting an internet-facing server in the database zone exposes sensitive data if the web server is compromised.'],
      ['In LAN-Users alongside employee workstations', 'Compromising a public server inside the user LAN allows direct lateral movement to internal hosts.'],
      ['Outside FW-Edge on the Internet link with no firewall filtering', 'Placing the server outside the edge firewall removes perimeter inspection and port filtering.'],
    ],
    steps: [
      'Public-facing services belong in a DMZ (screened subnet) between untrusted and trusted zones.',
      'FW-Edge allows external HTTPS into the DMZ while strictly limiting what the DMZ can reach inside LAN-Users or DB-Core.',
    ],
    objectives: refs('N 4.1', 'S 3.2'),
  },
  {
    id: 'topo-partial-mesh-identify',
    topic: 'partial-mesh',
    difficulty: 'easy',
    mode: 'identify',
    label: 'Interpret the diagram',
    prompt: 'HQ links to every branch, and Br-A also links directly to Br-B, but Br-C has no direct link to Br-A. Which topology is this?',
    diagram: {
      nodes: ellipse(['HQ', 'Br-A', 'Br-B', 'Br-C']),
      links: [['HQ', 'Br-A'], ['HQ', 'Br-B'], ['HQ', 'Br-C'], ['Br-A', 'Br-B']],
    },
    answer: 'Partial mesh topology',
    wrong: [
      ['Full mesh topology', 'A full mesh of 4 sites needs 6 links; Br-C is missing direct links to Br-A and Br-B.'],
      ['Pure star topology', 'The direct link between Br-A and Br-B creates a loop outside the central hub.'],
      ['Bus topology', 'Nodes do not share a single linear trunk cable.'],
    ],
    steps: [
      'Some nodes have redundant direct links (Br-A to Br-B), while others connect only to HQ.',
      'Redundancy between selected pairs without connecting every pair defines a partial mesh.',
    ],
    objectives: refs('N 1.2'),
  },
  {
    id: 'topo-dual-wan-design',
    topic: 'wan-resilience',
    difficulty: 'easy',
    mode: 'design',
    label: 'Resilience design',
    prompt: 'A branch router has only one ISP fiber circuit. What change removes the single ISP as a single point of failure?',
    diagram: {
      nodes: tiers([['ISP-A', 'ISP-B'], ['R-Branch'], ['LAN-SW']]),
      links: [['ISP-A', 'R-Branch', 'Active'], ['ISP-B', 'R-Branch', 'Backup'], ['R-Branch', 'LAN-SW']],
    },
    answer: 'Dual-home R-Branch to a second independent ISP circuit with automated failover',
    wrong: [
      ['Add a second VLAN on the same ISP-A fiber circuit', 'A second VLAN over the same physical fiber still goes down when ISP-A or the cable fails.'],
      ['Double the bandwidth on ISP-A from 1 Gbps to 2 Gbps', 'Higher bandwidth improves capacity, not availability when the single carrier has an outage.'],
      ['Move LAN-SW to a different subnet mask', 'Changing internal subnetting does not provide an alternate path to the Internet.'],
    ],
    steps: [
      'Removing a single point of failure requires a physically and logically independent path.',
      'Connecting R-Branch to both ISP-A and ISP-B allows traffic to fail over if ISP-A drops.',
    ],
    objectives: refs('N 3.2', 'S 3.4'),
  },

  // --- MEDIUM: Spine-leaf, three-tier, STP/OSPF failover, HA pairs ---
  {
    id: 'topo-spine-leaf-identify',
    topic: 'spine-leaf',
    difficulty: 'medium',
    mode: 'identify',
    label: 'Data center architecture',
    prompt: 'Every Leaf switch connects to every Spine switch, with no Leaf-to-Leaf or Spine-to-Spine links. Which design is this and why is it used?',
    diagram: {
      nodes: tiers([['Spine-1', 'Spine-2'], ['Leaf-1', 'Leaf-2', 'Leaf-3']]),
      links: spineLeafLinks(['Spine-1', 'Spine-2'], ['Leaf-1', 'Leaf-2', 'Leaf-3']),
    },
    answer: 'Spine-and-leaf; gives predictable low-latency east-west hops between any two leaves',
    wrong: [
      ['Three-tier core/distribution/access; minimizes cabling for north-south campus users', 'There are only two switching layers here, and every lower switch meshes to every upper switch.'],
      ['Ring topology; prevents broadcast storms without routing', 'Every leaf connects to both spines in a bipartite fabric, not a circular ring.'],
      ['Hub-and-spoke; routes all traffic through a single spine', 'Both spines carry traffic in parallel with equal-cost paths rather than one hub.'],
    ],
    steps: [
      'Each leaf connects to every spine, so any server on Leaf-1 reaches a server on Leaf-3 in exactly two hops (Leaf -> Spine -> Leaf).',
      'This predictable hop count makes spine-and-leaf ideal for high east-west data center traffic.',
    ],
    objectives: refs('N 1.2', 'N 2.1'),
  },
  {
    id: 'topo-spine-failure-resilience',
    topic: 'spine-fault',
    difficulty: 'medium',
    mode: 'design',
    label: 'Fault impact',
    prompt: 'Spine-1 fails completely in this spine-and-leaf fabric. What happens to traffic between Leaf-1 and Leaf-3?',
    diagram: {
      nodes: tiers([['Spine-1', 'Spine-2'], ['Leaf-1', 'Leaf-2', 'Leaf-3']]),
      links: [
        ['Spine-1', 'Leaf-1', 'DOWN', 'down'], ['Spine-1', 'Leaf-2', 'DOWN', 'down'], ['Spine-1', 'Leaf-3', 'DOWN', 'down'],
        ['Spine-2', 'Leaf-1'], ['Spine-2', 'Leaf-2'], ['Spine-2', 'Leaf-3'],
      ],
      failedNodes: ['Spine-1'],
    },
    answer: 'Connectivity stays up through Spine-2, with total cross-fabric capacity reduced by half',
    wrong: [
      ['Leaf-1 and Leaf-3 are completely isolated from each other', 'Every leaf still has an active uplink to Spine-2.'],
      ['Leaf-1 forwards traffic directly to Leaf-2 to reach Leaf-3', 'Spine-and-leaf fabrics have no direct leaf-to-leaf links.'],
      ['Capacity is unchanged because Spine-2 doubles its port speed automatically', 'Losing one of two spines removes half the ECMP uplink bandwidth until Spine-1 recovers.'],
    ],
    steps: [
      'Because every leaf connects to both spines, losing Spine-1 does not disconnect any leaf.',
      'All inter-leaf traffic shifts to Spine-2, cutting aggregate spine capacity in half while preserving reachability.',
    ],
    objectives: refs('N 1.2', 'N 3.2'),
  },
  {
    id: 'topo-stp-loop-block',
    topic: 'stp-loop',
    difficulty: 'medium',
    mode: 'identify',
    label: 'Layer 2 resilience',
    prompt: 'SW-Root is the Spanning Tree root bridge, and link costs are shown. Which link does STP block to prevent a switching loop?',
    facts: [
      ['Root bridge', 'SW-Root (lowest bridge ID)'],
      ['Goal', 'Keep shortest path from each switch to SW-Root while breaking the loop'],
    ],
    diagram: {
      nodes: ellipse(['SW-Root', 'SW-A', 'SW-B']),
      links: [['SW-Root', 'SW-A', '4'], ['SW-Root', 'SW-B', '4'], ['SW-A', 'SW-B', '19', 'blocked']],
    },
    answer: 'The SW-A to SW-B link, because both switches already have a lower-cost (4) direct path to SW-Root',
    wrong: [
      ['The SW-Root to SW-A link, because SW-A can reach SW-Root via SW-B', 'SW-A reaches SW-Root at cost 4 directly versus cost 23 through SW-B.'],
      ['The SW-Root to SW-B link, leaving a single daisy chain', 'Root ports always choose the lowest root path cost (4, not 23).'],
      ['No link is blocked because Ethernet switches forward loops safely', 'An unblocked Layer 2 loop causes a broadcast storm and MAC table instability.'],
    ],
    steps: [
      'SW-A and SW-B each elect their direct cost-4 link to SW-Root as their root port.',
      'To break the triangle loop, STP places one end of the higher-cost SW-A to SW-B link into blocking/discarding state.',
      'If a direct link to SW-Root later fails, STP unblocks SW-A to SW-B to restore connectivity.',
    ],
    objectives: refs('N 2.1', 'N 2.2', 'N 5.2'),
  },
  {
    id: 'topo-three-tier-spof',
    topic: 'three-tier',
    difficulty: 'medium',
    mode: 'design',
    label: 'Resilience design',
    prompt: 'Access switches connect to a single distribution switch (Dist-1) before reaching the dual core. Where is the single point of failure for Acc-1 and Acc-2?',
    diagram: {
      nodes: tiers([['Core-1', 'Core-2'], ['Dist-1'], ['Acc-1', 'Acc-2']]),
      links: [
        ['Core-1', 'Dist-1'], ['Core-2', 'Dist-1'],
        ['Dist-1', 'Acc-1'], ['Dist-1', 'Acc-2'],
      ],
    },
    answer: 'Dist-1; adding a second distribution switch with dual uplinks from Acc-1 and Acc-2 removes it',
    wrong: [
      ['Core-1; traffic cannot cross to Core-2 without a core-to-core cable', 'Dist-1 already connects to both Core-1 and Core-2, so losing Core-1 leaves Core-2 available.'],
      ['Acc-1; its failure disconnects Acc-2 from the core', 'Acc-2 has its own separate uplink to Dist-1.'],
      ['There is no single point of failure because the core is redundant', 'Dual core switches cannot help if the single distribution switch beneath them fails.'],
    ],
    steps: [
      'Trace every path from Acc-1 or Acc-2 to the core: all paths pass through Dist-1.',
      'True campus resilience requires redundant distribution switches with each access switch dual-homed to both.',
    ],
    objectives: refs('N 1.2', 'N 3.2'),
  },
  {
    id: 'topo-fhrp-gateway',
    topic: 'fhrp',
    difficulty: 'medium',
    mode: 'design',
    label: 'Gateway failover',
    prompt: 'Clients on VLAN 10 have two redundant routers (R1 and R2), but hosts only accept one default gateway IP. What provides automatic gateway failover?',
    diagram: {
      nodes: tiers([['WAN'], ['R1', 'R2'], ['SW-10'], ['Hosts']]),
      links: [['WAN', 'R1'], ['WAN', 'R2'], ['R1', 'SW-10'], ['R2', 'SW-10'], ['SW-10', 'Hosts']],
    },
    answer: 'Configure an FHRP (VRRP or HSRP) so R1 and R2 share one virtual gateway IP and MAC',
    wrong: [
      ['Assign the exact same physical IP to both R1 and R2 without a failover protocol', 'Duplicate active IPs cause ARP conflicts and intermittent packet loss.'],
      ['Enable Spanning Tree on the client workstations', 'STP prevents Layer 2 switch loops; it does not fail over a Layer 3 default gateway IP.'],
      ['Disable ARP on SW-10 so frames flood to both routers', 'Flooding frames does not resolve gateway ownership and wastes bandwidth.'],
    ],
    steps: [
      'A First Hop Redundancy Protocol (VRRP/HSRP) presents one virtual IP and MAC to hosts on VLAN 10.',
      'If R1 fails, R2 takes over the virtual gateway seamlessly without reconfiguring any host.',
    ],
    objectives: refs('N 2.2', 'N 3.2'),
  },
  {
    id: 'topo-lacp-resilience',
    topic: 'lacp',
    difficulty: 'medium',
    mode: 'design',
    label: 'Link aggregation',
    prompt: 'Two 1 Gbps cables connect SW-Core and SW-Floor, but STP blocks one cable by default. How do you use both links for bandwidth and failover?',
    diagram: {
      nodes: tiers([['SW-Core'], ['SW-Floor'], ['Users']]),
      links: [['SW-Core', 'SW-Floor', '2x 1G'], ['SW-Floor', 'Users']],
    },
    answer: 'Bundle both cables into an LACP (802.3ad) link aggregation group so STP sees one logical link',
    wrong: [
      ['Disable STP globally on both switches', 'Turning off STP across parallel links creates an immediate Layer 2 broadcast storm.'],
      ['Configure one cable as half-duplex and one as full-duplex', 'Duplex mismatch causes late collisions and does not aggregate links.'],
      ['Place each cable in a separate static route on a Layer 2 switch', 'Layer 2 switches forward by MAC address, not static Layer 3 routes.'],
    ],
    steps: [
      'LACP (IEEE 802.3ad / 802.1AX) combines parallel physical links into one logical port channel.',
      'STP treats the bundle as a single link, so both cables forward traffic and survive a single-cable failure.',
    ],
    objectives: refs('N 2.1', 'N 3.2'),
  },
  {
    id: 'topo-partial-mesh-failover',
    topic: 'mesh-failover',
    difficulty: 'medium',
    mode: 'identify',
    label: 'Fault impact',
    prompt: 'The direct link between Site-A and Site-C fails. Can Site-A still reach Site-C in this partial mesh?',
    diagram: {
      nodes: ellipse(['Site-A', 'Site-B', 'Site-C', 'Site-D']),
      links: [
        ['Site-A', 'Site-B'], ['Site-B', 'Site-C'], ['Site-C', 'Site-D'],
        ['Site-D', 'Site-A'], ['Site-A', 'Site-C', 'DOWN', 'down'],
      ],
    },
    answer: 'Yes; traffic reroutes via Site-B or Site-D with one extra hop',
    wrong: [
      ['No; Site-A is now completely disconnected from Site-C', 'Both Site-A -> Site-B -> Site-C and Site-A -> Site-D -> Site-C remain intact.'],
      ['Only if Site-D also goes down', 'Site-D provides a working alternate path rather than blocking traffic.'],
      ['Yes, but only in one direction from Site-C to Site-A', 'The remaining links are bidirectional paths between both sites.'],
    ],
    steps: [
      'Removing the diagonal Site-A to Site-C link leaves the outer four-site ring intact.',
      'Dynamic routing shifts traffic onto Site-A -> Site-B -> Site-C (or via Site-D), adding one hop.',
    ],
    objectives: refs('N 1.2', 'N 2.2', 'N 3.2'),
  },
  {
    id: 'topo-daisy-chain-fault',
    topic: 'daisy-chain',
    difficulty: 'medium',
    mode: 'identify',
    label: 'Fault impact',
    prompt: 'Access switches are daisy-chained from the router. If SW-2 loses power, which floor switches lose WAN access?',
    diagram: {
      nodes: tiers([['R-Edge'], ['SW-1'], ['SW-2'], ['SW-3'], ['SW-4']]),
      links: [
        ['R-Edge', 'SW-1'], ['SW-1', 'SW-2', 'DOWN', 'down'],
        ['SW-2', 'SW-3', 'DOWN', 'down'], ['SW-3', 'SW-4'],
      ],
      failedNodes: ['SW-2'],
    },
    answer: 'SW-2, SW-3, and SW-4 all lose WAN access while SW-1 stays online',
    wrong: [
      ['Only SW-2 loses WAN access', 'SW-3 and SW-4 depend on SW-2 as their only upstream path to R-Edge.'],
      ['All four switches lose WAN access', 'SW-1 connects directly to R-Edge above the failed switch.'],
      ['Only SW-4 loses WAN access because it is farthest from R-Edge', 'Every switch downstream of SW-2 is cut off, including SW-3.'],
    ],
    steps: [
      'Daisy-chaining creates a series chain of single points of failure.',
      'When SW-2 fails, SW-1 still reaches R-Edge, but SW-2, SW-3, and SW-4 are all isolated from the WAN.',
    ],
    objectives: refs('N 1.2', 'N 5.2'),
  },
  {
    id: 'topo-collapsed-core',
    topic: 'collapsed-core',
    difficulty: 'medium',
    mode: 'design',
    label: 'Campus design',
    prompt: 'A mid-size office merges the core and distribution layers into a redundant pair of Layer 3 switches. What design is shown?',
    diagram: {
      nodes: tiers([['CoreDist-1', 'CoreDist-2'], ['Acc-1', 'Acc-2', 'Acc-3']]),
      links: [
        ['CoreDist-1', 'CoreDist-2'],
        ['CoreDist-1', 'Acc-1'], ['CoreDist-1', 'Acc-2'], ['CoreDist-1', 'Acc-3'],
        ['CoreDist-2', 'Acc-1'], ['CoreDist-2', 'Acc-2'], ['CoreDist-2', 'Acc-3'],
      ],
    },
    answer: 'Collapsed core (two-tier) architecture, balancing cost and redundancy',
    wrong: [
      ['Three-tier core/distribution/access architecture', 'There are only two switch tiers; core and distribution functions share one layer.'],
      ['Single-core star topology', 'Two interconnected CoreDist switches provide redundancy for every access switch.'],
      ['Full mesh topology across all switches', 'Access switches do not connect directly to each other.'],
    ],
    steps: [
      'Combining core routing and distribution aggregation into one redundant pair creates a collapsed core.',
      'Each access switch dual-homes to both CoreDist switches, eliminating single points of failure at lower hardware cost.',
    ],
    objectives: refs('N 1.2', 'N 3.2'),
  },
  {
    id: 'topo-wireless-mesh-backhaul',
    topic: 'wireless-mesh',
    difficulty: 'medium',
    mode: 'design',
    label: 'Wireless topology',
    prompt: 'AP-1 has a wired Ethernet uplink, while AP-2 and AP-3 relay client traffic wirelessly through AP-1. What happens if AP-1 fails?',
    diagram: {
      nodes: tiers([['SW-PoE'], ['AP-1'], ['AP-2', 'AP-3']]),
      links: [['SW-PoE', 'AP-1', 'Wired'], ['AP-1', 'AP-2', 'Mesh'], ['AP-1', 'AP-3', 'Mesh'], ['AP-2', 'AP-3', 'Mesh']],
      failedNodes: ['AP-1'],
    },
    answer: 'AP-2 and AP-3 lose wired backhaul to SW-PoE even though they can still see each other',
    wrong: [
      ['AP-2 promotes itself to a wired gateway automatically', 'Neither AP-2 nor AP-3 has a physical cable to SW-PoE.'],
      ['Only AP-2 goes offline while AP-3 keeps Internet access', 'AP-3 also depends on AP-1 as the only wired root AP.'],
      ['Client throughput improves because mesh hops are removed', 'Without a wired root AP, clients on AP-2 and AP-3 cannot reach the upstream network.'],
    ],
    steps: [
      'In a wireless mesh, mesh nodes still require at least one functioning wired root AP for upstream backhaul.',
      'Adding a wired uplink to AP-2 or AP-3 removes AP-1 as a single point of failure.',
    ],
    objectives: refs('N 1.2', 'N 2.3', 'A1 2.4'),
  },

  // --- HARD: OSPF cost failover, HA firewall split-path, cut-vertex, multi-link resilience ---
  {
    id: 'topo-ha-firewall-active-passive',
    topic: 'ha-firewall',
    difficulty: 'hard',
    mode: 'design',
    label: 'High availability',
    prompt: 'FW-Primary and FW-Standby run active-passive HA with a state-sync link. If FW-Primary fails, why do existing TCP sessions survive?',
    facts: [
      ['HA mode', 'Active-Passive'],
      ['Heartbeat & sync', 'Dedicated link between FW-Primary and FW-Standby'],
    ],
    diagram: {
      nodes: tiers([['ISP-Edge'], ['FW-Primary', 'FW-Standby'], ['Core-SW']]),
      links: [
        ['ISP-Edge', 'FW-Primary'], ['ISP-Edge', 'FW-Standby'],
        ['FW-Primary', 'FW-Standby', 'Sync'],
        ['FW-Primary', 'Core-SW'], ['FW-Standby', 'Core-SW'],
      ],
      failedNodes: ['FW-Primary'],
    },
    answer: 'FW-Standby already holds the replicated stateful session table and takes over the virtual IPs',
    wrong: [
      ['TCP automatically ignores stateful firewall checks after a failure', 'A stateful firewall drops mid-stream packets for unknown sessions unless state was synchronized.'],
      ['Core-SW buffers every packet until FW-Primary reboots', 'Switches cannot buffer traffic for minutes while a firewall reboots.'],
      ['ISP-Edge re-establishes every TCP three-way handshake on behalf of clients', 'Upstream routers do not terminate or replay end-to-end TCP handshakes.'],
    ],
    steps: [
      'Stateful firewalls track active connections in a session table.',
      'The dedicated sync link copies session state to FW-Standby continuously so failover preserves live TCP flows.',
    ],
    objectives: refs('N 3.2', 'N 4.1', 'S 3.4'),
  },
  {
    id: 'topo-cut-vertex-bridge',
    topic: 'cut-vertex',
    difficulty: 'hard',
    mode: 'identify',
    label: 'Graph resilience',
    prompt: 'Two resilient rings are joined by a single router (R-Bridge). Which single failure splits this network into two isolated halves?',
    diagram: {
      nodes: [
        { id: 'A1', x: 56, y: 76 },
        { id: 'A2', x: 56, y: 224 },
        { id: 'R-Bridge', x: 200, y: 150 },
        { id: 'B1', x: 344, y: 76 },
        { id: 'B2', x: 344, y: 224 },
      ],
      links: [
        ['A1', 'A2'], ['A1', 'R-Bridge'], ['A2', 'R-Bridge'],
        ['B1', 'B2'], ['B1', 'R-Bridge'], ['B2', 'R-Bridge'],
      ],
    },
    answer: 'R-Bridge failing, because it is the only node connecting the A-side ring to the B-side ring',
    wrong: [
      ['Link A1-A2 failing', 'A1 and A2 still reach each other through R-Bridge.'],
      ['Link B1-R-Bridge failing', 'B1 still reaches R-Bridge via B2.'],
      ['No single node failure can partition the network', 'R-Bridge is a cut vertex: every path between {A1, A2} and {B1, B2} traverses it.'],
    ],
    steps: [
      'Each triangle (A1-A2-R-Bridge and B1-B2-R-Bridge) survives any single link failure.',
      'However, R-Bridge is the sole shared node between both halves, making it a critical single point of failure.',
      'Adding a direct link such as A1-B1 or a second bridge router eliminates the partition risk.',
    ],
    objectives: refs('N 1.2', 'N 3.2', 'N 5.2'),
  },
  {
    id: 'topo-asymmetric-firewall',
    topic: 'asymmetric-routing',
    difficulty: 'hard',
    mode: 'design',
    label: 'Fault analysis',
    prompt: 'Outbound traffic from LAN leaves via FW-1, but return packets arrive at FW-2 (two independent firewalls with no state sync). What happens?',
    facts: [
      ['Outbound path', 'LAN -> FW-1 -> ISP'],
      ['Return path', 'ISP -> FW-2 -> LAN'],
      ['State sync', 'Disabled'],
    ],
    diagram: {
      nodes: tiers([['ISP'], ['FW-1', 'FW-2'], ['Core-R'], ['LAN']]),
      links: [
        ['ISP', 'FW-1', 'Out'], ['ISP', 'FW-2', 'In'],
        ['FW-1', 'Core-R'], ['FW-2', 'Core-R'], ['Core-R', 'LAN'],
      ],
    },
    answer: 'FW-2 drops the return packets because it never saw the outbound SYN to build a session entry',
    wrong: [
      ['Throughput doubles with no side effects', 'Stateful firewalls drop asymmetric return traffic unless state is shared between peers.'],
      ['Core-R automatically merges the session tables of FW-1 and FW-2', 'Routers forward packets; they do not synchronize firewall state tables.'],
      ['Only UDP traffic fails while TCP succeeds', 'TCP stateful inspection strictly requires seeing the handshake (SYN/SYN-ACK) on the same state domain.'],
    ],
    steps: [
      'Asymmetric routing sends outbound packets through FW-1 and return packets through FW-2.',
      'Without state synchronization, FW-2 sees unsolicited TCP return packets and drops them.',
      'Fix this by synchronizing firewall state in an HA cluster or enforcing symmetric routing.',
    ],
    objectives: refs('N 2.2', 'N 4.1', 'N 5.3'),
  },
  {
    id: 'topo-sdwan-brownout',
    topic: 'sdwan',
    difficulty: 'hard',
    mode: 'design',
    label: 'Resilience design',
    prompt: 'MPLS stays link-up, but packet loss hits 8% and latency spikes to 260 ms during voice calls. How does an SD-WAN overlay protect VoIP?',
    facts: [
      ['MPLS state', 'Up, 8% loss, 260 ms RTT'],
      ['Broadband state', 'Up, 0.1% loss, 28 ms RTT'],
    ],
    diagram: {
      nodes: tiers([['HQ-SDWAN'], ['MPLS', 'Broadband'], ['Branch-SDWAN']]),
      links: [
        ['HQ-SDWAN', 'MPLS', '260ms'], ['Branch-SDWAN', 'MPLS', '8% loss'],
        ['HQ-SDWAN', 'Broadband', '28ms'], ['Branch-SDWAN', 'Broadband', '0.1% loss'],
      ],
    },
    answer: 'Application-aware SLA probes steer VoIP onto Broadband even though MPLS is still physically up',
    wrong: [
      ['Traditional interface link-down failover moves VoIP immediately', 'Because the MPLS interface never goes link-down, simple link-state failover does not trigger during a brownout.'],
      ['STP blocks MPLS automatically when latency exceeds 100 ms', 'Spanning Tree operates at Layer 2 and does not measure WAN latency or packet loss.'],
      ['Broadband cannot carry VoIP because it is not an MPLS circuit', 'SD-WAN builds encrypted tunnels over Broadband and steers traffic by real-time SLA metrics.'],
    ],
    steps: [
      'A brownout keeps the interface up while degrading loss and latency beyond VoIP thresholds.',
      'SD-WAN continuously probes tunnel quality and dynamically steers latency-sensitive flows onto the healthy Broadband path.',
    ],
    objectives: refs('N 1.2', 'N 2.2', 'N 3.2'),
  },
  {
    id: 'topo-dual-ring-resilience',
    topic: 'dual-ring',
    difficulty: 'hard',
    mode: 'identify',
    label: 'Resilience design',
    prompt: 'How does a dual-ring (counter-rotating) fiber backbone survive a full fiber cut between Node-2 and Node-3?',
    diagram: {
      nodes: ellipse(['Node-1', 'Node-2', 'Node-3', 'Node-4']),
      links: [
        ['Node-1', 'Node-2', 'Dual'], ['Node-2', 'Node-3', 'CUT', 'down'],
        ['Node-3', 'Node-4', 'Dual'], ['Node-4', 'Node-1', 'Dual'],
      ],
    },
    answer: 'Node-2 and Node-3 wrap traffic onto the secondary counter-rotating ring to keep all four nodes connected',
    wrong: [
      ['All four nodes go offline until the fiber is spliced', 'Dual-ring architectures are specifically built to self-heal around a single span cut.'],
      ['Only Node-1 and Node-4 remain connected', 'Wrapping at the adjacent nodes (Node-2 and Node-3) keeps every node in one continuous loop.'],
      ['Node-2 opens a direct wireless link to Node-3', 'Self-healing dual rings use the secondary fiber path in the opposite direction, not wireless.'],
    ],
    steps: [
      'When both fibers between Node-2 and Node-3 are cut, the two adjacent nodes loop (wrap) the primary ring onto the secondary ring.',
      'Traffic travels the opposite way around the intact spans so all four nodes stay reachable.',
    ],
    objectives: refs('N 1.2', 'N 3.2'),
  },
  {
    id: 'topo-mlag-vpc-design',
    topic: 'mlag',
    difficulty: 'hard',
    mode: 'design',
    label: 'Data center resilience',
    prompt: 'Server-1 dual-homes to Leaf-A and Leaf-B using an active-active LACP bond. What switch feature allows one LACP bundle to span two separate switches?',
    diagram: {
      nodes: tiers([['Leaf-A', 'Leaf-B'], ['Server-1']]),
      links: [['Leaf-A', 'Leaf-B', 'Peer-Link'], ['Leaf-A', 'Server-1', 'LACP'], ['Leaf-B', 'Server-1', 'LACP']],
    },
    answer: 'MLAG / vPC (multi-chassis link aggregation) across Leaf-A and Leaf-B',
    wrong: [
      ['Standard single-switch LACP with no peer coordination', 'Standard LACP expects all member ports to terminate on a single logical switch ID.'],
      ['VRRP on Server-1 network cards', 'VRRP provides Layer 3 default gateway redundancy, not Layer 2 multi-switch port channels.'],
      ['RIPv2 equal-cost routing on Server-1', 'Layer 2 NIC bonding uses MLAG/vPC rather than RIPv2.'],
    ],
    steps: [
      'Multi-chassis link aggregation (MLAG / vPC) makes Leaf-A and Leaf-B appear as one logical LACP partner to Server-1.',
      'Server-1 uses both uplinks actively and survives either a link failure or an entire Leaf switch failure.',
    ],
    objectives: refs('N 2.1', 'N 3.2'),
  },
  {
    id: 'topo-broadcast-domain-segmentation',
    topic: 'vlan-segmentation',
    difficulty: 'hard',
    mode: 'design',
    label: 'Fault containment',
    prompt: 'One flat Layer 2 domain spans three buildings; a switching loop in Bldg-C saturates every floor in Bldg-A and Bldg-B. What design change contains Layer 2 faults per building?',
    diagram: {
      nodes: tiers([['Core-L3'], ['Bldg-A', 'Bldg-B', 'Bldg-C']]),
      links: [['Core-L3', 'Bldg-A', 'L3'], ['Core-L3', 'Bldg-B', 'L3'], ['Core-L3', 'Bldg-C', 'L3']],
    },
    answer: 'Terminate VLANs at Layer 3 boundaries per building so broadcasts and STP loops cannot cross Core-L3',
    wrong: [
      ['Extend every VLAN across all buildings over trunk ports', 'Stretching VLANs across buildings enlarges the broadcast and STP failure domain.'],
      ['Replace Core-L3 with an unmanaged Layer 2 switch', 'An unmanaged Layer 2 switch forwards broadcasts everywhere and lacks STP loop protection.'],
      ['Increase the MTU to 9000 bytes on all building links', 'Jumbo frames change frame size, not broadcast domain boundaries.'],
    ],
    steps: [
      'Routers and Layer 3 boundaries do not forward Layer 2 broadcasts or STP topology changes.',
      'Keeping VLANs local to each building and routing at Core-L3 limits a Layer 2 loop in Bldg-C to Bldg-C alone.',
    ],
    objectives: refs('N 1.3', 'N 2.1', 'N 3.2', 'S 3.2'),
  },
];

// Procedural generators: produce fresh diagram math and failover-path questions with zero repeats.

function makeMeshLinkCountQuestion(rng) {
  const n = pick([4, 5, 6, 7], rng);
  const labels = Array.from({ length: n }, (_, i) => `R${i + 1}`);
  const total = (n * (n - 1)) / 2;
  const existing = n; // ring has n links
  const needed = total - existing;

  const wrongCounts = shuffle(
    [total, needed - 1, needed + n, n * (n - 1)].filter((v) => v > 0 && v !== needed),
    rng,
  ).slice(0, 3);

  return {
    id: `proc-mesh-add-${n}`,
    topic: 'mesh-math',
    difficulty: n <= 5 ? 'medium' : 'hard',
    mode: 'both',
    label: 'Resilience calculation',
    prompt: `These ${n} routers currently form a ring (${existing} links). How many additional links are needed to upgrade to a full mesh?`,
    diagram: {
      nodes: ellipse(labels),
      links: ringLinks(labels),
    },
    answer: `${needed} additional links (${total} total)`,
    wrong: wrongCounts.map((count) => [
      `${count} additional links`,
      `A ${n}-node full mesh needs n(n - 1) / 2 = ${total} total links; subtracting the ${existing} existing ring links leaves ${needed}.`,
    ]),
    steps: [
      `A full mesh of ${n} nodes requires n(n - 1) / 2 = ${n} * ${n - 1} / 2 = ${total} total links.`,
      `The ring already has ${existing} links, so you must add ${total} - ${existing} = ${needed} links.`,
    ],
    objectives: refs('N 1.2', 'N 3.2'),
  };
}

function makeOspfFailoverQuestion(rng) {
  const variants = [
    {
      id: 'proc-ospf-failover-1',
      direct: 10,
      topA: 15, topB: 10, // total 25
      botA: 20, botB: 20, // total 40
    },
    {
      id: 'proc-ospf-failover-2',
      direct: 5,
      topA: 30, topB: 15, // total 45
      botA: 10, botB: 12, // total 22
    },
    {
      id: 'proc-ospf-failover-3',
      direct: 8,
      topA: 12, topB: 14, // total 26
      botA: 18, botB: 16, // total 34
    },
    {
      id: 'proc-ospf-failover-4',
      direct: 10,
      topA: 25, topB: 15, // total 40
      botA: 14, botB: 12, // total 26
    },
  ];
  const v = pick(variants, rng);
  const topCost = v.topA + v.topB;
  const botCost = v.botA + v.botB;
  const winner = topCost < botCost ? 'R-Top' : 'R-Bot';
  const loser = topCost < botCost ? 'R-Bot' : 'R-Top';
  const winCost = Math.min(topCost, botCost);
  const loseCost = Math.max(topCost, botCost);

  return {
    id: v.id,
    topic: 'ospf-failover',
    difficulty: 'hard',
    mode: 'both',
    label: 'Failover routing',
    prompt: 'The direct link between R-Src and R-Dst fails. Which backup path does OSPF select based on lowest total cost?',
    facts: [
      ['Metric', 'OSPF cumulative link cost (lower wins)'],
      ['Failed link', `R-Src to R-Dst (cost ${v.direct})`],
    ],
    diagram: {
      nodes: [
        { id: 'R-Src', x: 56, y: 150 },
        { id: 'R-Top', x: 200, y: 54 },
        { id: 'R-Bot', x: 200, y: 246 },
        { id: 'R-Dst', x: 344, y: 150 },
      ],
      links: [
        ['R-Src', 'R-Dst', `${v.direct} DOWN`, 'down'],
        ['R-Src', 'R-Top', `${v.topA}`],
        ['R-Top', 'R-Dst', `${v.topB}`],
        ['R-Src', 'R-Bot', `${v.botA}`],
        ['R-Bot', 'R-Dst', `${v.botB}`],
      ],
    },
    answer: `R-Src -> ${winner} -> R-Dst (total cost ${winCost})`,
    wrong: [
      [
        `R-Src -> ${loser} -> R-Dst (total cost ${loseCost})`,
        `Total cost through ${loser} is ${loseCost}, which is higher than ${winCost} via ${winner}.`,
      ],
      [
        `Load-balance equally across R-Top and R-Bot`,
        `OSPF ECMP only load-balances paths with equal total cost; ${winCost} and ${loseCost} are unequal.`,
      ],
      [
        `Drop all traffic until R-Src to R-Dst recovers`,
        `OSPF converges onto the lowest-cost surviving path (${winner}) automatically.`,
      ],
    ],
    steps: [
      `Path via R-Top costs ${v.topA} + ${v.topB} = ${topCost}.`,
      `Path via R-Bot costs ${v.botA} + ${v.botB} = ${botCost}.`,
      `OSPF picks the lowest cumulative cost, so traffic fails over to R-Src -> ${winner} -> R-Dst (${winCost}).`,
    ],
    objectives: refs('N 2.2', 'N 3.2'),
  };
}

function makeStarNodeCountQuestion(rng) {
  const spokes = pick([4, 5, 6], rng);
  const labels = Array.from({ length: spokes }, (_, i) => `Host-${i + 1}`);
  const failed = labels[1];
  const alive = spokes - 1;

  return {
    id: `proc-star-drop-${spokes}`,
    topic: 'star-isolation',
    difficulty: 'easy',
    mode: 'both',
    label: 'Fault impact',
    prompt: `The link between SW-Edge and ${failed} drops. How many hosts still have active links to SW-Edge?`,
    diagram: {
      nodes: star('SW-Edge', labels),
      links: labels.map((h) => (h === failed ? ['SW-Edge', h, 'DOWN', 'down'] : ['SW-Edge', h])),
    },
    answer: `${alive} of ${spokes} hosts stay connected; only ${failed} is affected`,
    wrong: [
      [`0 hosts stay connected because SW-Edge loses its ring`, 'A star switch isolates each host on its own dedicated port.'],
      [`Only 1 host stays connected`, `Every host except ${failed} has an intact link to SW-Edge.`],
      [`All ${spokes} hosts stay connected via peer links`, `Star hosts have no direct links to neighboring hosts.`],
    ],
    steps: [
      `Count the intact links from SW-Edge: ${alive} hosts remain connected.`,
      `Only ${failed} loses network access because its dedicated drop cable is down.`,
    ],
    objectives: refs('N 1.2', 'N 5.2'),
  };
}

function buildPool(mode, difficulty, rng = Math.random) {
  const diffOrder = { easy: 0, medium: 1, hard: 2 };
  const target = diffOrder[difficulty] ?? 0;

  // Include procedural questions alongside curated questions so every pool is deep and varied.
  const procedural = [
    makeStarNodeCountQuestion(rng),
    makeMeshLinkCountQuestion(rng),
    makeOspfFailoverQuestion(rng),
  ];

  const all = [...CURATED_QUESTIONS, ...procedural];

  // Filter by difficulty band: Easy gets easy (+ a few medium if needed),
  // Medium gets medium + easy/hard blend, Hard prioritizes hard + medium.
  const byDifficulty = all.filter((q) => {
    const rank = diffOrder[q.difficulty] ?? 0;
    if (target === 0) return rank <= 1;
    if (target === 1) return rank <= 2;
    return rank >= 1;
  });

  // Prioritize questions matching the selected mode ('identify' vs 'design'),
  // while keeping 'both' and enough complementary scenarios so rounds never repeat.
  const modeMatches = byDifficulty.filter((q) => q.mode === mode || q.mode === 'both');
  if (modeMatches.length >= 12) return modeMatches;

  const extras = byDifficulty.filter((q) => !modeMatches.includes(q));
  return [...modeMatches, ...extras];
}

export function createTopologyDeck(mode, difficulty, rng = Math.random) {
  return createDeck(() => buildPool(mode, difficulty, rng), rng);
}

export function getAllCuratedTopologyQuestions() {
  return CURATED_QUESTIONS;
}

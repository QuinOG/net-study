// Content for the public "How a webpage loads" preview lesson on the landing page.
export const NODE_NAMES = ['Laptop', 'Router', 'Server'];

// Horizontal packet position (%) for each lesson stage.
export const PACKET_STOPS = [11, 50, 89, 50, 11];

// Which device is highlighted at each lesson stage.
export const STAGE_NODES = [0, 1, 2, 1, 0];

export const PREVIEW_STAGES = [
  {
    title: 'Your laptop asks.',
    body: 'You open a website. Your browser requests the page, and your laptop sends that request in small pieces called packets.',
    action: 'Send a packet',
    status: 'Ready to send',
  },
  {
    title: 'Pip finds the next hop.',
    body: 'Your router reads the destination IP address on the packet and sends it to the next network. More routers can help along the way.',
    action: 'Forward to server',
    status: 'Request at router',
  },
  {
    title: 'The server replies.',
    body: 'The web server receives the request and sends back the page content in packets addressed to you.',
    action: 'Send the reply',
    status: 'Request received',
  },
  {
    title: 'Back through the router.',
    body: 'The reply reaches your home router. Pip forwards the returning packets to your laptop.',
    action: 'Deliver to laptop',
    status: 'Reply at router',
  },
  {
    title: 'Your page appears.',
    body: 'Your laptop puts the data back together. Your browser reads the page content and displays the website.',
    action: 'Quick check',
    status: 'Reply delivered',
  },
];

export const PREVIEW_QUESTIONS = [
  {
    prompt: 'Which device forwards packets between networks?',
    options: ['The laptop', 'The router', 'The web server'],
    answer: 1,
    explanation: 'A router checks the destination IP address to choose the next hop.',
  },
  {
    prompt: 'What does the web server send back?',
    options: ['The requested page content', 'A Wi-Fi password', 'A new router'],
    answer: 0,
    explanation:
      'The server sends the requested content in packets. Your browser uses that content to display the page.',
  },
];

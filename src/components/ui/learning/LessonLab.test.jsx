import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LessonLab, { LESSON_LABS } from './LessonLab';
import { EXTRA_LESSONS } from '../../../data/lessonCatalog';
import { bestPath } from './RouteCostLab';

beforeEach(() => {
  window.matchMedia = (query) => ({ matches: query.includes('reduce'), media: query, addEventListener: vi.fn(), removeEventListener: vi.fn() });
});

const received = (container) => container.querySelectorAll('[data-received="true"]').length;
const status = () => screen.getByRole('status');
const stage = () => screen.getByRole('img');

function renderLab(key) {
  const user = userEvent.setup();
  const view = render(<LessonLab lessonKey={key} />);
  return { user, ...view };
}

test('every catalog lesson has a lab and unknown keys render nothing', () => {
  EXTRA_LESSONS.forEach((lesson) => expect(LESSON_LABS[lesson.key]).toBeTypeOf('function'));
  const { container } = render(<LessonLab lessonKey="missing" />);
  expect(container).toBeEmptyDOMElement();
});

test('two labs on one page never share SVG ids', () => {
  const { container } = render(<><LessonLab lessonKey="module2_lesson1" /><LessonLab lessonKey="module2_lesson1" /></>);
  const ids = [...container.querySelectorAll('[id]')].map((el) => el.id);
  expect(new Set(ids).size).toBe(ids.length);
});

test('trace lab keeps local traffic on the switch and sends remote traffic through the router', async () => {
  const { user, container } = renderLab('module1_lesson1');
  await user.click(screen.getByRole('button', { name: 'Trace message' }));
  expect(await within(status()).findByText('Delivered on the local network.')).toBeInTheDocument();
  expect(status()).toHaveTextContent('You → Switch → Ana');
  expect(received(container)).toBe(1);

  await user.selectOptions(screen.getByRole('combobox', { name: 'Send to' }), 'server');
  expect(received(container)).toBe(0);
  await user.click(screen.getByRole('button', { name: 'Trace message' }));
  expect(await within(status()).findByText('Delivered across the internet.')).toBeInTheDocument();
  expect(status()).toHaveTextContent('You → Switch → Router → Internet → Web server');
  expect(stage()).toHaveAccessibleName(/Last message path: You → Switch → Router/);
});

test('timeline lab switches eras and delivers through each era network', async () => {
  const { user, container } = renderLab('module1_lesson2');
  expect(status()).toHaveTextContent('1969 · ARPANET');
  await user.click(screen.getByRole('button', { name: 'Send packet' }));
  expect(await within(status()).findByText('1969 · ARPANET: delivered')).toBeInTheDocument();
  expect(received(container)).toBe(1);

  await user.click(screen.getByRole('button', { name: '1991' }));
  expect(screen.getByRole('button', { name: '1991' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('button', { name: '1969' })).toHaveAttribute('aria-pressed', 'false');
  expect(status()).toHaveTextContent('World Wide Web');
  expect(received(container)).toBe(0);
  await user.click(screen.getByRole('button', { name: 'Send packet' }));
  expect(await within(status()).findByText(/HTTP request/)).toBeInTheDocument();
});

test('VLAN lab limits a broadcast to its VLAN and floods everyone when VLANs are off', async () => {
  const { user, container } = renderLab('module2_lesson1');
  const send = screen.getByRole('button', { name: 'Send broadcast' });
  await user.click(send);
  expect(await within(status()).findByText('One laptop received it.')).toBeInTheDocument();
  expect(status()).toHaveTextContent('inside VLAN 10');
  expect(received(container)).toBe(1);
  expect(stage()).toHaveAccessibleName(/Received the broadcast: Finance laptop 2\./);

  await user.selectOptions(screen.getByRole('combobox', { name: 'Send from' }), '2');
  expect(status()).toHaveTextContent('Will either laptop in Finance receive the broadcast?');
  await user.click(send);
  expect(await within(status()).findByText('One laptop received it.')).toBeInTheDocument();
  expect(stage()).toHaveAccessibleName(/Received the broadcast: Sales laptop 2\./);

  const toggle = screen.getByRole('button', { name: 'VLANs on' });
  expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await user.click(toggle);
  expect(screen.getByRole('button', { name: 'VLANs off' })).toHaveAttribute('aria-pressed', 'false');
  expect(received(container)).toBe(0);
  await user.click(send);
  expect(await within(status()).findByText('All three other laptops received it.')).toBeInTheDocument();
  expect(received(container)).toBe(3);
  expect(stage()).toHaveAccessibleName(/Finance laptop 1, Finance laptop 2, Sales laptop 2/);
});

test('inter-VLAN lab routes across the trunk and drops traffic with routing off', async () => {
  const { user, container } = renderLab('module2_lesson2');
  await user.click(screen.getByRole('button', { name: 'Send packet' }));
  expect(await within(status()).findByText('Delivered to Sales.')).toBeInTheDocument();
  expect(status()).toHaveTextContent('G0/0.10');
  expect(status()).toHaveTextContent('tagged VLAN 20 through G0/0.20');
  expect(received(container)).toBe(1);

  await user.click(screen.getByRole('button', { name: 'Routing on' }));
  await user.click(screen.getByRole('button', { name: 'Send packet' }));
  expect(await within(status()).findByText('The packet stopped at the switch.')).toBeInTheDocument();
  expect(container.querySelector('[data-dropped="true"]')).toBeInTheDocument();
  expect(received(container)).toBe(0);
});

test('STP lab blocks S3 until a root link fails, then forwards over S2–S3', async () => {
  const { user, container } = renderLab('module2_lesson3');
  expect(container.querySelector('[data-port]')).toHaveAttribute('data-port', 'Blocked');
  await user.click(screen.getByRole('button', { name: 'Send frame A → B' }));
  expect(await within(status()).findByText('Delivered through S1')).toBeInTheDocument();

  await user.selectOptions(screen.getByRole('combobox', { name: 'Fail a link' }), 's13');
  expect(await within(status()).findByText('STP reconverged')).toBeInTheDocument();
  expect(container.querySelector('[data-port]')).toHaveAttribute('data-port', 'Forwarding');
  await user.click(screen.getByRole('button', { name: 'Send frame A → B' }));
  expect(await within(status()).findByText('Delivered over the S2–S3 link')).toBeInTheDocument();

  await user.selectOptions(screen.getByRole('combobox', { name: 'Fail a link' }), 's23');
  expect(container.querySelector('[data-port]')).toHaveAttribute('data-port', 'Link down');
  await user.click(screen.getByRole('button', { name: 'Send frame A → B' }));
  expect(await within(status()).findByText('Delivered through S1')).toBeInTheDocument();
});

test('route cost lab follows the lowest total cost and reports ties', async () => {
  expect(bestPath({ r12: 2, r24: 2, r13: 1, r34: 5 }).winner).toBe('top');
  const { user } = renderLab('module2_lesson4');
  await user.click(screen.getByRole('button', { name: 'Send packet' }));
  expect(await within(status()).findByText('R1 sent it via R2')).toBeInTheDocument();
  expect(status()).toHaveTextContent('Via R2: 2 + 2 = 4. Via R3: 1 + 5 = 6.');

  const r34 = screen.getByRole('spinbutton', { name: 'R3–R4 cost' });
  fireEvent.change(r34, { target: { value: '1' } });
  await user.click(screen.getByRole('button', { name: 'Send packet' }));
  expect(await within(status()).findByText('R1 sent it via R3')).toBeInTheDocument();

  fireEvent.change(r34, { target: { value: '3' } });
  await user.click(screen.getByRole('button', { name: 'Send packet' }));
  expect(await within(status()).findByText('Equal-cost paths')).toBeInTheDocument();
  expect(status()).toHaveTextContent('This packet went via R2.');
});

test('RIP picks fewer hops while OSPF picks the faster path', async () => {
  const { user } = renderLab('module2_lesson5');
  await user.click(screen.getByRole('button', { name: 'Send packet' }));
  expect(await within(status()).findByText('RIP chose the T1 link.')).toBeInTheDocument();
  expect(stage()).toHaveAccessibleName(/Chosen path: the T1 link/);

  await user.click(screen.getByRole('button', { name: 'OSPF' }));
  expect(screen.getByRole('button', { name: 'OSPF' })).toHaveAttribute('aria-pressed', 'true');
  await user.click(screen.getByRole('button', { name: 'Send packet' }));
  expect(await within(status()).findByText('OSPF chose the 1 Gbps path.')).toBeInTheDocument();
  expect(status()).toHaveTextContent('The T1 costs 64');
});

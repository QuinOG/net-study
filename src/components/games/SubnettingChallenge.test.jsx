import React from 'react';
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { UserContext } from '../../context/UserContext';
import SubnettingChallenge from './SubnettingChallenge';

vi.mock('../../services/api', () => ({ getAllGames: async () => ({ data: { data: [] } }) }));
vi.mock('../../utils/SoundManager', () => ({ default: { play: vi.fn(), setGameContext: vi.fn() } }));
vi.mock('../../utils/ScrollHelper', () => ({ default: vi.fn() }));

const startPractice = async (user) => {
  render(
    <MemoryRouter>
      <UserContext.Provider value={{ recordGameResult: vi.fn() }}>
        <SubnettingChallenge />
      </UserContext.Provider>
    </MemoryRouter>,
  );
  await user.click(screen.getByRole('button', { name: /start practice/i }));
};

// Reads the live challenge, e.g. "10.20.30.77/26", and returns the four right answers.
const answersFor = (text) => {
  const [address, bits] = text.split('/');
  const prefix = Number(bits);
  const ip = address.split('.').reduce((n, part) => (n * 256) + Number(part), 0);
  const size = 2 ** (32 - prefix);
  const network = Math.floor(ip / size) * size;
  const toIp = (n) => [24, 16, 8, 0].map((s) => Math.floor(n / 2 ** s) % 256).join('.');
  return [toIp(network), toIp(network + size - 1), toIp(network + 1), toIp(network + size - 2)];
};

afterEach(() => localStorage.clear());

test('marks wrong fields, explains them and focuses the first one after the cooldown', async () => {
  const user = userEvent.setup();
  await startPractice(user);
  const fields = screen.getAllByRole('textbox');
  expect(fields[0]).toHaveFocus();

  const [network, broadcast, first, last] = answersFor(screen.getByRole('heading', { level: 1 }).textContent);
  await user.type(fields[0], network);
  await user.type(fields[1], '1.1.1.1');
  await user.type(fields[2], first);
  await user.type(fields[3], last);
  await user.keyboard('{Enter}');

  const footer = document.querySelector('.pp-feedback');
  expect(footer).toHaveClass('is-incorrect');
  expect(footer).toHaveTextContent(`Broadcast: 1.1.1.1 should be ${broadcast}`);
  expect(fields[1]).toHaveAttribute('aria-invalid', 'true');
  expect(fields[0]).not.toHaveAttribute('aria-invalid');
  expect(screen.getByText('Streak reset')).toBeInTheDocument();
  await waitFor(() => expect(fields[1]).toHaveFocus(), { timeout: 2500 });
});

test('shows the block and points for a correct check', async () => {
  const user = userEvent.setup();
  await startPractice(user);
  const answers = answersFor(screen.getByRole('heading', { level: 1 }).textContent);
  const fields = screen.getAllByRole('textbox');
  for (const [index, field] of fields.entries()) await user.type(field, answers[index]);
  await act(async () => { await user.keyboard('{Enter}'); });

  const footer = document.querySelector('.pp-feedback');
  expect(footer).toHaveClass('is-correct');
  expect(footer).toHaveTextContent(`${answers[0]} to ${answers[1]}`);
  expect(footer).toHaveTextContent('+100 points');
  expect(screen.getByText('1 correct')).toBeInTheDocument();
});

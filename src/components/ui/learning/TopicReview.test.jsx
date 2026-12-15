import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TopicReview from './TopicReview';

const bank = { '1.1': [
  { topic: 'DNS', question: 'Which service resolves names?', answer: 'DNS looks up records.' },
  { topic: 'DHCP', question: 'Which service leases addresses?', answer: 'DHCP provides a lease.' },
] };

function setup(load) {
  const user = userEvent.setup();
  render(<TopicReview courseCode="TEST" objectiveId="1.1"
    loaders={{ '../../../../docs/curriculum/recall/TEST.json': load }} />);
  return name => user.click(screen.getByRole('button', { name }));
}

it('keeps missed topics in the round and remembers the queue when collapsed', async () => {
  const load = vi.fn().mockResolvedValue(bank);
  const click = setup(load);
  expect(load).not.toHaveBeenCalled();
  await click(/Review topic cards/);
  expect(screen.getByText('Which service resolves names?')).toBeVisible();
  expect(screen.getByText('DNS looks up records.')).not.toBeVisible();
  await click('Show answer');
  expect(screen.getAllByText('DNS looks up records.')[0]).toBeVisible();
  await click('Review again');
  await click(/Hide topic cards/);
  await click(/Review topic cards/);
  expect(load).toHaveBeenCalledTimes(1);
  expect(screen.getByText('Which service leases addresses?')).toBeVisible();
  await click('Show answer');
  await click('Got it');
  expect(screen.getByText('Which service resolves names?')).toBeVisible();
  await click('Show answer');
  await click('Got it');
  expect(screen.getByText(/Round complete/)).toBeVisible();
  await click('Start again');
  expect(screen.getByText(/2 left/)).toBeVisible();
});

it('can retry a failed bank load', async () => {
  const click = setup(vi.fn().mockRejectedValueOnce(new Error()).mockResolvedValue(bank));
  await click(/Review topic cards/);
  await click('Try again');
  expect(screen.getByText(/2 left/)).toBeVisible();
});

it.each(['220-1201', '220-1202', 'N10-009', 'SY0-801'])('opens the shipped %s deck', async courseCode => {
  render(<TopicReview courseCode={courseCode} objectiveId="1.1" />);
  await userEvent.click(screen.getByRole('button', { name: /Review topic cards/ }));
  expect(await screen.findByText('Show answer')).toBeVisible();
});

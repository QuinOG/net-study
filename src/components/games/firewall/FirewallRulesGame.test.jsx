import React from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { UserContext } from '../../../context/UserContext';
import FirewallRulesGame from '../FirewallRulesGame';
import { evaluatePolicy, scorePolicy, validateRule } from './policy';
import { FIREWALL_SCENARIOS, getScenarioPool } from './scenarios';
import { formatObjectives } from '../objectives';

vi.mock('../../../utils/SoundManager', () => ({ default: { play: vi.fn(), setGameContext: vi.fn() } }));

function renderFirewall(overrides = {}) {
  const context = {
    addXP: vi.fn(),
    recordGameResult: vi.fn(),
    ...overrides,
  };
  const utils = render(
    <MemoryRouter>
      <UserContext.Provider value={context}>
        <FirewallRulesGame />
      </UserContext.Provider>
    </MemoryRouter>,
  );
  return { ...utils, context };
}

beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('firewall scenario bank and policy evaluator', () => {
  it('scores every scenario reference policy at 100 and every analyze starting policy below 100', () => {
    for (const scenario of FIREWALL_SCENARIOS) {
      expect(formatObjectives(scenario.objectives)).not.toContain('undefined');
      const refResult = scorePolicy(scenario.reference, scenario);
      expect(refResult.score, `${scenario.id} reference`).toBe(100);
      expect(refResult.blockedRequired).toBe(0);
      expect(refResult.allowedUnwanted).toBe(0);

      for (const flow of scenario.flows) {
        expect(evaluatePolicy(scenario.reference, flow).action, `${scenario.id} -> ${flow.name}`).toBe(flow.expect);
      }

      if (scenario.mode === 'analyze') {
        const startResult = scorePolicy(scenario.startingRules, scenario);
        expect(startResult.score, `${scenario.id} startingRules should have a defect`).toBeLessThan(100);
      }
    }
  });

  it('rejects broad allow-all rules with score 0 instead of awarding by rule count', () => {
    const scenario = getScenarioPool('configure', 'easy')[0];
    const allowAll = [{ action: 'allow', protocol: 'any', port: 'any', source: 'any', destination: 'any' }];
    const result = scorePolicy(allowAll, scenario);
    expect(result.score).toBe(0);
    expect(result.allowedUnwanted).toBeGreaterThan(0);
  });

  it('validates IPv4 CIDR boundaries and port/protocol rules', () => {
    expect(validateRule({ action: 'allow', protocol: 'icmp', port: '80', source: 'any', destination: 'any' }))
      .toMatch(/only TCP and UDP use ports/i);
    expect(validateRule({ action: 'allow', protocol: 'tcp', port: '443', source: '10.0.0.5/24', destination: 'any' }))
      .toMatch(/network address is 10\.0\.0\.0\/24/i);
    expect(validateRule({ action: 'allow', protocol: 'tcp', port: '443', source: '10.0.0.0/24', destination: '10.0.1.5' }))
      .toBe('');
  });
});

describe('FirewallRulesGame UI', () => {
  it('evaluates real policy behavior rather than rule count in configure (timed) mode', async () => {
    const user = userEvent.setup();
    renderFirewall();

    await user.click(screen.getByRole('button', { name: /choose difficulty/i }));
    await user.click(screen.getByRole('button', { name: /start easy/i }));

    expect(screen.getByRole('timer')).toBeVisible();

    const [action, protocol] = screen.getAllByRole('combobox');
    await user.selectOptions(action, 'allow');
    await user.selectOptions(protocol, 'any');
    await user.click(screen.getByRole('button', { name: /add rule/i }));
    await user.click(screen.getByRole('button', { name: /submit policy/i }));

    const feedback = document.querySelector('.pp-feedback[aria-live="polite"]');
    expect(feedback).toHaveTextContent(/score:\s*0%/i);
    expect(screen.getByRole('heading', { name: /traffic test results/i })).toBeInTheDocument();
    expect(screen.getByText(/view reference policy/i)).toBeInTheDocument();
  });

  it('shows inline validation error when adding an invalid rule', async () => {
    const user = userEvent.setup();
    renderFirewall();

    await user.click(screen.getByRole('button', { name: /choose difficulty/i }));
    await user.click(screen.getByRole('button', { name: /start easy/i }));

    const [action, protocol] = screen.getAllByRole('combobox');
    await user.selectOptions(action, 'allow');
    await user.selectOptions(protocol, 'tcp');
    await user.type(screen.getByLabelText(/source/i), '999.1.1.1');
    await user.click(screen.getByRole('button', { name: /add rule/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/not an IPv4 address/i);
  });

  it('loads starting rules in practice (analyze) mode, records results, and rotates scenarios across rounds', async () => {
    const user = userEvent.setup();
    const { context } = renderFirewall();

    await user.click(screen.getByRole('button', { name: /start practice/i }));
    await user.click(screen.getByRole('button', { name: /start easy/i }));

    // Practice mode is untimed
    expect(screen.queryByRole('timer')).not.toBeInTheDocument();

    const roundOneTitles = [];
    for (let i = 0; i < 3; i += 1) {
      const label = document.querySelector('.pp-label').textContent;
      roundOneTitles.push(label.split(' · ')[0]);

      // Apply the exact reference policy for the active scenario
      const scenario = getScenarioPool('analyze', 'easy').find(s => s.title === roundOneTitles[i]);
      expect(scenario).toBeDefined();

      // Remove existing starting rules
      while (screen.queryByRole('button', { name: /remove rule 1/i })) {
        await user.click(screen.getByRole('button', { name: /remove rule 1/i }));
      }

      for (const rule of scenario.reference) {
        const [action, protocol] = screen.getAllByRole('combobox');
        await user.selectOptions(action, rule.action);
        await user.selectOptions(protocol, rule.protocol);
        const portInput = screen.getByLabelText(/^port$/i);
        if (!portInput.disabled) {
          await user.clear(portInput);
          await user.type(portInput, rule.port);
        }
        await user.type(screen.getByLabelText(/^source$/i), rule.source);
        await user.type(screen.getByLabelText(/^destination$/i), rule.destination);
        await user.click(screen.getByRole('button', { name: /add rule/i }));
      }

      await user.click(screen.getByRole('button', { name: /submit policy/i }));
      const feedback = document.querySelector('.pp-feedback[aria-live="polite"]');
      expect(feedback).toHaveTextContent(/score:\s*100%/i);

      const nextBtn = within(feedback).getByRole('button', { name: i === 2 ? /see results/i : /next scenario/i });
      await user.click(nextBtn);
    }

    expect(context.recordGameResult).toHaveBeenCalledTimes(1);
    expect(context.recordGameResult).toHaveBeenCalledWith(expect.objectContaining({
      gameSlug: 'firewall-rules',
      score: 100,
      correct: 3,
      total: 3,
      difficulty: 'easy',
    }));

    // Play again: pool has 6 easy scenarios, so round 2 must have 3 completely different scenarios
    await user.click(screen.getByRole('button', { name: /play again/i }));
    const firstRoundTwoTitle = document.querySelector('.pp-label').textContent.split(' · ')[0];
    expect(roundOneTitles).not.toContain(firstRoundTwoTitle);
  });
});

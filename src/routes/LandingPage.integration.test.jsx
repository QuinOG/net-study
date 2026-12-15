import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import App from '../App';
const api = vi.hoisted(() => ({ loginUser: vi.fn(), registerUser: vi.fn() }));
vi.mock('../services/api', () => ({
  loginUser: api.loginUser,
  registerUser: api.registerUser,
  getCurrentUser: vi.fn(),
  getUserStats: vi.fn(),
  importGuestProgress: vi.fn(),
  addUserXP: vi.fn(),
  submitGameResults: vi.fn(),
}));

async function openAccount(mode) {
  const user = userEvent.setup();
  render(<App />);
  await user.click(await screen.findByRole('button', { name: mode }));
  return user;
}

function submitAccount() {
  return document.querySelector('form button[type="submit"]');
}

describe('Landing page', () => {
  afterEach(() => vi.restoreAllMocks());
  beforeEach(() => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    window.history.replaceState({}, '', '/');
    localStorage.clear();
    api.loginUser.mockReset();
    api.registerUser.mockReset();
    api.loginUser.mockResolvedValue({
      data: { token: 'test-token', data: { user: { id: 'member-1' }, stats: {} } },
    });
    api.registerUser.mockResolvedValue({
      data: { token: 'test-token', data: { user: { id: 'member-2' }, stats: {} } },
    });
  });

  test('guest entry creates a guest session and opens the dashboard', async () => {
    const user = await openAccount('Sign up');
    await user.click(screen.getByRole('button', { name: /continue as guest/i }));
    await waitFor(() => expect(window.location.pathname).toBe('/dashboard'));
    expect(JSON.parse(localStorage.getItem('guest_user'))).toMatchObject({ isGuest: true });
  });

  test('sign-in validates credentials before submitting', async () => {
    const user = await openAccount('Log in');
    await user.click(submitAccount());
    expect(screen.getByLabelText(/email/i)).toBeInvalid();
    expect(screen.getByLabelText(/password/i)).toBeInvalid();
    await user.type(screen.getByLabelText(/email/i), 'invalid');
    await user.type(screen.getByLabelText(/password/i), 'short');
    await user.click(submitAccount());
    expect(screen.getByLabelText(/email/i)).toBeInvalid();
    expect(screen.getByLabelText(/password/i)).toHaveAttribute('minlength', '8');
    expect(api.loginUser).not.toHaveBeenCalled();
  });

  test.each(['Sign up', 'Log in'])(
    '%s sends the expected account fields and opens the dashboard',
    async (mode) => {
      const user = await openAccount(mode);
      const credentials = { email: 'learner@example.com', password: 'networking123' };
      const signup = mode === 'Sign up';
      if (signup) {
        await user.click(submitAccount());
        expect(screen.getByLabelText(/username/i)).toBeInvalid();
        expect(screen.getByLabelText(/display name/i)).toBeInvalid();
        expect(api.registerUser).not.toHaveBeenCalled();
        await user.type(screen.getByLabelText(/username/i), 'pipfan');
        await user.type(screen.getByLabelText(/display name/i), 'Pip Fan');
      }
      await user.type(screen.getByLabelText(/email/i), credentials.email);
      await user.type(screen.getByLabelText(/password/i), credentials.password);
      await user.click(submitAccount());
      await waitFor(() => expect(window.location.pathname).toBe('/dashboard'));
      if (signup) {
        expect(api.registerUser).toHaveBeenCalledWith({
          ...credentials,
          username: 'pipfan',
          displayName: 'Pip Fan',
        });
      } else {
        expect(api.loginUser).toHaveBeenCalledWith(credentials);
      }
    },
  );

  test('the packet lesson follows the request and response and scores the quiz', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: /start learning/i }));
    expect(await screen.findByRole('heading', { name: /your laptop asks/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /send a packet/i }));
    expect(await screen.findByRole('heading', { name: /pip finds the next hop/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /forward to server/i }));
    expect(await screen.findByRole('heading', { name: /the server replies/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /send the reply/i }));
    expect(await screen.findByRole('heading', { name: /back through the router/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /deliver to laptop/i }));
    expect(await screen.findByRole('heading', { name: /your page appears/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /quick check/i }));

    expect(await screen.findByText(/which device forwards packets between networks/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /the router/i }));
    expect(await screen.findByText(/correct!/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /next question/i }));
    expect(await screen.findByText(/what does the web server send back/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /the requested page content/i }));
    expect(await screen.findByText(/correct!/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /see results/i }));
    expect(await screen.findByRole('heading', { name: /2 of 2 correct/i })).toBeInTheDocument();
  });
});

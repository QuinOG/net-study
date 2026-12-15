import React, { useContext, useState } from 'react';
import { UserContext } from '../../context/UserContext';
import { useNavigate } from '../../router';
import { Cta, StudyPip } from './LandingArt';

const EMPTY = { username: '', displayName: '', email: '', password: '' };

function Field({ label, name, type = 'text', autoComplete, value, onChange, disabled }) {
  const text = type === 'text';
  return (
    <label className={text ? undefined : 'wide'}>
      {label}
      <input
        required
        name={name}
        type={type}
        autoComplete={autoComplete}
        value={value}
        onChange={onChange}
        disabled={disabled}
        {...(type === 'password'
          ? { minLength: 8, placeholder: 'At least 8 characters' }
          : text
            ? { pattern: '.*\\S.*' }
            : {})}
      />
    </label>
  );
}

function validate(values, signup) {
  if (signup && (!values.username.trim() || !values.displayName.trim()))
    return 'Enter a username and display name.';
  if (!/^\S+@\S+\.\S+$/.test(values.email)) return 'Enter a valid email address.';
  if (values.password.length < 8) return 'Use a password with at least 8 characters.';
  return '';
}

// Real login and signup through UserContext. On success the user lands on /dashboard,
// matching the previous LoginSignup dialog contract.
export default function AccountView({ mode, completed, onBackToResults }) {
  const signup = mode === 'signup';
  const { user, isGuest, login, register, startGuestSession } = useContext(UserContext);
  const navigate = useNavigate();
  const [values, setValues] = useState(EMPTY);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (event) => {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }));
    setError('');
  };
  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    const problem = validate(values, signup);
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    try {
      if (signup) await register(values);
      else await login(values.email, values.password);
      navigate('/dashboard');
    } catch (failure) {
      setError(
        failure.response?.data?.message ||
          (signup
            ? 'Account creation failed. Try again.'
            : 'Log in failed. Check your details and try again.'),
      );
      setBusy(false);
    }
  };
  // Starts a local guest session unless one (or a real account) is already active.
  const continueAsGuest = () => {
    if (!user) startGuestSession();
    navigate('/dashboard');
  };
  const switchMode = () => {
    setError('');
    navigate(signup ? '/login' : '/signup');
  };

  const note =
    error ||
    (isGuest ? 'Your guest progress on this device moves to your account when you log in or sign up.' : '');

  return (
    <div className="inner">
      <div className="intro">
        <StudyPip />
        <h2>{signup ? 'Ready for more lessons?' : 'Welcome back.'}</h2>
        <p>Keep your lesson progress and study streak in one place.</p>
      </div>
      <form className="paper" onSubmit={submit} aria-busy={busy}>
        <h2>{signup ? 'Create your account' : 'Log in to NetQuest'}</h2>
        <div className="fields">
          {signup && (
            <>
              <Field
                label="Username"
                name="username"
                autoComplete="username"
                value={values.username}
                onChange={update}
                disabled={busy}
              />
              <Field
                label="Display name"
                name="displayName"
                autoComplete="nickname"
                value={values.displayName}
                onChange={update}
                disabled={busy}
              />
            </>
          )}
          <Field
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={update}
            disabled={busy}
          />
          <Field
            label="Password"
            name="password"
            type="password"
            autoComplete={signup ? 'new-password' : 'current-password'}
            value={values.password}
            onChange={update}
            disabled={busy}
          />
        </div>
        <Cta type="submit" disabled={busy}>
          {busy ? (signup ? 'Creating account…' : 'Logging in…') : signup ? 'Create account' : 'Log in'}
        </Cta>
        <div className="row">
          {completed ? (
            <button className="quiet" type="button" onClick={onBackToResults}>
              Back to results
            </button>
          ) : (
            <button className="quiet" type="button" onClick={continueAsGuest}>
              {user && !isGuest ? 'Go to dashboard' : 'Continue as guest'}
            </button>
          )}
          <button className="quiet" type="button" onClick={switchMode}>
            {signup ? 'Log in' : 'Sign up'}
          </button>
        </div>
        {note && (
          <small className="account-note" role={error ? 'alert' : undefined}>
            {note}
          </small>
        )}
      </form>
    </div>
  );
}

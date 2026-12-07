import { useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';

export default function LoginPage() {
  const { user, checking, notice, login, register } = useAuth();
  const location = useLocation();
  const [registering, setRegistering] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState('');

  if (checking) return <p className="container main-content" role="status">Checking session…</p>;
  if (user) return <Navigate to={location.state?.from ?? '/books'} replace />;

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setMessage('');
    try {
      if (registering) {
        await register(email, password);
        setRegistering(false);
        setMessage('Account created. Log in with your new account.');
      } else {
        await login(email, password);
      }
      setPassword('');
    } catch (error) {
      setError(error);
    } finally {
      setSaving(false);
    }
  }

  function changeMode() {
    setRegistering(!registering);
    setPassword('');
    setError(null);
    setMessage('');
  }

  return (
    <main className="container login-page">
      <h1>Reading List</h1>
      <section className="form-panel" aria-labelledby="login-heading">
        <h2 id="login-heading">{registering ? 'Create an account' : 'Log in'}</h2>
        {(message || notice) && <p className="author-status" role="status">{message || notice}</p>}
        <form onSubmit={submit}>
          <fieldset disabled={saving}>
            <label>
              Email
              <input type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required />
            </label>
            <label>
              Password
              <input
                type="password"
                autoComplete={registering ? 'new-password' : 'current-password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </label>
            <ErrorMessage className="error form-error" error={error} />
            <div className="form-actions">
              <button className="button primary" type="submit">
                {saving ? 'Please wait…' : registering ? 'Register' : 'Log in'}
              </button>
              <button className="button" type="button" onClick={changeMode}>
                {registering ? 'Back to login' : 'Create an account'}
              </button>
            </div>
          </fieldset>
        </form>
      </section>
    </main>
  );
}

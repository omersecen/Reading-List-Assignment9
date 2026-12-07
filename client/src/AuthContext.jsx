import { createContext, useContext, useEffect, useState } from 'react';
import * as auth from './api/auth.js';
import { setUnauthorizedHandler } from './api/request.js';
import { getSession, saveSession } from './session.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(getSession);
  const [checkedToken, setCheckedToken] = useState(null);
  const [notice, setNotice] = useState('');
  const token = session?.token ?? null;

  useEffect(() => {
    setUnauthorizedHandler(() => {
      saveSession(null);
      setSession(null);
      setNotice('Your session has expired. Please log in again.');
    });
    return () => setUnauthorizedHandler(undefined);
  }, []);

  useEffect(() => {
    if (!token || token === checkedToken) return;
    const controller = new AbortController();
    const { signal } = controller;

    async function checkSession() {
      try {
        const user = await auth.getMe(signal);
        if (!signal.aborted && getSession()?.token === token) {
          const current = { token, user };
          saveSession(current);
          setSession(current);
        }
      } catch {
        // The shared request helper clears a rejected token.
      } finally {
        if (!signal.aborted) setCheckedToken(token);
      }
    }

    checkSession();
    return () => controller.abort();
  }, [token, checkedToken]);

  async function login(email, password) {
    const session = await auth.login(email, password);
    saveSession(session);
    setSession(session);
    setCheckedToken(session.token);
    setNotice('');
  }

  function logout() {
    saveSession(null);
    setSession(null);
    setCheckedToken(null);
    setNotice('');
  }

  return (
    <AuthContext.Provider value={{
      user: session?.user ?? null,
      token,
      checking: Boolean(token && token !== checkedToken),
      notice,
      login,
      register: auth.register,
      logout,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

const key = 'reading-list-session';

function readSession() {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    if (typeof value?.token === 'string' && value.token && typeof value.user?.id === 'string') return value;
  } catch {
    // An unavailable or broken local session leaves the reader signed out.
  }
  return null;
}

let session = readSession();

export function getSession() {
  return session;
}

export function saveSession(value) {
  session = value;
  try {
    if (value) localStorage.setItem(key, JSON.stringify(value));
    else localStorage.removeItem(key);
  } catch {
    // The current tab still works if the browser blocks localStorage.
  }
}

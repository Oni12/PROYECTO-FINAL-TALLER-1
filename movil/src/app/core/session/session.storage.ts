import { AuthSession } from '../models/auth.models';

export const SESSION_KEY = 'biblioteca.movil.session.v1';

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** Lee la sesion guardada en el dispositivo, si existe y es valida. */
export function readSession(): AuthSession | null {
  const store = storage();
  if (!store) return null;

  try {
    const raw = store.getItem(SESSION_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw) as AuthSession;
    return session?.token && session?.perfil ? session : null;
  } catch {
    store.removeItem(SESSION_KEY);
    return null;
  }
}

export function writeSession(session: AuthSession): void {
  storage()?.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearStoredSession(): void {
  storage()?.removeItem(SESSION_KEY);
}

/** Token actual, usado por el interceptor HTTP. */
export function readToken(): string | null {
  return readSession()?.token ?? null;
}

/**
 * The EC Android app (version 18 on) shows this website's sign-in page as its own sign-in screen,
 * so the languages and the service-provider sign-up are the same in both. The app marks the page
 * with `window.__ecAppSignIn` and waits here for the sign-in token; this page must then stay put
 * and let the app move on.
 *
 * Older app versions never set the mark, and an ordinary browser has no app to talk to, so for
 * them nothing changes.
 */

export interface SignedIn {
  /** Present on every sign-in, register, WhatsApp-code and demo answer from the server. */
  token?: string;
  user: { role: string };
  /** True for the one-tap sample elder: the app then skips choosing a PIN. */
  demo?: boolean;
}

type AppWindow = {
  __ecAppSignIn?: boolean;
  ReactNativeWebView?: { postMessage: (message: string) => void };
};

function appWindow(): AppWindow | null {
  return typeof window === 'undefined' ? null : (window as unknown as AppWindow);
}

/** Is this page the sign-in screen of an app that is waiting for the token? */
export function inAppSignIn(): boolean {
  const w = appWindow();
  if (!w || w.__ecAppSignIn !== true || typeof w.ReactNativeWebView?.postMessage !== 'function') return false;
  return /\bECApp\//.test(navigator.userAgent);
}

/** Hands a successful sign-in to the app. False (and nothing sent) anywhere else. */
export function sendSessionToApp(session: SignedIn, language: string): boolean {
  if (!session.token || !inAppSignIn()) return false;
  appWindow()!.ReactNativeWebView!.postMessage(
    JSON.stringify({ type: 'ec.session', token: session.token, demo: session.demo === true, language }),
  );
  return true;
}

import test from 'node:test';
import assert from 'node:assert/strict';
import { inAppSignIn, sendSessionToApp } from './ec-app-signin.ts';

const APP_UA = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Mobile ECApp/1';
const BROWSER_UA = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130 Mobile';

function page({ ua, mark, bridge }) {
  const sent = [];
  globalThis.window = {
    ...(mark ? { __ecAppSignIn: true } : {}),
    ...(bridge ? { ReactNativeWebView: { postMessage: (m) => sent.push(JSON.parse(m)) } } : {}),
  };
  Object.defineProperty(globalThis, 'navigator', { value: { userAgent: ua }, configurable: true });
  return sent;
}

const session = { token: 'abc.def.ghi', user: { role: 'elder' } };

test('the new app receives the token and the chosen language', () => {
  const sent = page({ ua: APP_UA, mark: true, bridge: true });
  assert.equal(inAppSignIn(), true);
  assert.equal(sendSessionToApp(session, 'ta'), true);
  assert.deepEqual(sent, [{ type: 'ec.session', token: 'abc.def.ghi', demo: false, language: 'ta' }]);
});

test('the demo sign-in is marked as a demo', () => {
  const sent = page({ ua: APP_UA, mark: true, bridge: true });
  sendSessionToApp({ ...session, demo: true }, 'en');
  assert.equal(sent[0].demo, true);
});

test('an older app (no mark) gets nothing, so the page carries on as before', () => {
  const sent = page({ ua: APP_UA, mark: false, bridge: true });
  assert.equal(sendSessionToApp(session, 'en'), false);
  assert.equal(sent.length, 0);
});

test('an ordinary browser gets nothing, even if something sets the mark', () => {
  const sent = page({ ua: BROWSER_UA, mark: true, bridge: true });
  assert.equal(sendSessionToApp(session, 'en'), false);
  assert.equal(sent.length, 0);
  page({ ua: APP_UA, mark: true, bridge: false });
  assert.equal(sendSessionToApp(session, 'en'), false);
});

test('an answer without a token is never forwarded', () => {
  const sent = page({ ua: APP_UA, mark: true, bridge: true });
  assert.equal(sendSessionToApp({ user: { role: 'elder' } }, 'en'), false);
  assert.equal(sent.length, 0);
});

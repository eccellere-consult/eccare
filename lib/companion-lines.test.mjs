import test from 'node:test';
import assert from 'node:assert/strict';
import { appointmentLine, callLine, relationshipWord } from './companion-lines.ts';
import { SUPPORTED_LANGUAGE_CODES } from './i18n/languages.ts';

const AT = new Date('2026-12-01T05:00:00Z'); // Tuesday, 10:30 am in India

test('English keeps the original sentences', () => {
  assert.equal(callLine('Daughter', 'en'), 'Would you like to call your daughter?');
  assert.equal(appointmentLine('Dr. Neethu Raj', AT, false, 'en'), 'You have an appointment with Dr. Neethu Raj coming up — Tuesday, 10:30 am.');
  assert.match(appointmentLine('Dr. Neethu Raj', AT, true, 'en'), /today — Tuesday, 10:30 am\.$/);
});

test('every other language says both lines in its own script, with the name kept', () => {
  for (const code of SUPPORTED_LANGUAGE_CODES.filter((c) => c !== 'en')) {
    const call = callLine('Daughter', code);
    const appt = appointmentLine('Dr. Neethu Raj', AT, true, code);
    for (const line of [call, appt]) {
      assert.ok(!/Would you|You have|appointment|today/i.test(line), `${code}: still English: ${line}`);
      assert.ok(!line.includes('{'), `${code}: unfilled blank: ${line}`);
    }
    assert.ok(!call.includes('Daughter') && !call.includes('daughter'), `${code}: relationship not translated: ${call}`);
    assert.ok(appt.includes('Dr. Neethu Raj'), `${code}: doctor's name lost: ${appt}`);
    assert.ok(!/Tuesday/.test(appt), `${code}: the day is still English: ${appt}`);
  }
});

test('a relationship that is not in the list is shown as the family typed it', () => {
  assert.equal(relationshipWord('Niece', 'ml'), 'Niece');
  assert.equal(relationshipWord('  Son ', 'hi'), 'बेटा');
  assert.equal(relationshipWord('Grandson', 'ta'), relationshipWord('grandchild', 'ta'));
});

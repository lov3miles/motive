import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkContact } from '../src/lib/contact.ts';

const ok = (raw: string, value = raw.trim()) => assert.deepEqual(checkContact(raw), { ok: true, value }, raw);
const bad = (raw: string, reason: string) => assert.deepEqual(checkContact(raw), { ok: false, reason }, raw);

test('принимает телефоны в любом привычном виде', () => {
  ok('+7 900 123-45-67');
  ok('8 (900) 123 45 67');
  ok('9001234567');
  ok('8.900.123.45.67');
  ok('+375 29 123-45-67');
  ok('+1 415 555 0100');
});

test('чистит то, что приезжает из записной книжки', () => {
  ok('\u202a+7\u00a0900\u00a0123\u201345\u201367\u202c', '+7 900 123-45-67');
});

test('принимает ник с @, без @ и ссылкой', () => {
  for (const v of ['@ivan_auto', 'ivan_auto', 't.me/ivan_auto', 'https://t.me/ivan_auto/']) ok(v, '@ivan_auto');
});

test('объясняет, что не так', () => {
  bad('', 'empty');
  bad('   ', 'empty');
  bad('12345', 'phone');
  bad('+7 900 123-45-67 89', 'phone');
  bad('9'.repeat(60), 'phone');
  bad('1 900 123 45 67', 'phone');
  ok('@ivan', '@ivan'); // купленные ники бывают из четырёх букв
  bad('@iva', 'nick');
  bad('+7 900 123-45-67 доб. 12', 'phone');
  bad('иван', 'nick');
  bad('ivan@mail.ru', 'nick');
  bad('<script>', 'nick');
});

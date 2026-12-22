import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spaces } from '../src/lib/typo.ts';

const nb = '\u00a0';

test('короткие слова и числа не висят в конце строки', () => {
  assert.equal(spaces('Сайт и запись'), `Сайт и${nb}запись`);
  assert.equal(spaces('вежливо и по делу'), `вежливо и${nb}по${nb}делу`);
  assert.equal(spaces('карты (и 2ГИС) за 7 дней'), `карты (и${nb}2ГИС) за${nb}7${nb}дней`);
  assert.equal(spaces('бот — это просто'), `бот${nb}— это просто`);
});

test('обычные слова не трогает', () => {
  assert.equal(spaces('Заявка приходит сразу'), 'Заявка приходит сразу');
});

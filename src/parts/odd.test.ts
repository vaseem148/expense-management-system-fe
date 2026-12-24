import type { Expense, Finding } from '@/api/types';

import { oddOf } from './odd';

const finding = (severity: Finding['severity']): Finding => ({
  code: severity === 'inform' ? 'closed_day' : 'over_limit',
  severity,
  details: {},
});
const expense = (id: string, findings: Finding[], justification = '') =>
  ({ id, findings, justification }) as unknown as Expense;

test('what stops stands first, whatever receipt it belongs to', () => {
  const odd = oddOf({
    expenses: [
      expense('a', [finding('inform'), finding('warn')]),
      expense('b', []),
      expense('c', [finding('stop')]),
    ],
  });
  expect(odd.map((one) => [one.expense.id, one.finding.severity])).toEqual([
    ['c', 'stop'],
    ['a', 'warn'],
    ['a', 'inform'],
  ]);
});

test('an answer is told once, at the most serious thing that it answers', () => {
  const odd = oddOf({
    expenses: [expense('a', [finding('inform'), finding('warn')], 'Two more people came')],
  });
  expect(odd.map((one) => one.answer)).toEqual(['Two more people came', null]);
});

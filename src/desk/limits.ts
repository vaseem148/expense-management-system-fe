import type { Schema } from '@/api/types';

type Limit = Schema<'CategoryLimit'>;
type Grade = Schema<'Grade'>;

export const grades: readonly Grade[] = ['associate', 'consultant', 'principal', 'partner'];

export type LimitCell = {
  grade: Grade;
  amount: number | null;
  /** True when this grade has a limit of its own, false when the one for everybody holds. */
  own: boolean;
};
export type LimitLine = {
  categoryId: string;
  per: Limit['per'];
  cells: LimitCell[];
  same: boolean;
};

/** The table of the limits: one line for each category that has one, one cell for each grade. */
export function limitTable(limits: readonly Limit[], order: readonly string[]): LimitLine[] {
  const place = (id: string) => (order.includes(id) ? order.indexOf(id) : order.length);
  return [...new Set(limits.map((one) => one.categoryId))]
    .sort((a, b) => place(a) - place(b))
    .map((categoryId) => {
      const mine = limits.filter((one) => one.categoryId === categoryId);
      const all = mine.find((one) => one.grade === null);
      const cells = grades.map((grade): LimitCell => {
        const own = mine.find((one) => one.grade === grade);
        return { grade, amount: (own ?? all)?.limit.amount ?? null, own: own !== undefined };
      });
      return {
        categoryId,
        per: (all ?? mine[0]!).per,
        cells,
        same: cells.every((cell) => cell.amount === cells[0]!.amount),
      };
    });
}

/**
 * The limits after one cell was changed. The others keep exactly what they show: a grade without a limit of its own gets one, and one
 * that says the same as the limit for everybody is dropped again. `null` takes the limit of this grade away, if there is none for everybody.
 */
export function withLimit(
  limits: readonly Limit[],
  at: { categoryId: string; grade: Grade | 'all'; per: Limit['per'] },
  amount: number,
): Limit[] {
  const limit = { amount, currency: 'AED' };
  if (at.grade === 'all') {
    const others = limits.filter((one) => one.categoryId !== at.categoryId);
    return [...others, { categoryId: at.categoryId, grade: null, per: at.per, limit }];
  }
  const all = limits.find((one) => one.categoryId === at.categoryId && one.grade === null);
  const others = limits.filter((one) => one.categoryId !== at.categoryId || one.grade !== at.grade);
  if (all && all.limit.amount === amount) return others;
  return [...others, { categoryId: at.categoryId, grade: at.grade, per: at.per, limit }];
}

/** Grades that have the same limit stand together: "Associate and Consultant 800.00". */
export function groupsOf(line: LimitLine): { grades: Grade[]; amount: number | null }[] {
  const groups: { grades: Grade[]; amount: number | null }[] = [];
  for (const { grade, amount } of line.cells) {
    const last = groups.at(-1);
    if (last && last.amount === amount) last.grades.push(grade);
    else groups.push({ grades: [grade], amount });
  }
  return groups;
}

/**
 * The limits of one category from what stands in the four fields, grade by grade. What most grades share is written once, for everybody;
 * as soon as one grade has no limit, each of the others needs its own.
 */
export function limitsFrom(
  categoryId: string,
  per: Limit['per'],
  amounts: Readonly<Record<Grade, number | null>>,
): Limit[] {
  const one = (grade: Grade | null, amount: number): Limit => ({
    categoryId,
    grade,
    per,
    limit: { amount, currency: 'AED' },
  });
  const typed = grades.map((grade) => amounts[grade]);
  const often = (amount: number | null) => typed.filter((other) => other === amount).length;
  const shared = typed.includes(null)
    ? null
    : typed.reduce((best, amount) => (often(amount) > often(best) ? amount : best));
  return [
    ...(shared === null ? [] : [one(null, shared)]),
    ...grades.flatMap((grade) => {
      const amount = amounts[grade];
      return amount === null || amount === shared ? [] : [one(grade, amount)];
    }),
  ];
}

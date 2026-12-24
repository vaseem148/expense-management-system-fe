import { useState } from 'react';
import { View } from 'react-native';

import { useReference } from '@/api/reference';
import type { Category, Schema } from '@/api/types';
import {
  AmountField,
  Button,
  CategoryIcon,
  Money,
  NoticeBar,
  Row,
  Rows,
  SelectField,
  Sheet,
  Strip,
  StripLine,
  Table,
  Txt,
  useScreen,
  useToast,
} from '@/design';
import { grades, groupsOf, type LimitLine, limitsFrom, limitTable } from '@/desk/limits';
import { t } from '@/i18n/texts';
import { useNames } from '@/parts/useNames';

import { leastLimit } from './RuleSheet';
import { type Rule, useRule } from './useRule';

type Grade = Schema<'Grade'>;
type Per = Schema<'LimitPer'>;

const usualPer: Record<Category['unit'], Per> = {
  person: 'person',
  night: 'night',
  none: 'expense',
};

/** Every category that the company pays for: first those with a limit, then the others. */
function useLines(rule: Rule): LimitLine[] {
  const { categories } = useReference();
  const lines = limitTable(
    rule.settings.limits ?? [],
    categories.map(({ id }) => id),
  );
  const free = categories
    .filter(({ id, allowed }) => allowed && !lines.some((line) => line.categoryId === id))
    .map(({ id, unit }): LimitLine => ({
      categoryId: id,
      per: usualPer[unit],
      cells: grades.map((grade) => ({ grade, amount: null, own: false })),
      same: true,
    }));
  return [...lines, ...free];
}

const isFree = (line: LimitLine) => line.cells.every((cell) => cell.amount === null);

/** What each grade may spend. Whoever may change it opens a category and types the four values. */
export function Limits({ rule, mayChange }: { rule: Rule; mayChange: boolean }) {
  const { wide } = useScreen();
  const { category } = useReference();
  const names = useNames();
  const lines = useLines(rule);
  const [open, setOpen] = useState<LimitLine | null>(null);
  const press = mayChange ? setOpen : undefined;
  return (
    <>
      {wide ? (
        <Table
          label={t.rules.limits}
          rows={lines}
          keyOf={(line) => line.categoryId}
          {...(press ? { onOpen: press } : null)}
          columns={[
            {
              key: 'category',
              title: t.budgets.category,
              flex: 2.4,
              cell: (line) => (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <CategoryIcon category={category(line.categoryId)?.icon ?? null} size={34} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Txt variant="strong" lines={1}>
                      {names.category(line.categoryId)}
                    </Txt>
                    <Txt variant="tiny" tone="muted">
                      {isFree(line) ? t.rules.noLimit : t.per[line.per]}
                    </Txt>
                  </View>
                </View>
              ),
            },
            ...grades.map((grade, at) => ({
              key: grade,
              title: t.grade[grade],
              width: 92,
              end: true,
              cell: (line: LimitLine) => {
                const amount = line.cells[at]!.amount;
                return amount === null ? null : <Money amount={amount} bare />;
              },
            })),
          ]}
        />
      ) : (
        <Strip padded={false}>
          <Rows>
            {lines.map((line) => {
              const groups = groupsOf(line);
              return (
                <Row
                  key={line.categoryId}
                  title={names.category(line.categoryId)}
                  subtitle={isFree(line) ? t.rules.noLimit : t.per[line.per]}
                  leading={<CategoryIcon category={category(line.categoryId)?.icon ?? null} />}
                  {...(line.same && !isFree(line)
                    ? { trailing: <Money amount={line.cells[0]!.amount!} bare /> }
                    : null)}
                  {...(press ? { onPress: () => press(line) } : null)}
                >
                  {line.same ? null : (
                    <View>
                      {groups.map(({ grades: some, amount }) => {
                        const label = t.list(some.map((grade) => t.grade[grade]));
                        return amount === null ? (
                          <StripLine key={label} label={label} missing={t.rules.noLimit} />
                        ) : (
                          <StripLine key={label} label={label} amount={amount} />
                        );
                      })}
                    </View>
                  )}
                </Row>
              );
            })}
          </Rows>
        </Strip>
      )}
      {open ? (
        <LimitSheet
          rule={rule}
          line={open}
          name={names.category(open.categoryId)}
          onClose={() => setOpen(null)}
        />
      ) : null}
    </>
  );
}

const ways: readonly Per[] = ['expense', 'person', 'night', 'day'];

/** The four values of one category. An empty field is a grade without a limit. */
function LimitSheet({
  rule,
  line,
  name,
  onClose,
}: {
  rule: Rule;
  line: LimitLine;
  name: string;
  onClose: () => void;
}) {
  const toast = useToast();
  const { change, busy, problem } = useRule(rule);
  const [per, setPer] = useState<Per>(line.per);
  const [amounts, setAmounts] = useState(
    () =>
      Object.fromEntries(line.cells.map(({ grade, amount }) => [grade, amount])) as Record<
        Grade,
        number | null
      >,
  );
  const [tried, setTried] = useState(false);
  const wrong = (grade: Grade) => {
    const amount = amounts[grade];
    return amount !== null && amount < leastLimit ? t.rules.tooSmall : null;
  };
  const save = async () => {
    setTried(true);
    if (grades.some(wrong)) return;
    const others = (rule.settings.limits ?? []).filter((one) => one.categoryId !== line.categoryId);
    const limits = [...others, ...limitsFrom(line.categoryId, per, amounts)];
    if (!(await change({ settings: { limits } }))) return;
    toast({ text: t.rules.saved });
    onClose();
  };
  return (
    <Sheet
      open
      title={name}
      onClose={onClose}
      closeLabel={t.act.close}
      foot={<Button label={t.act.save} busy={busy} grow onPress={() => void save()} />}
    >
      <View style={{ gap: 20 }}>
        {problem ? <NoticeBar kind="marker" text={t.problem(problem)} /> : null}
        <SelectField
          label={t.rules.fields.per}
          value={per}
          options={ways.map((value) => ({ value, label: t.per[value] }))}
          onChange={setPer}
          placeholder={t.field.chooseOne}
          words={{ close: t.act.close, search: t.act.search, nothing: t.field.noChoice }}
        />
        {grades.map((grade) => (
          <AmountField
            key={grade}
            label={t.grade[grade]}
            amount={amounts[grade]}
            onChange={(amount) => setAmounts((now) => ({ ...now, [grade]: amount }))}
            optional={t.rules.noLimit}
            invalid={t.field.notAnAmount}
            error={tried ? wrong(grade) : null}
          />
        ))}
        <Txt variant="small" tone="muted">
          {t.rules.appliesNow}
        </Txt>
      </View>
    </Sheet>
  );
}

import { type ReactNode, useState } from 'react';
import { View } from 'react-native';

import type { Money, Schema } from '@/api/types';
import { useReference } from '@/api/reference';
import { useGet } from '@/api/useApi';
import {
  AmountField,
  Button,
  CategoryIcon,
  DateField,
  Field,
  Icon,
  Row,
  Rows,
  SelectField,
  Sheet,
  Toggle,
} from '@/design';
import { today } from '@/i18n/format';
import { t } from '@/i18n/texts';
import type { Edits, Fields } from '@/outbox/capture';

export type Editable =
  'merchant' | 'trn' | 'spentOn' | 'amount' | 'vat' | 'number' | 'paidWith' | 'category';

export const dateWords = {
  today: t.dates.today,
  yesterday: t.dates.yesterday,
  open: t.dates.pick,
  close: t.act.close,
  before: t.dates.previousMonth,
  after: t.dates.nextMonth,
  invalid: t.dates.notADay,
};
export const selectWords = {
  close: t.act.close,
  search: t.act.search,
  nothing: t.field.noChoice,
};

const titles: Record<Editable, string> = {
  merchant: t.capture.shop,
  trn: t.capture.trn,
  spentOn: t.capture.date,
  amount: t.capture.total,
  vat: t.capture.vat,
  number: t.capture.invoiceNumber,
  paidWith: t.capture.paidWith,
  category: t.capture.category,
};

type Props = {
  fields: Fields;
  /** What was read here is not certain: the way out is one tap, "This is right". */
  unsure: boolean;
  /** The picture, so that nobody has to go looking for the right figure. */
  picture?: ReactNode;
  cards: Schema<'Card'>[];
  onEdit: (more: Edits) => void;
  onClose: () => void;
};

/** One line of the strip in a small sheet. `what` is null while none is open. */
export function EditSheet({ what, ...props }: Props & { what: Editable | null }) {
  if (!what) return null;
  if (what === 'category') return <Categories {...props} />;
  if (what === 'paidWith') return <PaidWith {...props} />;
  return <OneField key={what} what={what} {...props} />;
}

function OneField({
  what,
  fields,
  unsure,
  picture,
  onEdit,
  onClose,
}: Props & { what: Exclude<Editable, 'category' | 'paidWith'> }) {
  const { invoice } = fields;
  const currency = fields.amount?.currency ?? 'AED';
  const [text, setText] = useState(
    { merchant: fields.merchant, trn: invoice.trn, number: invoice.number }[what as 'merchant'] ??
      '',
  );
  const [day, setDay] = useState(fields.spentOn);
  const [sum, setSum] = useState<number | null>(
    (what === 'vat' ? invoice.vat?.amount : fields.amount?.amount) ?? null,
  );
  const [unit, setUnit] = useState(currency);
  const { currencies } = useGet('/reference', {}).data ?? { currencies: [] };
  const money = (): Money | null => (sum ? { amount: sum, currency: unit } : null);
  const edits: Record<typeof what, () => Edits> = {
    merchant: () => ({ merchant: text.trim() }),
    trn: () => ({ invoice: { trn: text.replace(/\s/g, '') } }),
    number: () => ({ invoice: { number: text.trim() } }),
    spentOn: () => ({ spentOn: day }),
    // Another currency is another currency for the VAT too.
    amount: () => ({
      amount: money(),
      ...(invoice.vat && unit !== currency
        ? { invoice: { vat: { ...invoice.vat, currency: unit } } }
        : null),
    }),
    vat: () => ({
      invoice: {
        vat: money(),
        ...(sum && invoice.kind === 'none' ? { kind: 'simplified' as const } : null),
      },
    }),
  };
  const save = () => {
    onEdit(edits[what]());
    onClose();
  };
  const required = what === 'amount' || what === 'spentOn' || what === 'merchant';
  const known = { amount: sum, spentOn: day, merchant: text.trim() }[what as 'amount'];
  const label = titles[what];
  return (
    <Sheet
      open
      title={label}
      onClose={onClose}
      closeLabel={t.act.close}
      foot={
        <Button
          grow
          label={unsure ? t.capture.looksRight : t.act.save}
          icon="check"
          disabled={required && !known}
          onPress={save}
        />
      }
    >
      {picture}
      {what === 'spentOn' ? (
        <DateField
          autoFocus
          label={label}
          day={day}
          onChange={setDay}
          today={today()}
          last={today()}
          words={dateWords}
        />
      ) : what === 'amount' || what === 'vat' ? (
        <View style={{ gap: 14 }}>
          <AmountField
            autoFocus
            label={label}
            amount={sum}
            onChange={setSum}
            currency={unit}
            invalid={t.field.notAnAmount}
          />
          {what === 'amount' ? (
            <SelectField
              label={t.field.currency}
              value={unit}
              options={
                currencies.length
                  ? currencies.map(({ code, name }) => ({
                      value: code as string,
                      label: code,
                      note: t.pick(name),
                    }))
                  : // Without a network the list may not be there. What is chosen is.
                    [{ value: unit, label: unit }]
              }
              onChange={setUnit}
              placeholder={t.field.chooseOne}
              words={selectWords}
            />
          ) : null}
        </View>
      ) : (
        <Field
          autoFocus
          label={label}
          value={text}
          onChangeText={setText}
          onSubmitEditing={() => (required && !known ? undefined : save())}
          print={what !== 'merchant'}
          maxLength={{ merchant: 120, trn: 20, number: 60 }[what]}
          {...(what === 'trn' ? { inputMode: 'numeric' as const } : null)}
          autoCapitalize="none"
          returnKeyType="done"
        />
      )}
    </Sheet>
  );
}

/** One tap chooses and closes. */
function Categories({ fields, picture, onEdit, onClose }: Props) {
  const { categories } = useReference();
  return (
    <Sheet open title={titles.category} onClose={onClose} closeLabel={t.act.close}>
      {picture}
      <View style={{ marginHorizontal: -20 }}>
        <Rows>
          {categories.map((category) => (
            <Row
              key={category.id}
              title={t.pick(category.name)}
              leading={<CategoryIcon category={category.icon} size={36} />}
              selected={category.id === fields.categoryId}
              trailing={category.id === fields.categoryId ? <Icon name="check" /> : null}
              onPress={() => {
                onEdit({ categoryId: category.id });
                onClose();
              }}
            />
          ))}
        </Rows>
      </View>
    </Sheet>
  );
}

function PaidWith({ fields, cards, onEdit, onClose }: Props) {
  const card = cards[0]?.card;
  const ways = [
    { value: 'own_money' as const, label: t.paidWith.own_money, icon: 'wallet' as const },
    {
      value: 'company_card' as const,
      label: card ? t.companyCard(card.last4) : t.paidWith.company_card,
      icon: 'card' as const,
    },
  ];
  return (
    <Sheet open title={titles.paidWith} onClose={onClose} closeLabel={t.act.close}>
      <View style={{ marginHorizontal: -20 }}>
        <Rows>
          {ways.map(({ value, label, icon }) => (
            <Row
              key={value}
              title={label}
              leading={<Icon name={icon} />}
              selected={value === fields.paidWith}
              trailing={value === fields.paidWith ? <Icon name="check" /> : null}
              onPress={() => {
                onEdit(
                  value === 'company_card'
                    ? { paidWith: value, paidInCash: false }
                    : { paidWith: value },
                );
                if (value === 'company_card') onClose();
              }}
            />
          ))}
        </Rows>
      </View>
      {fields.paidWith === 'own_money' ? (
        <Toggle
          label={t.capture.inCash}
          value={fields.paidInCash}
          onChange={(paidInCash) => onEdit({ paidInCash })}
        />
      ) : null}
    </Sheet>
  );
}

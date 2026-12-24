import { type ReactNode, useState } from 'react';
import { Pressable, View } from 'react-native';

import { useReference } from '@/api/reference';
import { useMe } from '@/api/session';
import type { ExpenseCheck, Finding as FindingOf, Reading } from '@/api/types';
import { useGet } from '@/api/useApi';
import {
  Button,
  Field,
  Finding,
  Icon,
  Marker,
  Money,
  Perforation,
  Strip,
  StripLine,
  Txt,
  useScreen,
} from '@/design';
import { go } from '@/frame/paths';
import { t } from '@/i18n/texts';
import { type Edits, type Fields, missingOf, type ReadField } from '@/outbox/capture';

import { type Editable, EditSheet } from './EditSheet';
import { lastPurposes } from './purposes';
import { ShopName } from './ShopName';

const weight = { stop: 0, warn: 1, inform: 2 };

type Props = {
  fields: Fields;
  /** The single lines of the receipt; they are folded away. */
  items?: Reading['lines'];
  unsure: ReadonlySet<ReadField>;
  /** Without it the strip can only be read. */
  onEdit?: ((more: Edits) => void) | undefined;
  check: Pick<ExpenseCheck, 'amountAed' | 'rateMicro' | 'rateDay' | 'findings' | 'vat'> | null;
  /** Why this category stands there, while the person has not chosen one. */
  why?: string | undefined;
  /** The line "Claim". */
  claim: ReactNode;
  /** The picture for the small sheet in which one line is changed. */
  picture?: ReactNode;
  /** What a finding offers beside the field for the reason. */
  actionOf?: (finding: FindingOf) => { label: string; onPress: () => void } | undefined;
  printing?: boolean;
  /** Not read yet: what is empty may stay empty for now. */
  later?: boolean;
  /** At the very end: who read it. */
  foot?: ReactNode;
  /** Before everything, for example what went wrong. */
  head?: ReactNode;
};

/**
 * One expense as a strip: what the shop printed, below the perforation what we add to it, and what the rules say. Each line can be pressed and
 * opens a small sheet with this one field; what is not certain has the marker.
 */
export function ExpenseStrip({
  fields,
  items = [],
  unsure,
  onEdit,
  check,
  why,
  claim,
  picture,
  actionOf,
  printing = false,
  later = false,
  foot,
  head,
}: Props) {
  const me = useMe();
  const { wide } = useScreen();
  const { category } = useReference();
  const cards = useGet('/cards', {}).data?.items ?? [];
  const mine = cards.filter(({ card }) => card.holder.id === me.person.id);
  const [open, setOpen] = useState<Editable | null>(null);
  const [unfolded, setUnfolded] = useState(false);
  const its = category(fields.categoryId);
  const { invoice, amount } = fields;
  const missing = onEdit && !later ? missingOf(fields) : [];
  const nothing = later ? t.field.optional : t.capture.noVat;
  const bleed = wide ? 24 : 16;
  const last4 = mine[0]?.card.last4;

  const line = (what: Editable, field?: ReadField) => ({
    ...(field && (unsure.has(field) || missing.includes(field))
      ? { unsure: t.field.unsure }
      : null),
    ...(onEdit ? { onPress: () => setOpen(what), hint: t.act.change(t.capture.title) } : null),
  });
  /** Grey while it may stay empty, under the marker when the person has to fill it in. */
  const empty = later ? { missing: nothing } : { value: t.field.notFound };
  const foreign = check && amount && amount.currency !== 'AED';

  const lines: ReactNode[] = [
    head,
    <Shop
      key="shop"
      fields={fields}
      unsure={unsure.has('merchant') || missing.includes('merchant')}
      later={later}
      onPress={onEdit ? () => setOpen('merchant') : undefined}
    />,
    invoice.trn || onEdit ? (
      <StripLine
        key="trn"
        label={t.capture.trn}
        {...(invoice.trn ? { value: invoice.trn } : null)}
        missing={nothing}
        print={invoice.trn !== ''}
        {...line('trn', 'trn')}
      />
    ) : null,
    <StripLine
      key="date"
      label={t.capture.date}
      {...(fields.spentOn ? { value: t.day(fields.spentOn) } : empty)}
      {...line('spentOn', 'spentOn')}
    />,
    <StripLine
      key="total"
      label={t.capture.total}
      strong
      {...(amount ? { amount: amount.amount, currency: amount.currency } : empty)}
      {...(foreign
        ? {
            note: `${t.money(check.amountAed)}. ${t.capture.rate(amount, check.rateMicro, check.rateDay)}`,
          }
        : null)}
      {...line('amount', 'amount')}
    />,
    <StripLine
      key="vat"
      label={invoice.vat ? `${t.capture.vat}, ${t.capture.vatIncluded}` : t.capture.vat}
      {...(invoice.vat
        ? { amount: invoice.vat.amount, currency: invoice.vat.currency }
        : { missing: nothing })}
      {...line('vat', 'vat')}
    />,
    <StripLine
      key="paid"
      label={t.capture.paidWith}
      value={
        fields.paidWith === 'company_card'
          ? last4
            ? t.companyCard(last4)
            : t.paidWith.company_card
          : fields.paidInCash
            ? t.capture.inCash
            : t.paidWith.own_money
      }
      {...line('paidWith')}
    />,
    invoice.number || onEdit ? (
      <StripLine
        key="number"
        label={t.capture.invoiceNumber}
        {...(invoice.number ? { value: invoice.number } : null)}
        missing={nothing}
        print={invoice.number !== ''}
        {...line('number', 'number')}
      />
    ) : null,
    items.length > 0 ? (
      <Items
        key="items"
        items={items}
        open={unfolded}
        onPress={() => setUnfolded((before) => !before)}
      />
    ) : null,
    <Perforation key="tear" bleed={bleed} />,
    <StripLine
      key="category"
      label={t.capture.category}
      value={its ? t.pick(its.name) : t.capture.noCategory}
      {...(why && its ? { note: why } : null)}
      {...line('category')}
      {...(!its && onEdit && !later ? { unsure: t.field.unsure } : null)}
    />,
    claim,
    <Ours
      key="ours"
      fields={fields}
      unit={its?.unit ?? 'none'}
      guests={its?.code === 'client_meal'}
      onEdit={onEdit}
    />,
    check ? (
      <Rules
        key="rules"
        findings={check.findings}
        about={{ category: its, merchant: fields.merchant }}
        justification={fields.justification}
        onEdit={onEdit}
        actionOf={actionOf}
      />
    ) : null,
    check ? (
      <Txt key="vat-says" variant="small" tone="muted" style={{ paddingTop: 10 }}>
        {t.vatOf(check.vat, its)}
      </Txt>
    ) : null,
    foot,
  ];

  return (
    <>
      <Strip printing={printing}>{lines}</Strip>
      {onEdit ? (
        <EditSheet
          what={open}
          fields={fields}
          unsure={open !== null && open !== 'category' && open !== 'paidWith' && unsure.has(open)}
          picture={picture}
          cards={mine}
          onEdit={onEdit}
          onClose={() => setOpen(null)}
        />
      ) : null}
    </>
  );
}

function Shop({
  fields,
  unsure,
  later,
  onPress,
}: {
  fields: Fields;
  unsure: boolean;
  later: boolean;
  onPress?: (() => void) | undefined;
}) {
  const text = (
    <ShopName
      name={fields.merchant || (later ? t.capture.shop : t.expenses.noShop)}
      unsure={unsure}
      faint={later && !fields.merchant}
    />
  );
  const shown = unsure ? (
    <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
      <Marker>
        {text}
        <Icon name="eye" size={18} tone="on-marker" label={t.field.unsure} />
      </Marker>
    </View>
  ) : (
    text
  );
  if (!onPress) return <View style={{ alignItems: 'center', paddingBottom: 6 }}>{shown}</View>;
  return (
    <Pressable
      role="button"
      accessibilityHint={t.act.change(t.capture.shop)}
      onPress={onPress}
      className="web:hover:bg-sunken active:bg-sunken"
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 44,
        marginHorizontal: -8,
      }}
    >
      {shown}
    </Pressable>
  );
}

function Items({
  items,
  open,
  onPress,
}: {
  items: Reading['lines'];
  open: boolean;
  onPress: () => void;
}) {
  return (
    <View>
      <Pressable
        role="button"
        aria-expanded={open}
        onPress={onPress}
        className="web:hover:bg-sunken active:bg-sunken"
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          minHeight: 36,
          marginHorizontal: -8,
          paddingHorizontal: 8,
        }}
      >
        <Txt>{t.capture.items(items.length)}</Txt>
        <Icon name={open ? 'up' : 'down'} size={16} tone="muted" />
      </Pressable>
      {open
        ? items.map(({ text, quantity, total }, at) => (
            <View
              key={at}
              accessible
              style={{ flexDirection: 'row', gap: 10, alignItems: 'baseline', paddingVertical: 2 }}
            >
              <Txt variant="small" tone="muted" style={{ flex: 1 }}>
                {quantity && quantity > 1 ? `${quantity} × ${t.safe(text)}` : text}
              </Txt>
              {total ? (
                <Money
                  amount={total.amount}
                  currency={total.currency}
                  bare
                  variant="print-small"
                  tone="muted"
                />
              ) : null}
            </View>
          ))
        : null}
    </View>
  );
}

/** What no receipt can say: what it was for, and for some categories who or how many. */
function Ours({
  fields,
  unit,
  guests,
  onEdit,
}: {
  fields: Fields;
  unit: 'none' | 'person' | 'night';
  guests: boolean;
  onEdit?: ((more: Edits) => void) | undefined;
}) {
  const [last] = useState(lastPurposes);
  const [typed, setTyped] = useState<string | null>(null);
  if (!onEdit)
    return (
      <View style={{ gap: 6, paddingTop: 6 }}>
        {[
          { label: t.capture.purpose, text: fields.purpose },
          {
            label: unit === 'night' ? t.capture.nights : t.capture.people,
            text: unit === 'none' ? '' : t.number(fields.units),
          },
          { label: t.capture.attendees, text: guests ? fields.attendees : '' },
          { label: t.capture.sayWhy, text: fields.justification },
        ]
          .filter(({ text }) => text)
          .map(({ label, text }) => (
            <View key={label} accessible>
              <Txt variant="small" tone="muted">
                {label}
              </Txt>
              <Txt>{text}</Txt>
            </View>
          ))}
      </View>
    );
  const others = last.filter((one) => one !== fields.purpose);
  return (
    <View style={{ gap: 12, paddingTop: 10 }}>
      {unit === 'none' ? null : (
        <Field
          label={unit === 'night' ? t.capture.nights : t.capture.people}
          value={typed ?? String(fields.units)}
          onChangeText={(value) => {
            const digits = value.replace(/\D/g, '').slice(0, 3);
            setTyped(digits);
            const units = Number(digits);
            if (units >= 1 && units <= 500) onEdit({ units });
          }}
          onBlur={() => setTyped(null)}
          inputMode="numeric"
          print
        />
      )}
      {guests ? (
        <Field
          label={t.capture.attendees}
          hint={t.capture.attendeesHint}
          value={fields.attendees}
          onChangeText={(attendees) => onEdit({ attendees })}
          maxLength={300}
        />
      ) : null}
      <Field
        label={t.capture.purpose}
        value={fields.purpose}
        onChangeText={(purpose) => onEdit({ purpose })}
        maxLength={300}
      />
      {others.length > 0 && !fields.purpose ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {others.map((one) => (
            <Button
              key={one}
              size="small"
              kind="quiet"
              label={one}
              onPress={() => onEdit({ purpose: one })}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** Stops first. The first warning has the field for the reason inside: one sentence counts for all of them. */
function Rules({
  findings,
  about,
  justification,
  onEdit,
  actionOf,
}: {
  findings: FindingOf[];
  about: Parameters<typeof t.finding>[1];
  justification: string;
  onEdit?: ((more: Edits) => void) | undefined;
  actionOf?: Props['actionOf'];
}) {
  if (findings.length === 0) return null;
  const sorted = [...findings].sort((a, b) => weight[a.severity] - weight[b.severity]);
  const asks = sorted.find((finding) => finding.severity === 'warn');
  return (
    <View style={{ gap: 8, paddingTop: 14 }} aria-live="polite">
      {sorted.map((finding) => {
        const action = actionOf?.(finding) ?? firstOne(finding);
        return (
          <Finding
            key={finding.code}
            severity={finding.severity}
            {...t.finding(finding, about)}
            {...(action ? { action } : null)}
            {...(!onEdit && finding === asks && justification
              ? { answer: t.quote(justification) }
              : null)}
          >
            {onEdit && finding === asks ? (
              <Field
                label={t.capture.sayWhy}
                value={justification}
                onChangeText={(text) => onEdit({ justification: text })}
                maxLength={500}
              />
            ) : null}
          </Finding>
        );
      })}
    </View>
  );
}

/** The same receipt again: the other one is only a press away. */
function firstOne(finding: FindingOf): { label: string; onPress: () => void } | undefined {
  const other = finding.details.other?.expenseId;
  const label = t.findingButton(finding);
  if (finding.code !== 'duplicate_receipt' || !other || !label) return undefined;
  return { label, onPress: () => go(`/expenses/${other}`) };
}

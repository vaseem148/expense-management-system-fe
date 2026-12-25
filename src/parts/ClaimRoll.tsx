import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { useReference } from '@/api/reference';
import type { Claim, Expense, Finding, LocalText } from '@/api/types';
import {
  CategoryIcon,
  Icon,
  Marker,
  Money,
  Perforation,
  Strip,
  StripLine,
  TearOff,
  Txt,
  useScreen,
} from '@/design';
import { t } from '@/i18n/texts';

import { ReceiptPicture } from './ReceiptPicture';

const loud = (finding: Finding) => finding.severity !== 'inform';

/**
 * All receipts of a claim as one long strip. Each piece opens in place and shows what was read and typed; at its foot stands who
 * gets how much. `open` is the piece that is open.
 */
export function ClaimRoll({
  claim,
  open,
  onOpen,
  onPicture,
  picture = true,
  owner,
  keptBack = 0,
  below,
}: {
  claim: Claim;
  open: string | null;
  onOpen: (expenseId: string | null) => void;
  /** Shows the picture large. */
  onPicture: (expenseId: string) => void;
  /** Off where the picture stands beside the claim already. */
  picture?: boolean;
  /** Named in the sentences when somebody else reads them. */
  owner?: LocalText;
  /** What the owner still owes for private spending; this much less is paid out. */
  keptBack?: number;
  /** More about an open piece, for example its buttons. */
  below?: (expense: Expense) => ReactNode;
}) {
  const { wide } = useScreen();
  const inset = wide ? 24 : 16;
  const byCard = claim.total.amount - claim.payable.amount;
  // In the hands of its owner it still hangs in the machine; sending it in tears it off.
  const hangs = claim.state === 'draft' || claim.state === 'changes_requested';
  return (
    <TearOff hangs={hangs}>
      <Strip edge={hangs ? 'straight' : 'torn'}>
        <View role="list">
          {claim.expenses.map((expense, at) => (
            <View role="listitem" key={expense.id}>
              {at > 0 ? <Perforation bleed={inset} /> : null}
              <Piece
                expense={expense}
                open={open === expense.id}
                onPress={() => onOpen(open === expense.id ? null : expense.id)}
                onPicture={() => onPicture(expense.id)}
                picture={picture}
                owner={owner}
                below={below}
              />
            </View>
          ))}
        </View>
        <Perforation bleed={inset} />
        <StripLine label={t.claim.toPayBack} amount={claim.payable.amount} />
        {byCard > 0 ? <StripLine label={t.claim.byCard} amount={byCard} /> : null}
        {keptBack > 0 ? <StripLine label={t.claim.keptBack} amount={-keptBack} /> : null}
        <StripLine strong label={t.claim.total} amount={claim.total.amount} />
      </Strip>
    </TearOff>
  );
}

function Piece({
  expense,
  open,
  onPress,
  onPicture,
  picture,
  owner,
  below,
}: {
  expense: Expense;
  open: boolean;
  onPress: () => void;
  onPicture: () => void;
  picture: boolean;
  owner?: LocalText | undefined;
  below?: ((expense: Expense) => ReactNode) | undefined;
}) {
  const { category } = useReference();
  const { wide } = useScreen();
  const its = category(expense.categoryId);
  const foreign = expense.amount.currency !== 'AED';
  const findings = expense.findings.filter(loud);
  const about = { category: its, merchant: expense.merchant, ...(owner ? { owner } : null) };
  return (
    <View style={{ gap: 8 }}>
      <Pressable
        role="button"
        aria-expanded={open}
        onPress={onPress}
        className="web:hover:bg-sunken active:bg-sunken"
        style={{ marginHorizontal: -8, paddingHorizontal: 8, paddingVertical: 4, gap: 8 }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <CategoryIcon category={its?.icon ?? null} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Txt variant="strong" lines={2}>
              {expense.merchant || t.expenses.noShop}
            </Txt>
            <Txt variant="small" tone="muted" lines={2}>
              {[
                t.day(expense.spentOn),
                its ? t.pick(its.name) : t.capture.noCategory,
                ...(expense.paidWith === 'company_card' ? [t.paidWith.company_card] : []),
              ].join(' · ')}
            </Txt>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Money amount={expense.amountAed.amount} bare />
            {foreign ? (
              <Money
                amount={expense.amount.amount}
                currency={expense.amount.currency}
                variant="print-small"
                tone="muted"
              />
            ) : null}
          </View>
          <Icon name={open ? 'up' : 'down'} size={18} tone="muted" />
        </View>
        {findings.length > 0 && !open ? (
          <Marker>
            <Icon name="flag" size={14} tone="on-marker" />
            <Txt variant="small" tone="on-marker" style={{ flexShrink: 1 }}>
              {t.finding(findings[0]!, about).title}
            </Txt>
          </Marker>
        ) : null}
      </Pressable>
      {open ? (
        <View
          style={
            picture ? { flexDirection: 'row', gap: wide ? 20 : 14, alignItems: 'flex-start' } : null
          }
        >
          {picture ? (
            <ReceiptPicture
              receiptId={expense.receiptId}
              shop={expense.merchant}
              width={wide ? 150 : 104}
              height={wide ? 210 : 150}
              onPress={onPicture}
            />
          ) : null}
          <View style={{ flex: 1, minWidth: 0 }}>
            <Lines expense={expense} />
            <Txt variant="small" tone="muted" style={{ paddingTop: 6 }}>
              {t.vatOf(expense.vat, its)}
            </Txt>
          </View>
        </View>
      ) : null}
      {open && below ? below(expense) : null}
    </View>
  );
}

/** What was read or typed, and only what is there. */
function Lines({ expense }: { expense: Expense }) {
  const { category } = useReference();
  const its = category(expense.categoryId);
  const { invoice } = expense;
  const units =
    its?.unit === 'night'
      ? t.count.nights(expense.units)
      : its?.unit === 'person'
        ? t.count.people(expense.units)
        : null;
  const said = [
    { label: t.capture.purpose, text: expense.purpose },
    { label: t.capture.attendees, text: [units, expense.attendees].filter(Boolean).join(', ') },
  ].filter((one) => one.text);
  return (
    <View style={{ gap: 2 }}>
      {said.map(({ label, text }) => (
        <View key={label} accessible style={{ paddingBottom: 4 }}>
          <Txt variant="small" tone="muted">
            {label}
          </Txt>
          <Txt>{text}</Txt>
        </View>
      ))}
      <StripLine label={t.capture.paidWith} value={t.paidWith[expense.paidWith]} />
      {invoice.vat ? (
        <StripLine
          label={t.capture.vat}
          amount={invoice.vat.amount}
          currency={invoice.vat.currency}
        />
      ) : null}
      {invoice.trn ? <StripLine label={t.capture.trn} value={invoice.trn} print /> : null}
      {invoice.number ? (
        <StripLine label={t.capture.invoiceNumber} value={invoice.number} print />
      ) : null}
    </View>
  );
}

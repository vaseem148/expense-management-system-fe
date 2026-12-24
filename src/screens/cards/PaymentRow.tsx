import type { ReactNode } from 'react';
import { View } from 'react-native';

import { CardFace, Money, Row, Txt, useScreen } from '@/design';

import type { Transaction } from './useCards';
import { billedOf, noteOf } from './words';

/** One card payment in a list, as the bank writes it. */
export function PaymentRow({
  payment,
  everybody,
  onPress,
  trailing,
  children,
}: {
  payment: Transaction;
  everybody: boolean;
  onPress?: () => void;
  trailing?: ReactNode;
  children?: ReactNode;
}) {
  const { wide } = useScreen();
  const billed = billedOf(payment);
  return (
    <Row
      title={payment.merchant}
      subtitle={noteOf(payment, everybody)}
      {...(wide || everybody
        ? { leading: <CardFace small last4={payment.card.last4} name="" /> }
        : null)}
      trailing={
        <>
          <Money amount={payment.amount.amount} currency={payment.amount.currency} />
          {trailing}
        </>
      }
      {...(onPress ? { onPress } : null)}
    >
      {billed ? (
        <View style={{ alignItems: 'flex-end' }}>
          <Txt variant="small" tone="muted">
            {billed}
          </Txt>
        </View>
      ) : null}
      {children}
    </Row>
  );
}

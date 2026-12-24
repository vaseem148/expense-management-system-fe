import { useState } from 'react';

import { Badge, Empty, Rows, Strip, Txt } from '@/design';
import { t } from '@/i18n/texts';
import { Pager } from '@/parts/Pager';
import { Waiting } from '@/parts/Waiting';

import { PaymentRow } from './PaymentRow';
import { type Filter, settledAtOnce, useSettled } from './useCards';

/** Payments that have their receipt. A row opens the pair, where it can be taken apart. */
export function Matched({
  everybody,
  filter,
  onOpen,
}: {
  everybody: boolean;
  filter: Filter;
  onOpen: (id: string) => void;
}) {
  const [page, setPage] = useState(1);
  const list = useSettled(everybody, filter, page);
  if (!list.data) return <Waiting query={list} />;
  const { items, total } = list.data;
  if (!items.length) return <Empty icon="pin" title={t.cards.noneMatched} />;
  const byThemselves = items.filter((one) => one.match?.how === 'by_itself').length;
  return (
    <>
      {/* Only when all of them are here: a count of one page would be wrong. */}
      {everybody && total === items.length && byThemselves ? (
        <Strip>
          <Txt variant="strong">{t.cards.foundThemselves(byThemselves)}</Txt>
        </Strip>
      ) : null}
      <Strip padded={false}>
        <Rows>
          {items.map((payment) => (
            <PaymentRow
              key={payment.id}
              payment={payment}
              everybody={everybody}
              onPress={() => onOpen(payment.id)}
              trailing={
                <Badge
                  tone="ok"
                  icon="pin"
                  label={payment.match?.how === 'by_itself' ? t.cards.byItself : t.cards.byPerson}
                />
              }
            />
          ))}
        </Rows>
      </Strip>
      <Pager page={page} limit={settledAtOnce} total={total} onPage={setPage} />
    </>
  );
}

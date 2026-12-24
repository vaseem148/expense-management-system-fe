import { View } from 'react-native';

import { useConnection } from '@/api/connection';
import type { Home, Role } from '@/api/types';
import { useGet } from '@/api/useApi';
import { Icon, Money, Row, Rows, Section, Strip, Tile, Txt } from '@/design';
import { link } from '@/frame/paths';
import { t } from '@/i18n/texts';
import { useOutbox } from '@/outbox/outbox';

import { type Need, needsOf } from './needs';

/** Everything that waits for this person, one line for each kind. Each opens where it is dealt with. */
export function NeedsYou({ home, role }: { home: Home; role: Role }) {
  const needs = needsOf(home, role);
  const online = useConnection((now) => now.online);
  // Receipts that nobody but this device knows yet.
  const here = useOutbox((outbox) => outbox.items.filter((one) => one.wish === 'save').length);
  return (
    <Section title={t.home.needsYou}>
      {needs.length || here ? (
        <Strip padded={false}>
          <Rows>
            {here ? (
              <Row
                title={t.count.receipts(here)}
                subtitle={online ? t.expenses.waiting : t.expenses.waitingNetwork}
                leading={<Tile icon="upload" />}
                {...link('/expenses')}
              />
            ) : null}
            {needs.map((need) =>
              need.key === 'sentBack' ? (
                <SentBack key={need.key} need={need} />
              ) : (
                <NeedRow
                  key={need.key}
                  need={need}
                  {...(need.key === 'approvals' ? { subtitle: aboutInbox(home) } : null)}
                />
              ),
            )}
          </Rows>
        </Strip>
      ) : (
        <Strip>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Icon name="check" tone="ok" />
            <Txt variant="strong" style={{ flex: 1 }}>
              {t.home.nothing}
            </Txt>
          </View>
        </Strip>
      )}
    </Section>
  );
}

/** "3 claims are clean · The oldest since Monday, 10:40" */
const aboutInbox = ({ approvals }: Home): string =>
  [
    approvals?.clean.count ? t.approvals.clean(approvals.clean.count) : '',
    approvals?.oldest ? t.home.oldest(approvals.oldest) : '',
  ]
    .filter(Boolean)
    .join(' · ');

function NeedRow({
  need,
  path = need.path,
  subtitle = '',
  question = '',
}: {
  need: Need;
  path?: string;
  subtitle?: string;
  question?: string;
}) {
  const { key, icon, tally } = need;
  return (
    <Row
      title={t.home[key](tally.count)}
      {...(subtitle ? { subtitle } : null)}
      leading={<Tile icon={icon} marker={key === 'sentBack'} />}
      trailing={<Money amount={tally.total.amount} bare />}
      {...link(path)}
    >
      {question ? (
        <View
          className="bg-marker"
          style={{ alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4 }}
        >
          <Txt variant="small" tone="on-marker" lines={3}>
            {question}
          </Txt>
        </View>
      ) : null}
    </Row>
  );
}

/** A claim that came back is worth a second look at the server: its question stands here, and one tap leads to the answer. */
function SentBack({ need }: { need: Need }) {
  const claims = useGet('/claims', {
    query: { state: 'changes_requested', scope: 'mine', limit: 1 },
  });
  const back = claims.data?.items.find((claim) => claim.state === 'changes_requested');
  const claim = useGet('/claims/{id}', { path: { id: back?.id ?? '' } }, { when: Boolean(back) });
  const asked = claim.data?.history.findLast((entry) => entry.kind === 'changes_requested');
  return (
    <NeedRow
      need={need}
      {...(back
        ? {
            subtitle: back.title,
            ...(need.tally.count === 1 ? { path: `/claims/${back.id}` } : null),
          }
        : null)}
      {...(asked?.by && asked.text ? { question: t.home.asks(asked.by.name, asked.text) } : null)}
    />
  );
}

import { useQueryClient } from '@tanstack/react-query';
import { Slot } from 'expo-router';
import { useEffect } from 'react';
import { ScrollView, View } from 'react-native';

import { readAgain } from '@/api/useApi';
import { Key, NoticeBar, Page, Txt, useScreen, useToast } from '@/design';
import { listen, sendDecisions, useDecisions } from '@/desk/decisions';
import { firstOf, step } from '@/desk/inbox';
import { onLeaving } from '@/device/leaving';
import { useKeys } from '@/frame/keys';
import { Pages } from '@/frame/Pages';
import { go, usePath } from '@/frame/paths';
import { t } from '@/i18n/texts';

import { InboxList } from './InboxList';
import { useInbox } from './useInbox';

/** Stands around the list and the claims: whatever was decided goes out at the latest when a person leaves these pages. */
export function ApprovalsLayout() {
  const { wide } = useScreen();
  const queries = useQueryClient();
  const toast = useToast();
  useEffect(
    () => listen({ tell: (text) => toast({ text }), answered: () => void readAgain(queries) }),
    [queries, toast],
  );
  useEffect(() => onLeaving(() => void sendDecisions()), []);
  useEffect(() => () => void sendDecisions(), []);
  return wide ? <Beside /> : <Pages />;
}

/** Decisions that nobody answered. They are not lost: the same key goes out again. */
export function StuckNotice() {
  const stuck = useDecisions((all) => all.stuck);
  if (!stuck) return null;
  return (
    <NoticeBar
      kind="marker"
      icon="no-network"
      text={t.problem({ code: 'no_answer' })}
      action={{ label: t.act.tryAgain, onPress: () => void sendDecisions() }}
    />
  );
}

/** Wide screens: the list stays, the claim beside it changes. */
function Beside() {
  const { fullRail } = useScreen();
  const inbox = useInbox();
  const path = usePath();
  const chosen = path.split('/')[2] ?? firstOf(inbox);
  const move = (by: 1 | -1) => {
    const next = step(inbox.order, chosen, by);
    if (next && next !== chosen) go(`/approvals/${next}`, 'replace');
  };
  useKeys({ j: () => move(1), k: () => move(-1) });
  const nothing = inbox.ready && inbox.claims.length === 0 && path === '/approvals';
  return (
    <Page
      head={{
        title: t.approvals.title,
        ...(inbox.claims.length ? { subtitle: t.approvals.line(inbox.all, inbox.total) } : null),
      }}
      notice={<StuckNotice />}
      width={1440}
      scroll={nothing}
    >
      {nothing ? (
        <InboxList inbox={inbox} chosen={null} />
      ) : (
        <View style={{ flex: 1, minHeight: 0, flexDirection: 'row', gap: 24, marginBottom: -40 }}>
          <View style={{ width: fullRail ? 372 : 312 }}>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
              <InboxList inbox={inbox} chosen={chosen} />
            </ScrollView>
            <Shortcuts />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Slot />
          </View>
        </View>
      )}
    </Page>
  );
}

function Shortcuts() {
  const keys = [
    ['J', t.keys.next],
    ['K', t.keys.previous],
    ['A', t.keys.approve],
    ['C', t.keys.ask],
    ['R', t.keys.reject],
    [t.keys.space, t.keys.enlarge],
  ] as const;
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        columnGap: 14,
        rowGap: 6,
        paddingTop: 10,
        paddingBottom: 16,
      }}
    >
      {keys.map(([key, does]) => (
        <View key={key} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Key label={key} />
          <Txt variant="tiny" tone="muted">
            {does}
          </Txt>
        </View>
      ))}
    </View>
  );
}

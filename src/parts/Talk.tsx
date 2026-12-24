import { useState } from 'react';
import { View } from 'react-native';

import type { Claim, HistoryEntry, LocalText } from '@/api/types';
import { useSend } from '@/api/useApi';
import { Button, type Event, Field, History, type IconName } from '@/design';
import { t } from '@/i18n/texts';

const signs: Record<HistoryEntry['kind'], { icon: IconName; tone?: 'ok' | 'bad' }> = {
  created: { icon: 'plus' },
  submitted: { icon: 'send' },
  withdrawn: { icon: 'undo' },
  manager_approved: { icon: 'approve', tone: 'ok' },
  finance_approved: { icon: 'approve', tone: 'ok' },
  changes_requested: { icon: 'reply' },
  rejected: { icon: 'close', tone: 'bad' },
  commented: { icon: 'message' },
  in_payment: { icon: 'payment' },
  payment_cancelled: { icon: 'undo' },
  paid: { icon: 'check', tone: 'ok' },
  closed: { icon: 'check', tone: 'ok' },
};

/**
 * What people have written and what has happened to a claim, newest first, with the field to write. `to` is the person who will read it.
 * What was typed stays until the server has it.
 */
export function Talk({
  claim,
  me,
  to,
  canWrite = true,
}: {
  claim: Claim;
  me: string;
  to: LocalText | null;
  canWrite?: boolean;
}) {
  const [text, setText] = useState('');
  const comment = useSend('post', '/claims/{id}/comments');
  const send = async () => {
    const words = text.trim();
    if (!words) return;
    if (await comment.send({ path: { id: claim.id }, body: { text: words } }))
      setText((now) => (now.trim() === words ? '' : now));
  };
  const events = [...claim.history].reverse().map((entry): Event => ({
    id: entry.id,
    ...signs[entry.kind],
    text: t.happened(entry, me),
    time: t.when(entry.at),
    ...(entry.text ? { quote: entry.text } : null),
  }));
  return (
    <View style={{ gap: 20 }}>
      {canWrite ? (
        <View style={{ gap: 10 }}>
          <Field
            label={t.claim.writeTo(to)}
            value={text}
            onChangeText={(value) => {
              setText(value);
              if (comment.problem) comment.clear();
            }}
            rows={2}
            maxLength={1000}
            error={comment.problem ? t.problem(comment.problem) : null}
          />
          <View style={{ alignItems: 'flex-end' }}>
            <Button
              label={t.act.send}
              kind="quiet"
              size="small"
              icon="send"
              busy={comment.busy}
              disabled={!text.trim()}
              onPress={() => void send()}
            />
          </View>
        </View>
      ) : null}
      <History events={events} label={t.claim.talk} />
    </View>
  );
}

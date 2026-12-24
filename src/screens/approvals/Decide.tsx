import { useState } from 'react';
import { View } from 'react-native';

import { useConnection } from '@/api/connection';
import type { Claim } from '@/api/types';
import { ActionBar, Button, Field, IconButton, Row, Sheet, Txt, useScreen } from '@/design';
import { useKeys } from '@/frame/keys';
import { t } from '@/i18n/texts';

type Action = 'approve' | 'request_changes' | 'reject';

/** The three decisions. The two that need a reason ask for it first. */
export function Decide({
  claim,
  onDecide,
}: {
  claim: Claim;
  onDecide: (action: Action, reason: string) => void;
}) {
  const { wide, width } = useScreen();
  const online = useConnection((now) => now.online);
  const [asking, setAsking] = useState<'request_changes' | 'reject' | 'menu' | null>(null);
  const [done, setDone] = useState(false);
  const decide = (action: Action, reason = '') => {
    if (done || !online) return;
    setDone(true);
    setAsking(null);
    onDecide(action, reason);
  };
  useKeys(
    {
      a: () => decide('approve'),
      c: () => setAsking('request_changes'),
      r: () => setAsking('reject'),
    },
    wide && online && !done,
  );
  const off = done || !online;
  return (
    <>
      <ActionBar>
        <Button
          kind="machine"
          {...(width >= 380 ? { icon: 'approve' as const } : null)}
          // On the phone the sum stands large above it already, and both buttons keep to one line.
          label={wide ? t.approval.approve(claim.total) : t.keys.approve}
          aloud={t.approval.approve(claim.total)}
          kbd="A"
          grow
          disabled={off}
          {...(online ? null : { reason: t.page.needsNetwork })}
          onPress={() => decide('approve')}
        />
        <View style={width < 360 ? { width: 116 } : null}>
          <Button
            kind="machine-quiet"
            label={t.approval.ask}
            kbd="C"
            disabled={off}
            onPress={() => setAsking('request_changes')}
          />
        </View>
        {wide ? (
          <Button
            kind="machine-quiet"
            label={t.approval.reject}
            kbd="R"
            disabled={off}
            onPress={() => setAsking('reject')}
          />
        ) : (
          <IconButton
            icon="more"
            label={t.act.menu}
            tone="on-machine"
            disabled={off}
            onPress={() => setAsking('menu')}
          />
        )}
      </ActionBar>
      <Sheet
        open={asking === 'menu'}
        title={claim.title}
        onClose={() => setAsking(null)}
        closeLabel={t.act.close}
      >
        <Row
          title={t.approval.reject}
          subtitle={t.approval.whyText(claim.owner.name)}
          onPress={() => setAsking('reject')}
        />
      </Sheet>
      <Reason
        key={asking === 'request_changes' ? 'ask' : 'ask-closed'}
        open={asking === 'request_changes'}
        title={t.approval.whatToChange(claim.owner.name)}
        ready={t.approval.readyQuestions}
        button={t.approval.sendBack}
        onClose={() => setAsking(null)}
        onSend={(reason) => decide('request_changes', reason)}
      />
      <Reason
        key={asking === 'reject' ? 'no' : 'no-closed'}
        open={asking === 'reject'}
        title={t.approval.why}
        text={t.approval.whyText(claim.owner.name)}
        button={t.approval.rejectClaim}
        danger
        onClose={() => setAsking(null)}
        onSend={(reason) => decide('reject', reason)}
      />
    </>
  );
}

function Reason({
  open,
  title,
  text,
  ready = [],
  button,
  danger = false,
  onClose,
  onSend,
}: {
  open: boolean;
  title: string;
  text?: string;
  ready?: readonly string[];
  button: string;
  danger?: boolean;
  onClose: () => void;
  onSend: (reason: string) => void;
}) {
  const [reason, setReason] = useState('');
  const [tried, setTried] = useState(false);
  const enough = reason.trim().length >= 3;
  const send = () => (enough ? onSend(reason.trim()) : setTried(true));
  return (
    <Sheet
      open={open}
      title={title}
      onClose={onClose}
      closeLabel={t.act.close}
      foot={<Button label={button} kind={danger ? 'danger' : 'primary'} grow onPress={send} />}
    >
      <View style={{ gap: 14 }}>
        {text ? <Txt tone="muted">{text}</Txt> : null}
        {ready.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {ready.map((words) => (
              <Button
                key={words}
                label={words}
                kind="quiet"
                size="small"
                onPress={() =>
                  setReason((now) =>
                    now.includes(words) ? now : [now.trim(), words].filter(Boolean).join(' '),
                  )
                }
              />
            ))}
          </View>
        ) : null}
        <Field
          label={title}
          hideLabel
          value={reason}
          onChangeText={setReason}
          rows={3}
          maxLength={500}
          autoFocus
          error={tried && !enough ? t.approval.oneSentence : null}
        />
      </View>
    </Sheet>
  );
}

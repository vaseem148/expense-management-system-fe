import { useState } from 'react';
import { View } from 'react-native';

import { useConnection } from '@/api/connection';
import type { Schema } from '@/api/types';
import { useSend } from '@/api/useApi';
import { Button, Confirm, Field, NoticeBar, Txt, useToast } from '@/design';
import { decisionOf } from '@/desk/vat';
import { t } from '@/i18n/texts';

type Decision = 'reclaim' | 'refuse' | 'none';

/** The two answers of the finance team about one line. Whoever decides against a rule or in place of one says why. */
export function DecideVat({ line }: { line: Schema<'VatLine'> }) {
  const online = useConnection((now) => now.online);
  const toast = useToast();
  const saving = useSend('put', '/expenses/{id}/vat');
  const [asking, setAsking] = useState<'reclaim' | 'refuse' | null>(null);
  const [note, setNote] = useState('');
  const [tried, setTried] = useState(false);
  const may = decisionOf(line);
  const enough = note.trim().length >= 3;

  const send = async (decision: Decision, why: string) => {
    const answer = await saving.send({
      path: { id: line.expenseId },
      body: { decision, note: why, version: line.version },
    });
    if (!answer) return;
    setAsking(null);
    setNote('');
    toast({ text: decision === 'none' ? t.page.saved : t.vat.decided });
  };

  if (line.demoShared)
    return (
      <Txt variant="small" tone="muted">
        {t.vat.shared}
      </Txt>
    );
  if (may === null) return null;
  const { decision } = line.vat;
  return (
    <View style={{ gap: 12 }}>
      {saving.problem && !asking ? (
        <NoticeBar kind="marker" text={t.problem(saving.problem)} />
      ) : null}
      {decision ? (
        <>
          <Txt>{t.vat.decidedBy(decision.by.name, decision.at)}</Txt>
          {decision.note ? <Txt tone="muted">{t.quote(decision.note)}</Txt> : null}
          <Button
            kind="quiet"
            label={t.vat.takeBack}
            busy={saving.busy}
            disabled={!online}
            onPress={() => void send('none', '')}
          />
        </>
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {(['reclaim', 'refuse'] as const).map((answer) => (
            <Button
              key={answer}
              kind="quiet"
              size="small"
              label={answer === 'reclaim' ? t.vat.can : t.vat.cannot}
              disabled={!online || saving.busy}
              onPress={() => setAsking(answer)}
            />
          ))}
        </View>
      )}
      <Confirm
        open={asking !== null}
        title={`${line.supplier}: ${asking === 'refuse' ? t.vat.cannot : t.vat.can}`}
        action={t.act.save}
        keep={t.act.cancel}
        busy={saving.busy}
        onAction={() => {
          setTried(true);
          if (asking && enough) void send(asking, note.trim());
        }}
        onClose={() => setAsking(null)}
      >
        <Field
          label={t.vat.why}
          value={note}
          onChangeText={setNote}
          rows={2}
          maxLength={300}
          error={
            saving.problem ? t.problem(saving.problem) : tried && !enough ? t.vat.oneSentence : null
          }
        />
      </Confirm>
    </View>
  );
}

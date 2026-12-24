import { useState } from 'react';
import { View } from 'react-native';

import type { Expense } from '@/api/types';
import { useSend } from '@/api/useApi';
import { Button, Field, Sheet } from '@/design';
import { t } from '@/i18n/texts';
import { OneFinding } from '@/parts/ClaimFindings';
import { updateOf } from '@/screens/expenses/update';

/** "Say why in one sentence", without leaving the claim. */
export function WhySheet({ expense, onClose }: { expense: Expense | null; onClose: () => void }) {
  return (
    <Sheet
      open={expense !== null}
      title={expense?.merchant || t.expenses.noShop}
      closeLabel={t.act.close}
      onClose={onClose}
    >
      {expense ? <Why key={expense.id} expense={expense} onDone={onClose} /> : null}
    </Sheet>
  );
}

function Why({ expense, onDone }: { expense: Expense; onDone: () => void }) {
  const [words, setWords] = useState(expense.justification);
  const save = useSend('put', '/expenses/{id}');
  const send = async () => {
    const justification = words.trim();
    if (!justification) return;
    const input = { path: { id: expense.id }, body: updateOf(expense, { justification }) };
    if (await save.send(input)) onDone();
  };
  return (
    <>
      <View style={{ gap: 8 }}>
        {expense.findings
          .filter((finding) => finding.severity === 'warn')
          .map((finding) => (
            <OneFinding key={finding.code} odd={{ expense, finding, answer: null }} />
          ))}
      </View>
      <Field
        autoFocus
        label={t.capture.sayWhy}
        value={words}
        onChangeText={(text) => {
          setWords(text);
          if (save.problem) save.clear();
        }}
        rows={2}
        maxLength={500}
        error={save.problem ? t.problem(save.problem) : null}
      />
      <Button
        label={t.act.save}
        busy={save.busy}
        disabled={!words.trim()}
        onPress={() => void send()}
      />
    </>
  );
}

import { useState } from 'react';
import { View } from 'react-native';

import type { Schema } from '@/api/types';
import { useSend } from '@/api/useApi';
import { AmountField, Button, NoticeBar, Sheet, Toggle, useToast } from '@/design';
import { t } from '@/i18n/texts';

/** Sets or changes the budget of a month, and with one switch that of the months after it. */
export function SetBudget({
  open,
  department,
  budget,
  onClose,
}: {
  open: boolean;
  department: string;
  budget: Schema<'Budget'>;
  onClose: () => void;
}) {
  const toast = useToast();
  const saving = useSend('put', '/budgets/{departmentId}/{month}');
  const [amount, setAmount] = useState<number | null>(budget.budget?.amount ?? null);
  const [andAfter, setAndAfter] = useState(false);
  const [tried, setTried] = useState(false);
  const save = async () => {
    setTried(true);
    if (!amount) return;
    const answer = await saving.send({
      path: { departmentId: department, month: budget.month },
      body: { amount: { amount, currency: 'AED' }, andAfter, version: budget.version },
    });
    if (!answer) return;
    toast({ text: t.budgets.saved });
    onClose();
  };
  return (
    <Sheet
      open={open}
      title={budget.budget ? t.budgets.change : t.budgets.set}
      onClose={onClose}
      closeLabel={t.act.close}
      foot={<Button label={t.act.save} busy={saving.busy} grow onPress={() => void save()} />}
    >
      <View style={{ gap: 20 }}>
        {saving.problem ? <NoticeBar kind="marker" text={t.problem(saving.problem)} /> : null}
        <AmountField
          label={t.budgets.amountFor(budget.month)}
          amount={amount}
          onChange={setAmount}
          currency="AED"
          invalid={t.field.notAnAmount}
          error={tried && !amount ? t.field.notAnAmount : null}
        />
        <Toggle label={t.budgets.andAfter} value={andAfter} onChange={setAndAfter} />
      </View>
    </Sheet>
  );
}

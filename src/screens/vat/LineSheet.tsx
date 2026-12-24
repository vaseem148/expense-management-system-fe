import { useState } from 'react';
import { View } from 'react-native';

import { useConnection } from '@/api/connection';
import type { Schema } from '@/api/types';
import { useGet, useSend } from '@/api/useApi';
import { Badge, Button, NoticeBar, Sheet, Strip, StripLine, Txt, useToast } from '@/design';
import { isOwnReading, proofMissing } from '@/desk/vat';
import { t } from '@/i18n/texts';
import { ReceiptPicture } from '@/parts/ReceiptPicture';
import { ReceiptViewer } from '@/parts/ReceiptViewer';

import { DecideVat } from './DecideVat';
import { looks } from './looks';

type VatLine = Schema<'VatLine'>;

/** Why the VAT of one receipt comes back or not: the sentence with its article, what is missing, and what can be done. */
export function LineSheet({
  line,
  open,
  onClose,
}: {
  line: VatLine | null;
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Sheet
      open={open && line !== null}
      title={line?.supplier ?? t.vat.title}
      onClose={onClose}
      closeLabel={t.act.close}
    >
      {line ? <Line key={line.expenseId} line={line} /> : null}
    </Sheet>
  );
}

function Line({ line }: { line: VatLine }) {
  const [large, setLarge] = useState<number | null>(null);
  const { status, reasons, onReceipt, reclaimed } = line.vat;
  const missing = proofMissing(line);
  const heading = (text: string) => (
    <Txt variant="heading" level={3}>
      {text}
    </Txt>
  );
  return (
    <View style={{ gap: 20 }}>
      <View style={{ flexDirection: 'row', gap: 16, alignItems: 'flex-start' }}>
        <ReceiptPicture
          receiptId={line.receiptId}
          shop={line.supplier}
          width={84}
          height={112}
          {...(line.receiptId ? { onPress: () => setLarge(0) } : null)}
        />
        <View style={{ flex: 1, gap: 6, alignItems: 'flex-start' }}>
          <Badge tone={looks[status].tone} icon={looks[status].icon} label={t.vatStatus[status]} />
          <Txt tone="muted">{`${t.day(line.spentOn)} · ${t.pick(line.owner.name)}`}</Txt>
          <Txt tone="muted">{t.invoiceKind[line.invoice.kind]}</Txt>
          <Txt variant="print-small">{t.vat.trn(line.invoice.trn)}</Txt>
        </View>
      </View>
      <Strip>
        <StripLine label={t.vat.table.net} amount={line.net.amount} />
        <StripLine label={t.vat.table.vat} amount={onReceipt.amount} />
        <StripLine label={t.vat.reclaimed} amount={reclaimed.amount} strong />
      </Strip>
      <View style={{ gap: 8 }}>
        {heading(t.vat.whyTitle)}
        {reasons.map((reason) => (
          <View key={reason.code} style={{ gap: 2 }}>
            <Txt>{t.vatReason(reason)}</Txt>
            {reason.article ? (
              <Txt variant="small" tone="muted">
                {[
                  t.article(reason.article),
                  ...(isOwnReading([reason]) ? [t.vat.judgement] : []),
                ].join(' · ')}
              </Txt>
            ) : null}
          </View>
        ))}
      </View>
      {missing.length && !line.demoShared ? (
        <View style={{ gap: 8 }}>
          {heading(t.vat.whatToDo)}
          <AskForInvoice line={line} />
        </View>
      ) : null}
      <DecideVat line={line} />
      <Txt variant="small" tone="muted">
        {t.vat.foot}
      </Txt>
      <ReceiptViewer
        receipts={[
          {
            key: line.expenseId,
            receiptId: line.receiptId,
            shop: line.supplier,
            note: `${t.day(line.spentOn)}, ${t.money(line.net)}`,
          },
        ]}
        at={large}
        onAt={setLarge}
        onClose={() => setLarge(null)}
      />
    </View>
  );
}

/** Writes the request into the claim, where the person reads it anyway. */
function AskForInvoice({ line }: { line: VatLine }) {
  const online = useConnection((now) => now.online);
  const toast = useToast();
  // A line of the report does not name its claim.
  const expense = useGet('/expenses/{id}', { path: { id: line.expenseId } });
  const writing = useSend('post', '/claims/{id}/comments');
  const [asked, setAsked] = useState(false);
  const claim = expense.data?.claim;
  const ask = async () => {
    if (!claim) return;
    const answer = await writing.send({
      path: { id: claim.id },
      body: { text: t.vat.askText(line.supplier) },
    });
    if (!answer) return;
    setAsked(true);
    toast({ text: t.vat.askedFor });
  };
  return (
    <View style={{ gap: 8 }}>
      {writing.problem ? <NoticeBar kind="marker" text={t.problem(writing.problem)} /> : null}
      <Button
        kind="quiet"
        icon={asked ? 'check' : 'send'}
        label={asked ? t.vat.askedFor : t.vat.askFor(line.owner.name)}
        busy={writing.busy}
        disabled={asked || !online || !claim}
        onPress={() => void ask()}
      />
    </View>
  );
}

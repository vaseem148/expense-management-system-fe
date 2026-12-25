import { type ReactNode, useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { useConnection } from '@/api/connection';
import { asProblem } from '@/api/problem';
import { useReference } from '@/api/reference';
import {
  ActionBar,
  Bone,
  Button,
  Finding,
  Hidden,
  IconButton,
  Page,
  Strip,
  StripLine,
  Txt,
  useScreen,
  useToast,
} from '@/design';
import { t } from '@/i18n/texts';
import {
  type Capture,
  type ClaimChoice,
  type Edits,
  fieldsOf,
  isBeingRead,
  isReady,
  merge,
  missingOf,
  unsureOf,
} from '@/outbox/capture';
import { keep, readOnceMore } from '@/outbox/outbox';
import { ReceiptViewer } from '@/parts/ReceiptViewer';
import { ClaimChoiceSheet, useOpenClaims } from '@/screens/claims/ClaimChoiceSheet';
import { ExpenseStrip } from '@/screens/expenses/ExpenseStrip';
import { rememberPurpose } from '@/screens/expenses/purposes';
import { useCheck } from '@/screens/expenses/useCheck';
import { useNeighbours } from '@/screens/expenses/useNeighbours';

import { LargePicture, PictureToCompare, SmallPicture } from './CapturedPicture';

/** After so long nobody should have to look at a page that is still reading. */
const slowAfter = 8_000;

/**
 * One receipt in the hands of the person: first while it is read, then as a strip that prints itself. Nothing here waits for the network: what
 * is typed lies on the device at once.
 */
export function WorkStep({
  item,
  place,
  saving,
  onEdits,
  onSave,
  onThrowAway,
  onClose,
}: {
  item: Capture;
  /** "Receipt 2 of 5" */
  place: string | null;
  saving: boolean;
  /** Tells the page what is typed by now, so that it is not lost when the person leaves. */
  onEdits: (edits: Edits) => void;
  onSave: (edits: Edits, claim: ClaimChoice, then: 'next' | 'claim') => void;
  onThrowAway: () => void;
  onClose: () => void;
}) {
  const { wide } = useScreen();
  const online = useConnection((connection) => connection.online);
  const { category } = useReference();
  const toast = useToast();
  const { claims } = useOpenClaims();
  const [edits, setEdits] = useState(item.edits);
  const [claim, setClaim] = useState(item.claim);
  const [choosing, setChoosing] = useState(false);
  const [large, setLarge] = useState(false);
  const slow = useSlow(item);
  const [wasRead] = useState(() => item.receipt?.state === 'done');

  const typed = { receipt: item.receipt, edits };
  const fields = fieldsOf(typed, category);
  const unsure = unsureOf(typed);
  const missing = missingOf(fields);
  const reading = item.receipt?.reading ?? null;
  const working = !item.refused && (!item.receipt || isBeingRead(item));
  const failed = item.receipt?.state === 'failed' || reading?.outcome === 'nothing';
  const check = useCheck(working ? null : fields, {
    id: item.expenseId,
    capturedAt: item.capturedAt,
    receiptId: item.receipt ? item.id : null,
  });
  // What is only missing can be filled in later, so it stops nothing here. The end of the strip names it.
  const incomplete = check?.findings.find((finding) => finding.code === 'incomplete');
  const findings = check?.findings.filter((finding) => finding !== incomplete) ?? [];
  const stops = findings.filter((finding) => finding.severity === 'stop').length;
  const wantsReason =
    findings.some((finding) => finding.severity === 'warn') && !fields.justification.trim();
  const toCheck = new Set([...unsure, ...missing]).size + stops + (wantsReason ? 1 : 0);
  // A shop without a name has the marker already.
  const stillOpen = t.stillOpen(
    (incomplete?.details.fields ?? []).filter((field) => field !== 'merchant'),
  );
  const shop = fields.merchant;

  function edit(more: Edits) {
    const next = merge(edits, more);
    setEdits(next);
    onEdits(next);
    void keep(item.id, next, claim);
  }
  function choose(choice: ClaimChoice) {
    setClaim(choice);
    void keep(item.id, edits, choice);
  }
  function save(then: 'next' | 'claim') {
    rememberPurpose(fields.purpose);
    onSave(edits, stops > 0 ? { kind: 'none' } : claim, then);
  }

  const newest = claims.find((one) => one.state === 'draft');
  const chosen = claim.kind === 'one' ? claim.id : claim.kind === 'newest' ? newest?.id : undefined;
  const neighbours = useNeighbours(chosen, item.expenseId);
  const claimLine = (
    <StripLine
      key="claim"
      label={t.capture.claim}
      value={
        claim.kind === 'none'
          ? t.capture.noClaim
          : claim.kind === 'newest'
            ? (newest?.title ?? claim.title)
            : claim.title
      }
      {...(claim.kind === 'new' || (claim.kind === 'newest' && !newest)
        ? { note: t.capture.newClaim }
        : null)}
      onPress={() => setChoosing(true)}
      hint={t.act.change(t.capture.claim)}
    />
  );

  const offline = working && !online;
  const lost = item.refused?.step === 'upload' || item.refused?.step === 'look';
  const strip = lost ? (
    <Strip>
      <Trouble item={item} failed={false} onError={(text) => toast({ text })} />
    </Strip>
  ) : working && online ? (
    <Strip>
      <Txt variant="heading" align="center">
        {!item.receipt
          ? t.capture.sending
          : item.receipt.state === 'waiting'
            ? t.capture.waiting
            : t.capture.reading}
      </Txt>
      <View style={{ gap: 14, paddingVertical: 18, alignItems: 'center' }}>
        <Bone width="55%" />
        <Bone />
        <Bone width="82%" />
        <Bone height={24} />
        <Bone width="70%" />
      </View>
      {claimLine}
      {slow ? <Txt style={{ paddingTop: 10 }}>{t.capture.slow}</Txt> : null}
    </Strip>
  ) : (
    <ExpenseStrip
      // Printed once, when it has just been read. After a reload it is simply there.
      printing={!wasRead && reading !== null}
      later={offline}
      fields={fields}
      items={reading?.lines ?? []}
      unsure={unsure}
      onEdit={edit}
      check={check ? { ...check, findings } : null}
      actionOf={({ code }) =>
        code === 'paid_by_card'
          ? {
              label: t.capture.wasCompanyCard,
              onPress: () => edit({ paidWith: 'company_card', paidInCash: false }),
            }
          : undefined
      }
      why={
        edits.categoryId === undefined && reading?.category
          ? t.capture.why(reading.category.why, shop)
          : undefined
      }
      claim={claimLine}
      neighbours={neighbours}
      picture={wide ? null : <PictureToCompare item={item} shop={shop} />}
      head={
        item.refused || failed || reading?.fallback ? (
          <View key="head" style={{ paddingBottom: 12 }}>
            <Trouble item={item} failed={failed} onError={(text) => toast({ text })} />
          </View>
        ) : offline ? (
          <Txt key="head" variant="small" tone="muted" align="center" style={{ paddingBottom: 6 }}>
            {t.capture.offlineHint}
          </Txt>
        ) : null
      }
      foot={
        <Foot
          key="foot"
          lines={
            offline
              ? [t.capture.offline(item.capturedAt)]
              : [
                  toCheck > 0 || !stillOpen ? t.capture.toCheck(toCheck) : '',
                  stillOpen,
                  reading && !failed ? t.capture.readBy(reading.engine, item.sample !== null) : '',
                ]
          }
        />
      }
    />
  );

  const actions = (
    <ActionBar
      // The finding itself may stand far down the strip: here it says why the button is another one.
      note={
        stops > 0 && online ? (
          <Txt variant="small" tone="on-machine" align="center">
            {t.capture.stopped(stops)}
          </Txt>
        ) : null
      }
    >
      <Button
        kind="machine-quiet"
        label={t.capture.next}
        disabled={saving || (working && online && !slow)}
        onPress={() => (lost ? onThrowAway() : save('next'))}
        grow
      />
      <Button
        kind="machine"
        grow
        label={!online ? t.capture.save : stops > 0 ? t.capture.saveForLater : t.capture.add}
        busy={saving}
        disabled={lost || (online && (working || !isReady(fields)))}
        onPress={() => save('claim')}
      />
    </ActionBar>
  );

  const aloud = offline
    ? t.capture.offline(item.capturedAt)
    : working
      ? t.capture.readingAloud
      : t.capture.printedAloud(
          shop,
          fields.amount ? t.aloud(t.money(fields.amount)) : '',
          fields.spentOn ? t.day(fields.spentOn) : '',
          toCheck,
          stillOpen,
        );

  const picture = wide ? (
    <LargePicture item={item} shop={shop} />
  ) : (
    <SmallPicture
      item={item}
      shop={shop}
      onPress={item.receipt ? () => setLarge(true) : undefined}
    />
  );

  return (
    <Page
      ground="counter"
      width={1120}
      scroll={!wide}
      head={{
        title: t.capture.title,
        ...(place ? { subtitle: place } : null),
        actions: <Head onThrowAway={onThrowAway} onClose={onClose} />,
      }}
      actions={actions}
    >
      <View aria-live="polite" role="status">
        <Hidden text={aloud} />
      </View>
      {wide ? (
        <Beside picture={picture} strip={strip} />
      ) : (
        <View style={{ paddingTop: 34, gap: 18 }}>
          {picture}
          {strip}
        </View>
      )}
      <ClaimChoiceSheet
        open={choosing}
        chosen={claim.kind === 'none' ? null : (chosen ?? '')}
        onChoose={choose}
        onClose={() => setChoosing(false)}
      />
      {item.receipt ? (
        <ReceiptViewer
          receipts={[{ key: item.id, receiptId: item.id, shop, note: '' }]}
          at={large ? 0 : null}
          onAt={() => {}}
          onClose={() => setLarge(false)}
        />
      ) : null}
    </Page>
  );
}

function Head({ onThrowAway, onClose }: { onThrowAway: () => void; onClose: () => void }) {
  return (
    <View style={{ flexDirection: 'row' }}>
      <IconButton
        icon="delete"
        label={t.expenses.throwAway}
        tone="on-counter"
        onPress={onThrowAway}
      />
      <IconButton icon="close" label={t.act.close} tone="on-counter" onPress={onClose} />
    </View>
  );
}

/** The picture at the start, large; the strip at the end, and each scrolls for itself. */
function Beside({ picture, strip }: { picture: ReactNode; strip: ReactNode }) {
  return (
    <View style={{ flex: 1, minHeight: 0, flexDirection: 'row', gap: 32, paddingBottom: 20 }}>
      <View style={{ flex: 1, minWidth: 0 }}>{picture}</View>
      <ScrollView style={{ width: 460, flexGrow: 0 }} keyboardShouldPersistTaps="handled">
        {strip}
      </ScrollView>
    </View>
  );
}

function Foot({ lines }: { lines: string[] }) {
  return (
    <View style={{ paddingTop: 12, gap: 2 }}>
      {lines.filter(Boolean).map((line) => (
        <Txt key={line} variant="print-small" tone="muted" align="center">
          {line}
        </Txt>
      ))}
    </View>
  );
}

const fieldNames: Record<string, string> = {
  merchant: t.capture.shop,
  spentOn: t.capture.date,
  amount: t.capture.total,
  categoryId: t.capture.category,
  purpose: t.capture.purpose,
  invoice: t.capture.vat,
};

/** What went wrong with this receipt, and what one can do about it. */
function Trouble({
  item,
  failed,
  onError,
}: {
  item: Capture;
  failed: boolean;
  onError: (text: string) => void;
}) {
  const [asking, setAsking] = useState(false);
  const reading = item.receipt?.reading;
  const again = {
    label: t.capture.readAgain,
    onPress: () => {
      if (asking) return;
      setAsking(true);
      readOnceMore(item.id)
        .catch((error: unknown) => onError(t.problem(asProblem(error))))
        .finally(() => setAsking(false));
    },
  };
  if (item.refused) {
    const errors = item.refused.errors.map((error) => {
      const name = fieldNames[error.field.split(/[./]/).find(Boolean) ?? ''];
      return [name, t.fieldProblem(error)].filter(Boolean).join(': ');
    });
    return (
      <Finding
        severity="stop"
        word={t.severity.stop}
        title={t.problem(item.refused)}
        text={errors.join(' ')}
      />
    );
  }
  if (failed)
    return (
      <Finding
        severity="inform"
        word={t.severity.inform}
        title={t.capture.unreadable}
        {...(item.receipt ? { action: again } : null)}
      />
    );
  if (!reading?.fallback) return null;
  return (
    <Finding
      severity="inform"
      word={t.severity.inform}
      title={t.capture.fallback}
      text={t.capture.fallbackWhy[reading.fallback]}
      action={again}
    />
  );
}

/** True when the same receipt has been read for a while. */
function useSlow(item: Capture): boolean {
  const [slow, setSlow] = useState(false);
  const working = !item.refused && (!item.receipt || isBeingRead(item));
  useEffect(() => {
    if (!working) return;
    const timer = setTimeout(() => setSlow(true), slowAfter);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [working]);
  return slow;
}

import { useLocalSearchParams } from 'expo-router';
import { useContext, useEffect, useRef, useState } from 'react';

import type { SampleId } from '@/api/types';
import { ShownContext, useGet } from '@/api/useApi';
import { newId } from '@/device/ids';
import { Confirm, useToast } from '@/design';
import { go } from '@/frame/paths';
import { t } from '@/i18n/texts';
import type { Capture, ClaimChoice, Edits, LocalFile } from '@/outbox/capture';
import { usualLimit } from '@/outbox/kinds';
import {
  arrival,
  leave,
  openPage,
  save,
  takeBack,
  takeFiles,
  takeSample,
  throwAway,
  undo,
  useOutbox,
} from '@/outbox/outbox';
import { titleOfToday } from '@/screens/claims/ClaimChoiceSheet';

import { PickStep } from './PickStep';
import { WorkStep } from './WorkStep';

/** So long the button turns before the page goes on without waiting for the server. */
const patience = 8_000;

type Asked = {
  /** Goes on with a receipt that waits on the device. */
  id?: string;
  /** Begins with one of ours. */
  sample?: SampleId;
  /** The claim it should go into. */
  claim?: string;
  title?: string;
  /** It was paid with the company card. */
  card?: string;
};

/** From a picture to an expense in a claim. What this page holds lies on the device, so a reload finds it again. */
export function CaptureScreen() {
  const [page] = useState(newId);
  const asked = useLocalSearchParams<Asked>();
  const shown = useContext(ShownContext);
  const toast = useToast();
  const limit = useGet('/config', {}).data?.maxFileBytes ?? usualLimit;
  const items = useOutbox((outbox) => outbox.items);
  const mine = items.filter((item) => item.wish === 'hold' && item.page === page);
  const item = mine[0];
  const [done, setDone] = useState(0);
  const [saving, setSaving] = useState(false);
  const [asking, setAsking] = useState(false);
  const [choice] = useState<ClaimChoice>(() =>
    asked.claim && asked.title
      ? { kind: 'one', id: asked.claim, title: asked.title }
      : { kind: 'newest', title: titleOfToday() },
  );
  const typed = useRef<{ id: string; edits: Edits } | null>(null);
  const begin: Edits = asked.card ? { paidWith: 'company_card' } : {};

  useEffect(() => openPage(page), [page]);
  useBeginning(asked, page, choice, begin);

  // Whoever goes away loses nothing: it is kept under Expenses, and one tap takes that back.
  const latest = useRef<Capture[]>([]);
  useEffect(() => {
    latest.current = saving ? [] : mine;
  });
  const goAway = useRef(() => {});
  useEffect(() => {
    goAway.current = () => {
      const left = latest.current;
      latest.current = [];
      if (left.length === 0) return;
      for (const one of left)
        void leave(one.id, typed.current?.id === one.id ? typed.current.edits : one.edits);
      toast({
        text: t.capture.saved,
        action: {
          label: t.act.undo,
          onPress: () => left.forEach((one) => void undo(one.id).catch(() => {})),
        },
      });
    };
  });
  useEffect(() => () => goAway.current(), []);
  useEffect(() => {
    if (!shown) goAway.current();
  }, [shown]);

  const close = () => go('/expenses');

  async function keep(edits: Edits, claim: ClaimChoice, then: 'next' | 'claim') {
    if (!item || saving) return;
    const { id } = item;
    const more = mine.length > 1;
    const back = { label: t.act.undo, onPress: () => void undo(id).catch(() => {}) };
    setSaving(true);
    try {
      await save(id, edits, claim);
      typed.current = null;
      setDone((before) => (more ? before + 1 : 0));
      if (then === 'next' || more) {
        const title = claim.kind === 'none' ? null : claim.title;
        toast({
          text: title && claim.kind !== 'newest' ? t.capture.added(title) : t.capture.saved,
          action: back,
        });
        return;
      }
      const landed = await arrival(id, patience);
      if (landed?.claimProblem) toast({ text: t.problem(landed.claimProblem) });
      else
        toast({
          text: landed?.claim ? t.capture.added(landed.claim.title) : t.capture.saved,
          action: back,
        });
      latest.current = [];
      go(
        landed?.claim
          ? `/claims/${landed.claim.id}`
          : landed
            ? `/expenses/${landed.expenseId}`
            : '/expenses',
      );
    } finally {
      setSaving(false);
    }
  }

  if (!item)
    return (
      <PickStep
        limit={limit}
        onFiles={(files: LocalFile[]) => void takeFiles(files, page, choice, begin)}
        onSample={(sample) => void takeSample(sample, page, choice, begin)}
        onClose={close}
      />
    );
  const all = done + mine.length;
  return (
    <>
      <WorkStep
        key={item.id}
        item={item}
        place={all > 1 ? t.capture.several(done + 1, all) : null}
        saving={saving}
        onEdits={(edits) => {
          typed.current = { id: item.id, edits };
        }}
        onSave={(edits, claim, then) => void keep(edits, claim, then)}
        onThrowAway={() => setAsking(true)}
        onClose={close}
      />
      <Confirm
        open={asking}
        title={t.expenses.throwAway}
        text={t.expense.deleteText}
        action={t.expenses.throwAway}
        keep={t.act.keepIt}
        danger
        onAction={() => {
          setAsking(false);
          void throwAway(item.id);
        }}
        onClose={() => setAsking(false)}
      />
    </>
  );
}

/** What the address asks for: a sample, or a receipt that waits for a day and an amount. Once, not again after a reload. */
function useBeginning(asked: Asked, page: string, choice: ClaimChoice, edits: Edits): void {
  const ready = useOutbox((outbox) => outbox.ready);
  const begun = useRef(false);
  useEffect(() => {
    if (!ready || begun.current) return;
    begun.current = true;
    const { items } = useOutbox.getState();
    if (asked.id && items.some((item) => item.id === asked.id)) void takeBack(asked.id, page);
    else if (asked.sample && !items.some((item) => item.wish === 'hold'))
      void takeSample(asked.sample, page, choice, edits);
  }, [ready, asked, page, choice, edits]);
}

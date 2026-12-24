import { useState } from 'react';

import type { Problem } from '@/api/problem';
import { keyOf, useSend } from '@/api/useApi';
import { Button, Field, Sheet, useToast } from '@/design';
import { go } from '@/frame/paths';
import { today } from '@/i18n/format';
import { t } from '@/i18n/texts';

import { titleOfToday } from './ClaimChoiceSheet';

/** "What is it for?": the one field that a claim needs, for a new one and for another name. */
export function NameSheet({
  open,
  title,
  name,
  action,
  busy,
  problem,
  onSave,
  onClose,
}: {
  open: boolean;
  title: string;
  name: string;
  action: string;
  busy: boolean;
  problem: Problem | null;
  onSave: (name: string) => void;
  onClose: () => void;
}) {
  return (
    <Sheet open={open} title={title} closeLabel={t.act.close} onClose={onClose}>
      {open ? (
        <NameField name={name} action={action} busy={busy} problem={problem} onSave={onSave} />
      ) : null}
    </Sheet>
  );
}

function NameField({
  name,
  action,
  busy,
  problem,
  onSave,
}: Pick<Parameters<typeof NameSheet>[0], 'name' | 'action' | 'busy' | 'problem' | 'onSave'>) {
  const [words, setWords] = useState(name);
  const [asked, setAsked] = useState(false);
  const save = () => {
    setAsked(true);
    if (words.trim()) onSave(words.trim());
  };
  const error = problem
    ? t.problem(problem)
    : asked && !words.trim()
      ? t.claims.whatForNeeded
      : null;
  return (
    <>
      <Field
        autoFocus
        label={t.claims.whatFor}
        hint={t.claims.whatForHint(today())}
        value={words}
        onChangeText={setWords}
        onSubmitEditing={save}
        maxLength={120}
        returnKeyType="done"
        error={error}
      />
      <Button label={action} busy={busy} onPress={save} />
    </>
  );
}

/** A new claim, empty or with some expenses, and then the way to it. */
export function NewClaimSheet({
  open,
  onClose,
  expenseIds = [],
}: {
  open: boolean;
  onClose: () => void;
  expenseIds?: string[];
}) {
  const toast = useToast();
  const create = useSend('post', '/claims', {
    keepAs: (claim) => keyOf('/claims/{id}', { path: { id: claim.id } }),
  });
  return (
    <NameSheet
      open={open}
      title={t.claims.new}
      name={titleOfToday()}
      action={t.claims.create}
      busy={create.busy}
      problem={create.problem}
      onSave={(title) =>
        void create.send({ body: { title, expenseIds } }).then((claim) => {
          if (!claim) return;
          onClose();
          toast({ text: t.claims.created });
          go(`/claims/${claim.id}`);
        })
      }
      onClose={() => {
        create.clear();
        onClose();
      }}
    />
  );
}

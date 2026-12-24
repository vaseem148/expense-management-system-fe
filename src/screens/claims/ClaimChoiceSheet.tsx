import { useState } from 'react';
import { View } from 'react-native';

import type { ClaimSummary } from '@/api/types';
import { useGet } from '@/api/useApi';
import { newId } from '@/device/ids';
import { Bones, Button, Field, Icon, Money, Row, Rows, Sheet } from '@/design';
import { today } from '@/i18n/format';
import { t } from '@/i18n/texts';
import type { ClaimChoice } from '@/outbox/capture';

/** Claims into which something can still be put: those that came back, then the drafts, the newest first. */
export function useOpenClaims(when = true): { claims: ClaimSummary[]; ready: boolean } {
  const drafts = useGet('/claims', { query: { state: 'draft', limit: 20 } }, { when });
  const back = useGet('/claims', { query: { state: 'changes_requested', limit: 20 } }, { when });
  return {
    claims: [...(back.data?.items ?? []), ...(drafts.data?.items ?? [])],
    ready: Boolean(drafts.data && back.data),
  };
}

/** A name for a claim that begins today: "December 2026". */
export const titleOfToday = () => t.month(today());

/** "Into which claim?": those that are open, a new one, or none. */
export function ClaimChoiceSheet({
  open,
  title = t.capture.claim,
  chosen,
  none = true,
  onChoose,
  onClose,
}: {
  open: boolean;
  title?: string;
  chosen?: string | null;
  /** Offers "Not in a claim yet". */
  none?: boolean;
  onChoose: (choice: ClaimChoice) => void;
  onClose: () => void;
}) {
  const { claims, ready } = useOpenClaims(open);
  const [name, setName] = useState<string | null>(null);
  const choose = (choice: ClaimChoice) => {
    onChoose(choice);
    setName(null);
    onClose();
  };
  const begin = () => {
    const words = name?.trim();
    if (words) choose({ kind: 'new', key: newId(), title: words });
  };
  return (
    <Sheet
      open={open}
      title={title}
      closeLabel={t.act.close}
      onClose={() => {
        setName(null);
        onClose();
      }}
      foot={
        name === null ? null : (
          <Button
            grow
            icon="plus"
            label={t.claims.create}
            disabled={!name.trim()}
            onPress={begin}
          />
        )
      }
    >
      {name !== null ? (
        <Field
          autoFocus
          label={t.claims.whatFor}
          hint={t.claims.whatForHint(today())}
          value={name}
          onChangeText={setName}
          onSubmitEditing={begin}
          maxLength={120}
          returnKeyType="done"
        />
      ) : (
        <View style={{ marginHorizontal: -20 }}>
          <Rows>
            {claims.map((claim) => (
              <Row
                key={claim.id}
                title={claim.title}
                subtitle={t.count.expenses(claim.expenses)}
                leading={<Icon name={claim.id === chosen ? 'check' : 'claim'} />}
                selected={claim.id === chosen}
                trailing={<Money amount={claim.total.amount} bare />}
                onPress={() => choose({ kind: 'one', id: claim.id, title: claim.title })}
              />
            ))}
            <Row
              title={t.capture.newClaim}
              leading={<Icon name="plus" />}
              onPress={() => setName(titleOfToday())}
            />
            {none ? (
              <Row
                title={t.capture.noClaim}
                leading={<Icon name={chosen === null ? 'check' : 'close'} />}
                selected={chosen === null}
                onPress={() => choose({ kind: 'none' })}
              />
            ) : null}
          </Rows>
          {ready || claims.length > 0 ? null : <Bones label={t.page.loading} rows={2} />}
        </View>
      )}
    </Sheet>
  );
}

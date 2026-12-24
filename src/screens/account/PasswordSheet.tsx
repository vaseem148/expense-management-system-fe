import { useState } from 'react';
import { View } from 'react-native';

import { useSend } from '@/api/useApi';
import { Button, Field, Sheet, useToast } from '@/design';
import { t } from '@/i18n/texts';

import { Refusal } from './Refusal';

/** The server asks for the same length. */
const shortest = 12;

/** Open as long as it stands in the page: what was typed is gone with it. */
export function PasswordSheet({ onClose }: { onClose: () => void }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [tried, setTried] = useState(false);
  const toast = useToast();
  const change = useSend('put', '/me/password', {
    done: () => {
      toast({ text: t.settings.passwordChanged });
      onClose();
    },
  });
  const ready = current !== '' && next.length >= shortest;
  function save(): void {
    setTried(true);
    if (ready) void change.send({ body: { current, next } });
  }
  return (
    <Sheet
      open
      title={t.settings.changePassword}
      closeLabel={t.act.close}
      onClose={onClose}
      foot={<Button grow label={t.act.save} busy={change.busy} onPress={save} />}
    >
      <View role="form" aria-label={t.settings.changePassword} className="gap-4">
        <Field
          label={t.settings.currentPassword}
          value={current}
          onChangeText={setCurrent}
          error={tried && !current ? t.signIn.passwordNeeded : null}
          secureTextEntry
          autoComplete="current-password"
          autoCapitalize="none"
        />
        <Field
          label={t.settings.newPassword}
          value={next}
          onChangeText={setNext}
          hint={t.settings.newPasswordHint}
          error={tried && next.length < shortest ? t.settings.newPasswordHint : null}
          secureTextEntry
          autoComplete="new-password"
          autoCapitalize="none"
          onSubmitEditing={save}
        />
        <Refusal problem={change.problem} />
      </View>
    </Sheet>
  );
}

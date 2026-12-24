import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { View } from 'react-native';

import type { Schema } from '@/api/types';
import { Button, Ltr, Sheet, Txt } from '@/design';
import { t } from '@/i18n/texts';

/** Shown once, right after a real account was made. The server keeps only its fingerprint. */
export function FirstPassword({
  password,
  name,
  onClose,
}: {
  password: string;
  name: Schema<'LocalText'>;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <Sheet open title={t.people.firstPassword} onClose={onClose} closeLabel={t.act.close}>
      <View style={{ gap: 16 }}>
        <Txt>{t.people.created(name)}</Txt>
        <Ltr>
          <Txt variant="print-large" selectable>
            {password}
          </Txt>
        </Ltr>
        <Txt tone="muted">{t.people.firstPasswordText}</Txt>
        <Button
          kind="quiet"
          icon={copied ? 'check' : 'copy'}
          label={copied ? t.people.copied : t.people.copy}
          onPress={() => void Clipboard.setStringAsync(password).then(setCopied)}
        />
      </View>
    </Sheet>
  );
}

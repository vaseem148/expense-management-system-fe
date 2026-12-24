import { useState } from 'react';

import { getFile } from '@/api/client';
import { useConnection } from '@/api/connection';
import { asProblem } from '@/api/problem';
import { Button, type ButtonProps, useToast } from '@/design';
import { saveFile } from '@/device/saveFile';
import { t } from '@/i18n/texts';

/** A button that fetches a file with the token and hands it over. `name` is used when the server gives none. */
export function Download({
  path,
  name,
  ...button
}: { path: string; name: string } & Pick<ButtonProps, 'label' | 'kind' | 'size' | 'grow'>) {
  const online = useConnection((now) => now.online);
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const fetchIt = async () => {
    setBusy(true);
    try {
      const { file, name: given } = await getFile(path);
      await saveFile(file, given ?? name);
    } catch (error) {
      toast({ text: t.problem(asProblem(error)) });
    }
    setBusy(false);
  };
  return (
    <Button
      kind="quiet"
      icon="download"
      busy={busy}
      disabled={!online}
      {...button}
      onPress={() => void fetchIt()}
    />
  );
}

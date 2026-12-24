import { type ReactNode, useState } from 'react';
import { View } from 'react-native';

import type { SampleId } from '@/api/types';
import {
  Button,
  Finding,
  Icon,
  IconButton,
  Page,
  Roll,
  Sheet,
  Slot,
  TornEdge,
  Txt,
  useColors,
  useScreen,
  useToast,
} from '@/design';
import { t } from '@/i18n/texts';
import type { LocalFile } from '@/outbox/capture';
import type { Picked, Refused } from '@/outbox/kinds';
import { pickFiles, pickPhotos, prepareAll, takePhoto } from '@/outbox/pick';

import { Camera, ownCamera } from './Camera';
import { Samples } from './Samples';
import { useDrop } from './useDrop';

/** The first step: a picture from the camera, a file, or one of our samples. */
export function PickStep({
  limit,
  onFiles,
  onSample,
  onClose,
}: {
  /** The largest file that the server takes. */
  limit: number;
  onFiles: (files: LocalFile[]) => void;
  onSample: (sample: SampleId) => void;
  onClose: () => void;
}) {
  const { wide } = useScreen();
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState<Refused[]>([]);
  const toast = useToast();
  const [samples, setSamples] = useState(false);

  const says = ({ why, size }: Refused) =>
    ({
      video: t.capture.video,
      wrong: t.capture.wrongFile,
      empty: t.capture.emptyFile,
      too_big: t.capture.tooBig(size, limit),
    })[why];

  async function take(picking: Promise<Picked>) {
    if (busy) return;
    setBusy(true);
    setRefused([]);
    try {
      const picked = await picking;
      setRefused(picked.refused);
      if (picked.files.length === 0) return;
      // The page goes on with the good ones; what was wrong with the others is said on top of it.
      if (picked.refused.length > 0)
        toast({ text: [...new Set(picked.refused.map(says))].join(' ') });
      onFiles(picked.files);
    } catch {
      setRefused([{ why: 'wrong', size: 0 }]);
    } finally {
      setBusy(false);
    }
  }
  const over = useDrop((files) => void take(prepareAll(files as never, limit)));
  const problems = refused.map(({ why, size }, at) => (
    <Finding key={at} severity="stop" word={t.severity.stop} title={says({ why, size })} />
  ));
  const close = <IconButton icon="close" label={t.act.close} tone="on-counter" onPress={onClose} />;

  if (ownCamera && !wide)
    return (
      <Page
        ground="counter"
        scroll={false}
        head={{
          title: t.capture.title,
          actions: (
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Button
                kind="plain"
                size="small"
                label={t.capture.samples}
                onPress={() => setSamples(true)}
              />
              {close}
            </View>
          ),
        }}
        actions={<View />}
      >
        <View style={{ flex: 1, marginHorizontal: -12, marginBottom: -24, paddingTop: 22 }}>
          {problems.length > 0 ? <View role="alert">{problems}</View> : null}
          <Camera
            busy={busy}
            onPhoto={(uri) => void take(prepareAll([{ uri }], limit))}
            onGallery={() => void take(pickPhotos(limit))}
            onFile={() => void take(pickFiles(limit))}
          />
        </View>
        <Sheet
          open={samples}
          title={t.capture.samples}
          onClose={() => setSamples(false)}
          closeLabel={t.act.close}
        >
          <Txt tone="muted">{t.capture.samplesText}</Txt>
          <Samples bare onTake={onSample} />
        </Sheet>
      </Page>
    );

  const alert =
    problems.length > 0 ? (
      <View role="alert" style={{ gap: 8 }}>
        {problems}
      </View>
    ) : null;
  const ours = (
    <View style={{ gap: 10 }}>
      <View style={{ gap: 2, paddingHorizontal: wide ? 0 : 8 }}>
        <Txt variant="heading" tone="on-counter" level={2}>
          {t.capture.samples}
        </Txt>
        <Txt variant="small" tone="on-counter">
          {t.capture.samplesText}
        </Txt>
      </View>
      <Samples onTake={onSample} />
    </View>
  );
  if (!wide)
    return (
      <Page ground="counter" head={{ title: t.capture.title, actions: close }}>
        <View style={{ paddingTop: 34, gap: 24 }}>
          {alert}
          <View style={{ gap: 10 }}>
            <Button
              icon="capture"
              label={t.capture.takePhoto}
              busy={busy}
              onPress={() => void take(takePhoto(limit))}
            />
            <Button
              kind="quiet"
              icon="file"
              label={t.capture.chooseFile}
              disabled={busy}
              onPress={() => void take(pickFiles(limit))}
            />
            <Txt variant="small" tone="on-counter" align="center">
              {t.capture.formats(limit)}
            </Txt>
          </View>
          {ours}
        </View>
      </Page>
    );
  return (
    <Page ground="counter" width={1120} head={{ title: t.capture.title, actions: close }}>
      <View style={{ paddingTop: 44, flexDirection: 'row', gap: 40, alignItems: 'flex-start' }}>
        <View style={{ flex: 1, gap: 14 }}>
          <Drop over={over}>
            {busy ? <Roll size={34} /> : <Icon name="scan" size={44} weight={1.5} />}
            <Txt variant="title" align="center">
              {over ? t.capture.dropNow : t.capture.drop}
            </Txt>
            <Button
              icon="file"
              label={t.capture.chooseFile}
              busy={busy}
              onPress={() => void take(pickFiles(limit))}
            />
            <Txt variant="small" tone="muted" align="center">
              {t.capture.formats(limit)}
            </Txt>
          </Drop>
          {alert}
        </View>
        <View style={{ width: 440 }}>{ours}</View>
      </View>
    </Page>
  );
}

/** The opening of the machine, wide, with blank paper that waits for a receipt. */
function Drop({ over, children }: { over: boolean; children: ReactNode }) {
  const colors = useColors();
  return (
    <View>
      <Slot />
      <View style={{ paddingHorizontal: 12 }}>
        <View
          style={{
            minHeight: 380,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 16,
            padding: 24,
            backgroundColor: over ? colors.marker : colors.paper,
          }}
        >
          {children}
        </View>
        <TornEdge color={over ? colors.marker : colors.paper} />
      </View>
    </View>
  );
}

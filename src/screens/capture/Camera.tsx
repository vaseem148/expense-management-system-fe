import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { type ComponentRef, useRef, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';

import { ActionBar, Button, IconButton, Txt, useColors } from '@/design';
import { t } from '@/i18n/texts';

/** The phone shows the camera inside of the page. */
export const ownCamera = true;

/** The camera over the full width with its four corners, and on the machine below: photos, the shutter, PDF. */
export function Camera({
  onPhoto,
  onGallery,
  onFile,
  busy,
}: {
  onPhoto: (uri: string) => void;
  onGallery: () => void;
  onFile: () => void;
  busy: boolean;
}) {
  const colors = useColors();
  const camera = useRef<ComponentRef<typeof CameraView>>(null);
  const [allowed, ask] = useCameraPermissions();
  const [light, setLight] = useState(false);
  const [ready, setReady] = useState(false);
  const [taking, setTaking] = useState(false);

  async function take() {
    if (taking || !ready) return;
    setTaking(true);
    try {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const photo = await camera.current?.takePictureAsync({ quality: 0.9 });
      if (photo) onPhoto(photo.uri);
    } finally {
      setTaking(false);
    }
  }

  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1, backgroundColor: colors.machine, overflow: 'hidden' }}>
        {allowed?.granted ? (
          <>
            <CameraView
              ref={camera}
              style={{ flex: 1 }}
              facing="back"
              enableTorch={light}
              onCameraReady={() => setReady(true)}
            />
            <Corners />
            <View style={{ position: 'absolute', bottom: 20, start: 20, end: 20 }}>
              <Txt variant="strong" tone="on-machine" align="center">
                {t.capture.aim}
              </Txt>
            </View>
            <View style={{ position: 'absolute', top: 8, end: 8 }}>
              <IconButton
                icon={light ? 'sun' : 'moon'}
                label={light ? t.capture.flashOff : t.capture.flashOn}
                tone="on-machine"
                onPress={() => setLight(!light)}
              />
            </View>
          </>
        ) : allowed ? (
          <View style={{ flex: 1, justifyContent: 'center', gap: 16, padding: 24 }}>
            <Txt tone="on-machine" align="center">
              {t.capture.cameraRefused}
            </Txt>
            <Button
              kind="machine"
              label={allowed.canAskAgain ? t.capture.allowCamera : t.capture.openSettings}
              onPress={() => void (allowed.canAskAgain ? ask() : Linking.openSettings())}
            />
          </View>
        ) : null}
      </View>
      <ActionBar>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 72 }}>
          <IconButton
            icon="image"
            label={t.capture.gallery}
            tone="on-machine"
            onPress={onGallery}
          />
        </View>
        <Pressable
          role="button"
          aria-label={t.capture.shutter}
          aria-busy={taking || busy}
          disabled={!allowed?.granted || taking || busy}
          onPress={() => void take()}
          style={({ pressed }) => ({
            width: 72,
            height: 72,
            borderRadius: 36,
            borderWidth: 4,
            borderColor: colors['on-machine'],
            backgroundColor: pressed ? colors['flamingo-press'] : colors.flamingo,
            opacity: allowed?.granted ? 1 : 0.4,
          })}
        />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 72 }}>
          <IconButton icon="file" label={t.capture.pdf} tone="on-machine" onPress={onFile} />
        </View>
      </ActionBar>
    </View>
  );
}

function Corners() {
  const colors = useColors();
  const long = 34;
  const line = { position: 'absolute', width: long, height: long } as const;
  const color = colors['on-machine'];
  return (
    <View
      aria-hidden
      style={{
        position: 'absolute',
        top: 28,
        bottom: 64,
        left: 28,
        right: 28,
        pointerEvents: 'none',
      }}
    >
      <View
        style={[
          line,
          { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3, borderColor: color },
        ]}
      />
      <View
        style={[
          line,
          { top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3, borderColor: color },
        ]}
      />
      <View
        style={[
          line,
          { bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3, borderColor: color },
        ]}
      />
      <View
        style={[
          line,
          { bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3, borderColor: color },
        ]}
      />
    </View>
  );
}

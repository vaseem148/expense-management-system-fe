import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { type LayoutChangeEvent, Pressable, ScrollView, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { useConnection } from '@/api/connection';
import { Icon, IconButton, Txt, useColors, useReduceMotion } from '@/design';
import { t } from '@/i18n/texts';
import { type Capture, isBeingRead } from '@/outbox/capture';
import { ReceiptPicture } from '@/parts/ReceiptPicture';

import { useDevicePicture } from './usePicture';

/** The picture of a receipt that is on its way: from the device at once, a PDF as soon as the server has drawn its first page. */
function Picture({ item, shop, whole }: { item: Capture; shop: string; whole: boolean }) {
  const address = useDevicePicture(item);
  const pdf = item.picture?.type === 'application/pdf';
  if (pdf && item.receipt)
    return (
      <ReceiptPicture
        receiptId={item.id}
        shop={shop}
        size="large"
        width="100%"
        height="100%"
        whole={whole}
      />
    );
  if (pdf)
    return (
      <View
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 12 }}
      >
        <Icon name="file" size={36} tone="muted" />
        <Txt variant="small" tone="muted" align="center" lines={2}>
          {item.picture?.name}
        </Txt>
      </View>
    );
  return address ? (
    <Image
      source={{ uri: address }}
      accessibilityLabel={t.picture.of(shop)}
      contentFit={whole ? 'contain' : 'cover'}
      contentPosition="top"
      style={{ width: '100%', height: '100%' }}
    />
  ) : null;
}

/** The light runs only while somebody really reads: not without a network, and not after the server has refused the picture. */
function useWorking(item: Capture): boolean {
  const online = useConnection((connection) => connection.online);
  return online && !item.refused && (!item.receipt || isBeingRead(item));
}

/** While it is read a line of light runs down the paper. */
function Light({ height }: { height: number }) {
  const colors = useColors();
  const way = useSharedValue(0);
  useEffect(() => {
    way.value = withRepeat(
      withTiming(1, { duration: 1_400, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
    return () => cancelAnimation(way);
  }, [way]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: way.value * (height - 4) }] }));
  return (
    <Animated.View
      aria-hidden
      style={[
        {
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 4,
          backgroundColor: colors.flamingo,
          boxShadow: `0 0 18px 8px ${colors.flamingo}66`,
          pointerEvents: 'none',
        },
        style,
      ]}
    />
  );
}

/** On the phone: small and a little crooked over the strip. A press shows it large. */
export function SmallPicture({
  item,
  shop,
  onPress,
}: {
  item: Capture;
  shop: string;
  onPress?: (() => void) | undefined;
}) {
  const still = useReduceMotion();
  const working = useWorking(item);
  const box = {
    height: 200,
    width: 150,
    overflow: 'hidden',
    alignSelf: 'center',
    borderRadius: 4,
    transform: [{ rotate: '-2deg' }],
  } as const;
  const inside = (
    <>
      <Picture item={item} shop={shop} whole={false} />
      {working && !item.refused && !still ? <Light height={200} /> : null}
    </>
  );
  if (!onPress)
    return (
      <View className="bg-sunken" style={box}>
        {inside}
      </View>
    );
  return (
    <Pressable
      role="button"
      aria-label={`${t.picture.of(shop)}. ${t.picture.enlarge}`}
      onPress={onPress}
      className="bg-sunken"
      style={box}
    >
      {inside}
    </Pressable>
  );
}

const steps = [1, 1.5, 2, 3];

/** On a wide screen: beside the strip, with two buttons that make it larger and smaller. */
export function LargePicture({ item, shop }: { item: Capture; shop: string }) {
  const still = useReduceMotion();
  const [zoom, setZoom] = useState(0);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const working = useWorking(item);
  const scale = steps[zoom]!;
  return (
    <View
      className="bg-sunken"
      onLayout={({ nativeEvent }: LayoutChangeEvent) => {
        const { width, height } = nativeEvent.layout;
        setBox({ width, height });
      }}
      style={{ flex: 1, minHeight: 320, borderRadius: 4, overflow: 'hidden' }}
    >
      <ScrollView contentContainerStyle={{ height: box.height * scale }}>
        <ScrollView horizontal contentContainerStyle={{ width: box.width * scale }}>
          <Picture item={item} shop={shop} whole />
        </ScrollView>
      </ScrollView>
      {working && !item.refused && !still && box.height > 0 ? <Light height={box.height} /> : null}
      <View
        className="bg-machine"
        style={{
          position: 'absolute',
          bottom: 12,
          end: 12,
          flexDirection: 'row',
          borderRadius: 14,
        }}
      >
        <IconButton
          icon="zoom-out"
          label={t.picture.zoomOut}
          tone="on-machine"
          disabled={zoom === 0}
          onPress={() => setZoom(zoom - 1)}
        />
        <IconButton
          icon="zoom-in"
          label={t.picture.zoomIn}
          tone="on-machine"
          disabled={zoom === steps.length - 1}
          onPress={() => setZoom(zoom + 1)}
        />
      </View>
    </View>
  );
}

/** In the small sheet of one line: the paper to compare it with. */
export function PictureToCompare({ item, shop }: { item: Capture; shop: string }) {
  return (
    <View className="bg-sunken" style={{ height: 260, borderRadius: 4, overflow: 'hidden' }}>
      <Picture item={item} shop={shop} whole />
    </View>
  );
}

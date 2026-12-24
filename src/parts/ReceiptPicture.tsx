import { Image } from 'expo-image';
import { type DimensionValue, Pressable, View } from 'react-native';

import { useReceiptPicture } from '@/api/pictures';
import { Bone, Icon, Txt } from '@/design';
import { t } from '@/i18n/texts';

/** The picture of a receipt. Pressing it calls `onPress` (mostly: show it large); when it did not load, pressing tries again. */
export function ReceiptPicture({
  receiptId,
  shop,
  size = 'small',
  width = 64,
  height = 80,
  whole = false,
  onPress,
}: {
  receiptId: string | null;
  /** For the screen reader: "Receipt from Karak House". */
  shop: string;
  size?: 'small' | 'large';
  width?: DimensionValue;
  height?: DimensionValue;
  /** The whole paper is seen. Otherwise the box is filled, beginning at the top, where the shop stands. */
  whole?: boolean;
  onPress?: () => void;
}) {
  const { address, problem, again } = useReceiptPicture(receiptId, size);
  const tiny = typeof height === 'number' && height < 120;
  const box = { width, height, overflow: 'hidden', borderRadius: 4 } as const;
  if (!receiptId)
    return (
      <View
        className="items-center justify-center bg-sunken"
        style={[box, { gap: 6, padding: 4 }]}
        {...(tiny ? { role: 'img' as const, 'aria-label': t.picture.none } : null)}
      >
        <Icon name="image" size={tiny ? 20 : 30} tone="muted" weight={1.5} />
        {tiny ? null : (
          <Txt variant="small" tone="muted" align="center">
            {t.picture.none}
          </Txt>
        )}
      </View>
    );
  if (problem && !address)
    return (
      <Pressable
        role="button"
        aria-label={`${t.page.broken} ${t.act.tryAgain}`}
        onPress={again}
        className="items-center justify-center bg-sunken"
        style={[box, { gap: 6, padding: 4 }]}
      >
        <Icon name="refresh" size={tiny ? 20 : 28} tone="muted" />
        {tiny ? null : (
          <Txt variant="small" tone="muted" align="center">
            {`${t.page.broken} ${t.act.tryAgain}`}
          </Txt>
        )}
      </Pressable>
    );
  const picture = address ? (
    <Image
      source={{ uri: address }}
      // Not `alt`: in a browser expo-image keeps that for its placeholder only.
      accessibilityLabel={t.picture.of(shop)}
      contentFit={whole ? 'contain' : 'cover'}
      contentPosition="top"
      transition={120}
      style={{ width: '100%', height: '100%' }}
    />
  ) : (
    <Bone height={typeof height === 'number' ? height : 400} />
  );
  if (!onPress || !address)
    return (
      <View className="bg-sunken" style={box}>
        {picture}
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
      {picture}
    </Pressable>
  );
}

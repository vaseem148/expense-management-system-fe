import { useRef, useState } from 'react';
import { Modal, ScrollView, useWindowDimensions, View } from 'react-native';

import { IconButton, Txt, useDesign, useInsets } from '@/design';
import { webDir } from '@/design/provider';
import { useKeys } from '@/frame/keys';
import { t } from '@/i18n/texts';

import { ReceiptPicture } from './ReceiptPicture';

export type ViewedReceipt = {
  key: string;
  receiptId: string | null;
  shop: string;
  /** "17 Dec, AED 1,890.00" */
  note: string;
};

/**
 * A receipt over the whole page, with the ones before and after it: arrow keys, a swipe, or the buttons. Space and Esc close it. `at` is
 * null while nothing is open.
 */
export function ReceiptViewer({
  receipts,
  at,
  onAt,
  onClose,
}: {
  receipts: readonly ViewedReceipt[];
  at: number | null;
  onAt: (at: number) => void;
  onClose: () => void;
}) {
  const receipt = at === null ? undefined : receipts[at];
  return (
    <Modal
      transparent
      visible={receipt !== undefined}
      onRequestClose={onClose}
      statusBarTranslucent
    >
      {receipt ? (
        <Viewer
          key={receipt.key}
          receipt={receipt}
          at={at!}
          count={receipts.length}
          onAt={onAt}
          onClose={onClose}
        />
      ) : null}
    </Modal>
  );
}

function Viewer({
  receipt,
  at,
  count,
  onAt,
  onClose,
}: {
  receipt: ViewedReceipt;
  at: number;
  count: number;
  onAt: (at: number) => void;
  onClose: () => void;
}) {
  const { dir } = useDesign();
  const insets = useInsets();
  const window = useWindowDimensions();
  const [large, setLarge] = useState(false);
  const touched = useRef<number | null>(null);
  const turn = (by: number) => {
    if (at + by >= 0 && at + by < count) onAt(at + by);
  };
  const onward = dir === 'rtl' ? -1 : 1;
  useKeys({
    ArrowRight: () => turn(onward),
    ArrowLeft: () => turn(-onward),
    j: () => turn(1),
    k: () => turn(-1),
    ' ': onClose,
  });
  const width = Math.min(window.width - 24, large ? 900 : 560);
  return (
    <View
      {...webDir(dir)}
      {...{ dataSet: { machine: 'true' } }}
      role="dialog"
      aria-modal
      aria-label={t.picture.of(receipt.shop)}
      accessibilityViewIsModal
      className="flex-1 bg-machine"
      style={{ direction: dir, paddingTop: insets.top, paddingBottom: insets.bottom }}
    >
      <View
        style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, minHeight: 64 }}
      >
        <View style={{ flex: 1, minWidth: 0, paddingHorizontal: 8 }}>
          <Txt variant="strong" tone="on-machine" lines={1}>
            {receipt.shop || t.picture.of('')}
          </Txt>
          <Txt variant="small" tone="machine-muted" lines={1}>
            {receipt.note}
          </Txt>
        </View>
        <IconButton
          icon={large ? 'zoom-out' : 'zoom-in'}
          label={large ? t.picture.zoomOut : t.picture.zoomIn}
          tone="on-machine"
          onPress={() => setLarge(!large)}
        />
        <IconButton icon="close" label={t.act.close} tone="on-machine" onPress={onClose} />
      </View>
      <View
        style={{ flex: 1, minHeight: 0, alignItems: 'center' }}
        onTouchStart={(event) => {
          touched.current = large ? null : event.nativeEvent.pageX;
        }}
        onTouchEnd={(event) => {
          const way = touched.current === null ? 0 : event.nativeEvent.pageX - touched.current;
          if (Math.abs(way) > 60) turn(way < 0 ? onward : -onward);
        }}
      >
        {large ? (
          <ScrollView style={{ width }} contentContainerStyle={{ paddingBottom: 24 }}>
            <ReceiptPicture
              receiptId={receipt.receiptId}
              shop={receipt.shop}
              size="large"
              width={width}
              height={width * 1.9}
              whole
            />
          </ScrollView>
        ) : (
          <ReceiptPicture
            receiptId={receipt.receiptId}
            shop={receipt.shop}
            size="large"
            width={width}
            height="100%"
            whole
          />
        )}
      </View>
      {count > 1 ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 16,
            padding: 12,
          }}
        >
          <IconButton
            icon="back"
            label={t.act.previous}
            tone="on-machine"
            disabled={at === 0}
            onPress={() => turn(-1)}
          />
          <Txt variant="small" tone="on-machine" aria-live="polite">
            {t.approval.receiptOf(at + 1, count)}
          </Txt>
          <IconButton
            icon="next"
            label={t.act.next}
            tone="on-machine"
            disabled={at === count - 1}
            onPress={() => turn(1)}
          />
        </View>
      ) : null}
    </View>
  );
}

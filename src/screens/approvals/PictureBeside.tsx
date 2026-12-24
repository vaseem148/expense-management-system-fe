import { useWindowDimensions, View } from 'react-native';

import type { Expense } from '@/api/types';
import { IconButton, Strip, Txt } from '@/design';
import { t } from '@/i18n/texts';
import { ReceiptPicture } from '@/parts/ReceiptPicture';

/** The receipt beside the claim, large enough to read. The arrow keys turn it over, Space shows it over the whole page. */
export function PictureBeside({
  receipts,
  at,
  onAt,
  onLarge,
}: {
  receipts: readonly Expense[];
  at: number;
  onAt: (at: number) => void;
  onLarge: () => void;
}) {
  const receipt = receipts[at] ?? receipts[0]!;
  // As tall as the page allows between its head and the machine at its foot.
  const height = Math.max(320, Math.min(720, useWindowDimensions().height - 340));
  return (
    <View style={{ width: 320, paddingBottom: 24 }}>
      <Strip padded={false} style={{ flex: 1 }}>
        <View style={{ padding: 10, paddingBottom: 6 }}>
          <ReceiptPicture
            key={receipt.id}
            receiptId={receipt.receiptId}
            shop={receipt.merchant}
            size="large"
            width="100%"
            height={height}
            whole
            onPress={onLarge}
          />
        </View>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 6,
            minHeight: 52,
          }}
        >
          <IconButton
            icon="back"
            label={t.act.previous}
            disabled={at === 0}
            onPress={() => onAt(at - 1)}
          />
          <View style={{ flex: 1, minWidth: 0 }} aria-live="polite">
            <Txt variant="strong" align="center" lines={1}>
              {receipt.merchant || t.expenses.noShop}
            </Txt>
            <Txt variant="small" tone="muted" align="center">
              {t.approval.receiptOf(at + 1, receipts.length)}
            </Txt>
          </View>
          <IconButton
            icon="next"
            label={t.act.next}
            disabled={at >= receipts.length - 1}
            onPress={() => onAt(at + 1)}
          />
        </View>
      </Strip>
    </View>
  );
}

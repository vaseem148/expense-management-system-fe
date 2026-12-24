import { View } from 'react-native';

import { Button, Txt } from '@/design';
import { t } from '@/i18n/texts';

/** Below a long list: where one is in it, and the way to the next part. Nothing at all when everything is on the page. */
export function Pager({
  page,
  limit,
  total,
  onPage,
}: {
  page: number;
  limit: number;
  total: number;
  onPage: (page: number) => void;
}) {
  if (total <= limit && page === 1) return null;
  const last = Math.max(1, Math.ceil(total / limit));
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14 }}>
      <Button
        kind="quiet"
        size="small"
        label={t.act.previous}
        disabled={page <= 1}
        onPress={() => onPage(page - 1)}
      />
      <Txt variant="print-small" tone="muted">
        {`${t.number(from)}–${t.number(to)} / ${t.number(total)}`}
      </Txt>
      <Button
        kind="quiet"
        size="small"
        label={t.act.next}
        disabled={page >= last}
        onPress={() => onPage(page + 1)}
      />
    </View>
  );
}

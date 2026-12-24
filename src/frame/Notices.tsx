import { useEffect, useState } from 'react';

import { useConnection } from '@/api/connection';
import { NoticeBar } from '@/design';
import { t } from '@/i18n/texts';

/** One line over every page about the way to the server: no network, back again, waking up. Nothing while all is well. */
export function Notices() {
  const { online, lostAt, waking } = useConnection();
  const [back, setBack] = useState(false);
  const [before, setBefore] = useState(online);
  if (before !== online) {
    setBefore(online);
    setBack(online);
  }
  useEffect(() => {
    if (!back) return;
    const timer = setTimeout(() => setBack(false), 2_000);
    return () => clearTimeout(timer);
  }, [back]);
  if (!online)
    return (
      <NoticeBar
        icon="no-network"
        kind="marker"
        text={lostAt ? t.page.offlineSince(lostAt) : t.page.offline}
      />
    );
  if (waking) return <NoticeBar busy text={t.page.waking} />;
  if (back) return <NoticeBar icon="check" text={t.page.backOnline} />;
  return null;
}

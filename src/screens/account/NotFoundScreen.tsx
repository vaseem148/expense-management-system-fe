import { Page, Problem } from '@/design';
import { go } from '@/frame/paths';
import { t } from '@/i18n/texts';

/** An address that leads nowhere. Pages whose thing is gone show the same strip in their own place. */
export function NotFoundScreen() {
  return (
    <Page head={{ title: t.page.notFoundTitle }}>
      <Problem
        icon="search"
        title={t.page.notFound}
        action={{ label: t.act.backToHome, onPress: () => go('/home', 'replace') }}
      />
    </Page>
  );
}

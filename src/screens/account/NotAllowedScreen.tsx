import type { Role } from '@/api/types';
import { NotAllowed, Page } from '@/design';
import { go } from '@/frame/paths';
import { t } from '@/i18n/texts';

/** A page that is not for this role, opened by its address. The navigation never offers one. */
export function NotAllowedScreen({ title, roles }: { title: string; roles: Role[] }) {
  return (
    <Page head={{ title }}>
      <NotAllowed
        title={t.page.notAllowed(roles)}
        action={{ label: t.act.backToHome, onPress: () => go('/home', 'replace') }}
      />
    </Page>
  );
}

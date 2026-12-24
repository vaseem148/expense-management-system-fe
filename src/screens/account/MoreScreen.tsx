import { useMe } from '@/api/session';
import { Count, Icon, type IconName, Page, Row, Rows, Strip } from '@/design';
import { useCounts } from '@/frame/counts';
import { otherLanguage } from '@/frame/otherLanguage';
import { link } from '@/frame/paths';
import { moreOf, places } from '@/frame/places';
import { t } from '@/i18n/texts';

import { useSignOut } from './useSignOut';

/** The fifth tab of the phone: every page that has no tab of its own, and what belongs to the person. */
export function MoreScreen() {
  const { person } = useMe();
  const counts = useCounts();
  const { leave, question } = useSignOut();
  return (
    <Page
      head={{
        title: t.nav.more,
        subtitle: `${t.pick(person.name)} · ${t.role[person.role]}`,
      }}
    >
      <Strip padded={false}>
        <Rows>
          {moreOf(person.role).map((key) => (
            <Line
              key={key}
              icon={places[key].icon}
              title={t.nav[key]}
              count={counts[key]}
              {...link(`/${key}`)}
            />
          ))}
        </Rows>
      </Strip>
      <Strip padded={false}>
        <Rows>
          <Line icon="settings" title={t.nav.settings} {...link('/settings')} />
          <Line icon="about" title={t.nav.about} {...link('/about')} />
          <Line
            icon="language"
            title={t.nav.otherLanguage}
            onPress={() => void otherLanguage()}
            stays
          />
          <Line icon="sign-out" title={t.nav.signOut} onPress={leave} stays />
        </Rows>
      </Strip>
      {question}
    </Page>
  );
}

function Line({
  icon,
  title,
  count = 0,
  stays = false,
  ...press
}: {
  icon: IconName;
  title: string;
  count?: number;
  /** Does something here instead of leading to another page. */
  stays?: boolean;
  href?: string;
  onPress: () => void;
}) {
  return (
    <Row
      title={title}
      subtitle={count ? t.nav.waiting(count) : undefined}
      leading={<Icon name={icon} />}
      trailing={
        count ? (
          <Count value={count} />
        ) : stays ? null : (
          <Icon name="forward" size={18} tone="muted" />
        )
      }
      {...press}
    />
  );
}

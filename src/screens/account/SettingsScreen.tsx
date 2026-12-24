import { useState } from 'react';
import { View } from 'react-native';

import { useConnection } from '@/api/connection';
import { useReference } from '@/api/reference';
import { useMe } from '@/api/session';
import {
  Avatar,
  Button,
  Page,
  Segments,
  size,
  Strip,
  StripLine,
  Toggle,
  Txt,
  useScreen,
} from '@/design';
import { chooseStill, chooseTheme, useSettings } from '@/device/settings';
import { otherLanguage } from '@/frame/otherLanguage';
import { backTo } from '@/frame/paths';
import { language } from '@/i18n/language';
import { t } from '@/i18n/texts';

import { Part } from './Part';
import { PasswordSheet } from './PasswordSheet';
import { useSignOut } from './useSignOut';

export function SettingsScreen() {
  const me = useMe();
  const { wide } = useScreen();
  const online = useConnection((connection) => connection.online);
  const { theme, still } = useSettings();
  const { leave, question } = useSignOut();
  const [changing, setChanging] = useState(false);
  return (
    <Page
      width={size.reading}
      head={{
        title: t.settings.title,
        // On a wide screen the page is reached from the menu of the rail, which stays where it is.
        ...(wide ? null : backToMore),
      }}
    >
      <Strip>
        <You />
        <Part title={t.settings.look}>
          <Segments
            label={t.settings.look}
            value={theme}
            onChange={chooseTheme}
            items={[
              { value: 'light', label: t.settings.light, icon: 'sun' },
              { value: 'dark', label: t.settings.dark, icon: 'moon' },
              { value: 'system', label: wide ? t.settings.likeDevice : t.settings.likePhone },
            ]}
          />
          <Toggle
            label={t.settings.lessMotion}
            hint={t.settings.lessMotionHint}
            value={still}
            onChange={chooseStill}
          />
        </Part>
        <Part title={t.settings.language}>
          <Segments
            label={t.settings.language}
            value={language}
            onChange={(wanted) => wanted !== language && void otherLanguage()}
            items={[
              { value: 'en', label: t.settings.english },
              { value: 'ar', label: t.settings.arabic },
            ]}
          />
        </Part>
        {/* The people of the demo have no password. */}
        {me.demo ? null : (
          <Part title={t.settings.password}>
            <View className="items-start">
              <Button
                kind="quiet"
                label={t.settings.changePassword}
                disabled={!online}
                reason={t.page.needsNetwork}
                onPress={() => setChanging(true)}
              />
            </View>
          </Part>
        )}
        <Part title={t.nav.account}>
          <View className="items-start">
            <Button kind="quiet" icon="sign-out" label={t.nav.signOut} onPress={leave} />
          </View>
        </Part>
      </Strip>
      {question}
      {changing ? <PasswordSheet onClose={() => setChanging(false)} /> : null}
    </Page>
  );
}

const backToMore = {
  back: { label: t.act.backTo(t.nav.more), onPress: () => backTo('/more') },
};

function You() {
  const { person } = useMe();
  const department = useReference().department(person.departmentId);
  const name = t.pick(person.name);
  return (
    <Part first title={t.settings.you}>
      <View className="flex-row items-center gap-4 pb-1">
        <Avatar name={name} size={56} />
        <View className="flex-1">
          <Txt variant="strong">{name}</Txt>
          <Txt tone="muted">{t.pick(person.jobTitle)}</Txt>
        </View>
      </View>
      <View>
        <StripLine label={t.settings.email} value={person.email} />
        {department ? <StripLine label={t.settings.department} value={t.pick(department)} /> : null}
        <StripLine
          label={t.settings.bankAccount}
          value={person.ibanEnd ? t.settings.accountEnd(person.ibanEnd) : undefined}
          missing={t.settings.noAccount}
        />
      </View>
    </Part>
  );
}

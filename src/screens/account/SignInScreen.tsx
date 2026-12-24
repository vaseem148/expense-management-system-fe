import { View } from 'react-native';

import type { Role } from '@/api/types';
import { Button, Page, size, Slot, Strip, Txt } from '@/design';
import { backTo } from '@/frame/paths';
import { t } from '@/i18n/texts';

import { Refusal } from './Refusal';
import { SignInForm } from './SignInForm';
import { useDoor } from './useDoor';

const doors: Role[][] = [
  ['employee', 'manager'],
  ['finance', 'admin'],
];

export function SignInScreen() {
  const door = useDoor();
  return (
    <Page
      ground="counter"
      width={size.panel}
      head={{
        title: t.signIn.title,
        back: { label: t.act.backTo(t.app.name), onPress: () => backTo('/') },
      }}
    >
      <View>
        <Slot />
        <Strip>
          <View className="pb-2 pt-3">
            <SignInForm />
          </View>
        </Strip>
      </View>
      <View className="gap-3">
        <Txt tone="on-counter">{t.signIn.noAccount}</Txt>
        {doors.map((row) => (
          <View key={row[0]} className="flex-row gap-3">
            {row.map((role) => (
              <Button
                key={role}
                kind="quiet"
                grow
                label={t.role[role]}
                busy={door.opening === role}
                disabled={door.opening !== null && door.opening !== role}
                onPress={() => void door.enter(role)}
              />
            ))}
          </View>
        ))}
        <Refusal problem={door.problem} />
      </View>
    </Page>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';

import type { Problem } from '@/api/problem';
import { isProblem, signInToDemo, useSession } from '@/api/session';
import type { Role } from '@/api/types';
import {
  Button,
  Icon,
  IconButton,
  type IconName,
  Page,
  Roll,
  Slot,
  Strip,
  TextLink,
  Txt,
  useDark,
  useInsets,
  useScreen,
  Wordmark,
} from '@/design';
import { chooseTheme } from '@/device/settings';
import { otherLanguage } from '@/frame/otherLanguage';
import { link } from '@/frame/paths';
import { t } from '@/i18n/texts';

import { SampleReceipt } from './SampleReceipt';

const doors: { role: Role; icon: IconName }[] = [
  { role: 'employee', icon: 'capture' },
  { role: 'manager', icon: 'approve' },
  { role: 'finance', icon: 'vat' },
  { role: 'admin', icon: 'rule' },
];

/** No single word alone in the last line. Only browsers know it. */
const balanced = Platform.OS === 'web' ? ({ textWrap: 'balance' } as object) : null;

/** The first page: four doors, each opens the company with one click. */
export function WelcomeScreen() {
  const { wide, width } = useScreen();
  const insets = useInsets();
  const [failed, setFailed] = useState<{ role: Role; problem: Problem } | null>(null);
  const alive = useRef(true);
  useEffect(() => {
    if (Platform.OS === 'web') document.title = t.app.welcomeTitle;
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  async function enter(role: Role) {
    setFailed(null);
    try {
      await signInToDemo(role);
    } catch (error) {
      if (alive.current && isProblem(error)) setFailed({ role, problem: error });
    }
  }

  const rows = wide ? [doors] : [doors.slice(0, 2), doors.slice(2)];
  const main = (
    <View style={{ gap: wide ? 36 : 24 }}>
      <View style={{ gap: wide ? 16 : 10, maxWidth: 640 }}>
        <Txt
          variant="display"
          tone="on-counter"
          level={1}
          style={[{ outlineWidth: 0 }, balanced]}
          {...(Platform.OS === 'web' ? { id: 'content', tabIndex: -1 } : null)}
        >
          {t.welcome.headline}
        </Txt>
        <Txt tone="on-counter" style={{ maxWidth: 520 }}>
          {t.welcome.text}
        </Txt>
      </View>
      <View role="group" aria-label={t.welcome.doors} style={{ gap: 18 }}>
        {rows.map((row) => (
          <View key={row[0]!.role}>
            <Slot />
            <View style={{ flexDirection: 'row', gap: wide ? 12 : 10, paddingHorizontal: 10 }}>
              {row.map(({ role, icon }) => (
                <Door key={role} role={role} icon={icon} onPress={() => void enter(role)} />
              ))}
            </View>
          </View>
        ))}
        {failed ? (
          <View role="alert" style={{ gap: 10, alignItems: 'flex-start' }}>
            <Txt variant="strong" tone="on-counter">
              {failed.problem.open ? t.welcome.failed : t.problem(failed.problem)}
            </Txt>
            <Button
              kind="quiet"
              size="small"
              label={t.act.tryAgain}
              onPress={() => void enter(failed.role)}
            />
          </View>
        ) : null}
      </View>
      <View style={{ gap: 10 }}>
        <Txt variant="small" tone="on-counter">
          {t.welcome.note}
        </Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 24, rowGap: 12 }}>
          <TextLink label={t.welcome.withEmail} tone="on-counter" {...link('/sign-in')} />
          <TextLink label={t.nav.about} tone="on-counter" {...link('/about')} />
        </View>
      </View>
    </View>
  );

  return (
    <Page ground="counter">
      <View style={{ paddingTop: insets.top + (wide ? 28 : 10), gap: wide ? 0 : 26, flexGrow: 1 }}>
        <TopLine />
        {wide ? (
          <View style={{ flexDirection: 'row', flexGrow: 1, gap: 56, alignItems: 'stretch' }}>
            <View style={{ flex: 1, justifyContent: 'center', paddingVertical: 32 }}>{main}</View>
            {/* The strip comes out of the lower edge of the page. */}
            <View style={{ width: width < 1100 ? 300 : 360, marginBottom: -56 }}>
              <SampleReceipt />
            </View>
          </View>
        ) : (
          main
        )}
      </View>
    </Page>
  );
}

function TopLine() {
  const dark = useDark();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Wordmark name={t.app.name} tone="on-counter" size={32} />
      <View style={{ flex: 1 }} />
      <Button
        kind="plain"
        size="small"
        label={t.nav.otherLanguage}
        onPress={() => void otherLanguage()}
      />
      <IconButton
        icon={dark ? 'sun' : 'moon'}
        label={dark ? t.nav.light : t.nav.dark}
        tone="on-counter"
        onPress={() => chooseTheme(dark ? 'light' : 'dark')}
      />
    </View>
  );
}

/** A small strip that hangs from the machine. One click signs in; until the door is open the others wait. */
function Door({ role, icon, onPress }: { role: Role; icon: IconName; onPress: () => void }) {
  const opening = useSession((session) => session.opening);
  const mine = opening === role;
  const { title, text } = t.welcome.door[role];
  return (
    <Pressable
      role="button"
      onPress={onPress}
      disabled={opening !== null}
      aria-busy={mine}
      aria-label={mine ? t.welcome.opening : `${title}. ${text}`}
      className="web:hover:translate-y-1 web:transition-transform motion-reduce:transform-none active:opacity-80"
      style={{ flex: 1, minWidth: 0, opacity: opening && !mine ? 0.55 : 1 }}
    >
      <Strip padded={false} style={{ flex: 1 }}>
        <View style={{ padding: 14, paddingTop: 20, gap: 6, flexGrow: 1 }}>
          {mine ? <Roll size={26} /> : <Icon name={icon} size={26} />}
          <Txt variant="heading">{title}</Txt>
          <Txt variant="small" tone="muted">
            {mine ? t.welcome.opening : text}
          </Txt>
        </View>
      </Strip>
    </Pressable>
  );
}

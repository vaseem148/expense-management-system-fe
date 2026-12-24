import { Redirect, type Href } from 'expo-router';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';

import { useMe, useSession } from '@/api/session';
import { chooseTheme } from '@/device/settings';
import { Frame, FrameContext, type Place, useDark, useScreen } from '@/design';
import { t } from '@/i18n/texts';
import { NotAllowedScreen } from '@/screens/account/NotAllowedScreen';
import { SessionOver } from '@/screens/account/SessionOver';
import { useSignOut } from '@/screens/account/useSignOut';

import { useCounts } from './counts';
import { useKeys } from './keys';
import { KeysSheet } from './KeysSheet';
import { Notices } from './Notices';
import { otherLanguage } from './otherLanguage';
import { follow, go, to, usePath } from './paths';
import { HiddenContext } from './hidden';
import { placeOf, places, type PlaceKey, railOf, tabsOf } from './places';

/** Pages that nobody has to sign in for. */
const open = new Set(['/', '/sign-in', '/about', '/gallery']);
/** Pages that stand alone, without navigation. */
const alone = new Set(['/', '/sign-in', '/gallery']);

/**
 * Stands around all pages. Decides who may see what: without a session every page behind the sign-in leads to the welcome page, with one
 * the welcome page leads home; a page that is not for this role says so and stays in its frame.
 */
export function AppFrame({ children }: { children: ReactNode }) {
  const path = usePath();
  const phase = useSession((session) => session.phase);
  useEffect(() => follow(path), [path]);
  const elsewhere =
    phase === 'out'
      ? open.has(path)
        ? null
        : '/'
      : path === '/' || path === '/sign-in'
        ? '/home'
        : null;
  if (elsewhere)
    return (
      <>
        <HiddenContext value={true}>{children}</HiddenContext>
        <Redirect href={to(elsewhere) as Href} />
      </>
    );
  if (phase === 'out' || alone.has(path)) return <Ground>{children}</Ground>;
  return (
    <>
      <Navigation path={path}>{children}</Navigation>
      {phase === 'over' ? <SessionOver /> : null}
    </>
  );
}

function Ground({ children }: { children: ReactNode }) {
  return (
    <View style={{ flex: 1 }}>
      <Notices />
      <View style={{ flex: 1, minHeight: 0 }}>
        <FrameContext value={{ tabs: null, name: t.app.name }}>{children}</FrameContext>
      </View>
    </View>
  );
}

function Navigation({ path, children }: { path: string; children: ReactNode }) {
  const me = useMe();
  const { wide } = useScreen();
  const dark = useDark();
  const { role } = me.person;
  const counts = useCounts();
  const { leave, question } = useSignOut();
  const [keysShown, setKeysShown] = useState(false);
  const place = placeOf(path);
  useTitleFocus(path);
  useKeys({
    n: () => go('/capture'),
    'g h': () => go('/home'),
    'g e': () => go('/expenses'),
    'g c': () => go('/claims'),
    'g a': () => places.approvals.may.includes(role) && go('/approvals'),
    'g b': () => places.budgets.may.includes(role) && go('/budgets'),
    '?': () => setKeysShown(true),
    '؟': () => setKeysShown(true),
  });

  const entry = (key: PlaceKey): Place => ({
    key,
    label: t.nav[key],
    icon: places[key].icon,
    href: to(`/${key}`),
    ...(counts[key] ? { count: counts[key], counted: t.nav.waiting(counts[key]) } : null),
  });
  const tabs = tabsOf[role];
  // On the phone a page without a tab of its own belongs to "More"; expenses and claims share one; the camera is no tab.
  const tab =
    tabs.find((key) => key === place) ??
    (place === 'claims' && tabs.includes('expenses')
      ? 'expenses'
      : path.startsWith('/capture')
        ? ''
        : 'more');

  return (
    <Frame
      name={t.app.name}
      label={t.nav.label}
      skip={t.nav.skip}
      tabs={tabs.map(entry)}
      groups={railOf(role).map((group) => group.map(entry))}
      active={wide ? (place ?? '') : tab}
      onGo={(key) => go(`/${key}`)}
      capture={{ label: t.nav.capture, href: to('/capture'), onPress: () => go('/capture') }}
      person={{ name: t.pick(me.person.name), role: t.role[role] }}
      menu={[
        {
          key: 'settings',
          label: t.nav.settings,
          icon: 'settings',
          onPress: () => go('/settings'),
        },
        { key: 'about', label: t.nav.about, icon: 'about', onPress: () => go('/about') },
        {
          key: 'language',
          label: t.nav.otherLanguage,
          icon: 'language',
          onPress: () => void otherLanguage(),
        },
        {
          key: 'theme',
          label: dark ? t.nav.light : t.nav.dark,
          icon: dark ? 'sun' : 'moon',
          onPress: () => chooseTheme(dark ? 'light' : 'dark'),
        },
        // Whoever holds a phone has no keys to press.
        ...(wide && Platform.OS === 'web'
          ? [
              {
                key: 'keys',
                label: t.keys.title,
                icon: 'keyboard' as const,
                onPress: () => setKeysShown(true),
              },
            ]
          : []),
        {
          key: 'sign-out',
          label: t.nav.signOut,
          icon: 'sign-out',
          onPress: leave,
        },
      ]}
    >
      <Notices />
      <View style={{ flex: 1, minHeight: 0 }}>
        {place && !places[place].may.includes(role) ? (
          <>
            <NotAllowedScreen title={t.nav[place]} roles={places[place].may} />
            <HiddenContext value={true}>{children}</HiddenContext>
          </>
        ) : (
          children
        )}
      </View>
      {question}
      <KeysSheet open={keysShown} me={me} onClose={() => setKeysShown(false)} />
    </Frame>
  );
}

/** After moving to another page a screen reader and the keyboard start at its title, not in the navigation. */
function useTitleFocus(path: string): void {
  const first = useRef(true);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    if (first.current) {
      first.current = false;
      return;
    }
    // A page that has put the focus into a field of its own knows better.
    if (document.activeElement?.closest('[role="main"], [role="dialog"]')) return;
    document.getElementById('content')?.focus({ preventScroll: true });
  }, [path]);
}

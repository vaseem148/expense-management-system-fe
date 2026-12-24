import {
  type ComponentRef,
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import {
  type GestureResponderEvent,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  type Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { reportBar } from './bars';
import { Avatar, Count } from './data';
import { Icon } from './icon';
import type { IconName } from './icons';
import { Mark, Wordmark } from './mark';
import { Hidden } from './paper';
import { IconButton, Key } from './press';
import { useColors, useDesign, useScreen, webDir } from './provider';
import { Txt } from './text';
import { floating, radius, size as sizes } from './tokens';

const none = { top: 0, bottom: 0, left: 0, right: 0 };
export const useInsets = () => useContext(SafeAreaInsetsContext) ?? none;

/** A real link in the browser (middle click, copy address), a press on the phone. */
function linkTo(href: string | undefined, go: () => void): object {
  if (Platform.OS !== 'web' || !href) return { role: 'link', onPress: go };
  return {
    href,
    onPress: (event: GestureResponderEvent) => {
      const click = event.nativeEvent as unknown as MouseEvent;
      if (click.metaKey || click.ctrlKey || click.shiftKey) return;
      event.preventDefault();
      go();
    },
  };
}

const current = (active: boolean): object => (active ? { 'aria-current': 'page' } : {});

export type Place = {
  key: string;
  label: string;
  icon: IconName;
  /** What waits for this person there. */
  count?: number;
  /** The count in words, read aloud: "7 wait for you". */
  counted?: string;
  href?: string;
};

export type Capture = { label: string; href?: string; onPress: () => void };

/** The machine at the bottom of the phone: four places, in the middle the button that everything is about. */
export function MachineBar({
  label,
  places,
  active,
  onGo,
  capture,
}: {
  /** What this is, for the screen reader: "Main navigation". */
  label?: string;
  /** Exactly four. */
  places: readonly Place[];
  active: string;
  onGo: (key: string) => void;
  capture: Capture;
}) {
  const colors = useColors();
  const insets = useInsets();
  const tab = (place: Place) => {
    const here = place.key === active;
    return (
      <Pressable
        key={place.key}
        {...linkTo(place.href, () => onGo(place.key))}
        {...current(here)}
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 }}
      >
        <View
          aria-hidden
          style={{
            position: 'absolute',
            top: 0,
            width: 22,
            height: 3,
            borderBottomLeftRadius: 3,
            borderBottomRightRadius: 3,
            backgroundColor: here ? colors.flamingo : 'transparent',
          }}
        />
        <View>
          <Icon name={place.icon} size={23} tone={here ? 'on-machine' : 'machine-muted'} />
          {place.count ? (
            <View style={{ position: 'absolute', top: -5, start: 13 }}>
              <Count value={place.count} />
            </View>
          ) : null}
        </View>
        <Txt variant="tiny" tone={here ? 'on-machine' : 'machine-muted'} lines={1}>
          {place.label}
        </Txt>
        {place.counted ? <Hidden text={`, ${place.counted}`} /> : null}
      </Pressable>
    );
  };
  return (
    <View
      role="navigation"
      aria-label={label}
      style={{ backgroundColor: colors.machine, paddingBottom: insets.bottom }}
    >
      <View
        aria-hidden
        style={{
          position: 'absolute',
          top: -24,
          left: 0,
          right: 0,
          alignItems: 'center',
          pointerEvents: 'none',
        }}
      >
        <View
          style={{ width: 84, height: 60, borderRadius: 30, backgroundColor: colors.machine }}
        />
      </View>
      <View style={{ flexDirection: 'row', height: sizes.bar }}>
        {places.slice(0, 2).map(tab)}
        <View style={{ width: 84, alignItems: 'center' }}>
          <Pressable
            {...linkTo(capture.href, capture.onPress)}
            aria-label={capture.label}
            style={({ pressed }) => ({
              marginTop: -14,
              width: 66,
              height: 60,
              borderRadius: radius.capture,
              backgroundColor: pressed ? colors['flamingo-press'] : colors.flamingo,
              alignItems: 'center',
              justifyContent: 'center',
              transform: [{ scale: pressed ? 0.96 : 1 }],
            })}
          >
            <Icon name="capture" size={29} tone="on-flamingo" weight={2} />
          </Pressable>
        </View>
        {places.slice(2, 4).map(tab)}
      </View>
    </View>
  );
}

export type MenuItem = { key: string; label: string; icon: IconName; onPress: () => void };

/** The machine at the side of a wide screen. */
export function Rail({
  name,
  label,
  groups,
  active,
  onGo,
  capture,
  captureKey = 'N',
  person,
  menu,
}: {
  /** The name of the app in the language of the page. */
  name: string;
  /** What this is, for the screen reader: "Main navigation". */
  label: string;
  groups: readonly (readonly Place[])[];
  active: string;
  onGo: (key: string) => void;
  capture: Capture;
  captureKey?: string;
  person: { name: string; role: string };
  menu: readonly MenuItem[];
}) {
  const colors = useColors();
  const { fullRail } = useScreen();
  const { dir } = useDesign();
  const [open, setOpen] = useState(false);
  const [over, setOver] = useState<string | null>(null);
  const width = fullRail ? sizes.rail : sizes.railSmall;
  return (
    <View
      role="navigation"
      aria-label={label}
      {...{ dataSet: { machine: 'true' } }}
      style={{ width, backgroundColor: colors.machine, paddingVertical: 20, paddingHorizontal: 12 }}
    >
      <View
        style={{
          paddingHorizontal: fullRail ? 8 : 0,
          alignItems: fullRail ? 'flex-start' : 'center',
        }}
      >
        {fullRail ? <Wordmark name={name} size={34} tone="on-machine" /> : <Mark size={36} />}
      </View>
      <Pressable
        {...linkTo(capture.href, capture.onPress)}
        aria-label={fullRail ? undefined : capture.label}
        style={({ pressed }) => ({
          marginTop: 22,
          marginBottom: 14,
          height: 50,
          borderRadius: radius.button,
          backgroundColor: pressed ? colors['flamingo-press'] : colors.flamingo,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
        })}
      >
        <Icon name="capture" size={22} tone="on-flamingo" weight={2} />
        {fullRail ? (
          <>
            <Txt variant="strong" tone="on-flamingo" style={{ fontFamily: 'Cairo-700' }}>
              {capture.label}
            </Txt>
            <Key label={captureKey} tone="on-flamingo" />
          </>
        ) : null}
      </Pressable>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 0 }}>
        {groups.map((group, at) => (
          <View key={at}>
            {at > 0 ? (
              <View
                aria-hidden
                style={{ height: 1, margin: 10, backgroundColor: colors['machine-line'] }}
              />
            ) : null}
            {group.map((place) => {
              const here = place.key === active;
              return (
                <Pressable
                  key={place.key}
                  {...linkTo(place.href, () => onGo(place.key))}
                  {...current(here)}
                  aria-label={
                    fullRail ? undefined : [place.label, place.counted].filter(Boolean).join(', ')
                  }
                  onHoverIn={() => setOver(place.key)}
                  onHoverOut={() => setOver(null)}
                  style={{
                    height: 44,
                    borderRadius: 12,
                    paddingHorizontal: 12,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: fullRail ? 'flex-start' : 'center',
                    gap: 12,
                    backgroundColor:
                      here || over === place.key ? colors['machine-line'] : 'transparent',
                  }}
                >
                  <View>
                    <Icon
                      name={place.icon}
                      size={21}
                      tone={here ? 'flamingo' : 'machine-muted'}
                      weight={here ? 2 : 1.75}
                    />
                    {!fullRail && place.count ? (
                      <View style={{ position: 'absolute', top: -7, start: 12 }}>
                        <Count value={place.count} />
                      </View>
                    ) : null}
                  </View>
                  {fullRail ? (
                    <>
                      <Txt
                        variant="strong"
                        tone={here ? 'on-machine' : 'machine-muted'}
                        lines={1}
                        style={{ flex: 1, fontFamily: here ? 'Cairo-700' : 'Cairo-500' }}
                      >
                        {place.label}
                      </Txt>
                      {place.count ? <Count value={place.count} /> : null}
                      {place.counted ? <Hidden text={`, ${place.counted}`} /> : null}
                    </>
                  ) : null}
                  {!fullRail && over === place.key ? (
                    <View
                      aria-hidden
                      style={{
                        position: 'absolute',
                        start: 60,
                        backgroundColor: colors.machine,
                        borderRadius: 8,
                        paddingHorizontal: 10,
                        paddingVertical: 5,
                        zIndex: 10,
                      }}
                    >
                      <Txt variant="small" tone="on-machine">
                        {place.label}
                      </Txt>
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        ))}
      </ScrollView>
      <Pressable
        role="button"
        aria-label={fullRail ? undefined : `${person.name}, ${person.role}`}
        aria-expanded={open}
        onPress={() => setOpen(true)}
        style={{
          marginTop: 12,
          minHeight: 52,
          borderRadius: 12,
          paddingHorizontal: fullRail ? 8 : 0,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: fullRail ? 'flex-start' : 'center',
          gap: 10,
        }}
      >
        <Avatar name={person.name} size={36} on="machine" />
        {fullRail ? (
          <View style={{ flex: 1 }}>
            <Txt variant="small" tone="on-machine" lines={1} style={{ fontFamily: 'Cairo-700' }}>
              {person.name}
            </Txt>
            <Txt variant="tiny" tone="machine-muted" lines={1}>
              {person.role}
            </Txt>
          </View>
        ) : null}
        {fullRail ? <Icon name="up" size={16} tone="machine-muted" /> : null}
      </Pressable>
      <Modal transparent visible={open} onRequestClose={() => setOpen(false)}>
        <View {...webDir(dir)} style={{ flex: 1, direction: dir }}>
          <Pressable
            aria-hidden
            tabIndex={-1}
            onPress={() => setOpen(false)}
            style={{ position: 'absolute', top: 0, bottom: 0, start: 0, end: 0 }}
          />
          <View
            role="menu"
            style={{
              position: 'absolute',
              bottom: 84,
              start: 12,
              width: 240,
              padding: 6,
              borderRadius: 16,
              backgroundColor: colors.paper,
              boxShadow: floating,
            }}
          >
            {menu.map((item) => (
              <Pressable
                key={item.key}
                role="menuitem"
                onPress={() => {
                  setOpen(false);
                  item.onPress();
                }}
                className="web:hover:bg-sunken active:bg-sunken"
                style={{
                  height: 44,
                  borderRadius: 10,
                  paddingHorizontal: 12,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <Icon name={item.icon} size={19} />
                <Txt variant="strong">{item.label}</Txt>
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>
    </View>
  );
}

/** What stands around a page. A page that stands alone gets the name of the app from here, for the title of its tab. */
export const FrameContext = createContext<{ tabs: ReactNode; name: string }>({
  tabs: null,
  name: '',
});

/**
 * Stands once around all pages with navigation: on a wide screen it draws the rail beside them, on the phone each `Page`
 * puts the tab bar below itself (unless it has buttons of its own).
 */
export function Frame({
  tabs,
  skip,
  children,
  ...rail
}: {
  /** The four places on the phone. */
  tabs: readonly Place[];
  /** "Skip to the content" */
  skip: string;
  children: ReactNode;
} & Parameters<typeof Rail>[0]) {
  const { wide } = useScreen();
  const bar = (
    <MachineBar
      label={rail.label}
      places={tabs}
      active={rail.active}
      onGo={rail.onGo}
      capture={rail.capture}
    />
  );
  return (
    <FrameContext.Provider value={{ tabs: wide ? null : bar, name: rail.name }}>
      <View className="bg-page" style={{ flex: 1, flexDirection: 'row' }}>
        {wide && Platform.OS === 'web' ? <Skip label={skip} /> : null}
        {wide ? <Rail {...rail} /> : null}
        <View style={{ flex: 1, minWidth: 0 }}>{children}</View>
      </View>
    </FrameContext.Provider>
  );
}

function Skip({ label }: { label: string }) {
  const colors = useColors();
  const [seen, setSeen] = useState(false);
  return (
    <Pressable
      {...linkTo('#content', () => document.getElementById('content')?.focus())}
      onFocus={() => setSeen(true)}
      onBlur={() => setSeen(false)}
      style={{
        position: 'absolute',
        top: seen ? 12 : -80,
        start: 12,
        zIndex: 50,
        padding: 12,
        borderRadius: 12,
        backgroundColor: colors.flamingo,
      }}
    >
      <Txt variant="strong" tone="on-flamingo">
        {label}
      </Txt>
    </Pressable>
  );
}

export type PageHeadProps = {
  title: string;
  /** One line below the title. */
  subtitle?: string;
  /** Where the arrow leads, for the screen reader: "Back to claims". */
  back?: { label: string; onPress: () => void };
  /** Buttons at the end of the title. */
  actions?: ReactNode;
  /** Segments, search, filters: they stand on the counter too. */
  children?: ReactNode;
};

/** The top of a page: the title on the counter. */
export function PageHead({ title, subtitle, back, actions, children }: PageHeadProps) {
  const { wide } = useScreen();
  const insets = useInsets();
  const { name } = useContext(FrameContext);
  const heading = useRef<ComponentRef<typeof Text>>(null);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    document.title = name ? `${title} · ${name}` : title;
  }, [title, name]);
  useEffect(() => {
    if (Platform.OS !== 'web' || document.activeElement !== document.body) return;
    (heading.current as unknown as HTMLElement | null)?.focus({ preventScroll: true });
  }, []);
  return (
    <View style={{ paddingTop: insets.top + (wide ? 28 : 12), gap: wide ? 14 : 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 }}>
        {back ? (
          <View style={{ marginStart: -10 }}>
            <IconButton icon="back" label={back.label} onPress={back.onPress} tone="on-counter" />
          </View>
        ) : null}
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt
            ref={heading}
            variant="title"
            tone="on-counter"
            level={1}
            lines={2}
            {...(Platform.OS === 'web' ? { id: 'content', tabIndex: -1 } : null)}
            style={{ outlineWidth: 0 }}
          >
            {title}
          </Txt>
          {subtitle ? (
            <Txt variant="small" tone="on-counter">
              {subtitle}
            </Txt>
          ) : null}
        </View>
        {actions}
      </View>
      {children}
    </View>
  );
}

/**
 * The machine with the buttons of a page: on the phone in the place of the tabs, on a wide screen a black bar at its foot.
 * Buttons in it: one `machine`, the others `machine-quiet`.
 */
export function ActionBar({ children, note }: { children: ReactNode; note?: ReactNode }) {
  const colors = useColors();
  const { wide } = useScreen();
  const insets = useInsets();
  const window = useWindowDimensions().height;
  const id = useId();
  const bar = useRef<ComponentRef<typeof View>>(null);
  // The browser calls this too when the page is hidden: then the bar has no height.
  const measure = () =>
    bar.current?.measureInWindow((_left, top, _width, height) =>
      reportBar(id, height > 0 ? window - top : null),
    );
  useEffect(() => () => reportBar(id, null), [id]);
  return (
    <View
      ref={bar}
      onLayout={measure}
      {...{ dataSet: { machine: 'true' } }}
      style={[
        { backgroundColor: colors.machine, gap: 8, paddingHorizontal: 12, paddingTop: 12 },
        wide
          ? { borderRadius: 20, paddingBottom: 12, marginHorizontal: 32, marginBottom: 20 }
          : { paddingBottom: Math.max(12, insets.bottom) },
      ]}
    >
      {note}
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>{children}</View>
    </View>
  );
}

/**
 * One page: the counter with the title, the paper over its edge, the machine below. `ground="counter"` makes the counter fill the
 * whole page (home on the phone, capture, welcome).
 */
export function Page({
  head,
  ground = 'page',
  notice,
  actions,
  width = sizes.content,
  scroll = true,
  lap = true,
  children,
}: {
  head?: PageHeadProps;
  ground?: 'page' | 'counter';
  /** A `NoticeBar` over everything. */
  notice?: ReactNode;
  /** The `ActionBar` of this page. Without it the phone shows the tabs. */
  actions?: ReactNode;
  /** Widest content on a wide screen. */
  width?: number;
  /** Off for pages that scroll in parts (a list with the thing beside it). */
  scroll?: boolean;
  /** The first thing is paper and lies over the edge of the counter. Off when the page begins with a title or with bare text. */
  lap?: boolean;
  children?: ReactNode;
}) {
  const { wide } = useScreen();
  const { tabs } = useContext(FrameContext);
  const edge = wide ? 32 : 12;
  const over = head && lap ? (wide ? 44 : 22) : 0;
  const inner = { width: '100%', maxWidth: width + 2 * edge, alignSelf: 'center' } as const;
  const content = (
    <>
      {head ? (
        <View className="bg-counter" style={{ paddingBottom: over + (wide ? 22 : 14) }}>
          <View style={[inner, { paddingHorizontal: wide ? edge : 20 }]}>
            <PageHead {...head} />
          </View>
        </View>
      ) : null}
      <View
        style={[
          inner,
          {
            paddingHorizontal: edge,
            marginTop: head && !lap ? (wide ? 28 : 18) : -over,
            paddingBottom: actions ? 24 : 56,
            gap: wide ? 28 : 24,
          },
          scroll ? { flexGrow: 1 } : { flex: 1, minHeight: 0 },
        ]}
      >
        {children}
      </View>
    </>
  );
  return (
    <View className={ground === 'counter' ? 'bg-counter' : 'bg-page'} style={{ flex: 1 }}>
      {notice}
      <View role="main" style={{ flex: 1, minHeight: 0 }}>
        {scroll ? (
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ flexGrow: 1 }}
            keyboardShouldPersistTaps="handled"
          >
            {content}
          </ScrollView>
        ) : (
          <View style={{ flex: 1, minHeight: 0 }}>{content}</View>
        )}
        {actions}
      </View>
      {actions ? null : tabs}
    </View>
  );
}

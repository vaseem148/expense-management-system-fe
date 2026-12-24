import { useLocalSearchParams } from 'expo-router';
import { type ReactNode, useEffect, useState } from 'react';
import { View } from 'react-native';

import type { Language } from '../dates';
import { Frame, Page, type Place } from '../frame';
import { Toasts } from '../over';
import { Section } from '../paper';
import { Button, FilterChips } from '../press';
import { DesignProvider, DirectionScope, setTheme, useDark, useDesignFonts } from '../provider';
import { Input, Over, Press, Signs } from './basics';
import { Data, Findings, Paper, States } from './contents';
import { Charts, Machine } from './numbers';
import { type Words, words } from './words';

/**
 * Every component in every state. The address can say how it starts, so that all four forms can be photographed:
 * /gallery?lang=ar&theme=dark&still=1&only=charts
 */
export function Gallery() {
  const ready = useDesignFonts();
  const start = useLocalSearchParams<{
    lang?: string;
    theme?: string;
    still?: string;
    only?: string;
  }>();
  const [language, setLanguage] = useState<Language>(start.lang === 'ar' ? 'ar' : 'en');
  const [still, setStill] = useState(start.still === '1');
  const { theme } = start;
  useEffect(() => {
    if (theme === 'dark' || theme === 'light') setTheme(theme);
  }, [theme]);
  if (!ready) return null;
  return (
    <DesignProvider language={language} still={still}>
      <DirectionScope language={language}>
        <Toasts>
          <Board
            key={language}
            w={words[language]}
            only={start.only}
            still={still}
            onStill={() => setStill(!still)}
            onLanguage={() => setLanguage(language === 'ar' ? 'en' : 'ar')}
          />
        </Toasts>
      </DirectionScope>
    </DesignProvider>
  );
}

function Board({
  w,
  only,
  still,
  onStill,
  onLanguage,
}: {
  w: Words;
  only: string | undefined;
  still: boolean;
  onStill: () => void;
  onLanguage: () => void;
}) {
  const dark = useDark();
  const [active, setActive] = useState('home');
  const names = Object.keys(w.sections) as (keyof Words['sections'])[];
  const [shown, setShown] = useState<'all' | (typeof names)[number]>(
    names.find((name) => name === only) ?? 'all',
  );
  const place = (key: string, icon: Place['icon'], label: string, count?: number): Place => ({
    key,
    icon,
    label,
    ...(count ? { count, counted: w.wait(count) } : null),
  });
  const home = place('home', 'home', w.home);
  const expenses = place('expenses', 'expense', w.expenses);
  const approvals = place('approvals', 'approve', w.approvals, 7);
  const tabs = [home, expenses, approvals, place('more', 'more', w.more)];
  const parts: Record<(typeof names)[number], ReactNode> = {
    signs: <Signs w={w} />,
    strips: <Paper w={w} />,
    findings: <Findings w={w} />,
    press: <Press w={w} />,
    input: <Input w={w} />,
    over: <Over w={w} />,
    states: <States w={w} />,
    data: <Data w={w} />,
    charts: <Charts w={w} />,
    machine: <Machine w={w} places={tabs} />,
  };
  return (
    <Frame
      tabs={tabs}
      skip={w.skip}
      name={w.name}
      label={w.nav}
      active={active}
      onGo={setActive}
      capture={{ label: w.add, onPress: () => undefined }}
      person={{ name: w.person, role: w.role }}
      groups={[
        [home, expenses, place('claims', 'claim', w.claims), approvals],
        [
          place('cards', 'card', w.cards, 12),
          place('budgets', 'budget', w.budgets),
          place('vat', 'vat', w.vat),
          place('payments', 'payment', w.payments),
        ],
        [
          place('rules', 'rule', w.rules),
          place('people', 'people', w.people),
          place('activity', 'activity', w.activity),
        ],
      ]}
      menu={[
        { key: 'settings', label: w.settings, icon: 'settings', onPress: () => undefined },
        { key: 'about', label: w.about, icon: 'about', onPress: () => undefined },
        { key: 'out', label: w.signOut, icon: 'sign-out', onPress: () => undefined },
      ]}
    >
      <Page
        lap={false}
        head={{
          title: w.title,
          subtitle: w.subtitle,
          back: { label: w.back, onPress: () => undefined },
          children: (
            <View style={{ gap: 12 }}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                <Button
                  size="small"
                  icon={dark ? 'sun' : 'moon'}
                  label={dark ? w.light : w.dark}
                  onPress={() => setTheme(dark ? 'light' : 'dark')}
                />
                <Button size="small" icon="language" label={w.language} onPress={onLanguage} />
                <Button
                  size="small"
                  kind={still ? 'primary' : 'quiet'}
                  icon={still ? 'check' : undefined}
                  label={w.still}
                  onPress={onStill}
                />
              </View>
              <FilterChips
                label={w.title}
                value={shown}
                onChange={setShown}
                items={[
                  { value: 'all', label: w.allItems },
                  ...names.map((name) => ({ value: name, label: w.sections[name] })),
                ]}
              />
            </View>
          ),
        }}
      >
        {names
          .filter((name) => shown === 'all' || shown === name)
          .map((name) => (
            <Section key={name} title={w.sections[name]}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 24 }}>{parts[name]}</View>
            </Section>
          ))}
      </Page>
    </Frame>
  );
}

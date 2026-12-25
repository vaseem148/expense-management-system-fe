import { Pressable, View } from 'react-native';

import { useMe } from '@/api/session';
import { useGet } from '@/api/useApi';
import { Avatar, linkTo, Page, useScreen } from '@/design';
import { link } from '@/frame/paths';
import { hourInDubai, today } from '@/i18n/format';
import { t } from '@/i18n/texts';
import { Waiting } from '@/parts/Waiting';

import { LatestExpenses, Lately } from './Latest';
import { MonthStrip } from './MonthStrip';
import { NeedsYou } from './NeedsYou';
import { BudgetNow, WhatFor } from './Spending';

/** Answers one question: what is with me, and where is my money? */
export function HomeScreen() {
  const me = useMe();
  const { wide, fullRail } = useScreen();
  const home = useGet('/home', {}, { live: true });
  const { data } = home;
  const { name, role } = me.person;
  const head = {
    title: t.home.greeting(hourInDubai(), name),
    subtitle: t.fullDay(today()),
    ...(wide ? null : { actions: <Myself name={t.pick(name)} /> }),
  };
  if (!data)
    return (
      <Page head={head} ground={wide ? 'page' : 'counter'}>
        <Waiting query={home} kind="strip" />
      </Page>
    );
  const month = <MonthStrip home={data} />;
  const needs = <NeedsYou home={data} role={role} />;
  if (!wide)
    return (
      <Page head={head} ground="counter">
        {month}
        {needs}
        <LatestExpenses />
        <BudgetNow home={data} />
        <WhatFor month={data.month} />
        <Lately activity={data.activity} />
      </Page>
    );
  return (
    <Page head={head}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 28 }}>
        <View style={{ width: fullRail ? 408 : 340, gap: 28 }}>
          {month}
          <BudgetNow home={data} />
          <WhatFor month={data.month} />
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 28 }}>
          {needs}
          <LatestExpenses />
          <Lately activity={data.activity} />
        </View>
      </View>
    </Page>
  );
}

/** On the phone nothing else shows who is signed in. */
function Myself({ name }: { name: string }) {
  const { href, onPress } = link('/settings');
  return (
    <Pressable
      role="link"
      aria-label={t.nav.settings}
      {...linkTo(href, onPress)}
      style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
    >
      <Avatar name={name} on="counter" />
    </Pressable>
  );
}

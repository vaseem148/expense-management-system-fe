import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';

import type { Problem as ProblemOf } from '@/api/problem';
import { Bones, Page, Problem, useScreen } from '@/design';
import { t } from '@/i18n/texts';

import { backTo, go } from './paths';

/** The list that a thing belongs to: '/claims', "Claims". */
export type Home = { path: string; name: string };

/** One thing of a list, with its machine: a page of its own on the phone, the column beside the list on a wide screen. */
export function Thing({
  title,
  subtitle,
  home,
  actions,
  notice,
  machine,
  children,
}: {
  title: string;
  subtitle?: string;
  home: Home;
  /** At the end of the head. A wide screen has no head here, so the first strip of the thing carries them. */
  actions?: ReactNode;
  notice?: ReactNode;
  /** An `ActionBar`. */
  machine?: ReactNode;
  children: ReactNode;
}) {
  const { wide } = useScreen();
  if (!wide)
    return (
      <Page
        head={{
          title,
          ...(subtitle ? { subtitle } : null),
          back: { label: t.act.backTo(home.name), onPress: () => backTo(home.path) },
          actions,
        }}
        notice={notice}
        actions={machine}
      >
        {children}
      </Page>
    );
  return (
    <View style={{ flex: 1, minHeight: 0, gap: 12 }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ gap: 24, paddingBottom: 24 }}
        keyboardShouldPersistTaps="handled"
      >
        {notice ? <View style={{ borderRadius: 12, overflow: 'hidden' }}>{notice}</View> : null}
        {children}
      </ScrollView>
      {machine ? <View style={{ marginHorizontal: -32 }}>{machine}</View> : null}
    </View>
  );
}

/** What stands in its place while it loads, when it is gone, and when the answer did not come. */
export function NoThing({
  query: { error, isFetching, refetch },
  title,
  gone,
  home,
}: {
  query: { error: ProblemOf | null; isFetching: boolean; refetch: () => unknown };
  title: string;
  /** "This claim does not exist any more." */
  gone: string;
  home: Home;
}) {
  const { wide } = useScreen();
  const state = !error ? (
    <Bones label={t.page.loading} kind="strip" rows={6} />
  ) : error.code === 'not_found' ? (
    <Problem
      icon="search"
      title={gone}
      action={{ label: t.act.backTo(home.name), onPress: () => go(home.path, 'replace') }}
    />
  ) : (
    <Problem
      title={t.page.broken}
      text={t.problem(error)}
      action={{ label: t.act.tryAgain, onPress: () => void refetch(), busy: isFetching }}
      {...(error.requestId ? { code: t.page.request(error.requestId) } : null)}
    />
  );
  return wide ? (
    state
  ) : (
    <Thing title={title} home={home}>
      {state}
    </Thing>
  );
}

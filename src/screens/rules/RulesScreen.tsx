import { View } from 'react-native';

import { useMe } from '@/api/session';
import { useGet } from '@/api/useApi';
import { Page, Section, useScreen } from '@/design';
import { t } from '@/i18n/texts';
import { Waiting } from '@/parts/Waiting';

import { DaysOff } from './DaysOff';
import { Limits } from './Limits';
import { RuleStrip } from './RuleStrip';

/** What Masroof checks before somebody submits, in sentences. Administrators change the values right in them. */
export function RulesScreen() {
  const me = useMe();
  const { fullRail } = useScreen();
  const rules = useGet('/rules', {}, { live: 30_000 });
  const mayChange = me.can.includes('change_rules');
  const subtitle = mayChange ? (me.demo ? t.rules.shared : '') : t.rules.readOnly;
  const head = { title: t.rules.title, ...(subtitle ? { subtitle } : null) };
  const items = rules.data?.items;
  if (!items)
    return (
      <Page head={head}>
        <Waiting query={rules} rows={8} />
      </Page>
    );
  const limits = items.find((rule) => rule.code === 'over_limit');
  const first = limits ? (
    <Section title={t.rules.limits}>
      <View style={{ gap: 16 }}>
        <Limits rule={limits} mayChange={mayChange} />
        <RuleStrip rule={limits} mayChange={mayChange} />
      </View>
    </Section>
  ) : null;
  const others = (
    <Section title={t.rules.others}>
      <View style={{ gap: 16 }}>
        {items
          .filter((rule) => rule.code !== 'over_limit')
          .map((rule) => (
            <RuleStrip key={rule.code} rule={rule} mayChange={mayChange} />
          ))}
      </View>
    </Section>
  );
  return (
    <Page head={head} lap={false}>
      {fullRail ? (
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 28 }}>
          <View style={{ flex: 1.45, minWidth: 0, gap: 28 }}>
            {first}
            <DaysOff />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>{others}</View>
        </View>
      ) : (
        <>
          {first}
          {others}
          <DaysOff />
        </>
      )}
    </Page>
  );
}

import { View } from 'react-native';

import { useReference } from '@/api/reference';
import { Icon, Section, Strip, StripLine, Txt } from '@/design';
import { today } from '@/i18n/format';
import { t } from '@/i18n/texts';

/** When nobody works: the weekend, and the public holidays from this year on. Those that are over stand in grey. */
export function DaysOff() {
  const { holidays } = useReference();
  const now = today();
  const years = [...new Set(holidays.map(({ day }) => day.slice(0, 4)))]
    .filter((year) => year >= now.slice(0, 4))
    .sort();
  return (
    <Section title={t.rules.daysOff}>
      <Strip>
        <View style={{ gap: 18 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Icon name="calendar" size={20} />
            <Txt variant="strong" style={{ flex: 1 }}>
              {t.rules.weekend}
            </Txt>
          </View>
          {years.map((year) => (
            <View key={year}>
              <Txt variant="small" tone="muted" level={3} style={{ paddingBottom: 2 }}>
                {t.rules.holidaysOf(year)}
              </Txt>
              {holidays
                .filter(({ day }) => day.startsWith(year))
                .map(({ day, name }) => (
                  <View key={day} style={{ opacity: day < now ? 0.6 : 1 }}>
                    <StripLine label={t.pick(name)} value={t.fullDay(day)} />
                  </View>
                ))}
            </View>
          ))}
        </View>
      </Strip>
    </Section>
  );
}

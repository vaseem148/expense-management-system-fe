import { useState } from 'react';
import { Pressable, View } from 'react-native';

import type { Schema } from '@/api/types';
import { usePages } from '@/api/usePages';
import {
  Button,
  Empty,
  FilterChips,
  Icon,
  Page,
  SelectField,
  Strip,
  Txt,
  linkTo,
  useScreen,
} from '@/design';
import { byDay, type DayOfLog, pathOf } from '@/desk/log';
import { link } from '@/frame/paths';
import { t } from '@/i18n/texts';
import { useColleagues } from '@/parts/useColleagues';
import { Waiting } from '@/parts/Waiting';
import { selectWords } from '@/screens/expenses/EditSheet';

type Activity = Schema<'Activity'>;
type Group = Schema<'ActivityGroup'>;
const groups: readonly Group[] = ['claims', 'cards', 'money', 'settings'];
const all = 'all';

/** Who did what in the company, on one long strip. */
export function ActivityScreen() {
  const { wide } = useScreen();
  const colleagues = useColleagues();
  const [group, setGroup] = useState<Group | typeof all>(all);
  const [person, setPerson] = useState(all);
  const log = usePages(
    '/activity',
    {
      limit: 30,
      ...(group === all ? null : { group }),
      ...(person === all ? null : { personId: person }),
    },
    { live: 20_000 },
  );
  const { items, more } = log;
  return (
    <Page lap={false} head={{ title: t.activity.title }}>
      <View style={wide ? { flexDirection: 'row', alignItems: 'flex-end', gap: 16 } : { gap: 12 }}>
        <View style={wide ? { flex: 1, minWidth: 0 } : null}>
          <FilterChips
            label={t.activity.title}
            value={group}
            onChange={setGroup}
            items={[
              { value: all, label: t.activity.filter.all },
              ...groups.map((value) => ({ value, label: t.activity.filter[value] })),
            ]}
          />
        </View>
        <View style={wide ? { width: 280 } : null}>
          <SelectField
            label={t.nav.people}
            value={person}
            options={[
              { value: all, label: t.activity.everybody },
              ...colleagues.map((one) => ({
                value: one.id,
                label: t.pick(one.name),
                note: t.pick(one.jobTitle),
              })),
            ]}
            placeholder={t.activity.everybody}
            words={selectWords}
            onChange={setPerson}
          />
        </View>
      </View>
      {!items ? (
        <Waiting query={log.list} rows={10} />
      ) : items.length === 0 ? (
        <Empty icon="activity" title={t.activity.empty} />
      ) : (
        <View style={{ gap: 16 }}>
          <Strip padded={false}>
            {byDay(items).map((day, at) => (
              <Day key={day.day} day={day} first={at === 0} />
            ))}
          </Strip>
          {more ? (
            <View style={{ alignItems: 'center' }}>
              <Button kind="quiet" label={t.act.showOlder} busy={log.busy} onPress={more} />
            </View>
          ) : null}
        </View>
      )}
    </Page>
  );
}

function Day({ day: { day, items }, first }: { day: DayOfLog; first: boolean }) {
  const { wide } = useScreen();
  return (
    <View>
      <Txt
        variant="heading"
        level={2}
        style={{ paddingHorizontal: wide ? 24 : 16, paddingTop: first ? 18 : 20, paddingBottom: 4 }}
      >
        {t.nearDay(day)}
      </Txt>
      <View role="list" aria-label={t.fullDay(day)}>
        {items.map((one) => (
          <View key={one.id} role="listitem">
            <Line one={one} />
          </View>
        ))}
      </View>
    </View>
  );
}

/** When, and what in one sentence. It opens what it is about, if this person may see it. */
function Line({ one }: { one: Activity }) {
  const { wide } = useScreen();
  const path = pathOf(one.link);
  const content = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: 44,
        paddingHorizontal: wide ? 24 : 16,
        paddingVertical: 8,
      }}
    >
      <View style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'baseline', gap: 14 }}>
        <Txt variant="print-small" tone="muted" style={{ width: 44 }}>
          {t.time(one.at)}
        </Txt>
        <Txt style={{ flex: 1 }}>{t.activityLine(one)}</Txt>
      </View>
      {path ? <Icon name="forward" size={16} tone="muted" /> : null}
    </View>
  );
  if (!path) return content;
  const { href, onPress } = link(path);
  return (
    <Pressable
      role="link"
      {...linkTo(href, onPress)}
      className="web:hover:bg-sunken active:bg-sunken"
    >
      {content}
    </Pressable>
  );
}

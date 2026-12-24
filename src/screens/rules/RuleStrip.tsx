import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useConnection } from '@/api/connection';
import { useReference } from '@/api/reference';
import { useMe } from '@/api/session';
import { Badge, Icon, type Severity, Segments, Strip, Toggle, Txt, useColors } from '@/design';
import { t } from '@/i18n/texts';

import { Example } from './Example';
import { RuleSheet } from './RuleSheet';
import { type Rule, useRule } from './useRule';

const strengths: readonly Severity[] = ['stop', 'warn', 'inform'];

/** One rule: its sentence with the values, what it does, and the words that people read because of it. */
export function RuleStrip({ rule, mayChange }: { rule: Rule; mayChange: boolean }) {
  const me = useMe();
  const online = useConnection((now) => now.online);
  const [editing, setEditing] = useState(false);
  const { change, busy, problem } = useRule(rule);
  // What was just pressed is shown while it is on its way.
  const [wish, setWish] = useState<Partial<Pick<Rule, 'active' | 'severity'>>>({});
  const shown = busy ? { ...rule, ...wish } : rule;
  const press = (next: typeof wish) => {
    if (busy || !online) return;
    setWish(next);
    void change(next);
  };
  const { code, updatedBy, updatedAt } = rule;
  // The limits are changed in their table, category by category.
  const mayEdit = mayChange && code !== 'over_limit';
  return (
    <Strip>
      <View style={{ gap: 12 }}>
        <View style={{ gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 28 }}>
            <Txt
              variant="strong"
              level={3}
              tone="muted"
              style={{ flex: 1, fontFamily: 'Cairo-700' }}
            >
              {t.ruleName[code]}
            </Txt>
            {shown.active ? (
              mayChange ? null : (
                <Badge label={t.rules.does[shown.severity]} />
              )
            ) : (
              <Badge label={t.rules.off} />
            )}
          </View>
          <Sentence rule={rule} {...(mayEdit ? { onPress: () => setEditing(true) } : null)} />
        </View>
        {shown.active ? <Example rule={shown} /> : null}
        {mayChange ? (
          <View style={{ gap: 6 }}>
            {shown.active ? (
              <Segments
                label={`${t.ruleName[code]}: ${t.rules.whatItDoes}`}
                items={strengths.map((value) => ({ value, label: t.rules.does[value] }))}
                value={shown.severity}
                onChange={(severity) => press({ severity })}
              />
            ) : null}
            <Toggle
              label={t.rules.active}
              value={shown.active}
              disabled={!online}
              onChange={(active) => press({ active })}
            />
            <Txt variant="small" tone="muted">
              {updatedBy
                ? t.rules.changedBy(updatedBy.name, updatedAt, updatedBy.id === me.person.id)
                : t.rules.neverChanged}
            </Txt>
          </View>
        ) : null}
        {problem ? (
          <View role="alert">
            <Txt variant="small" tone="bad">
              {t.problem(problem)}
            </Txt>
          </View>
        ) : null}
      </View>
      {editing ? <RuleSheet rule={rule} onClose={() => setEditing(false)} /> : null}
    </Strip>
  );
}

/** The rule as a sentence. Its values are underlined; whoever may change them presses anywhere on it. */
function Sentence({ rule, onPress }: { rule: Rule; onPress?: () => void }) {
  const colors = useColors();
  const { category } = useReference();
  const names = (rule.settings.categoryIds ?? []).flatMap((id) => {
    const its = category(id);
    return its ? [t.pick(its.name)] : [];
  });
  const sentence = (
    <Txt variant="heading" style={{ flex: 1, fontFamily: 'Cairo-600' }}>
      {t.rules.sentence(rule.code, rule.settings, names).map((piece, at) =>
        typeof piece === 'string' ? (
          piece
        ) : (
          <Txt
            key={at}
            variant="heading"
            style={{
              textDecorationLine: 'underline',
              textDecorationColor: colors['chart-1'],
              textDecorationStyle: 'solid',
            }}
          >
            {piece.value}
          </Txt>
        ),
      )}
    </Txt>
  );
  if (!onPress) return <View style={{ flexDirection: 'row' }}>{sentence}</View>;
  return (
    <Pressable
      role="button"
      onPress={onPress}
      accessibilityHint={t.act.change(t.ruleName[rule.code])}
      className="web:hover:bg-sunken active:bg-sunken"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: 44,
        marginHorizontal: -8,
        paddingHorizontal: 8,
        paddingVertical: 4,
      }}
    >
      {sentence}
      <Icon name="edit" size={18} tone="muted" />
    </Pressable>
  );
}

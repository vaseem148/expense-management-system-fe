import { useState } from 'react';
import { View } from 'react-native';

import type { Expense } from '@/api/types';
import { Button, Field, Txt } from '@/design';
import { t } from '@/i18n/texts';
import type { Edits, Fields } from '@/outbox/capture';

import { lastPurposes } from './purposes';

/** Another receipt of the same claim: often it was the same occasion, so one tap takes its answer over. */
export type Neighbour = Pick<Expense, 'categoryId' | 'purpose' | 'attendees' | 'units'>;

type Props = {
  fields: Fields;
  unit: 'none' | 'person' | 'night';
  /** At a meal with clients the tax authority wants to know who was there, and nobody meets a client alone. */
  guests: boolean;
  neighbours?: Neighbour[] | undefined;
  /** Without it the answers can only be read. */
  onEdit?: ((more: Edits) => void) | undefined;
};

/** What no receipt can say: what it was for, and for some categories who or how many. */
export function OurFields({ fields, unit, guests, neighbours = [], onEdit }: Props) {
  const [last] = useState(lastPurposes);
  const [typed, setTyped] = useState<string | null>(null);
  if (!onEdit) return <Answers fields={fields} unit={unit} guests={guests} />;

  const alike = [...neighbours].sort(
    (one, other) =>
      Number(other.categoryId === fields.categoryId) - Number(one.categoryId === fields.categoryId),
  );
  const purposes = different([...last, ...alike.map((one) => one.purpose)]);
  const tables = different(alike.map((one) => one.attendees));
  const alone = guests && fields.units < 2;
  /** Who was there says how many there were, as long as nobody has said it otherwise. */
  function sameTable(attendees: string) {
    const units = alike.find((one) => one.attendees.trim() === attendees)?.units;
    onEdit?.({ attendees, ...(alone && units ? { units } : null) });
  }

  return (
    <View style={{ gap: 12, paddingTop: 10 }}>
      <View style={{ gap: 8 }}>
        <Field
          label={t.capture.purpose}
          value={fields.purpose}
          onChangeText={(purpose) => onEdit({ purpose })}
          maxLength={300}
        />
        {fields.purpose ? null : (
          <Suggestions answers={purposes} onPress={(purpose) => onEdit({ purpose })} />
        )}
      </View>
      {guests ? (
        <View style={{ gap: 8 }}>
          <Field
            label={t.capture.attendees}
            hint={t.capture.attendeesHint}
            value={fields.attendees}
            onChangeText={(attendees) => onEdit({ attendees })}
            maxLength={300}
          />
          {fields.attendees ? null : <Suggestions answers={tables} onPress={sameTable} />}
        </View>
      ) : null}
      {unit === 'none' ? null : (
        <Field
          label={unit === 'night' ? t.capture.nights : t.capture.people}
          {...(guests ? { hint: t.capture.peopleHint } : null)}
          value={typed ?? (alone ? '' : String(fields.units))}
          onChangeText={(value) => {
            const digits = value.replace(/\D/g, '').slice(0, 3);
            setTyped(digits);
            const units = Number(digits);
            if (units >= 1 && units <= 500) onEdit({ units });
          }}
          onBlur={() => setTyped(null)}
          inputMode="numeric"
          print
        />
      )}
    </View>
  );
}

/** The first three that are not empty and not the same. */
const different = (answers: string[]) =>
  [...new Set(answers.map((one) => one.trim()).filter(Boolean))].slice(0, 3);

function Suggestions({
  answers,
  onPress,
}: {
  answers: string[];
  onPress: (answer: string) => void;
}) {
  if (answers.length === 0) return null;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {answers.map((one) => (
        <Button key={one} size="small" kind="quiet" label={one} onPress={() => onPress(one)} />
      ))}
    </View>
  );
}

function Answers({ fields, unit, guests }: Pick<Props, 'fields' | 'unit' | 'guests'>) {
  const said = [
    { label: t.capture.purpose, text: fields.purpose },
    { label: t.capture.attendees, text: guests ? fields.attendees : '' },
    {
      label: unit === 'night' ? t.capture.nights : t.capture.people,
      text: unit === 'none' ? '' : t.number(fields.units),
    },
    { label: t.capture.sayWhy, text: fields.justification },
  ];
  return (
    <View style={{ gap: 6, paddingTop: 6 }}>
      {said
        .filter(({ text }) => text)
        .map(({ label, text }) => (
          <View key={label} accessible>
            <Txt variant="small" tone="muted">
              {label}
            </Txt>
            <Txt>{text}</Txt>
          </View>
        ))}
    </View>
  );
}

import { View } from 'react-native';

import type { Me } from '@/api/types';
import { Hidden, Key, Sheet, Strip, Txt } from '@/design';
import { t } from '@/i18n/texts';

import { type PlaceKey, places } from './places';

/** What it does, and the keys for it, one after the other. */
type Line = readonly [does: string, ...keys: string[]];

/** The keys of the app on one list, for "?": only those that do something for this person. */
export function KeysSheet({ open, me, onClose }: { open: boolean; me: Me; onClose: () => void }) {
  const may = (place: PlaceKey) => places[place].may.includes(me.person.role);
  const to = (place: PlaceKey, key: string): Line[] =>
    may(place) ? [[t.keys.goTo(t.nav[place]), 'G', key]] : [];
  const everywhere: Line[] = [
    [t.keys.newReceipt, 'N'],
    [t.keys.search, '/'],
    ...to('home', 'H'),
    ...to('expenses', 'E'),
    ...to('claims', 'C'),
    ...to('approvals', 'A'),
    ...to('budgets', 'B'),
    [t.keys.help, '?'],
    [t.keys.close, 'Esc'],
  ];
  const approvals: Line[] = [
    [t.keys.next, 'J'],
    [t.keys.previous, 'K'],
    [t.keys.approve, 'A'],
    [t.keys.ask, 'C'],
    [t.keys.reject, 'R'],
    [t.keys.enlarge, t.keys.space],
  ];
  // Payments and receipts beside each other are the work of finance; everybody else has a list there.
  const cards: Line[] = [
    [t.keys.move, '↑', '↓', '←', '→'],
    [t.keys.pin, 'Enter'],
    [t.keys.refuse, '⌫'],
  ];
  return (
    <Sheet open={open} title={t.keys.title} closeLabel={t.act.close} onClose={onClose}>
      <Group title={t.keys.everywhere} lines={everywhere} />
      {me.can.includes('approve') ? <Group title={t.keys.approvals} lines={approvals} /> : null}
      {me.can.includes('see_company') ? <Group title={t.keys.cards} lines={cards} /> : null}
    </Sheet>
  );
}

function Group({ title, lines }: { title: string; lines: Line[] }) {
  return (
    <View style={{ gap: 8 }}>
      <Txt variant="heading" level={3}>
        {title}
      </Txt>
      <Strip>
        <View style={{ gap: 12 }}>
          {lines.map(([does, ...keys]) => (
            <View key={does} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Txt style={{ flex: 1 }}>{does}</Txt>
              {/* The drawn keys are silent, so the same is said in words. */}
              <Hidden text={keys.join(' ')} />
              {keys.map((key) => (
                <Key key={key} label={key} />
              ))}
            </View>
          ))}
        </View>
      </Strip>
    </View>
  );
}

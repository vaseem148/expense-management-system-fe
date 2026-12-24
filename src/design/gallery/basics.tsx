import { useState } from 'react';
import { View } from 'react-native';

import { Avatar } from '../data';
import { Field } from '../field';
import { CategoryIcon, Icon } from '../icon';
import { type IconName, icons } from '../icons';
import { AmountField, DateField, SearchField, SelectField, Stepper } from '../inputs';
import { Mark, Wordmark } from '../mark';
import { Confirm, Sheet, useToast } from '../over';
import { Strip } from '../paper';
import {
  Button,
  Check,
  FilterChips,
  IconButton,
  Key,
  Roll,
  Segments,
  TextLink,
  Toggle,
} from '../press';
import { useColors } from '../provider';
import { Marker, Money, Txt, type Variant } from '../text';
import { Line, type Part, Specimen } from './Specimen';

const said: Variant[] = ['title', 'heading', 'strong', 'body', 'small', 'tiny'];
const printed = ['print-total', 'print-large', 'print', 'print-small'] as const;

export function Signs({ w }: Part) {
  return (
    <>
      <Specimen name="Txt">
        <Strip>
          <Txt variant="display">{w.sentence}</Txt>
          {said.map((variant) => (
            <View
              key={variant}
              style={{ flexDirection: 'row', alignItems: 'baseline', gap: 12, paddingTop: 10 }}
            >
              <Txt variant={variant} style={{ flex: 1 }}>
                {w.body}
              </Txt>
              <Txt variant="print-small" tone="muted">
                {variant}
              </Txt>
            </View>
          ))}
        </Strip>
      </Specimen>
      <Specimen name="Money, Marker">
        <Strip>
          {printed.map((variant, at) => (
            <View
              key={variant}
              style={{
                flexDirection: 'row',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <Money amount={124000 + at} variant={variant} />
              <Txt variant="print-small" tone="muted">
                {variant}
              </Txt>
            </View>
          ))}
          <Money amount={11862040} variant="print-total" />
          <Money amount={123456789} variant="print-total" />
          <View style={{ paddingTop: 12 }}>
            <Line gap={20}>
              <Money amount={8900} currency="USD" />
              <Money amount={45050} currency="SAR" />
              <Money amount={12500} currency="KWD" />
              <Money amount={-6600} tone="bad" />
              <Marker>
                <Money amount={26600} tone="on-marker" />
                <Icon name="eye" size={16} tone="on-marker" />
              </Marker>
            </Line>
          </View>
        </Strip>
        <Line gap={24}>
          <Wordmark name={w.name} size={48} />
          <Mark size={48} />
          <Mark size={28} />
          <Roll />
        </Line>
      </Specimen>
      <Specimen name="Icon" full>
        <Strip>
          <Line gap={14}>
            {(Object.keys(icons) as IconName[]).map((name) => (
              <Icon key={name} name={name} label={name} size={24} />
            ))}
          </Line>
        </Strip>
      </Specimen>
      <Specimen name="CategoryIcon" full>
        <Strip>
          <Line gap={16}>
            {Object.entries(w.options).map(([category, label]) => (
              <View key={category} style={{ alignItems: 'center', width: 84, gap: 4 }}>
                <CategoryIcon category={category} />
                <Txt variant="tiny" align="center" lines={2}>
                  {label}
                </Txt>
              </View>
            ))}
            <CategoryIcon category={null} />
          </Line>
        </Strip>
      </Specimen>
    </>
  );
}

export function Press({ w }: Part) {
  const colors = useColors();
  const [segment, setSegment] = useState('todo');
  const [filter, setFilter] = useState('all');
  const [on, setOn] = useState(true);
  const [off, setOff] = useState(false);
  const [picked, setPicked] = useState([true, false]);
  const all = picked.every(Boolean) ? true : picked.some(Boolean) ? 'some' : false;
  return (
    <>
      <Specimen name="Button">
        <Strip>
          <Line>
            <Button label={w.buttons.approve} icon="approve" kbd="A" />
            <Button label={w.buttons.ask} kind="quiet" />
            <Button label={w.buttons.cancel} kind="plain" />
            <Button label={w.buttons.remove} kind="danger" icon="delete" />
          </Line>
          <View style={{ height: 14 }} />
          <Line>
            <Button label={w.buttons.addTo} size="small" icon="plus" />
            <Button label={w.buttons.next} size="small" kind="quiet" />
            <Button label={w.buttons.busy} busy />
            <Button label={w.buttons.busy} kind="quiet" busy />
          </Line>
          <View style={{ height: 14 }} />
          <Button label={w.buttons.off} disabled reason={w.buttons.reason} />
        </Strip>
      </Specimen>
      <Specimen name='Button kind="machine", IconButton, Key, TextLink'>
        <View
          {...{ dataSet: { machine: 'true' } }}
          style={{ backgroundColor: colors.machine, borderRadius: 20, padding: 12, gap: 10 }}
        >
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button kind="machine-quiet" label={w.buttons.ask} grow />
            <Button kind="machine" label={w.buttons.off} icon="send" grow />
          </View>
          <Button kind="machine" label={w.buttons.off} disabled reason={w.buttons.reason} />
          <Line gap={4}>
            <IconButton icon="search" label={w.search} tone="on-machine" />
            <IconButton icon="refresh" label={w.needs} tone="on-machine" />
            <Key label="A" tone="on-machine" />
          </Line>
        </View>
        <Strip>
          <Line>
            <IconButton icon="filter" label={w.toCheck} />
            <IconButton icon="download" label={w.vat} ground="sunken" />
            <IconButton icon="pin" label={w.pin} selected ground="marker" tone="on-marker" />
            <IconButton icon="delete" label={w.buttons.remove} disabled />
            <Key label="/" />
            <TextLink label={w.buttons.link} onPress={() => undefined} />
            <TextLink label={w.all} variant="small" onPress={() => undefined} />
          </Line>
        </Strip>
      </Specimen>
      <Specimen name="Segments, FilterChips">
        <View className="bg-counter" style={{ padding: 20, gap: 12 }}>
          <Segments
            label={w.approvals}
            tone="on-counter"
            value={segment}
            onChange={setSegment}
            items={[
              { value: 'todo', label: w.todo, count: 7 },
              { value: 'matched', label: w.matched },
              { value: 'private', label: w.private },
            ]}
          />
          <FilterChips
            label={w.expenses}
            value={filter}
            onChange={setFilter}
            items={[
              { value: 'all', label: w.allItems },
              { value: 'loose', label: w.loose, count: 4 },
              { value: 'check', label: w.toCheck, count: 2 },
              { value: 'card', label: w.withCard },
              { value: 'none', label: w.noReceipt, count: 1 },
            ]}
          />
        </View>
        <Strip>
          <Segments
            label={w.approvals}
            value={segment}
            onChange={setSegment}
            items={[
              { value: 'todo', label: w.light, icon: 'sun' },
              { value: 'matched', label: w.dark, icon: 'moon' },
            ]}
          />
        </Strip>
      </Specimen>
      <Specimen name="Toggle, Check">
        <Strip>
          <Toggle label={w.rule} hint={w.ruleHint} value={on} onChange={setOn} />
          <Toggle label={w.still} value={off} onChange={setOff} />
          <Toggle label={w.rule} value disabled onChange={() => undefined} />
          <Check label={w.chooseAll} value={all} onChange={(next) => setPicked([next, next])} />
          {picked.map((value, at) => (
            <Check
              key={at}
              label={w.include}
              value={value}
              onChange={(next) =>
                setPicked(picked.map((old, index) => (index === at ? next : old)))
              }
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Avatar name="Priya Nair" size={32} />
                <Txt style={{ flex: 1 }}>{w.include}</Txt>
              </View>
            </Check>
          ))}
        </Strip>
      </Specimen>
    </>
  );
}

export function Input({ w }: Part) {
  const [email, setEmail] = useState('layla@seventh');
  const [note, setNote] = useState('');
  const [invoice, setInvoice] = useState('INV-20418');
  const [amount, setAmount] = useState<number | null>(26600);
  const [empty, setEmpty] = useState<number | null>(null);
  const [day, setDay] = useState<string | null>('2026-12-21');
  const [category, setCategory] = useState<keyof typeof w.options | null>('client_meal');
  const [other, setOther] = useState<keyof typeof w.options | null>(null);
  const [text, setText] = useState('');
  const [quarter, setQuarter] = useState(4);
  const options = (Object.entries(w.options) as [keyof typeof w.options, string][]).map(
    ([value, label]) => ({ value, label, leading: <CategoryIcon category={value} size={36} /> }),
  );
  return (
    <>
      <Specimen name="Field">
        <Strip>
          <View style={{ gap: 16 }}>
            <Field
              label={w.email}
              value={email}
              onChangeText={setEmail}
              inputMode="email"
              error={/@.+\..+/.test(email) ? null : w.emailError}
            />
            <Field
              label={w.note}
              value={note}
              onChangeText={setNote}
              hint={w.noteHint}
              optional={w.optional}
              rows={3}
            />
            <Field
              label={w.invoice}
              value={invoice}
              onChangeText={setInvoice}
              print
              unsure={w.unsureField}
            />
            <Field label={w.paidWith} value={w.paidValue} editable={false} onChangeText={() => 0} />
          </View>
        </Strip>
      </Specimen>
      <Specimen name="AmountField, DateField, SelectField">
        <Strip>
          <View style={{ gap: 16 }}>
            <AmountField
              label={w.amount}
              amount={amount}
              onChange={setAmount}
              invalid={w.amountInvalid}
              unsure={w.unsureField}
            />
            <AmountField
              label={w.amount}
              amount={empty}
              onChange={setEmpty}
              currency="USD"
              onCurrency={() => undefined}
              currencyLabel={w.change}
              invalid={w.amountInvalid}
            />
            <DateField
              label={w.day}
              day={day}
              onChange={setDay}
              today="2026-12-24"
              last="2026-12-24"
              words={w.dayWords}
            />
            <SelectField
              label={w.category}
              value={category}
              options={options}
              onChange={setCategory}
              placeholder={w.choose}
              words={w.selectWords}
              hint={w.suggested}
            />
            <SelectField
              label={w.category}
              value={other}
              options={options}
              onChange={setOther}
              placeholder={w.choose}
              words={w.selectWords}
            />
          </View>
        </Strip>
      </Specimen>
      <Specimen name="SearchField, Stepper" full>
        <View className="bg-counter" style={{ padding: 16, gap: 12 }}>
          <SearchField label={w.search} value={text} onChange={setText} clear={w.clear} />
          <Stepper
            text={w.quarter.replace('4', String(quarter))}
            before={w.before}
            after={w.after}
            onBefore={quarter > 1 ? () => setQuarter(quarter - 1) : undefined}
            onAfter={quarter < 4 ? () => setQuarter(quarter + 1) : undefined}
          />
        </View>
      </Specimen>
    </>
  );
}

export function Over({ w }: Part) {
  const [sheet, setSheet] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [note, setNote] = useState('');
  const toast = useToast();
  return (
    <Specimen name="Sheet, Confirm, useToast" full>
      <Strip>
        <Line>
          <Button label={w.openSheet} kind="quiet" onPress={() => setSheet(true)} />
          <Button label={w.openConfirm} kind="quiet" onPress={() => setConfirm(true)} />
          <Button
            label={w.openToast}
            kind="quiet"
            onPress={() =>
              toast({ text: w.toast, action: { label: w.undo, onPress: () => undefined } })
            }
          />
        </Line>
      </Strip>
      <Sheet
        open={sheet}
        title={w.sheetTitle}
        closeLabel={w.close}
        onClose={() => setSheet(false)}
        foot={
          <>
            <Button label={w.buttons.cancel} kind="quiet" onPress={() => setSheet(false)} />
            <Button label={w.send} grow icon="send" onPress={() => setSheet(false)} />
          </>
        }
      >
        <Field label={w.note} value={note} onChangeText={setNote} hint={w.noteHint} rows={4} />
        <Check label={w.include} value onChange={() => undefined} />
      </Sheet>
      <Confirm
        open={confirm}
        danger
        title={w.confirmTitle}
        text={w.confirmText}
        action={w.buttons.remove}
        keep={w.keep}
        onAction={() => setConfirm(false)}
        onClose={() => setConfirm(false)}
      />
    </Specimen>
  );
}

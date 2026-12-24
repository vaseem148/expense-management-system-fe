import { useState } from 'react';
import { View } from 'react-native';

import { Avatar, Badge, Count, History, Way } from '../data';
import { Field } from '../field';
import { CategoryIcon, Icon } from '../icon';
import { CardFace, Pair } from '../pair';
import { Finding, Perforation, Row, Rows, Section, Slot, Stamp, Strip, StripLine } from '../paper';
import { Button } from '../press';
import { useColors } from '../provider';
import { Bones, Empty, NotAllowed, NoticeBar, Problem } from '../states';
import { Marker, Money, Txt } from '../text';
import { Line, type Part, Specimen } from './Specimen';

export function Paper({ w }: Part) {
  const [turn, setTurn] = useState(0);
  return (
    <>
      <Specimen name="Slot, Strip, StripLine, Stamp">
        <View
          className="bg-counter"
          style={{ paddingHorizontal: 16, paddingTop: 20, paddingBottom: 28 }}
        >
          <Slot />
          <View style={{ paddingHorizontal: 10 }}>
            <Strip>
              <View style={{ alignItems: 'center', paddingTop: 8 }}>
                <Txt variant="small" tone="muted">
                  {w.month}
                </Txt>
                <Money amount={124000} variant="print-total" />
                <Txt variant="small" tone="muted" align="center">
                  {w.less}
                </Txt>
              </View>
              <Perforation />
              <StripLine label={w.waiting} amount={86450} onPress={() => undefined} />
              <StripLine label={w.way} amount={37550} onPress={() => undefined} />
              <StripLine label={w.drafts} amount={21200} onPress={() => undefined} />
              <View style={{ paddingTop: 12, paddingBottom: 6 }}>
                <Button label={w.submitDraft} icon="send" />
              </View>
            </Strip>
          </View>
        </View>
      </Specimen>
      <Specimen name="Strip printing, StripLine unsure, missing">
        <Strip key={turn} edge="both" printing>
          <Txt variant="print-large" align="center">
            {w.shop}
          </Txt>
          <Txt variant="print-small" tone="muted" align="center">
            {w.trn}
          </Txt>
          <Perforation />
          <StripLine label={w.date} value={w.dateValue} onPress={() => undefined} hint={w.change} />
          <StripLine label={w.total} amount={26600} strong onPress={() => undefined} />
          <StripLine label={w.tax} amount={1267} note={w.included} />
          <StripLine
            label={w.invoice}
            value="INV-20418"
            print
            unsure={w.unsure}
            onPress={() => undefined}
            hint={w.change}
          />
          <StripLine label={w.invoice} missing={w.notFound} onPress={() => undefined} />
          <StripLine label={w.category} value={w.categoryValue} note={w.suggested} />
          <StripLine label={w.total} amount={8900} currency="USD" />
        </Strip>
        <Button label={w.again} size="small" kind="quiet" onPress={() => setTurn(turn + 1)} />
      </Specimen>
      <Specimen name="Stamp">
        <Strip>
          <View key={turn} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 28, padding: 14 }}>
            <Stamp label={w.approved} note={w.byOmar} animate />
            <Stamp label={w.rejected} note={w.byOmar} tone="bad" animate />
            <Stamp label={w.paid} note={w.on28} tone="ink" animate />
            <Stamp label={w.approved} size="small" />
          </View>
        </Strip>
      </Specimen>
      <Specimen name="Section, Rows, Row">
        <Section title={w.needs} count={3} action={{ label: w.all, onPress: () => undefined }}>
          <Strip padded={false}>
            <Rows>
              <Row
                title={w.row1}
                subtitle={w.row1note}
                leading={<CategoryIcon category="hotel" />}
                trailing={<Money amount={124000} />}
                onPress={() => undefined}
              />
              <Row
                title={w.row2}
                subtitle={w.row2note}
                leading={<CategoryIcon category="taxi" />}
                trailing={
                  <>
                    <Money amount={8600} />
                    <Badge label={w.states.draft} />
                  </>
                }
                selected
                onPress={() => undefined}
              >
                <Marker>
                  <Icon name="reply" size={15} tone="on-marker" />
                  <Txt variant="small" tone="on-marker" style={{ flexShrink: 1 }}>
                    {w.asks}
                  </Txt>
                </Marker>
              </Row>
              <Row
                title={w.row3}
                subtitle={w.row3note}
                leading={<CategoryIcon category="software" />}
                trailing={<Money amount={8900} currency="USD" />}
              />
            </Rows>
          </Strip>
        </Section>
      </Specimen>
    </>
  );
}

export function Findings({ w }: Part) {
  const [why, setWhy] = useState('');
  return (
    <Specimen name="Finding" full>
      <Strip>
        <View style={{ gap: 12 }}>
          <Finding
            severity="stop"
            word={w.stops}
            title={w.stopTitle}
            text={w.stopText}
            action={{ label: w.stopAction, onPress: () => undefined }}
          />
          <Finding severity="warn" word={w.check} title={w.warnTitle} text={w.warnText}>
            <Field label={w.why} value={why} onChangeText={setWhy} />
          </Finding>
          <Finding
            severity="warn"
            word={w.check}
            title={w.warnTitle}
            text={w.warnText}
            answer={w.answer}
          />
          <Finding severity="inform" word={w.good} title={w.informTitle} text={w.informText} />
        </View>
      </Strip>
    </Specimen>
  );
}

export function States({ w }: Part) {
  return (
    <>
      <Specimen name="NoticeBar" full>
        <NoticeBar text={w.offline} icon="no-network" />
        <NoticeBar text={w.waking} busy />
        <NoticeBar
          text={w.shared}
          kind="marker"
          action={{ label: w.about, onPress: () => undefined }}
        />
      </Specimen>
      <Specimen name='Bones kind="strip"'>
        <Bones label={w.loading} kind="strip" />
      </Specimen>
      <Specimen name="Bones">
        <Bones label={w.loading} rows={4} />
      </Specimen>
      <Specimen name="Empty">
        <Empty
          title={w.emptyTitle}
          text={w.emptyText}
          action={{ label: w.add, icon: 'capture', onPress: () => undefined }}
        />
      </Specimen>
      <Specimen name="Problem">
        <Problem
          title={w.problemTitle}
          text={w.problemText}
          action={{ label: w.retry, onPress: () => undefined }}
          code="7f3a-91c2"
        />
      </Specimen>
      <Specimen name="NotAllowed" full>
        <NotAllowed title={w.notAllowed} action={{ label: w.toHome, onPress: () => undefined }} />
      </Specimen>
    </>
  );
}

export function Data({ w }: Part) {
  const colors = useColors();
  const [pinned, setPinned] = useState(false);
  const card = { last4: '4821', text: 'MARINA GRID HOTEL DXB', note: w.cardNote, amount: 124000 };
  const receipt = { shop: w.row1, note: w.receiptNote, amount: 124000 };
  return (
    <>
      <Specimen name="Avatar, Count, Badge">
        <Strip>
          <Line>
            <Avatar name={w.person} />
            <Avatar name={w.person} size={32} />
            <Avatar name={w.person} own />
            <View style={{ backgroundColor: colors.counter, padding: 8 }}>
              <Avatar name={w.person} on="counter" />
            </View>
            <View style={{ backgroundColor: colors.machine, padding: 8 }}>
              <Avatar name={w.person} on="machine" />
            </View>
            <Count value={3} />
            <Count value={128} />
          </Line>
          <View style={{ height: 16 }} />
          <Line>
            <Badge label={w.states.draft} icon="edit" />
            <Badge label={w.states.submitted} icon="hourglass" tone="wait" />
            <Badge label={w.states.changes} icon="reply" tone="marker" />
            <Badge label={w.states.approved} icon="check" tone="ok" />
            <Badge label={w.states.paid} icon="check-all" tone="done" />
            <Badge label={w.states.rejected} icon="close" tone="bad" />
          </Line>
        </Strip>
      </Specimen>
      <Specimen name="Way">
        <Strip>
          <View style={{ gap: 24 }}>
            {(['now', 'stopped'] as const).map((state) => (
              <Way
                key={state}
                label={w.wayLabel}
                steps={w.steps.map((label, at) => ({
                  label,
                  note: w.stepNotes[at],
                  state: at < 2 ? 'done' : at === 2 ? state : 'open',
                }))}
              />
            ))}
          </View>
        </Strip>
      </Specimen>
      <Specimen name="Pair">
        <Pair
          card={card}
          receipt={receipt}
          reasons={w.reasons}
          pinned={pinned}
          actions={
            pinned ? (
              <Button label={w.undo} size="small" kind="quiet" onPress={() => setPinned(false)} />
            ) : (
              <>
                <Button label={w.pin} size="small" icon="pin" onPress={() => setPinned(true)} />
                <Button label={w.notThis} size="small" kind="quiet" />
              </>
            )
          }
        />
        <View style={{ height: 8 }} />
        <Pair card={card} receipt={receipt} pinned />
      </Specimen>
      <Specimen name="CardFace">
        <CardFace last4="4821" name={w.person} />
        <CardFace last4="4821" name={w.person} small />
      </Specimen>
      <Specimen name="History" full>
        <Strip>
          <History
            label={w.history}
            events={w.events.map((text, at) => ({
              id: String(at),
              icon: (['eye', 'approve', 'reply', 'edit'] as const)[at]!,
              tone: at === 1 ? 'ok' : 'ink',
              text,
              time: w.eventTimes[at]!,
              quote: w.quotes[at] || undefined,
            }))}
          />
        </Strip>
      </Specimen>
    </>
  );
}

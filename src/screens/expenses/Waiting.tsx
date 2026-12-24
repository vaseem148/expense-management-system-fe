import { Image } from 'expo-image';
import { useState } from 'react';
import { View } from 'react-native';

import { useConnection } from '@/api/connection';
import { useReference } from '@/api/reference';
import { Confirm, Icon, IconButton, Marker, Row, Rows, Section, Strip, Txt } from '@/design';
import { go } from '@/frame/paths';
import { t } from '@/i18n/texts';
import { type Capture, fieldsOf, needsPerson } from '@/outbox/capture';
import { throwAway, tryNow, useOutbox } from '@/outbox/outbox';
import { useDevicePicture } from '@/screens/capture/usePicture';

/** Receipts that are saved here but not on the server yet. Nobody has to do anything, except where it says so. */
export function Waiting() {
  const items = useOutbox((outbox) => outbox.items).filter((item) => item.wish === 'save');
  const [asking, setAsking] = useState<string | null>(null);
  if (items.length === 0) return null;
  return (
    <Section
      title={t.expenses.waiting}
      count={items.length}
      action={{ label: t.expenses.tryNow, onPress: tryNow }}
    >
      <Strip padded={false} edge="straight">
        <Rows>
          {items.map((item) => (
            <OneWaiting key={item.id} item={item} onThrowAway={() => setAsking(item.id)} />
          ))}
        </Rows>
      </Strip>
      <Confirm
        open={asking !== null}
        title={t.expenses.throwAway}
        text={t.expenses.throwAwayText}
        action={t.expenses.throwAway}
        keep={t.act.keepIt}
        danger
        onAction={() => {
          if (asking) void throwAway(asking);
          setAsking(null);
        }}
        onClose={() => setAsking(null)}
      />
    </Section>
  );
}

function OneWaiting({ item, onThrowAway }: { item: Capture; onThrowAway: () => void }) {
  const online = useConnection((connection) => connection.online);
  const { category } = useReference();
  const fields = fieldsOf(item, category);
  const lacks = needsPerson(item, category);
  const { refused } = item;
  const title = fields.merchant || t.expenses.receiptOf(item.capturedAt);
  const amount = fields.amount ? t.money(fields.amount) : '';
  const state = refused
    ? t.expenses.refused
    : lacks
      ? t.expenses.lacks
      : online
        ? t.expenses.goingUp
        : t.expenses.waitingNetwork;
  return (
    <Row
      title={title}
      subtitle={[amount, refused || lacks ? '' : state].filter(Boolean).join(' · ')}
      leading={<Paper item={item} />}
      hint={t.act.change(title)}
      onPress={() => go(`/capture?id=${item.id}`)}
      trailing={
        refused || lacks ? (
          <IconButton icon="delete" label={t.expenses.throwAway} onPress={onThrowAway} />
        ) : (
          <Icon name={online ? 'upload' : 'no-network'} tone="muted" />
        )
      }
    >
      {refused || lacks ? (
        <Marker>
          <Icon name={refused ? 'stop' : 'edit'} size={14} tone="on-marker" />
          <Txt variant="small" tone="on-marker" style={{ flexShrink: 1 }}>
            {refused ? `${state}: ${t.problem(refused)}` : state}
          </Txt>
        </Marker>
      ) : null}
    </Row>
  );
}

function Paper({ item }: { item: Capture }) {
  const address = useDevicePicture(item);
  return (
    <View
      className="items-center justify-center bg-sunken"
      style={{ width: 40, height: 48, borderRadius: 3, overflow: 'hidden' }}
    >
      {address ? (
        <Image
          aria-hidden
          source={{ uri: address }}
          contentFit="cover"
          contentPosition="top"
          style={{ width: '100%', height: '100%' }}
        />
      ) : (
        <Icon name="file" tone="muted" />
      )}
    </View>
  );
}

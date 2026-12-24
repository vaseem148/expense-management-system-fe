import { Image } from 'expo-image';
import { View } from 'react-native';

import type { Reference, SampleId } from '@/api/types';
import { useGet } from '@/api/useApi';
import { Bones, Icon, Problem, Row, Rows, Strip } from '@/design';
import { t } from '@/i18n/texts';

import { samplePicture } from './usePicture';

/** Eight receipts of ours, for everybody who has none at hand. One tap, and it goes the same way as a photo. */
export function Samples({
  onTake,
  bare = false,
}: {
  onTake: (sample: SampleId) => void;
  /** Without paper around it, inside of a sheet. */
  bare?: boolean;
}) {
  const reference = useGet('/reference', {});
  const samples: Reference['samples'] = reference.data?.samples ?? [];
  if (!reference.data)
    return reference.error ? (
      <Problem
        title={t.page.broken}
        text={t.problem(reference.error)}
        action={{
          label: t.act.tryAgain,
          onPress: () => void reference.refetch(),
          busy: reference.isFetching,
        }}
      />
    ) : (
      <Bones label={t.page.loading} rows={6} />
    );
  const rows = (
    <Rows>
      {samples.map(({ id, title, shows }) => (
        <Row
          key={id}
          title={t.pick(title)}
          subtitle={t.pick(shows)}
          leading={
            <View
              aria-hidden
              className="bg-sunken"
              style={{ width: 40, height: 48, borderRadius: 3, overflow: 'hidden' }}
            >
              <Image
                source={{ uri: samplePicture(id) }}
                contentFit="cover"
                contentPosition="top"
                style={{ width: '100%', height: '100%' }}
              />
            </View>
          }
          trailing={<Icon name="forward" size={18} tone="muted" />}
          onPress={() => onTake(id)}
        />
      ))}
    </Rows>
  );
  return bare ? (
    <View style={{ marginHorizontal: -20 }}>{rows}</View>
  ) : (
    <Strip padded={false}>{rows}</Strip>
  );
}

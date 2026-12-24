import { useEffect, useState } from 'react';

import { apiAddress } from '@/api/address';
import type { SampleId } from '@/api/types';
import type { Capture } from '@/outbox/capture';
import { shown, store } from '@/outbox/store';

/** The pictures of our samples are open to everybody, so an image can load them by itself. */
export const samplePicture = (sample: SampleId): string =>
  `${apiAddress}/samples/${sample}/picture`;

/** The picture as it lies on the device, long before the server has it. Null while it loads, and for a PDF. */
export function useDevicePicture(item: Pick<Capture, 'id' | 'sample' | 'picture'>): string | null {
  const { id, sample, picture } = item;
  const [address, setAddress] = useState<string | null>(null);
  const image = picture?.type.startsWith('image/') ?? false;
  useEffect(() => {
    if (!image) return;
    let left = false;
    let release = () => {};
    store.file(id).then(
      (file) => {
        if (!file || left) return;
        const made = shown(file);
        release = made.release;
        setAddress(made.address);
      },
      () => {},
    );
    return () => {
      left = true;
      release();
      setAddress(null);
    };
  }, [id, image]);
  return sample ? samplePicture(sample) : address;
}

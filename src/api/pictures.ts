import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { addressOf, release } from '@/device/blobAddress';

import { getFile } from './client';
import { pictureKey } from './pictureKey';
import type { Problem } from './problem';

/**
 * The picture of a receipt. `small` is at most 480 wide, `large` 1600; of a PDF both show the first page. It needs the token, so it is
 * fetched and then shown from memory.
 */
export function useReceiptPicture(receiptId: string | null, size: 'small' | 'large') {
  const file = useQuery<Blob, Problem>({
    queryKey: [pictureKey, receiptId, size],
    queryFn: async ({ signal }) =>
      (await getFile(`/receipts/${receiptId}/file?size=${size}`, signal)).file,
    enabled: receiptId !== null,
    staleTime: Infinity,
    gcTime: 10 * 60_000,
  });
  const [shown, setShown] = useState<{ file: Blob; address: string } | null>(null);
  const blob = file.data;
  useEffect(() => {
    if (!blob) return;
    let left = false;
    let given: string | null = null;
    addressOf(blob).then(
      (address) => {
        if (left) return release(address);
        given = address;
        setShown({ file: blob, address });
      },
      () => {},
    );
    return () => {
      left = true;
      if (given) release(given);
    };
  }, [blob]);
  return {
    address: shown && shown.file === blob ? shown.address : null,
    problem: file.error,
    again: () => void file.refetch(),
  };
}

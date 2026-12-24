import type { ReactNode } from 'react';
import { View } from 'react-native';

import { useScreen } from '../provider';
import { Ltr, Txt } from '../text';
import type { Words } from './words';

export type Part = { w: Words };

/** One component with its name in the code above it. On wide screens two of them stand side by side. */
export function Specimen({
  name,
  full = false,
  children,
}: {
  name: string;
  full?: boolean;
  children: ReactNode;
}) {
  const { wide } = useScreen();
  return (
    <View
      style={{
        flexGrow: 1,
        flexShrink: 1,
        flexBasis: wide && !full ? '44%' : '100%',
        minWidth: 0,
        gap: 8,
      }}
    >
      <Ltr>
        <Txt variant="print-small" tone="muted">
          {name}
        </Txt>
      </Ltr>
      {children}
    </View>
  );
}

/** Things beside each other that may break into the next line. */
export function Line({ children, gap = 12 }: { children: ReactNode; gap?: number }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap }}>
      {children}
    </View>
  );
}

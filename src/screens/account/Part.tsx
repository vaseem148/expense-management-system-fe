import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Perforation, Txt } from '@/design';

/** One part of a long strip: torn off from the one before by a perforation, with a title of its own. */
export function Part({
  title,
  first = false,
  children,
}: {
  title: string;
  first?: boolean;
  children?: ReactNode;
}) {
  return (
    <View>
      {first ? null : <Perforation />}
      <View className="gap-3 py-2">
        <Txt variant="heading" level={2}>
          {title}
        </Txt>
        {children}
      </View>
    </View>
  );
}

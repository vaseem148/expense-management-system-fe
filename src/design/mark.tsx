import { View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { useColors } from './provider';
import { Txt } from './text';
import type { ColorName } from './tokens';

/** A strip of paper folded into an M, both ends torn. It is the same in both reading directions. */
export function Mark({ size = 36, ground = true }: { size?: number; ground?: boolean }) {
  const colors = useColors();
  return (
    <View aria-hidden>
      <Svg width={size} height={size} viewBox="0 0 48 48">
        {ground ? <Rect width="48" height="48" rx="13" fill={colors.flamingo} /> : null}
        <Path d="M10 11H18.5L24 20.5L29.5 11H38L27.5 30H20.5Z" fill="#F0C2CA" />
        <Path d="M10 11H18.5V35L16.375 38L14.25 35L12.125 38L10 35Z" fill="#FFFFFF" />
        <Path d="M29.5 11H38V35L35.875 38L33.75 35L31.625 38L29.5 35Z" fill="#FFFFFF" />
        <Path
          d="M12.5 17H16M12.5 21H16M12.5 25H16M32 17H35.500M32 21H35.500M32 25H35.500"
          stroke="#1E191A"
          strokeWidth={1.3}
        />
      </Svg>
    </View>
  );
}

/** The mark with the name. The name comes from the words of the app: "Masroof" or "مصروف". */
export function Wordmark({
  name,
  size = 36,
  tone = 'ink',
}: {
  name: string;
  size?: number;
  tone?: ColorName;
}) {
  return (
    <View className="flex-row items-center" style={{ gap: 10 }}>
      <Mark size={size} />
      <Txt
        variant="title"
        tone={tone}
        style={{ fontFamily: 'Cairo-900', fontSize: size * 0.66, lineHeight: size }}
      >
        {name}
      </Txt>
    </View>
  );
}

import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { type IconName, icons } from './icons';
import { useColors, useDesign } from './provider';
import type { ColorName } from './tokens';

/** These point somewhere, so they turn around in Arabic. */
const turning = new Set<IconName>([
  'forward',
  'back',
  'next',
  'reply',
  'undo',
  'send',
  'sign-out',
  'external',
]);

export function Icon({
  name,
  size = 22,
  tone = 'ink',
  label,
  weight = 1.75,
}: {
  name: IconName;
  size?: number;
  tone?: ColorName;
  /** For the screen reader. Without it the icon is decoration beside a word. */
  label?: string;
  weight?: number;
}) {
  const colors = useColors();
  const { dir } = useDesign();
  const turned = dir === 'rtl' && turning.has(name);
  return (
    <View
      {...(label ? { role: 'img' as const, 'aria-label': label } : { 'aria-hidden': true })}
      style={[
        { width: size, height: size, flexShrink: 0 },
        turned ? { transform: [{ scaleX: -1 }] } : null,
      ]}
    >
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path
          d={icons[name]}
          fill="none"
          stroke={colors[tone]}
          strokeWidth={weight}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}

/** The small square at the beginning of a row: what kind of thing it is. `marker`: this one waits for an answer. */
export function Tile({
  icon,
  marker = false,
  size = 40,
}: {
  icon: IconName;
  marker?: boolean;
  size?: number;
}) {
  return (
    <View
      aria-hidden
      className={`items-center justify-center ${marker ? 'bg-marker' : 'bg-sunken'}`}
      style={{ width: size, height: size, borderRadius: 12 }}
    >
      <Icon name={icon} size={Math.round(size * 0.52)} tone={marker ? 'on-marker' : 'ink'} />
    </View>
  );
}

/** The square before an expense. The names of the categories are the codes of the contract. */
export function CategoryIcon({
  category,
  size = 40,
}: {
  category: string | null | undefined;
  size?: number;
}) {
  const known = category != null && category in icons;
  const name = known ? (category as IconName) : category ? 'other' : 'unknown';
  return <Tile icon={name} size={size} />;
}

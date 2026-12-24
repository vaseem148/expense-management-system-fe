import { type ComponentRef, type ReactNode, type Ref, useId, useState } from 'react';
import { TextInput, type TextInputProps, View } from 'react-native';

import { Icon } from './icon';
import type { IconName } from './icons';
import { useColors, useDesign, useScreen } from './provider';
import { Txt } from './text';
import { radius, size as sizes } from './tokens';

export type FieldProps = Omit<TextInputProps, 'style' | 'onChange' | 'multiline' | 'ref'> & {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  hint?: string;
  /** What is wrong and how to make it right. Takes the place of the hint. */
  error?: string | null;
  /** The reader was not certain: marker in the field, this sentence below it. */
  unsure?: string;
  icon?: IconName;
  /** Something at the end of the field: a currency, an eye, a button that clears it. */
  after?: ReactNode;
  /** Something at the start of the field. */
  before?: ReactNode;
  /** Figures and codes are printed, words are said. */
  print?: boolean;
  /** Number of lines; more than one makes a larger field. */
  rows?: number;
  /** "optional", beside the label. Required is the normal case and is not marked. */
  optional?: string;
  /** Only for fields whose meaning is clear without it (search). It is read aloud all the same. */
  hideLabel?: boolean;
  ref?: Ref<ComponentRef<typeof TextInput>>;
};

/** Label, field, one line of help. */
export function Field({
  label,
  value,
  onChangeText,
  hint,
  error,
  unsure,
  icon,
  after,
  before,
  print = false,
  rows = 1,
  optional,
  hideLabel = false,
  editable = true,
  onFocus,
  onBlur,
  ref,
  ...rest
}: FieldProps) {
  const colors = useColors();
  const { dir, language } = useDesign();
  const { wide } = useScreen();
  const [inside, setInside] = useState(false);
  const help = useId();
  const below = error ?? (unsure || hint);
  const marked = Boolean(unsure) && !error;
  const tone = marked ? 'on-marker' : 'ink';
  const fontSize = wide ? 15 : 16;
  return (
    <View style={{ gap: 5 }}>
      {hideLabel ? null : (
        <View style={{ flexDirection: 'row', gap: 6, alignItems: 'baseline' }}>
          <Txt variant="small" style={{ fontFamily: 'Cairo-600' }}>
            {label}
          </Txt>
          {optional ? (
            <Txt variant="small" tone="muted">
              {optional}
            </Txt>
          ) : null}
        </View>
      )}
      <View
        style={{
          flexDirection: 'row',
          alignItems: rows > 1 ? 'flex-start' : 'center',
          gap: 8,
          minHeight: rows > 1 ? rows * 24 + 22 : sizes.control,
          paddingHorizontal: 12,
          borderRadius: radius.field,
          borderWidth: inside || error ? 2 : 1,
          margin: inside || error ? 0 : 1,
          borderColor: error ? colors.bad : inside ? colors.ink : colors.edge,
          backgroundColor: marked ? colors.marker : colors.sunken,
          opacity: editable ? 1 : 0.6,
        }}
      >
        {icon ? (
          <View style={{ paddingTop: rows > 1 ? 12 : 0 }}>
            <Icon name={icon} size={19} tone={marked ? 'on-marker' : 'muted'} />
          </View>
        ) : null}
        {before}
        <TextInput
          ref={ref}
          value={value}
          onChangeText={onChangeText}
          editable={editable}
          aria-label={label}
          {...{
            'aria-invalid': error ? true : undefined,
            'aria-describedby': below ? help : undefined,
          }}
          multiline={rows > 1}
          numberOfLines={rows > 1 ? rows : undefined}
          placeholderTextColor={colors.muted}
          cursorColor={colors[tone]}
          selectionColor={colors['chart-1']}
          onFocus={(event) => {
            setInside(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setInside(false);
            onBlur?.(event);
          }}
          style={{
            flex: 1,
            minWidth: 0,
            paddingVertical: 10,
            paddingHorizontal: 0,
            fontFamily: print ? 'Azeret-600' : 'Cairo-500',
            fontSize,
            lineHeight: rows > 1 ? 24 : undefined,
            color: colors[tone],
            textAlign: dir === 'rtl' ? 'right' : 'left',
            writingDirection: print ? 'ltr' : language === 'ar' ? 'rtl' : 'ltr',
            textAlignVertical: rows > 1 ? 'top' : 'center',
            outlineWidth: 0,
          }}
          {...rest}
        />
        {after}
      </View>
      {below ? (
        <View
          nativeID={help}
          role={error ? 'alert' : undefined}
          style={{ flexDirection: 'row', gap: 6, alignItems: 'flex-start' }}
        >
          {error || marked ? (
            <View style={{ paddingTop: 2 }}>
              <Icon
                name={error ? 'stop' : 'eye'}
                size={16}
                tone={error ? 'bad' : 'ink'}
                weight={2}
              />
            </View>
          ) : null}
          <Txt variant="small" tone={error ? 'bad' : marked ? 'ink' : 'muted'} style={{ flex: 1 }}>
            {below}
          </Txt>
        </View>
      ) : null}
    </View>
  );
}

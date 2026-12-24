import { type ComponentRef, type ReactNode, useRef } from 'react';
import { Platform, Pressable, View } from 'react-native';

import { Icon } from './icon';
import { Strip } from './paper';
import { Check } from './press';
import { useColors, useDesign } from './provider';
import { Txt } from './text';

export type TableColumn<R> = {
  key: string;
  title: string;
  /** Share of the width; `width` fixes it. */
  flex?: number;
  width?: number;
  /** Amounts stand at the end, everything else at the start. */
  end?: boolean;
  /** With it the head is a button that sorts. */
  sortable?: boolean;
  cell: (row: R) => ReactNode;
};

export type Sort = { key: string; down: boolean };

const line = {
  flexDirection: 'row',
  alignItems: 'center',
  gap: 16,
  minHeight: 48,
  paddingVertical: 8,
  paddingHorizontal: 24,
} as const;

/**
 * A table on paper, for wide screens only: on the phone the same rows are `Row`s. Sorting is done by whoever has the rows (mostly the
 * server); the table only says what was pressed. Up and down move between the rows, Enter opens one.
 */
export function Table<R>({
  label,
  columns,
  rows,
  keyOf,
  onOpen,
  opened,
  sort,
  onSort,
  picked,
  onPick,
  words,
  foot,
}: {
  label: string;
  columns: readonly TableColumn<R>[];
  rows: readonly R[];
  keyOf: (row: R) => string;
  onOpen?: (row: R) => void;
  /** The key of the row that is open beside the table. */
  opened?: string | null;
  sort?: Sort;
  onSort?: (sort: Sort) => void;
  /** With both the rows have check boxes. */
  picked?: ReadonlySet<string>;
  onPick?: (picked: ReadonlySet<string>) => void;
  /** Read aloud: "Choose all", "Choose this row". Needed with `onPick`. */
  words?: { all: string; one: string };
  /** The line of sums. */
  foot?: ReactNode;
}) {
  const colors = useColors();
  const { dir } = useDesign();
  // Figures stand at the right in both languages: only then their points are below each other.
  const place = (column: TableColumn<R>) =>
    ({ alignItems: column.end && dir === 'ltr' ? 'flex-end' : 'flex-start' }) as const;
  const body = useRef<ComponentRef<typeof View>>(null);
  const box = (column: TableColumn<R>) =>
    column.width !== undefined
      ? { width: column.width }
      : { flexGrow: column.flex ?? 1, flexShrink: 1, flexBasis: 0, minWidth: 0 };
  const some = picked && picked.size > 0;
  const every =
    picked !== undefined && rows.length > 0 && rows.every((row) => picked.has(keyOf(row)));
  const step = (at: number, by: number) => {
    if (Platform.OS !== 'web') return;
    const all = (body.current as unknown as HTMLElement).querySelectorAll<HTMLElement>(
      '[data-row]',
    );
    all[Math.max(0, Math.min(all.length - 1, at + by))]?.focus();
  };
  return (
    <Strip padded={false}>
      <View role="table" aria-label={label}>
        <View
          role="row"
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 16,
            minHeight: 44,
            paddingHorizontal: 24,
            borderBottomWidth: 1.5,
            borderBottomColor: colors.ink,
          }}
        >
          {picked && onPick && words ? (
            <View role="columnheader">
              <Check
                bare
                label={words.all}
                value={every ? true : some ? 'some' : false}
                onChange={(on) => onPick(new Set(on ? rows.map(keyOf) : []))}
              />
            </View>
          ) : null}
          {columns.map((column) => {
            const here = sort?.key === column.key;
            const title = (
              <Txt
                variant="small"
                tone={here ? 'ink' : 'muted'}
                lines={1}
                style={{ fontFamily: here ? 'Cairo-700' : 'Cairo-600' }}
              >
                {column.title}
              </Txt>
            );
            return (
              <View
                key={column.key}
                role="columnheader"
                {...(here ? { 'aria-sort': sort.down ? 'descending' : 'ascending' } : null)}
                style={[box(column), place(column)]}
              >
                {column.sortable && onSort ? (
                  <Pressable
                    role="button"
                    onPress={() => onSort({ key: column.key, down: here ? !sort.down : true })}
                    hitSlop={{ top: 12, bottom: 12, left: 6, right: 6 }}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                  >
                    {title}
                    {here ? <Icon name={sort.down ? 'down' : 'up'} size={14} weight={2.5} /> : null}
                  </Pressable>
                ) : (
                  title
                )}
              </View>
            );
          })}
        </View>
        <View ref={body} role="rowgroup">
          {rows.map((row, at) => {
            const key = keyOf(row);
            const here = opened === key;
            const cells = columns.map((column) => (
              <View key={column.key} role="cell" style={[box(column), place(column)]}>
                {column.cell(row)}
              </View>
            ));
            const inside = (
              <>
                {picked && onPick && words ? (
                  <View role="cell">
                    <Check
                      bare
                      label={words.one}
                      value={picked.has(key)}
                      onChange={(on) => {
                        const next = new Set(picked);
                        if (on) next.add(key);
                        else next.delete(key);
                        onPick(next);
                      }}
                    />
                  </View>
                ) : null}
                {cells}
              </>
            );
            return (
              <View
                key={key}
                style={{
                  borderTopWidth: at ? 1 : 0,
                  borderTopColor: colors.line,
                  backgroundColor: here ? colors.sunken : undefined,
                }}
              >
                {here ? (
                  <View
                    aria-hidden
                    style={{
                      position: 'absolute',
                      top: 0,
                      bottom: 0,
                      start: 0,
                      width: 4,
                      backgroundColor: colors.ink,
                    }}
                  />
                ) : null}
                {onOpen ? (
                  <Pressable
                    role="row"
                    {...{ dataSet: { row: key } }}
                    aria-selected={here}
                    onPress={() => onOpen(row)}
                    {...((Platform.OS === 'web'
                      ? {
                          onKeyDown: (event: { key: string; preventDefault: () => void }) => {
                            if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
                            event.preventDefault();
                            step(at, event.key === 'ArrowDown' ? 1 : -1);
                          },
                        }
                      : {}) as object)}
                    className="web:hover:bg-sunken active:bg-sunken"
                    style={line}
                  >
                    {inside}
                  </Pressable>
                ) : (
                  <View role="row" style={line}>
                    {inside}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      </View>
      {foot ? (
        <View
          style={{
            paddingHorizontal: 24,
            paddingVertical: 12,
            borderTopWidth: 1.5,
            borderTopColor: colors.ink,
          }}
        >
          {foot}
        </View>
      ) : null}
    </Strip>
  );
}

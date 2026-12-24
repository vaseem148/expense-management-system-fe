import { useState } from 'react';
import { View } from 'react-native';

import { useReference } from '@/api/reference';
import { useMe } from '@/api/session';
import type { Role } from '@/api/types';
import { usePages } from '@/api/usePages';
import {
  Avatar,
  Badge,
  Button,
  Empty,
  FilterChips,
  Page,
  Row,
  Rows,
  SearchField,
  Strip,
  Table,
  type TableColumn,
  Txt,
  useScreen,
} from '@/design';
import { t } from '@/i18n/texts';
import { type Person, useColleagues } from '@/parts/useColleagues';
import { useNames } from '@/parts/useNames';
import { Waiting } from '@/parts/Waiting';

import { PersonSheet } from './PersonSheet';

const roles: readonly Role[] = ['employee', 'manager', 'finance', 'admin'];

/** Who works here. Administrators add people and change them, finance looks. */
export function PeopleScreen() {
  const me = useMe();
  const { wide } = useScreen();
  const { departments } = useReference();
  const [q, setQ] = useState('');
  const [role, setRole] = useState<Role | 'all'>('all');
  const [department, setDepartment] = useState('all');
  /** The id of a person, or "new". */
  const [open, setOpen] = useState<string | null>(null);
  const colleagues = useColleagues();
  const people = usePages('/people', {
    limit: 30,
    ...(q.trim() ? { q: q.trim() } : null),
    ...(role === 'all' ? null : { role }),
    ...(department === 'all' ? null : { departmentId: department }),
  });
  const { items, more } = people;
  // Always as it is now: when somebody else was faster, the next try starts from the new state.
  const person = [...(items ?? []), ...colleagues].find(({ id }) => id === open) ?? null;
  return (
    <Page
      lap={false}
      head={{
        title: t.people.title,
        ...(me.demo ? { subtitle: t.page.shared } : null),
        ...(me.can.includes('change_people')
          ? {
              actions: (
                <Button
                  kind="quiet"
                  size={wide ? 'normal' : 'small'}
                  icon="plus"
                  label={t.people.new}
                  onPress={() => setOpen('new')}
                />
              ),
            }
          : null),
      }}
    >
      <View style={{ gap: 12 }}>
        <View style={wide ? { flexDirection: 'row', alignItems: 'center', gap: 16 } : { gap: 12 }}>
          <View style={wide ? { width: 320 } : null}>
            <SearchField label={t.people.search} value={q} onChange={setQ} clear={t.act.clear} />
          </View>
          <View style={wide ? { flex: 1, minWidth: 0 } : null}>
            <FilterChips
              label={t.people.fields.role}
              value={role}
              onChange={setRole}
              items={[
                { value: 'all', label: t.people.allRoles },
                ...roles.map((value) => ({ value, label: t.role[value] })),
              ]}
            />
          </View>
        </View>
        <FilterChips
          label={t.people.fields.department}
          value={department}
          onChange={setDepartment}
          items={[
            { value: 'all', label: t.people.allDepartments },
            ...departments.map(({ id, name }) => ({ value: id, label: t.pick(name) })),
          ]}
        />
      </View>
      {!items ? (
        <Waiting query={people.list} rows={8} />
      ) : items.length === 0 ? (
        <Empty icon="search" title={t.people.empty} />
      ) : (
        <View style={{ gap: 16 }}>
          <List people={items} opened={open} onOpen={setOpen} />
          {more ? (
            <View style={{ alignItems: 'center' }}>
              <Button kind="quiet" label={t.act.showMore} busy={people.busy} onPress={more} />
            </View>
          ) : null}
        </View>
      )}
      {person || open === 'new' ? (
        <PersonSheet key={open} person={person} onClose={() => setOpen(null)} />
      ) : null}
    </Page>
  );
}

function List({
  people,
  opened,
  onOpen,
}: {
  people: readonly Person[];
  opened: string | null;
  onOpen: (id: string) => void;
}) {
  const me = useMe();
  const { wide } = useScreen();
  const { department } = useNames();
  const colleagues = useColleagues();
  const face = (one: Person, size: number) => (
    <Avatar name={t.pick(one.name)} size={size} own={Boolean(me.demo) && one.editable} />
  );
  const role = (one: Person) =>
    one.active ? (
      <Txt variant={wide ? 'body' : 'small'} tone={wide ? 'ink' : 'muted'}>
        {t.role[one.role]}
      </Txt>
    ) : (
      <Badge label={t.people.switchedOff} icon="lock" />
    );
  if (!wide)
    return (
      <Strip padded={false}>
        <Rows>
          {people.map((one) => (
            <Row
              key={one.id}
              title={t.pick(one.name)}
              subtitle={t.people.position(one.grade, department(one.departmentId))}
              leading={face(one, 40)}
              trailing={role(one)}
              onPress={() => onOpen(one.id)}
            />
          ))}
        </Rows>
      </Strip>
    );
  const managerOf = (one: Person) => {
    const manager = colleagues.find(({ id }) => id === one.managerId);
    return manager ? (
      <Txt lines={1}>{t.pick(manager.name)}</Txt>
    ) : one.managerId ? null : (
      <Txt tone="muted">{t.people.fields.nobody}</Txt>
    );
  };
  const columns: TableColumn<Person>[] = [
    {
      key: 'name',
      title: t.people.table.name,
      flex: 2.1,
      cell: (one) => (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          {face(one, 36)}
          <View style={{ flex: 1, minWidth: 0 }}>
            <Txt variant="strong" lines={1}>
              {t.pick(one.name)}
            </Txt>
            <Txt variant="small" tone="muted" lines={1}>
              {t.pick(one.jobTitle)}
            </Txt>
          </View>
        </View>
      ),
    },
    {
      key: 'department',
      title: t.people.table.department,
      flex: 1.3,
      cell: (one) => <Txt lines={1}>{department(one.departmentId)}</Txt>,
    },
    {
      key: 'grade',
      title: t.people.table.grade,
      width: 104,
      cell: (one) => <Txt lines={1}>{t.grade[one.grade]}</Txt>,
    },
    { key: 'role', title: t.people.table.role, width: 132, cell: role },
    { key: 'manager', title: t.people.table.manager, flex: 1.3, cell: managerOf },
  ];
  return (
    <Strip padded={false}>
      <Table
        label={t.people.title}
        columns={columns}
        rows={people}
        keyOf={(one) => one.id}
        opened={opened}
        onOpen={(one) => onOpen(one.id)}
      />
    </Strip>
  );
}

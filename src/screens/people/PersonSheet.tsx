import { useState } from 'react';
import { View } from 'react-native';

import { useReference } from '@/api/reference';
import { useMe } from '@/api/session';
import type { Schema } from '@/api/types';
import { useSend } from '@/api/useApi';
import {
  Avatar,
  Badge,
  Button,
  Field,
  NoticeBar,
  SelectField,
  Sheet,
  StripLine,
  Toggle,
  Txt,
  useScreen,
  useToast,
} from '@/design';
import { t } from '@/i18n/texts';
import { type Person, useColleagues } from '@/parts/useColleagues';
import { useNames } from '@/parts/useNames';
import { selectWords } from '@/screens/expenses/EditSheet';

import { FirstPassword } from './FirstPassword';

type Role = Schema<'Role'>;
type Grade = Schema<'Grade'>;
const roles: readonly Role[] = ['employee', 'manager', 'finance', 'admin'];
const grades: readonly Grade[] = ['associate', 'consultant', 'principal', 'partner'];

/** One person. Null is somebody new. */
export function PersonSheet({ person, onClose }: { person: Person | null; onClose: () => void }) {
  const mayChange = useMe().can.includes('change_people');
  if (!person || (mayChange && person.editable))
    return <PersonForm person={person} onClose={onClose} />;
  return <PersonCard person={person} mayChange={mayChange} onClose={onClose} />;
}

/** Finance looks. So do administrators at the people of the shared company. */
function PersonCard({
  person,
  mayChange,
  onClose,
}: {
  person: Person;
  mayChange: boolean;
  onClose: () => void;
}) {
  const { fields } = t.people;
  const { department } = useNames();
  const manager = useColleagues().find(({ id }) => id === person.managerId);
  const name = t.pick(person.name);
  return (
    <Sheet open title={name} onClose={onClose} closeLabel={t.act.close}>
      <View style={{ gap: 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Avatar name={name} size={56} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Txt variant="strong">{t.pick(person.jobTitle)}</Txt>
            <Txt tone="muted">
              {t.people.position(person.grade, department(person.departmentId))}
            </Txt>
          </View>
          {person.active ? null : <Badge label={t.people.switchedOff} icon="lock" />}
        </View>
        <View>
          <StripLine label={fields.role} value={t.role[person.role]} />
          <StripLine
            label={fields.manager}
            {...(manager ? { value: t.pick(manager.name) } : null)}
            missing={person.managerId ? '' : fields.nobody}
          />
          <StripLine label={fields.email} value={person.email} />
          <StripLine
            label={fields.iban}
            {...(person.ibanEnd ? { value: t.settings.accountEnd(person.ibanEnd) } : null)}
            missing={t.settings.noAccount}
          />
        </View>
        {mayChange ? (
          <Txt variant="small" tone="muted">
            {t.people.shared}
          </Txt>
        ) : null}
      </View>
    </Sheet>
  );
}

const draftOf = (person: Person | null) => ({
  nameEn: person?.name.en ?? '',
  nameAr: person?.name.ar ?? '',
  email: person?.email ?? '',
  jobEn: person?.jobTitle.en ?? '',
  jobAr: person?.jobTitle.ar ?? '',
  role: person?.role ?? ('employee' as Role),
  grade: person?.grade ?? ('associate' as Grade),
  departmentId: person?.departmentId ?? null,
  managerId: person?.managerId ?? null,
  iban: '',
  active: person?.active ?? true,
});
type Draft = ReturnType<typeof draftOf>;

/** The word for "no manager" in the list of managers. */
const nobody = 'nobody';

function PersonForm({ person, onClose }: { person: Person | null; onClose: () => void }) {
  const { fields } = t.people;
  const me = useMe();
  const toast = useToast();
  const { wide } = useScreen();
  const { departments } = useReference();
  const colleagues = useColleagues();
  const create = useSend('post', '/people');
  const change = useSend('put', '/people/{id}');
  const { busy, problem, clear } = person ? change : create;
  const [draft, setDraft] = useState(() => draftOf(person));
  const [heir, setHeir] = useState<string | null>(null);
  const [made, setMade] = useState<Schema<'CreatedPerson'> | null>(null);
  const [tried, setTried] = useState(false);

  const set = (part: Partial<Draft>) => {
    setDraft({ ...draft, ...part });
    // Who takes over stays on the page: it is asked together with what is being changed.
    if (problem && problem.code !== 'manager_needed') clear();
  };
  /** What is missing is said at once, everything else by the server. */
  const wrong = (field: string, value: string | null = 'here'): string | null => {
    if (tried && !value?.trim()) return t.fieldProblem({ code: 'required' });
    if (field === 'email' && problem?.code === 'email_taken') return t.problem(problem);
    const found = problem?.errors.find((one) => one.field === field);
    return found ? t.fieldProblem(found) : null;
  };
  const inField = problem?.code === 'invalid' && problem.errors.length > 0;

  // Whoever decides about claims works here and is no employee. In the demo it is one of the visitor's own people.
  const managers = colleagues
    .filter((one) => one.id !== person?.id && one.active && one.role !== 'employee')
    .filter((one) => !me.demo || one.editable || one.id === draft.managerId)
    .map((one) => ({
      value: one.id,
      label: t.pick(one.name),
      note: t.pick(one.jobTitle),
      leading: <Avatar name={t.pick(one.name)} size={32} />,
    }));

  const save = async () => {
    setTried(true);
    const name = { en: draft.nameEn.trim(), ar: draft.nameAr.trim() };
    const jobTitle = { en: draft.jobEn.trim(), ar: draft.jobAr.trim() };
    const email = draft.email.trim();
    const { role, grade, departmentId, managerId, active } = draft;
    if (!departmentId || !email || !name.en || !name.ar || !jobTitle.en || !jobTitle.ar) return;
    const iban = draft.iban.replace(/\s/g, '').toUpperCase();
    const given = { name, jobTitle, email, role, grade, departmentId, managerId };
    if (!person) {
      const created = await create.send({ body: { ...given, iban: iban || null } });
      if (!created) return;
      if (created.password) return setMade(created);
    } else {
      const { version } = person;
      const body = {
        ...given,
        active,
        version,
        ...(iban ? { iban } : null),
        ...(heir ? { reportsTo: heir } : null),
      };
      if (!(await change.send({ path: { id: person.id }, body }))) return;
    }
    toast({ text: t.rules.saved });
    onClose();
  };

  if (made?.password)
    return <FirstPassword password={made.password} name={made.person.name} onClose={onClose} />;
  const pair = wide ? ({ flexDirection: 'row', gap: 12 } as const) : { gap: 20 };
  const half = wide ? { flex: 1, minWidth: 0 } : null;
  return (
    <Sheet
      open
      title={person ? t.pick(person.name) : t.people.new}
      onClose={onClose}
      closeLabel={t.act.close}
      foot={
        <Button
          label={person ? t.act.save : t.people.create}
          busy={busy}
          grow
          onPress={() => void save()}
        />
      }
    >
      <View style={{ gap: 20 }}>
        {problem && !inField && problem.code !== 'email_taken' ? (
          <NoticeBar kind="marker" text={t.problem(problem)} />
        ) : null}
        <View style={pair}>
          <View style={half}>
            <Field
              label={fields.nameEnglish}
              value={draft.nameEn}
              onChangeText={(nameEn) => set({ nameEn })}
              error={wrong('name.en', draft.nameEn)}
            />
          </View>
          <View style={half}>
            <Field
              label={fields.nameArabic}
              value={draft.nameAr}
              onChangeText={(nameAr) => set({ nameAr })}
              error={wrong('name.ar', draft.nameAr)}
            />
          </View>
        </View>
        <Field
          label={fields.email}
          value={draft.email}
          onChangeText={(email) => set({ email })}
          inputMode="email"
          autoCapitalize="none"
          autoCorrect={false}
          error={wrong('email', draft.email)}
        />
        <View style={pair}>
          <View style={half}>
            <Field
              label={fields.jobEnglish}
              value={draft.jobEn}
              onChangeText={(jobEn) => set({ jobEn })}
              error={wrong('jobTitle.en', draft.jobEn)}
            />
          </View>
          <View style={half}>
            <Field
              label={fields.jobArabic}
              value={draft.jobAr}
              onChangeText={(jobAr) => set({ jobAr })}
              error={wrong('jobTitle.ar', draft.jobAr)}
            />
          </View>
        </View>
        <View style={pair}>
          <View style={half}>
            <SelectField
              label={fields.role}
              value={draft.role}
              options={roles.map((value) => ({ value, label: t.role[value] }))}
              placeholder={t.field.chooseOne}
              words={selectWords}
              onChange={(role) => set({ role })}
              error={wrong('role')}
            />
          </View>
          <View style={half}>
            <SelectField
              label={fields.grade}
              value={draft.grade}
              options={grades.map((value) => ({ value, label: t.grade[value] }))}
              placeholder={t.field.chooseOne}
              words={selectWords}
              onChange={(grade) => set({ grade })}
              error={wrong('grade')}
            />
          </View>
        </View>
        <SelectField
          label={fields.department}
          value={draft.departmentId}
          options={departments.map(({ id, name }) => ({ value: id, label: t.pick(name) }))}
          placeholder={t.field.chooseOne}
          words={selectWords}
          onChange={(departmentId) => set({ departmentId })}
          error={wrong('departmentId', draft.departmentId)}
        />
        <SelectField
          label={fields.manager}
          value={draft.managerId ?? nobody}
          options={[{ value: nobody, label: fields.nobody }, ...managers]}
          placeholder={t.field.chooseOne}
          words={selectWords}
          onChange={(value) => set({ managerId: value === nobody ? null : value })}
          error={wrong('managerId')}
        />
        <Field
          label={fields.iban}
          optional={t.field.optional}
          value={draft.iban}
          onChangeText={(iban) => set({ iban })}
          hint={fields.ibanHint(person?.ibanEnd ?? null)}
          autoCapitalize="characters"
          autoCorrect={false}
          print
          error={wrong('iban')}
        />
        {/* Where the switch was a moment ago, because there the eyes are. */}
        {person && problem?.code === 'manager_needed' ? (
          <SelectField
            label={t.people.whoTakesOver(problem.details.count ?? 1, person.name)}
            value={heir}
            options={managers}
            placeholder={t.field.chooseOne}
            words={selectWords}
            onChange={setHeir}
          />
        ) : null}
        {person ? (
          <Toggle
            label={fields.active}
            value={draft.active}
            onChange={(active) => set({ active })}
          />
        ) : null}
      </View>
    </Sheet>
  );
}

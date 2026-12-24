import { useState } from 'react';

import { signOut, useMe } from '@/api/session';
import { Button, Sheet, Txt } from '@/design';
import { t } from '@/i18n/texts';

import { Refusal } from './Refusal';
import { SignInForm } from './SignInForm';
import { useDoor } from './useDoor';

/**
 * Lies over the page when the server does not know the session any more. Whoever has a password signs in right here and goes on: the page
 * below stays as it is, with everything that was typed. A visitor has none; what they did is gone, so the only way on is a new visit.
 */
export function SessionOver() {
  const me = useMe();
  const door = useDoor();
  const [ended] = useState(() => me.demo !== null && Date.parse(me.demo.endsAt) <= Date.now());
  return (
    <Sheet
      open
      title={ended ? t.session.visitOver : t.session.over}
      closeLabel={t.act.close}
      onClose={() => void signOut()}
    >
      {me.demo ? (
        <>
          <Txt>{ended ? t.session.visitOverText : t.session.visitLost}</Txt>
          <Refusal problem={door.problem} />
          <Button
            label={t.session.startNew}
            busy={door.opening !== null}
            onPress={() => void door.enter(me.person.role)}
          />
        </>
      ) : (
        <>
          <Txt>{t.session.overText}</Txt>
          <SignInForm email={me.person.email} />
        </>
      )}
    </Sheet>
  );
}

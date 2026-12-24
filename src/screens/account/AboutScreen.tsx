import Constants from 'expo-constants';
import { View } from 'react-native';

import { useConfig } from '@/api/config';
import { useSession } from '@/api/session';
import type { Role } from '@/api/types';
import { Button, Page, size, Strip, TextLink, Txt, useScreen } from '@/design';
import { backTo } from '@/frame/paths';
import { dayInDubai } from '@/i18n/format';
import { t } from '@/i18n/texts';

import { code, proof } from './code';
import { Part } from './Part';
import { Refusal } from './Refusal';
import { useDoor } from './useDoor';

/** What this is, what is made up and what is real. It can be read without signing in. */
export function AboutScreen() {
  const me = useSession((session) => session.me);
  const { wide } = useScreen();
  const back = !me
    ? { label: t.act.backTo(t.app.name), onPress: () => backTo('/') }
    : wide
      ? undefined
      : { label: t.act.backTo(t.nav.more), onPress: () => backTo('/more') };
  return (
    <Page width={size.reading} head={{ title: t.about.title, back }}>
      <Strip>
        <View className="gap-2 pb-2">
          <Txt variant="heading">{t.about.what}</Txt>
          <Txt tone="muted">{t.about.portfolio}</Txt>
        </View>
        <Part title={t.about.madeUp}>
          <Txt>{t.about.madeUpText}</Txt>
        </Part>
        <Part title={t.about.real}>
          <Txt>{t.about.realText}</Txt>
          <TextLink label={t.about.realReading} href={proof.reading} />
          <TextLink label={t.about.realRules} href={proof.rules} />
          <TextLink label={t.about.realMatching} href={proof.matching} />
          <TextLink label={t.about.realVat} href={proof.vat} />
        </Part>
        <Reader />
        {me?.demo ? <Visit role={me.person.role} endsAt={me.demo.endsAt} /> : null}
        <Part title={t.about.notAdvice}>
          <Txt>{t.about.notAdviceText}</Txt>
        </Part>
        <Part title={t.about.code}>
          <TextLink label={t.about.codeServer} href={code.server} />
          <TextLink label={t.about.codeApp} href={code.app} />
          <Txt variant="small" tone="muted">
            {`${t.about.version(Constants.expoConfig?.version ?? '')}. ${t.about.licences}`}
          </Txt>
        </Part>
      </Strip>
    </Page>
  );
}

/** Claude or our own reader: the server says which of the two is at work here. Nothing is claimed before it has answered. */
function Reader() {
  const config = useConfig();
  if (!config.data) return null;
  return (
    <Part title={t.about.reader}>
      <Txt>{config.data.reading === 'claude' ? t.about.readerClaude : t.about.readerRules}</Txt>
    </Part>
  );
}

function Visit({ role, endsAt }: { role: Role; endsAt: string }) {
  const door = useDoor();
  return (
    <Part title={t.about.visit}>
      <Txt>{t.about.visitEnds(endsAt, dayInDubai(endsAt))}</Txt>
      <Txt>{t.about.startAgainText}</Txt>
      <Refusal problem={door.problem} />
      <View className="items-start">
        <Button
          kind="quiet"
          icon="refresh"
          label={t.about.startAgain}
          busy={door.opening !== null}
          onPress={() => void door.enter(role)}
        />
      </View>
    </Part>
  );
}

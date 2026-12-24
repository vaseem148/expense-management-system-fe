import { Slot } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { Button, Page, useScreen } from '@/design';
import { Pages } from '@/frame/Pages';
import { usePath } from '@/frame/paths';
import { t } from '@/i18n/texts';

import { ClaimsList } from './ClaimsList';
import { NewClaimSheet } from './NameSheet';
import { useClaims } from './useClaims';

export function ClaimsLayout() {
  const { wide } = useScreen();
  return wide ? <Beside /> : <Pages />;
}

/** Wide screens: the list stays, the claim beside it changes. */
function Beside() {
  const { fullRail } = useScreen();
  const claims = useClaims();
  const path = usePath();
  const [naming, setNaming] = useState(false);
  const alone = path === '/claims' && !claims.first;
  const list = (
    <ClaimsList
      claims={claims}
      chosen={path.split('/')[2] ?? claims.first}
      onNew={() => setNaming(true)}
    />
  );
  return (
    <Page
      head={{
        title: t.claims.title,
        actions: (
          <Button kind="quiet" icon="plus" label={t.claims.new} onPress={() => setNaming(true)} />
        ),
      }}
      width={1240}
      scroll={alone}
    >
      {alone ? (
        list
      ) : (
        <View style={{ flex: 1, minHeight: 0, flexDirection: 'row', gap: 24, marginBottom: -40 }}>
          <ScrollView
            style={{ width: fullRail ? 400 : 330, flexGrow: 0 }}
            contentContainerStyle={{ paddingBottom: 40 }}
          >
            {list}
          </ScrollView>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Slot />
          </View>
        </View>
      )}
      <NewClaimSheet open={naming} onClose={() => setNaming(false)} />
    </Page>
  );
}

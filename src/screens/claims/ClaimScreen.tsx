import { useLocalSearchParams } from 'expo-router';

import { ClaimPanel } from './ClaimPanel';

export function ClaimScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ClaimPanel key={id} id={id} />;
}

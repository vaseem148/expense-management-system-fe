import { useLocalSearchParams } from 'expo-router';

import { ApprovalPanel } from './ApprovalPanel';

export function ApprovalScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ApprovalPanel key={id} id={id} />;
}

import { useLocalSearchParams } from 'expo-router';

import { ExpensePanel } from './ExpensePanel';

export function ExpenseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ExpensePanel key={id} id={id} />;
}

import { useLocalSearchParams } from 'expo-router';

import { BudgetPage } from './BudgetPage';
import { monthOfAddress } from './MonthStepper';

export function BudgetScreen() {
  const { department, month } = useLocalSearchParams<{ department: string; month?: string }>();
  return <BudgetPage key={department} department={department} start={monthOfAddress(month)} />;
}

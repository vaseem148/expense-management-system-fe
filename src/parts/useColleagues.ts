import type { Schema } from '@/api/types';
import { useGet } from '@/api/useApi';

export type Person = Schema<'Person'>;
const nobody: readonly Person[] = [];

/** Everybody of the company by name, for choosing one of them. Only for roles that may see people. */
export const useColleagues = (): readonly Person[] =>
  useGet('/people', { query: { limit: 100 } }).data?.items ?? nobody;

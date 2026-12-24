import { useState } from 'react';

import { asProblem, type Problem } from '@/api/problem';
import { signInToDemo, useSession } from '@/api/session';
import type { Role } from '@/api/types';
import { go } from '@/frame/paths';

/** One of the four doors into the demo company, for every page that has such buttons. Behind it everybody begins at home. */
export function useDoor() {
  const opening = useSession((session) => session.opening);
  const [problem, setProblem] = useState<Problem | null>(null);
  async function enter(role: Role): Promise<void> {
    setProblem(null);
    try {
      await signInToDemo(role);
      go('/home', 'replace');
    } catch (error) {
      setProblem(asProblem(error));
    }
  }
  return { enter, opening, problem };
}

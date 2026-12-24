import { createContext } from 'react';

/**
 * True while no page may be drawn: the frame leads somewhere else, or the page is not for this role. The pages keep their place then. A
 * navigator that is taken away, if only for a moment, forgets where it was, and the address changes to any page.
 */
export const HiddenContext = createContext(false);

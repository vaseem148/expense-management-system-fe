import type { ReactNode } from 'react';

import type * as phone from './Camera';

/** In the browser the camera of the phone opens through a file field: it knows its focus and its light better than a page. */
export const ownCamera = false;

export const Camera = (_: Parameters<typeof phone.Camera>[0]): ReactNode => null;

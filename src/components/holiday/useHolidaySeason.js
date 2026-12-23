import { useSyncExternalStore } from 'react';
import { isHolidaySeason } from '../../lib/season';

const noopSubscribe = () => () => {};

/**
 * true during the holiday season, decided in the browser. Always false on the
 * server and during hydration: pages are prerendered at build time, so a date
 * check there would bake in the build date and cause a hydration mismatch.
 */
const useHolidaySeason = () => useSyncExternalStore(noopSubscribe, isHolidaySeason, () => false);

export default useHolidaySeason;

import { useMediaQuery } from '@vueuse/core';

/** True on touch-only devices, where hover tooltips get stuck open after a tap. */
export const useIsTouch = () => useMediaQuery('(hover: none)');

/** Phone-sized viewport. */
export const useIsPhone = () => useMediaQuery('(max-width: 560px)');

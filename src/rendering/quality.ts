import { GRAPHICS_PLANS, graphicsOf } from '../stores/graphics.ts';
import type { GraphicsPlan } from '../stores/graphics.ts';
import { useSettings } from '../stores/settings.ts';

/**
 * The graphics setting in this frame. The park reads the Player's choice once, before anything is
 * drawn, so that a change takes effect everywhere at once. The model viewer keeps to High.
 */
export const quality: { plan: GraphicsPlan } = { plan: GRAPHICS_PLANS.high };

export function followGraphics(): GraphicsPlan {
  quality.plan = GRAPHICS_PLANS[graphicsOf(useSettings.getState())];
  return quality.plan;
}

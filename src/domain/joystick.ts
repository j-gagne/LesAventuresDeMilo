import { clamp } from './geometry';
import type { Point } from './geometry';

export interface JoystickResponse { vector: Point; sector: number | null }
export interface JoystickSettings { deadzone: number; sensitivity: number; hysteresis: number }

/** Huit secteurs et hystérésis angulaire; amplitude conservée après la zone morte. */
export function joystickResponse(offset: Point, radius: number, previousSector: number | null, config: JoystickSettings): JoystickResponse {
  const amplitude = clamp(Math.hypot(offset.x, offset.y) / radius, 0, 1);
  if (amplitude <= config.deadzone) return { vector: { x: 0, y: 0 }, sector: previousSector };
  const angle = Math.atan2(offset.y, offset.x);
  let sector = Math.round(angle / (Math.PI / 4));
  if (previousSector !== null) {
    const difference = Math.atan2(Math.sin(angle - previousSector * Math.PI / 4), Math.cos(angle - previousSector * Math.PI / 4));
    if (Math.abs(difference) < Math.PI / 8 + config.hysteresis) sector = previousSector;
  }
  const strength = clamp((amplitude - config.deadzone) / (1 - config.deadzone) * config.sensitivity, 0, 1);
  return { vector: { x: Math.cos(sector * Math.PI / 4) * strength, y: Math.sin(sector * Math.PI / 4) * strength }, sector };
}

import type { ActionLens } from '@shared/schemas';
import type { LensConfig } from './types.js';
import { crisisLensConfig } from './crisis.js';
import { emergencyLensConfig } from './emergency.js';
import { medicalLensConfig } from './medical.js';

const lensConfigs: Record<ActionLens, LensConfig> = {
  medical: medicalLensConfig,
  emergency: emergencyLensConfig,
  crisis: crisisLensConfig,
};

/** Returns the shared behavior configuration for an analysis lens.
 * @param lens Lens whose prompt and safety policy are needed.
 */
export function getLensConfig(lens: ActionLens): LensConfig {
  return lensConfigs[lens];
}

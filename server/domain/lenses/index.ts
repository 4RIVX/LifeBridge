import type { ActionLens } from '../schemas.js';
import type { LensConfig } from './types.js';
import { crisisLensConfig } from './crisis.js';
import { emergencyLensConfig } from './emergency.js';
import { medicalLensConfig } from './medical.js';

const lensConfigs: Record<ActionLens, LensConfig> = {
  medical: medicalLensConfig,
  emergency: emergencyLensConfig,
  crisis: crisisLensConfig,
};

export function getLensConfig(lens: ActionLens): LensConfig {
  return lensConfigs[lens];
}

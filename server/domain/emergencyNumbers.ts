/** A trusted emergency service label and phone number. */
export interface EmergencyNumber {
  label: string;
  phone: string;
}

/** Region identifiers supported by the built-in emergency table. */
export type EmergencyRegion = 'IN' | 'US' | 'UK' | 'EU' | 'default';

const emergencyNumbers: Record<EmergencyRegion, readonly EmergencyNumber[]> = {
  IN: [
    { label: 'Unified emergency', phone: '112' },
    { label: 'Ambulance', phone: '108' },
    { label: 'Police', phone: '100' },
    { label: 'Fire', phone: '101' },
  ],
  US: [{ label: 'Emergency services', phone: '911' }],
  UK: [
    { label: 'Emergency services', phone: '999' },
    { label: 'Emergency services', phone: '112' },
  ],
  EU: [{ label: 'European emergency number', phone: '112' }],
  default: [
    {
      label: 'Emergency services (where supported; verify locally)',
      phone: '112',
    },
  ],
};

/** Returns a copy of trusted emergency contacts, falling back when unknown.
 * @param region Optional region code; unsupported values use the default entry.
 */
export function getEmergencyNumbers(region?: string | null): EmergencyNumber[] {
  const normalizedRegion = region?.trim().toUpperCase();
  const selectedRegion =
    normalizedRegion && Object.hasOwn(emergencyNumbers, normalizedRegion)
      ? (normalizedRegion as EmergencyRegion)
      : 'default';

  return emergencyNumbers[selectedRegion].map(({ label, phone }) => ({
    label,
    phone,
  }));
}

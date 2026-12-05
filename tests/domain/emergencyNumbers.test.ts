import { describe, expect, it } from 'vitest';
import { getEmergencyNumbers } from '../../server/domain/emergencyNumbers.js';

describe('getEmergencyNumbers', () => {
  it('provides the specified Indian emergency services', () => {
    expect(getEmergencyNumbers('IN')).toEqual([
      { label: 'Unified emergency', phone: '112' },
      { label: 'Ambulance', phone: '108' },
      { label: 'Police', phone: '100' },
      { label: 'Fire', phone: '101' },
    ]);
  });

  it.each([
    ['US', [{ label: 'Emergency services', phone: '911' }]],
    [
      'UK',
      [
        { label: 'Emergency services', phone: '999' },
        { label: 'Emergency services', phone: '112' },
      ],
    ],
    ['EU', [{ label: 'European emergency number', phone: '112' }]],
  ])('returns the static %s entries', (region, expected) => {
    expect(getEmergencyNumbers(region)).toEqual(expected);
  });

  it('normalizes region casing and surrounding whitespace', () => {
    expect(getEmergencyNumbers(' uk ')).toEqual(getEmergencyNumbers('UK'));
  });

  it.each([undefined, null, '', 'ZZ'])('uses the fallback for %s', (region) => {
    expect(getEmergencyNumbers(region)).toEqual([
      {
        label: 'Emergency services (where supported; verify locally)',
        phone: '112',
      },
    ]);
  });

  it('returns copies so callers cannot mutate the static table', () => {
    const first = getEmergencyNumbers('IN');
    first[0].phone = '000';

    expect(getEmergencyNumbers('IN')[0].phone).toBe('112');
  });
});

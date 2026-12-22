import { describe, expect, it } from 'vitest';
import { getCurrentLocation, usableOrigin } from '../src/utils/currentLocationHelper';

describe('출발지', () => {
  it('위치를 못 잡으면 시험 모드가 아닌 한 출발지로 쓰지 않는다', async () => {
    const loc = await getCurrentLocation(10, undefined as unknown as Geolocation);
    const failed = loc.source === 'GPS' ? { ...loc, source: 'FALLBACK' as const } : loc;
    expect(usableOrigin(failed, false)).toBe(false);
    expect(usableOrigin(failed, true)).toBe(true);
    expect(usableOrigin({ x: 127, y: 37.5, source: 'GPS' }, false)).toBe(true);
  });
});

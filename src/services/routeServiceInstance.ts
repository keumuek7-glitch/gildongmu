import { DailyLimit } from './dailyLimit';
import { gdStore } from './familyRelayClient';
import { STATIC_DEMO } from './routeApiClient';
import { RouteCache } from './routeCache';
import { createRouteService, pickProvider } from './routeService';
import { findLocalSubwayRoutes } from './subwayLocal';
import { findWalkOnlyRoute } from './walkRouter';

/** 앱이 실제로 쓰는 길 찾기(폰의 저장소 사용). 순수 로직은 routeService.ts 에 있습니다. */
export const routeCache = new RouteCache(gdStore);
export const dailyLimit = new DailyLimit(gdStore);

/** 길 찾기(ODsay) 키. 이 폰의 설정에만 저장되고, 가족 연결·공유 링크에는 들어가지 않습니다. */
export const getOdsayKey = (): string => gdStore.get('odsayKey', '');
export function setOdsayKey(k: string): void {
  const v = k.trim();
  if (v) gdStore.set('odsayKey', v);
  else gdStore.del('odsayKey');
}

export const routeService = createRouteService({
  getProvider: () => pickProvider({ odsayKey: getOdsayKey(), staticDemo: STATIC_DEMO, demo: gdStore.get('testMode', false) }),
  cache: routeCache,
  limit: dailyLimit,
  // 서울 지하철만 타는 길은 앱이 먼저 직접 계산하고, 못 찾을 때만 바깥 길 찾기를 부릅니다.
  local: findLocalSubwayRoutes,
  // 1km 안쪽 가까운 곳은 걸어서 가는 길만 앱이 직접 보여 줍니다.
  walk: async (c) => findWalkOnlyRoute(c),
});

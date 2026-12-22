/**
 * 외국어 화면에서 역명 옆에 붙일 역번호(외부코드)와 로마자 표기를 공식 자료에서 뽑아 src/data/stationNames.json 을 만듭니다.
 * 실행: npx tsx scripts/buildStationNames.ts
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { normalizeLineKey, normalizeStationName } from '../src/core/metadata/stationTransferMetadata';

const SRC = 'data/raw/seoul-stations/seoul_stations_OA-15442.csv';
/** 자료의 노선 이름 → 앱의 노선 이름 */
const LINE_ALIAS: Record<string, string> = { 경의선: '경의중앙선' };

const cells = (line: string) =>
  [...line.matchAll(/(?:^|,)("(?:[^"]|"")*"|[^,]*)/g)].map((m) => m[1]!.replace(/^"|"$/g, '').replace(/""/g, '"').trim());

const [head, ...rows] = readFileSync(SRC, 'utf8').trim().split('\n');
const cols = cells(head!);
const names: Record<string, { code: string; roman: string }> = {};
for (const row of rows) {
  const c = cells(row);
  const get = (k: string) => c[cols.indexOf(k)] ?? '';
  const line = normalizeLineKey(get('LINE_NUM'));
  const key = `${LINE_ALIAS[line] ?? line}|${normalizeStationName(get('STATION_NM'))}`;
  if (get('FR_CODE') && get('STATION_NM_ENG')) names[key] = { code: get('FR_CODE'), roman: get('STATION_NM_ENG') };
}
writeFileSync('src/data/stationNames.json', JSON.stringify(names) + '\n');
console.log(`${Object.keys(names).length}개`);

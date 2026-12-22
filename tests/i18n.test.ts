import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Rich } from '../src/components/Rich';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { buildGuideLink, parseGuideLink } from '../src/core/guardian/familyRelay';
import { decodeGuardianLink, encodeGuardianLink } from '../src/core/guardian/guardianLinkCodec';
import { boardingCheckFor, transferCheckFor } from '../src/core/safety/directionCheck';
import { BUS_VISUAL, getLineVisual } from '../src/core/metadata/subwayLineVisuals';
import type { RideLeg } from '../src/core/stateMachine/routeLegBuilder';
import { boardingVM, preAlightVM, preprocessForSpeech } from '../src/core/tts/guidanceSpeechBuilder';
import { setLang, trIn } from '../src/i18n';
import { MESSAGES } from '../src/i18n/messages';
import { plainText, stationText } from '../src/i18n/stations';

const HANGUL = /[가-힣]/;
const FOREIGN = ['ja', 'en', 'zh'] as const;
const placeholders = (s: string) => [...new Set(s.match(/\{\w+\}/g) ?? [])].sort();

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]));

const leg: RideLeg = {
  id: 'l',
  type: 'SUBWAY_LEG',
  lineKey: '2호선',
  visual: getLineVisual('2호선'),
  boardName: 'A',
  alightName: 'B',
  stations: ['A', 'C', 'B'],
  hopSeconds: [60, 60],
  expectedSec: 120,
  way: 'D',
  nextStation: 'C',
};

afterEach(() => setLang('ko'));

describe('번역 사전', () => {
  it('화면 코드에서 tr()로 쓰는 문장은 모두 사전에 있다', () => {
    const missing: string[] = [];
    for (const f of files('src').filter((p) => /\.tsx?$/.test(p))) {
      for (const m of readFileSync(f, 'utf8').matchAll(/\btr(?:In\(\w+,\s*|\()\s*(['"])((?:(?!\1).)+)\1/g)) {
        if (!MESSAGES[m[2]!]) missing.push(`${f}: ${m[2]}`);
      }
    }
    expect(missing).toEqual([]);
  });
  it('바꿔 넣는 칸({name} 등)이 모든 언어에서 같다', () => {
    for (const [ko, row] of Object.entries(MESSAGES)) {
      for (const l of FOREIGN) expect(placeholders(row[l]), `${l}: ${ko}`).toEqual(placeholders(ko));
    }
  });
});

describe('외국어 안내', () => {
  it.each(FOREIGN)('%s: 이름이 한글이 아니면 안내문에 한글이 남지 않는다', (l) => {
    setLang(l);
    const all = [boardingVM(leg), preAlightVM(leg)].flatMap((v) => [v.title, ...v.lines, v.speech]);
    const check = boardingCheckFor(leg);
    for (const t of [...all, check.question, check.hint!, transferCheckFor(leg).question]) expect(t).not.toMatch(HANGUL);
  });
  it('버스 안내도 일본어로 나온다', () => {
    setLang('ja');
    const bus: RideLeg = { ...leg, type: 'BUS_LEG', busNo: '273', lineKey: '버스', visual: BUS_VISUAL };
    expect(boardingVM(bus).title).toBe('273番バスに乗ってください');
  });
  it('한국어 읽기 규칙은 다른 언어 음성에 쓰지 않는다', () => {
    setLang('en');
    expect(preprocessForSpeech('About 30 m')).toBe('About 30 m');
  });
  it('사전에 없는 말(직접 쓴 한 마디)은 그대로 둔다', () => {
    expect(trIn('ja', '파란 문 앞')).toBe('파란 문 앞');
  });
});

describe('받는 사람 언어가 담긴 링크', () => {
  const app = 'https://example.com/app/?role=child';
  it('도착지 링크', () => {
    const u = new URL(encodeGuardianLink(app, { name: '서울역', x: 126.97, y: 37.55 }, 'ja'));
    expect(u.searchParams.get('lang')).toBe('ja');
    expect(u.searchParams.get('role')).toBe('elder');
    expect(decodeGuardianLink(u.search)?.name).toBe('서울역');
  });
  it('방향 안내 링크', () => {
    const u = new URL(buildGuideLink(app, { g: { lat: 37.5, lng: 127, pan: 0, phrase: '곧장 가요' }, trip: null }, 'zh'));
    expect(u.searchParams.get('lang')).toBe('zh');
    expect(parseGuideLink(u.search)).not.toBeNull();
  });
});

describe('외국어 역명', () => {
  const table = { '1호선|제기동': { code: '125', roman: 'Jegi-dong' } };
  it('공식 자료의 안내판 역번호를 쓴다 (내부 코드 아님)', () => {
    setLang('en');
    expect(stationText('제기동', '1호선')).toBe('⟦125|1호선⟧제기동 (Jegi-dong)');
    expect(stationText('청량리(서울시립대입구)', '수도권 1호선')).toContain('⟦124|1호선⟧청량리');
    expect(stationText('혜화', '4호선')).toBe('⟦420|4호선⟧혜화 (Hyehwa)');
  });
  it('자료에 있는 역만 번호와 로마자를 붙인다', () => {
    expect(stationText('제기동', '1호선', table)).toBe('제기동');
    setLang('ja');
    expect(stationText('제기동역', '수도권 1호선', table)).toBe('⟦125|1호선⟧제기동역 (Jegi-dong)');
    expect(stationText('강남', '신분당선', table)).toBe('강남');
  });
});

describe('동그라미 역번호', () => {
  it('화면에서는 노선 색 동그라미가 역명 앞에 오고, 읽는 글에는 번호만 남는다', () => {
    const t = '⟦125|1호선⟧제기동 (Jegi-dong)';
    const html = renderToStaticMarkup(createElement(Rich, { text: t }));
    expect(html).toMatch(/<span class="st-no" style="border-color:#0052A4">125<\/span>제기동/);
    expect(html).not.toContain('⟦');
    expect(plainText(t)).toBe('125 제기동 (Jegi-dong)');
  });
});

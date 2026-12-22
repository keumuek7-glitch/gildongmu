import type { RideLeg } from '../core/stateMachine/routeLegBuilder';
import { getLang, type Lang } from './index';

type Foreign = Exclude<Lang, 'ko'>;

const LINES: Record<string, Record<Foreign, string>> = {
  경의중앙선: { ja: '京義・中央線', en: 'Gyeongui-Jungang Line', zh: '京义·中央线' },
  수인분당선: { ja: '水仁・盆唐線', en: 'Suin-Bundang Line', zh: '水仁·盆唐线' },
  신분당선: { ja: '新盆唐線', en: 'Shinbundang Line', zh: '新盆唐线' },
  공항철도: { ja: '空港鉄道', en: 'Airport Railroad', zh: '机场铁路' },
};

const COLORS: Record<string, Record<Foreign, string>> = {
  남색: { ja: '紺色', en: 'navy', zh: '深蓝色' },
  초록색: { ja: '緑色', en: 'green', zh: '绿色' },
  주황색: { ja: 'オレンジ色', en: 'orange', zh: '橙色' },
  하늘색: { ja: '水色', en: 'sky blue', zh: '天蓝色' },
  보라색: { ja: '紫色', en: 'purple', zh: '紫色' },
  황토색: { ja: '黄土色', en: 'ochre', zh: '土黄色' },
  올리브색: { ja: 'オリーブ色', en: 'olive', zh: '橄榄绿' },
  분홍색: { ja: 'ピンク色', en: 'pink', zh: '粉色' },
  금색: { ja: '金色', en: 'gold', zh: '金色' },
  청록색: { ja: '青緑色', en: 'teal', zh: '青绿色' },
  노란색: { ja: '黄色', en: 'yellow', zh: '黄色' },
  빨간색: { ja: '赤色', en: 'red', zh: '红色' },
  파란색: { ja: '青色', en: 'blue', zh: '蓝色' },
};

/** 노선 이름 ('2호선' → '2号線'). 모르는 이름은 한글 그대로 */
export function lineName(key: string): string {
  const lang = getLang();
  if (lang === 'ko') return key;
  const n = key.match(/^(\d+)호선$/)?.[1];
  if (n) return { ja: `${n}号線`, en: `Line ${n}`, zh: `${n}号线` }[lang];
  return key === '전철' ? { ja: '電車', en: 'subway', zh: '地铁' }[lang] : (LINES[key]?.[lang] ?? key);
}

/** 읽어 줄 때 쓰는 '노선 + 색깔' */
export function lineWithColor(leg: RideLeg): string {
  const lang = getLang();
  const color = leg.visual.colorName;
  if (!color) return lineName(leg.lineKey);
  if (lang === 'ko') return `${leg.lineKey} ${color}`;
  const c = COLORS[color]?.[lang];
  if (!c) return lineName(leg.lineKey);
  return lang === 'en' ? `${c} ${lineName(leg.lineKey)}` : `${lineName(leg.lineKey)}（${c}）`;
}

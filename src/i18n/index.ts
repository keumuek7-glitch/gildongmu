/**
 * 받는 사람 언어(한국어·일본어·영어·중국어 간체).
 * 한국어 문장이 그대로 사전의 열쇠입니다. 사전에 없는 문장은 한국어 그대로 보여 줍니다.
 * 역·정류장·장소 이름은 옮기지 않아요(공식 외국어 표기 자료가 없으면 지어내지 않음). 안내판과 맞춰 볼 수 있게 한글 그대로 둡니다.
 */
import { MESSAGES } from './messages';

export type Lang = 'ko' | 'ja' | 'en' | 'zh';

export const LANGS: Array<{ code: Lang; label: string }> = [
  { code: 'ko', label: '한국어' },
  { code: 'ja', label: '日本語' },
  { code: 'en', label: 'English' },
  { code: 'zh', label: '中文' },
];

/** 음성 합성·날짜 표시에 쓰는 언어 태그 */
export const LOCALE: Record<Lang, string> = { ko: 'ko-KR', ja: 'ja-JP', en: 'en-US', zh: 'zh-CN' };

export function parseLang(v: unknown): Lang | null {
  return v === 'ko' || v === 'ja' || v === 'en' || v === 'zh' ? v : null;
}

let current: Lang = 'ko';
export const getLang = (): Lang => current;
export function setLang(l: Lang): void {
  current = l;
}

export type Vars = Record<string, string | number>;

const fill = (s: string, vars?: Vars) =>
  vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : s;

/** 정한 언어로 옮김 (화면 언어와 다른 언어로 보낼 글에 씀) */
export function trIn(lang: Lang, ko: string, vars?: Vars): string {
  const row = lang === 'ko' ? undefined : MESSAGES[ko];
  return fill(row ? row[lang as Exclude<Lang, 'ko'>] : ko, vars);
}

/** 지금 화면 언어로 옮김 */
export const tr = (ko: string, vars?: Vars): string => trIn(current, ko, vars);

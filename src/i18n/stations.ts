/**
 * 외국어 화면의 역명 표시: [동그라미 역번호] 한글(안내판과 맞춰 보기) (로마자).
 * 문장 안에서는 역번호를 ⟦번호|노선⟧ 표시로 넣어 두고, 화면에서는 <Rich>가 노선 색 동그라미로 바꿔 그립니다.
 * 소리·알림·읽어 주기 글에는 plainText()로 번호만 남겨 씁니다.
 * 자료(src/data/stationNames.json, 열쇠는 "1호선|제기동")에 있는 것만 붙이고, 없으면 한글 이름만 보여 줍니다.
 * 번호와 로마자는 공식 자료의 값만 넣어요(직접 지어 옮기지 않음).
 * 주의: data/raw 좌표 자료의 '고유역번호'는 안내판의 역번호와 다른 내부 코드라 쓰지 않습니다.
 */
import namesJson from '../data/stationNames.json';
import { normalizeLineKey, normalizeStationName } from '../core/metadata/stationTransferMetadata';
import { getLang } from './index';

export interface StationName {
  /** 안내판의 역번호 (예: "125") */
  code?: string;
  /** 로마자 표기 (예: "Jegi-dong") */
  roman?: string;
}

export function stationText(name: string, line?: string, table: Record<string, StationName> = namesJson): string {
  if (getLang() === 'ko') return name;
  const key = normalizeLineKey(line);
  const s = table[`${key}|${normalizeStationName(name)}`];
  return `${s?.code ? `⟦${s.code}|${key}⟧` : ''}${name}${s?.roman ? ` (${s.roman})` : ''}`;
}

export const BADGE = /⟦([^|⟧]+)\|([^⟧]*)⟧/g;
/** 동그라미 표시를 글자로만 (화면 읽기·알림·가족에게 보내는 글) */
export const plainText = (s: string): string => s.replace(BADGE, '$1 ');

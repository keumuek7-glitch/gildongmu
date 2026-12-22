import { Fragment } from 'react';
import { getLineVisual } from '../core/metadata/subwayLineVisuals';
import { BADGE } from '../i18n/stations';

/** 문장 속 ⟦번호|노선⟧ 을 지하철 노선도처럼 노선 색 동그라미 역번호로 그립니다 */
export function Rich({ text }: { text: string }) {
  // split 은 [글, 번호, 노선, 글, 번호, 노선, …, 글] 순서로 나눠 줘요
  const parts = text.split(BADGE);
  return (
    <>
      {parts.map((p, i) => {
        if (i % 3 === 0) return <Fragment key={i}>{p}</Fragment>;
        if (i % 3 === 2) return null;
        return <span key={i} className="st-no" style={{ borderColor: getLineVisual(parts[i + 1]).bgHex }}>{p}</span>;
      })}
    </>
  );
}

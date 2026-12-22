import { tr } from '../i18n';
/** 버스를 탄 뒤 내릴 곳을 지나친 것 같을 때: 화면 전체를 차지하고 버튼은 2개 */
export function BusAwayScreen(props: { onReroute: () => void; onDismiss: () => void }) {
  return (
    <div className="takeover takeover--warning" role="alertdialog" aria-live="assertive">
      <h1 className="takeover__title">{tr('지나친 것 같아요')}</h1>
      <button className="btn btn--primary" onClick={props.onReroute}>{tr('길 다시 찾기')}</button>
      <button className="btn btn--secondary" onClick={props.onDismiss}>{tr('괜찮아요')}</button>
    </div>
  );
}

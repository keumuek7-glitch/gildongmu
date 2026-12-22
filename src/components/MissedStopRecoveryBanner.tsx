import type { ReconcileWarning } from '../core/stateMachine/sessionTimeReconciler';
import { tr } from '../i18n';
import { stationText } from '../i18n/stations';
import { Rich } from './Rich';

/**
 * 앱을 다시 열었을 때 하차 시점이 지났는지 알리는 화면. 화면 전체를 차지하고 버튼은 2개 이하.
 * "곧 내려요"는 [알겠어요] 하나, "지났을 수 있어요"는 [길 다시 찾기] [계속 안내].
 */
export function MissedStopRecoveryBanner({
  warning,
  onReroute,
  onDismiss,
  line,
}: {
  warning: ReconcileWarning;
  onReroute: () => void;
  onDismiss: () => void;
  /** 전철 노선 (외국어 화면에서 역번호를 붙일 때) */
  line?: string;
}) {
  if (warning.kind === 'NONE') return null;
  if (warning.kind === 'ALIGHT_SOON') {
    return (
      <div className="takeover takeover--alert" role="alert">
        <h1 className="takeover__title"><Rich text={tr('곧 {name}에서 내려요', { name: stationText(warning.alightName, line) })} /></h1>
        <button className="btn btn--primary" onClick={onDismiss}>{tr('알겠어요')}</button>
      </div>
    );
  }
  return (
    <div className="takeover takeover--warning" role="alert">
      <h1 className="takeover__title">
        {tr('내릴 곳을 지났을 수 있어요')}
      </h1>
      <button className="btn btn--primary" onClick={onReroute}>{tr('길 다시 찾기')}</button>
      <button className="btn btn--secondary" onClick={onDismiss}>{tr('계속 안내')}</button>
    </div>
  );
}

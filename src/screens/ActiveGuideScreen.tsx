import type { ReactNode } from 'react';
import { currentLeg, type MultiLegState } from '../core/stateMachine/multiLegManager';
import { isRideLeg, type RideLeg } from '../core/stateMachine/routeLegBuilder';
import { currentTransitVM, type TransitState } from '../core/stateMachine/transitStateMachine';
import { BackButton } from '../components/BackButton';
import { BoardingDirectionCheck } from '../components/BoardingDirectionCheck';
import { arrivedVM } from '../core/tts/guidanceSpeechBuilder';
import {
  AccessWalkCard,
  ExitGuidanceCard,
  GuidanceBody,
  LineBanner,
  RouteStrip,
  TransferGuidanceCard,
  rideLabel,
  type SpeechBinding,
} from '../components/GuidanceCards';
import { tr } from '../i18n';
import { stationText } from '../i18n/stations';

function RideView(props: {
  leg: RideLeg;
  t: TransitState;
  onBoarded: () => void;
  onAlighted: () => void;
  onReroute: () => void;
  speak: (text: string) => void;
}) {
  const { leg, t } = props;
  const vm = currentTransitVM(leg, t);
  return (
    <div className="stack stack--fill">
      {/* 타기 전 방향 확인은 자기 버튼(2개)만 보여 주고, 큰 노선 띠는 화면 아래에 둡니다 */}
      {t.phase === 'WAITING_BOARDING' ? (
        <>
          <BoardingDirectionCheck key={leg.id} leg={leg} onBoarded={props.onBoarded} speak={props.speak} />
          <RouteStrip leg={leg} compact />
        </>
      ) : (
        <>
          <LineBanner visual={leg.visual} label={rideLabel(leg)} />
          <GuidanceBody vm={vm} onReplay={() => props.speak(vm.speech)} />
          {t.phase === 'WRONG_DIRECTION_SUSPECTED' ? (
            <button className="btn btn--primary" onClick={props.onReroute}>{tr('지금 위치에서 길 다시 찾기')}</button>
          ) : (
            <button className="btn btn--primary" onClick={props.onAlighted}>{tr('내렸어요')}</button>
          )}
        </>
      )}
    </div>
  );
}

/**
 * 길 안내 화면. 버튼은 [지금 할 일] 하나. 막히면 우측 상단 SOS 버튼으로 가족에게 전화해요.
 * 안내를 그만두려면 왼쪽 위의 작은 [뒤로]나 폰의 뒤로 버튼을 눌러요 (확인창이 떠요).
 * 이 화면에서는 화살표 글자를 쓰지 않아요(열차·버스 방향으로 읽힐 수 있어서).
 */
export function ActiveGuideScreen(props: {
  session: MultiLegState;
  binding: SpeechBinding;
  onBoarded: () => void;
  onAlighted: () => void;
  onWalkDone: () => void;
  onReroute: () => void;
  onFinish: () => void;
  /** 작은 [뒤로]: 안내를 그만할지 확인하는 일은 부르는 쪽에서 합니다 */
  onBack?: () => void;
  /** 걷는 구간에서 나침반 열기 */
  onCompass?: (target: { name: string; lat: number; lng: number }) => void;
}) {
  const { session, binding } = props;
  const leg = currentLeg(session);

  let body: ReactNode;
  if (session.finished || !leg) {
    body = (
      <div className="stack">
        <GuidanceBody vm={arrivedVM(session.destName)} />
        <button className="btn btn--primary" onClick={props.onFinish}>{tr('처음 화면으로')}</button>
      </div>
    );
  } else if (isRideLeg(leg) && session.transit) {
    body = (
      <RideView
        leg={leg}
        t={session.transit}
        onBoarded={props.onBoarded}
        onAlighted={props.onAlighted}
        onReroute={props.onReroute}
        speak={binding.speak}
      />
    );
  } else if (leg.type === 'TRANSFER_WALK_LEG') {
    const Card = leg.walkKind === 'TRANSFER' ? TransferGuidanceCard : leg.walkKind === 'EXIT' ? ExitGuidanceCard : AccessWalkCard;
    // 첫 탑승역으로 가는 나침반 제목에도 (외국어 화면에서) 역번호·로마자를 붙여요
    const target = leg.target && leg.walkKind === 'ACCESS' && leg.nextRide?.type === 'SUBWAY_LEG'
      ? { ...leg.target, name: stationText(leg.target.name, leg.nextRide.lineKey) }
      : leg.target;
    body = (
      <div className="stack stack--fill">
        <Card
          key={leg.id}
          leg={leg}
          onDone={props.onWalkDone}
          onCompass={target && props.onCompass ? () => props.onCompass!(target) : undefined}
          {...binding}
        />
      </div>
    );
  }

  return (
    <main className="screen screen--guide">
      {props.onBack && !session.finished && <BackButton arrow={false} onClick={props.onBack} />}
      {body}
    </main>
  );
}

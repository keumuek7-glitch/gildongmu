import type { RideLeg, WalkLeg } from '../stateMachine/routeLegBuilder';
import { getLang, tr } from '../../i18n';
import { lineName, lineWithColor } from '../../i18n/lines';
import { stationText } from '../../i18n/stations';

/**
 * 카드에 보이는 글과 TTS로 읽는 말을 한 곳에서 만듭니다(단일 소스).
 * 화면 글과 음성 내용이 어긋나지 않도록 모든 안내 문구는 여기서만 만듭니다.
 */
export interface GuidanceViewModel {
  /** 카드 제목 (가장 큰 글씨) */
  title: string;
  /** 보조 줄 */
  lines: string[];
  /** 위험·주의 강조 여부 */
  tone: 'normal' | 'alert' | 'warning';
  /** TTS 문장 (전처리 전) */
  speech: string;
}

const NATIVE_UNITS = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'];
const NATIVE_TENS = ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔'];

/**
 * 셀 때 쓰는 우리말 수 (뒤에 '정거장'처럼 세는 말이 붙을 때): 3 → '세', 5 → '다섯', 12 → '열두', 20 → '스무'.
 * 1~99만 바꾸고, 0이나 100 이상은 null (숫자 그대로 둠).
 */
export function nativeCountWord(n: number): string | null {
  if (!Number.isInteger(n) || n < 1 || n > 99) return null;
  if (n === 20) return '스무';
  return NATIVE_TENS[Math.floor(n / 10)] + NATIVE_UNITS[n % 10];
}

/** TTS 발음 전처리: '4-2번 문' → '4 다시 2번 문', '30m' → '30미터', '3정거장' → '세 정거장' (한국어만) */
export function preprocessForSpeech(text: string): string {
  if (getLang() !== 'ko') return text.replace(/[·|]/g, ', ').replace(/\s+/g, ' ').trim();
  return text
    .replace(/(\d+)\s*-\s*(\d+)/g, '$1 다시 $2')
    // 정거장은 우리말 수로 읽어요 ('삼정거장' ✕ → '세 정거장'). 숫자가 다른 숫자에 붙어 있으면(소수점 등) 건드리지 않음
    .replace(/(?<![\d.])(\d{1,2})\s*정거장/g, (m, d: string) => {
      const w = nativeCountWord(Number(d));
      return w ? `${w} 정거장` : m;
    })
    .replace(/(\d+(?:\.\d+)?)\s*km\b/gi, '$1킬로미터')
    .replace(/(\d+(?:\.\d+)?)\s*m\b/gi, '$1미터')
    .replace(/[·|]/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** 전철 구간의 역 이름에는 (외국어 화면에서) 역번호를 붙여요. 버스 정류장은 그대로 */
const at = (leg: RideLeg, name: string) => (leg.type === 'SUBWAY_LEG' ? stationText(name, leg.lineKey) : name);

const vm = (title: string, lines: string[], tone: GuidanceViewModel['tone'] = 'normal', speech?: string): GuidanceViewModel => ({
  title,
  lines,
  tone,
  speech: speech ?? [title, ...lines].join('. '),
});

function rideName(leg: RideLeg): string {
  if (leg.type === 'BUS_LEG') return tr('{no}번 버스', { no: leg.busNo ?? '' }).trim();
  return tr('{line} 열차', { line: lineWithColor(leg) });
}

export function boardingVM(leg: RideLeg): GuidanceViewModel {
  const stops = leg.stations.length - 1;
  const lines: string[] = [];
  if (leg.nextStation) {
    lines.push(leg.type === 'BUS_LEG' ? tr('{name}에서 타세요', { name: at(leg, leg.boardName) }) : tr("다음 역이 '{name}'인 쪽에서 타세요", { name: at(leg, leg.nextStation) }));
  }
  if (leg.quickDoor) lines.push(tr('{door}번 문 앞에서 타시면 내릴 때 가까워요', { door: leg.quickDoor }));
  lines.push(tr('{name}까지 {n}정거장', { name: at(leg, leg.alightName), n: stops }));
  return vm(tr('{ride}를 타세요', { ride: rideName(leg) }), lines);
}

export function inTransitVM(leg: RideLeg, remainingStops: number, currentName?: string): GuidanceViewModel {
  const lines = [tr('{name}에서 내려요', { name: at(leg, leg.alightName) })];
  if (currentName) lines.push(tr('지금: {name} 근처', { name: at(leg, currentName) }));
  return vm(tr('{n}정거장 남았어요', { n: remainingStops }), lines, 'normal', tr('{name}까지 {n}정거장 남았어요', { name: at(leg, leg.alightName), n: remainingStops }));
}

export function stationConfirmedVM(leg: RideLeg, stationName: string, remainingStops: number): GuidanceViewModel {
  return vm(
    tr('{name}역입니다', { name: at(leg, stationName) }),
    [tr('{name}까지 {n}정거장 남았어요', { name: at(leg, leg.alightName), n: remainingStops })],
    'normal',
    tr('{name}입니다. {alight}까지 {n}정거장 남았어요', { name: at(leg, stationName), alight: at(leg, leg.alightName), n: remainingStops }),
  );
}

export function preAlightVM(leg: RideLeg): GuidanceViewModel {
  const where = tr(leg.type === 'BUS_LEG' ? '정류장' : '역');
  return vm(
    tr('다음 {where}에서 내리세요', { where }),
    [tr('내리실 곳: {name}', { name: at(leg, leg.alightName) }), tr('천천히 일어날 준비를 하세요')],
    'alert',
    tr('곧 내리실 차례예요. 다음 {where} {name}에서 내리세요', { where, name: at(leg, leg.alightName) }),
  );
}

export function driftHoldVM(leg: RideLeg): GuidanceViewModel {
  return vm(
    tr('열차가 평소보다 천천히 가요'),
    [tr('아직 내리지 마세요'), tr('"{name}" 안내 방송을 들으시면 내리세요', { name: at(leg, leg.alightName) })],
    'warning',
    tr('열차가 평소보다 천천히 가고 있어요. 아직 내리지 마시고, {name} 안내 방송을 들어 주세요', { name: at(leg, leg.alightName) }),
  );
}

export function wrongDirectionVM(leg: RideLeg, observed: string): GuidanceViewModel {
  return vm(
    tr('반대로 가는 것 같아요'),
    [tr('지금 역: {name}', { name: at(leg, observed) }), tr('다음 역에서 내려 건너편 열차를 타시거나'), tr('[길 다시 찾기]를 눌러 주세요')],
    'warning',
    tr('반대 방향으로 가고 있는 것 같아요. 지금 {name}입니다. {alight} 방향이 맞는지 확인해 주세요', { name: at(leg, observed), alight: at(leg, leg.alightName) }),
  );
}

export function alightedVM(leg: RideLeg): GuidanceViewModel {
  const done = tr('{name}에서 내리셨어요', { name: at(leg, leg.alightName) });
  return vm(done, [tr('다음 안내로 넘어갈게요')], 'normal', done);
}

export function walkVM(leg: WalkLeg): GuidanceViewModel {
  const minutes = Math.max(1, Math.round(leg.adjustedMin));
  if (leg.walkKind === 'TRANSFER') {
    const g = leg.railGuide;
    const toName = leg.nextRide ? (leg.nextRide.type === 'BUS_LEG' ? tr('{no}번 버스', { no: leg.nextRide.busNo ?? '' }) : lineName(leg.nextRide.lineKey)) : tr('다음 차');
    // 자료의 자세한 걸음 설명은 한국어뿐이라, 다른 언어에서는 표지판 안내 한 줄로 대신해요
    const lines = [...((getLang() === 'ko' ? g?.steps : undefined) ?? [tr('{ride} 타는 곳 표지판을 따라가세요', { ride: toName })])];
    if (g?.elevator) lines.push(tr('엘리베이터가 있어요'));
    lines.push(tr('약 {m}m, 천천히 {n}분', { m: leg.distanceM, n: minutes }));
    return vm(tr('{ride}(으)로 갈아타세요', { ride: toName }), lines);
  }
  if (leg.walkKind === 'EXIT') {
    const e = leg.exitGuide;
    // 탈것에서 내린 게 아니면(가까워서 걷기만 하는 길) 출구 안내는 하지 않아요
    const lines = e
      ? [tr(e.elevatorExit ? '{no}번 출구(엘리베이터)로 나가세요' : '{no}번 출구로 나가세요', { no: e.exitNo }), ...(getLang() === 'ko' ? e.steps : [])]
      : leg.fromName
        ? [tr('목적지 방향 출구로 나가세요')]
        : [tr('가까워서 걸어가는 게 좋아요')];
    lines.push(tr('약 {m}m, 천천히 {n}분', { m: leg.distanceM, n: minutes }));
    return vm(tr('{name}까지 걸어가요', { name: leg.toName ?? tr('목적지') }), lines);
  }
  const ride = leg.nextRide;
  const target = ride ? at(ride, ride.boardName) : leg.toName ?? tr('타는 곳');
  return vm(tr('{name}까지 걸어가요', { name: target }), [tr('약 {m}m, 천천히 {n}분', { m: leg.distanceM, n: minutes })]);
}

export function arrivedVM(destName: string): GuidanceViewModel {
  const name = destName;
  return vm(tr('도착했어요'), [tr('{name}에 도착하셨어요', { name }), tr('수고 많으셨어요')], 'normal', tr('{name}에 도착하셨어요. 수고 많으셨어요', { name }));
}

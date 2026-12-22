import { useEffect, useState } from 'react';
import { DIR8, PHRASES, PHRASE_MAX, dirName, layoutFamilyMap } from '../core/family/familyMap';
import { bearingDeg, fmtDist, norm360, type LatLng } from '../core/navigation/compass';
import type { LatLngPlace, TripData } from '../core/guardian/familyRelay';
import { kakaoReason, loadKakao, searchPlaces, getKakaoKey, type PlaceResult } from '../services/kakaoMaps';
import { BackButton } from '../components/BackButton';
import { useBackClose } from '../hooks/useBackClose';
import { LANGS, parseLang, type Lang } from '../i18n';
import { gdStore } from '../services/familyRelayClient';
import { getLang, LOCALE, tr } from '../i18n';

export interface ElderLoc {
  lat: number;
  lng: number;
  t: number;
  heading?: number | null;
}

export interface GuideToSend {
  lat: number;
  lng: number;
  pan: number;
  phrase: string;
  tint: 'dest' | 'left' | 'right';
  t: number;
}

const fmtTime = (t: number) => new Date(t).toLocaleTimeString(LOCALE[getLang()], { hour: '2-digit', minute: '2-digit' });

/** 목적지가 늘 위로 오게 돌린 약도 */
function FamilyMap({ elder, dest }: { elder: ElderLoc; dest: LatLngPlace | null }) {
  const L = layoutFamilyMap(elder, dest);
  const { W, H } = L;
  const e = L.elder;
  return (
    <svg className="family-map" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={tr('어르신 위치 약도')}>
      {!L.dest && (
        <text x={W / 2} y={34} textAnchor="middle" fontSize="17" fontWeight="700" fill="#555">{tr('도착지를 넣으면 방향이 보여요')}</text>
      )}
      {L.headingRotate != null && L.dest && (
        <path
          d={`M${e.x} ${e.y} L ${e.x - 16} ${e.y - 46} A 48 48 0 0 1 ${e.x + 16} ${e.y - 46} Z`}
          fill="#1546C8"
          opacity="0.22"
          transform={`rotate(${L.headingRotate.toFixed(1)} ${e.x} ${e.y})`}
        />
      )}
      {L.dest && dest && (
        <>
          <path className="blink" d={`M${e.x} ${e.y - 26} L ${e.x} ${L.dest.y + 26}`} stroke="#1546C8" strokeWidth="8" strokeDasharray="14 10" strokeLinecap="round" fill="none" />
          <path className="blink" d={`M${e.x - 20} ${L.dest.y + 46} L ${e.x} ${L.dest.y + 18} L ${e.x + 20} ${L.dest.y + 46}`} stroke="#1546C8" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <rect x={e.x - 70} y={6} width={140} height={32} rx={8} fill="#15803D" />
          <text x={e.x} y={28} textAnchor="middle" fill="#fff" fontSize="18" fontWeight="900">{dest.name.slice(0, 8)}</text>
          {L.distanceM != null && (
            <text x={e.x + 14} y={(e.y + L.dest.y) / 2} fontSize="16" fontWeight="700" fill="#333">{fmtDist(L.distanceM)}</text>
          )}
          <g opacity="0.7" transform={`rotate(${L.northRotate.toFixed(1)} ${W - 30} 30)`}>
            <circle cx={W - 30} cy={30} r={18} fill="#fff" stroke="#bbb" />
            <path d={`M${W - 30} 30 L ${W - 30} 17`} stroke="#777" strokeWidth="3" strokeLinecap="round" />
            <text x={W - 30} y={9} fontSize="13" fontWeight="700" fill="#777" textAnchor="middle">{tr('북')}</text>
          </g>
        </>
      )}
      <circle cx={e.x} cy={e.y} r={16} fill="#1546C8" stroke="#fff" strokeWidth="5" />
      <rect x={e.x - 40} y={e.y + 20} width={80} height={26} rx={8} fill="#111" />
      <text x={e.x} y={e.y + 39} textAnchor="middle" fill="#fff" fontSize="16" fontWeight="700">{tr('어르신')}</text>
    </svg>
  );
}

/** 마지막으로 누른 방향 버튼: 버튼과 나침반 화살표가 같은 색이 됨 (목적지=초록, 왼쪽=하늘색, 오른쪽=주황) */
type DirTint = 'dest' | 'left' | 'right';
const TINT_ARROW: Record<DirTint, string> = { dest: '#15803d', left: '#0ea5e9', right: '#f97316' };

/** 방향(8방향 다이얼 + 15° 조정)과 한 마디를 골라 어르신 폰에 보냄 */
export function DirectionSender(props: { elder: ElderLoc; dest: LatLngPlace | null; onSend: (g: GuideToSend) => void; onClose: () => void }) {
  const destPan = () => (props.dest ? Math.round(bearingDeg(props.elder, props.dest)) : Math.round(props.elder.heading ?? 0));
  const [pan, setPan] = useState(destPan);
  const [tint, setTint] = useState<DirTint>('dest');
  const arrowColor = TINT_ARROW[tint];
  const tintBtn = (t: DirTint) => `btn btn--secondary ${tint === t ? `btn--tint-${t}` : ''}`;
  const [phrase, setPhrase] = useState<string>(PHRASES[0]);
  const [custom, setCustom] = useState('');
  const finalPhrase = (custom.trim() || phrase).slice(0, PHRASE_MAX);
  return (
    <div className="card">
      <BackButton onClick={props.onClose} />
      <p className="card__title">{tr('가야 할 쪽을 골라 주세요')}</p>
      <svg className="dial" viewBox="0 0 200 200" role="img" aria-label={tr('{dir}쪽 {deg}°', { dir: tr(dirName(pan)), deg: pan })}>
        <circle cx="100" cy="100" r="88" fill="none" stroke="#bbb" strokeWidth="4" />
        {DIR8.filter((_, i) => i % 2 === 0).map((n, i) => {
          const a = (i * 90 * Math.PI) / 180;
          return <text key={n} x={100 + 74 * Math.sin(a)} y={100 - 74 * Math.cos(a) + 6} textAnchor="middle" fontSize="18" fontWeight="700" fill="#777">{tr(n)}</text>;
        })}
        <g transform={`rotate(${pan} 100 100)`}>
          <path d="M100 160 L 100 40" stroke={arrowColor} strokeWidth="10" strokeLinecap="round" />
          <path d="M80 62 L 100 34 L 120 62" stroke={arrowColor} strokeWidth="10" strokeLinecap="round" fill="none" />
        </g>
      </svg>
      <p className="hint">{tr('{dir}쪽 {deg}°', { dir: tr(dirName(pan)), deg: pan })}</p>
      <div className="direction-check__answers">
        <button className={tintBtn('left')} onClick={() => { setPan(norm360(pan - 15)); setTint('left'); }}>{tr('왼쪽')}</button>
        <button className={tintBtn('dest')} onClick={() => { setPan(destPan()); setTint('dest'); }}>{tr('목적지 쪽')}</button>
        <button className={tintBtn('right')} onClick={() => { setPan(norm360(pan + 15)); setTint('right'); }}>{tr('오른쪽')}</button>
      </div>
      <p className="card__title">{tr('한 마디 고르기')}</p>
      <div className="phrase-grid">
        {PHRASES.map((p) => (
          <button key={p} className={`chip ${!custom.trim() && phrase === p ? 'chip--on' : ''}`} onClick={() => { setPhrase(p); setCustom(''); }}>{tr(p)}</button>
        ))}
      </div>
      <label className="field">
        <span>{tr('직접 쓰기 ({n}자까지)', { n: PHRASE_MAX })}</span>
        <input maxLength={PHRASE_MAX} value={custom} onChange={(e) => setCustom(e.target.value)} />
      </label>
      <button
        className="btn btn--primary"
        onClick={() =>
          props.onSend({ lat: +props.elder.lat.toFixed(6), lng: +props.elder.lng.toFixed(6), pan: Math.round(pan), phrase: finalPhrase, tint, t: Date.now() })
        }
      >
        {tr('“{phrase}” 보내기', { phrase: tr(finalPhrase) })}
      </button>
    </div>
  );
}

/** 시험용 목적지 (좌표는 대략값, 앱의 즐겨찾기와 같음) */
const SAMPLE_DEST: LatLngPlace = { name: '서울대학교병원', lat: 37.5797, lng: 126.999 };

/**
 * 가족 화면: 어르신 위치 약도, 목적지 찾아 보내기, 방향 안내 보내기.
 */
export function FamilyScreen(props: {
  elderLoc: ElderLoc | null;
  trip: TripData | null;
  news: string | null;
  paired: boolean;
  onSendTrip: (trip: TripData) => void;
  onResetTrip: () => void;
  onSendGuide: (g: GuideToSend, to: Lang) => void | Promise<void>;
  /** 받는 사람 언어로 도착지 링크 보내기 */
  onSendLink: (to: Lang, how: 'share' | 'copy') => void | Promise<void>;
  onOpenSettings: () => void;
}) {
  const loc = props.elderLoc;
  const dest = props.trip?.dest ?? null;
  const [q, setQ] = useState('');
  const [results, setResults] = useState<PlaceResult[] | null>(null);
  const [searchNote, setSearchNote] = useState('');
  const [sending, setSending] = useState(false);
  // 마지막에 고른 받는 사람 언어를 기억해요 (깜빡하고 한국어로 되돌아가지 않게)
  const [to, setToState] = useState<Lang>(() => parseLang(gdStore.get<string | null>('sendLang', null)) ?? 'ko');
  const setTo = (l: Lang) => { gdStore.set('sendLang', l); setToState(l); };
  // 방향 보내기 창이 열려 있으면 폰의 뒤로 버튼으로도 닫혀요
  useBackClose(sending, () => setSending(false));
  const [, tick] = useState(0);

  // "몇 분 전" 표시를 10초마다 새로
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 10_000);
    return () => clearInterval(id);
  }, []);

  const search = async () => {
    const text = q.trim();
    if (!text) return;
    setSearchNote(tr('찾는 중'));
    try { await loadKakao(); } catch { /* 아래에서 이유 */ }
    const list = await searchPlaces(text);
    if (list === null) {
      setResults(null);
      setSearchNote(tr(getKakaoKey() ? kakaoReason() : '장소 찾기는 카카오 키를 넣으면 돼요 (오른쪽 위 설정)'));
      return;
    }
    setResults(list);
    setSearchNote(list.length ? '' : tr('찾는 곳이 없어요'));
  };

  const pick = (p: LatLngPlace) => {
    props.onSendTrip({ from: null, stop: null, dest: { name: p.name.slice(0, 30), lat: p.lat, lng: p.lng } });
    setResults(null);
    setQ('');
    setSearchNote('');
  };

  const stale = loc ? Date.now() - loc.t > 60_000 : false;
  const dest2: LatLng | null = dest;

  return (
    <main className="screen">
      <header className="screen__header">
        <div className="topbar">
          <h1 className="topbar__title">{tr('어르신 지금 위치')}</h1>
          <button className="gear-btn" onClick={props.onOpenSettings} aria-label={tr('설정')}>
            <span aria-hidden="true">⚙</span> {tr('설정')}
          </button>
        </div>
        <p className={`muted ${stale ? 'warn' : ''}`}>
          {loc ? tr(stale ? '{time} 받음 (오래됨)' : '{time} 받음', { time: fmtTime(loc.t) }) : tr('아직 위치를 못 받았어요')}
        </p>
      </header>

      {!props.paired && (
        <div className="banner banner--alert">
          <p className="banner__title">{tr('어르신 폰과 먼저 연결해요')}</p>
          <button className="btn btn--primary" onClick={props.onOpenSettings}>{tr('연결하러 가기')}</button>
        </div>
      )}

      {props.news && (
        <div className="banner banner--info" role="status">
          <p className="banner__title">{props.news}</p>
        </div>
      )}

      <div className="card">
        <p className="card__title">{tr('도착지')}</p>
        {dest ? (
          <>
            <p className="big">🚩 {dest.name}</p>
            <p className="hint">{tr(props.paired ? '어르신 휴대폰에 보냈어요. 어르신 홈에 “이 곳으로 길 찾기”가 떠요' : '휴대폰 연결 전이라 아직 못 보냈어요')}</p>
            <button className="btn btn--ghost" onClick={props.onResetTrip}>{tr('도착지 지우기')}</button>
          </>
        ) : (
          <>
            <label className="field">
              <span>{tr('어디로 가시나요?')}</span>
              <input
                value={q}
                placeholder={tr('예: 서울대학교병원')}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') void search(); }}
              />
            </label>
            <button className="btn btn--primary" onClick={() => void search()}>{tr('장소 찾기')}</button>
            {searchNote && <p className="hint">{searchNote}</p>}
            {results && results.length > 0 && (
              <div className="stack">
                {results.map((r, i) => (
                  <button key={`${r.name}-${i}`} className="btn btn--favorite" onClick={() => pick(r)}>
                    <span className="btn__label">{r.name}</span>
                    <span className="btn__sub">{r.addr}</span>
                  </button>
                ))}
              </div>
            )}
            <button className="btn btn--ghost" onClick={() => pick(SAMPLE_DEST)}>{tr('예시 도착지 넣기 (서울대학교병원, 좌표 대략값)')}</button>
          </>
        )}
      </div>

      <div className="card">
        <p className="card__title">{tr('받는 사람 언어')}</p>
        <label className="field">
          <span>{tr('보내는 길 안내를 이 언어로 보여 줘요')}</span>
          <select value={to} onChange={(e) => setTo(parseLang(e.target.value) ?? 'ko')}>
            {LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
          </select>
        </label>
        {dest ? (
          <>
            <button className="btn btn--secondary" onClick={() => void props.onSendLink(to, 'share')}>{tr('도착지 링크 보내기')}</button>
            <button className="btn btn--ghost" onClick={() => void props.onSendLink(to, 'copy')}>{tr('링크 복사')}</button>
          </>
        ) : (
          <p className="hint">{tr('도착지를 고르면 링크를 보낼 수 있어요')}</p>
        )}
        {to !== 'ko' && <p className="hint">{tr('역·장소 이름과 직접 쓴 말은 한글 그대로 가요')}</p>}
      </div>

      {loc ? (
        <>
          <FamilyMap elder={loc} dest={dest} />
          <a
            className="btn btn--secondary"
            href={`https://map.kakao.com/link/map/${encodeURIComponent(tr('어르신'))},${loc.lat.toFixed(6)},${loc.lng.toFixed(6)}`}
            target="_blank"
            rel="noreferrer"
          >
            {tr('카카오맵에서 위치 보기')}
          </a>
          {sending ? (
            <DirectionSender
              elder={loc}
              dest={dest}
              onClose={() => setSending(false)}
              onSend={(g) => { props.onSendGuide(g, to); setSending(false); }}
            />
          ) : (
            <button className="btn btn--primary" onClick={() => setSending(true)}>{tr('방향 안내 보내기')}</button>
          )}
        </>
      ) : (
        <p className="muted">{tr('어르신 위치를 받으면 약도와 방향 안내 보내기가 나와요')}</p>
      )}
      {dest2 && !loc && <p className="hint">{tr('도착지는 보냈어요. 어르신이 “내 위치 가족에게 보내기”를 누르면 약도가 떠요')}</p>}
    </main>
  );
}

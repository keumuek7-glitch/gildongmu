import type { Role } from '../core/guardian/familyRelay';
import { tr, type Lang } from '../i18n';
import { LangPicker } from '../components/LangPicker';

/** 처음 열 때: 누가 쓰나요? (기존 길동무와 같은 첫 화면) */
export function RoleSelectScreen(props: { onPick: (r: Role) => void; lang: Lang; onChangeLang: (l: Lang) => void }) {
  return (
    <main className="screen">
      <LangPicker value={props.lang} onChange={props.onChangeLang} />
      <header className="screen__header">
        <h1>{tr('누가 쓰나요?')}</h1>
      </header>
      <div className="stack">
        <button className="btn btn--primary" onClick={() => props.onPick('elder')}>{tr('어르신')}</button>
        <button className="btn btn--secondary" onClick={() => props.onPick('child')}>{tr('가족 (자녀)')}</button>
      </div>
    </main>
  );
}

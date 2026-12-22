import { LANGS, parseLang, tr, type Lang } from '../i18n';

/** 화면 언어 고르기 (버튼이 아닌 작은 선택 칸) */
export function LangPicker(props: { value: Lang; onChange: (l: Lang) => void }) {
  return (
    <label className="lang-pick">
      <span aria-hidden="true">🌐</span>
      <select aria-label={tr('언어')} value={props.value} onChange={(e) => props.onChange(parseLang(e.target.value) ?? 'ko')}>
        {LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
      </select>
    </label>
  );
}

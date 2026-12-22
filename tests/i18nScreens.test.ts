import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { setLang } from '../src/i18n';
import { DirectionSender, FamilyScreen } from '../src/screens/FamilyScreen';
import { RoleSelectScreen } from '../src/screens/RoleSelectScreen';
import { SettingsScreen } from '../src/screens/SettingsScreen';

const noop = () => {};
const elder = { lat: 37.58, lng: 127.04, t: Date.now() };
/** 언어 이름(한국어)과 입력한 장소 이름은 한글 그대로라 빼고 봅니다 */
const leftover = (html: string) => (html.replace(/한국어|서울대학교병원/g, '').match(/[^<>"]*[가-힣][^<>"]*/g) ?? []);

afterEach(() => setLang('ko'));

describe('설정·가족 화면 번역', () => {
  const settings = (role: 'elder' | 'child') =>
    createElement(SettingsScreen, {
      role, paired: true, relayState: 'on', onUnpair: noop, guardianPhone: '', onSavePhone: noop, testMode: false,
      onToggleTestMode: noop, onShareLocation: noop, onChangeRole: noop, onBack: noop, lang: 'ja', onChangeLang: noop,
      hasFamilyGuide: true, onOpenFamilyGuide: noop,
    });
  const family = createElement(FamilyScreen, {
    elderLoc: elder, trip: { from: null, stop: null, dest: null }, news: null, paired: false,
    onSendTrip: noop, onResetTrip: noop, onSendGuide: noop, onSendLink: noop, onOpenSettings: noop,
  });
  it.each(['ja', 'en', 'zh'] as const)('%s: 화면에 한글 문구가 남지 않는다', (l) => {
    setLang(l);
    for (const el of [
      settings('elder'), settings('child'), family,
      createElement(DirectionSender, { elder, dest: null, onSend: noop, onClose: noop }),
      createElement(RoleSelectScreen, { onPick: noop, lang: l, onChangeLang: noop }),
    ]) expect(leftover(renderToStaticMarkup(el))).toEqual([]);
  });
});

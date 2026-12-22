import { getLang } from './index';
import { plainText } from './stations';

/** 눌러서 다시 듣기는 한국어만 (외국어 안내는 소리를 내지 않아요) */
export const replayLabel = (title: string): string => (getLang() === 'ko' ? `${title}. 누르면 다시 읽어 줘요` : plainText(title));

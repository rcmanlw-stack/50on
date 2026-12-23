import { rawBasic } from './data-kana.js';
import { rawSpec } from './data-spec.js';
export { rows5, rows3, themes, romajiMap, specialNotes } from './data-map.js';

const parse = str => str.trim().split('/').map(c => c.trim().split(';').map(s => {
  s = s.trim(); if (!s) return null;
  const [ch, rest] = s.split(':'), [h, k] = (rest || '').split('|');
  return [ch, h ? h.split(',') : [], k ? k.split(',') : []];
}));

export const kanaData = Object.fromEntries(
  Object.entries({ ...rawBasic, ...rawSpec }).map(([k, v]) => [k, parse(v)])
);

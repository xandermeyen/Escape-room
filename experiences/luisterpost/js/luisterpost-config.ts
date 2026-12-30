/**
 * luisterpost-config.ts: puzzels, vrijgave en antwoorden (als hash).
 * Een antwoord wijzigen: hash de vorm uit vorm() in luisterpost-antwoord.ts met
 * SHA-256 en neem de eerste 24 tekens. De volgorde hier zegt bewust niets.
 */
import type { Vrijgave } from '../../../shared/js/speldata.ts';
import type { Versie } from '../../../shared/js/versies.ts';

export const LUISTERPOST_PUZZELS = [
  'p0',
  'p1',
  'p2',
  'p3',
  'p4',
  'p5',
  'p6',
  'p7',
  'p8',
  'p9',
  'p10',
];

export const LUISTERPOST_VRIJGAVE: Vrijgave = {
  p0: [],
  p1: ['p0'],
  p2: ['p1'],
  p3: ['p2'],
  p4: ['p3'],
  p5: ['p4'],
  p6: ['p4'],
  p7: ['p5', 'p6'],
  p8: ['p7'],
  p9: ['p8'],
  p10: ['p9'],
};

export const LUISTERPOST_VERSIES: Versie[] = [
  { id: 'v1', vanaf: Date.UTC(2026, 11, 1), wat: 'Eerste versie' },
  { id: 'v2', vanaf: Date.UTC(2026, 11, 30, 20), wat: 'Met drie spelers elk één huis' },
];

export const HASHES: ReadonlySet<string> = new Set([
  '04d0138e1fd21f18426ba1ed',
  '0a2bc4709429fa47da5ed86d',
  '0ab63eb4b26ddc001ed3969d',
  '16dca182a78153dcd6bc16f7',
  '219e239a2c7b17e7c0cd91ec',
  '262e79e1ce6059f3ae6cb005',
  '2d4d999c81d6031ee0a4ea4a',
  '3878e38fd1c0e4f01a074874',
  '452fd4cf0340720aa5d2ae60',
  '49d86b861cba751c38fcec75',
  '4b780d7eb480fe0604aab8e9',
  '508317aeb391557b9f060498',
  '611ae4eb50cbc72549595fda',
  '6b2fad57bf8783884ba5dccb',
  '6cb7969ff87ae94abd7332c7',
  '6e4d3559fc9dd07e42049d35',
  '70d797b2d1b566cc73cdc9a3',
  '71b74e1f2d82fbf1da15d154',
  '72395235d5110a4984bdcb91',
  '749b94631eae69e764d365a1',
  '79759025c0a71e9d7c8e0b4d',
  '79e61eff92f9972a9cb2da48',
  '7b8f7e97825bd23163a1705b',
  '8c09a58190a3162bc7c9a8e6',
  '94b78765c1a2e169b99942d7',
  '9d93424f15a19bd867eca176',
  'a194f1dd2a604cfa7ea71420',
  'af38d4fbadd5e04a93154ee1',
  'c500f020b39f5c6b5ac93932',
  'c64ed77d70b6149c06eaa01f',
  'c661063c730d0fd4eaabb460',
  'd0614e341dac601a238c8841',
  'dc85b18b92b8d49b5b468727',
  'e0d92c3898f270f1b3528fe8',
  'e38ebe17bc5d70411744b339',
  'e4f005e5376ce40690d7c63b',
  'ea38a8f5a2f7e9c42c55f533',
  'eb06fc81ad2ca5cdd20bb5db',
  'efe6086cf2ce1e8a34ff0958',
  'f075b7d6d0fcf51d2ff0f558',
  'f3200fc27a59b99a6b2611b4',
  'fb7d936aa4e7cb4305b981d9',
  'fda2975f4ebad661746f11ed',
]);

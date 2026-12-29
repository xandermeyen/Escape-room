/**
 * De testgevallen voor de antwoordcontrole van Kamer 14, base64-gecodeerd. Dat is geen
 * beveiliging: het voorkomt enkel dat wie door de repo bladert, de antwoorden ziet staan.
 *
 * Aanpassen: decodeer naar JSON, wijzig, en codeer opnieuw.
 *   Buffer.from(GECODEERD, 'base64').toString('utf8')
 *   Buffer.from(json, 'utf8').toString('base64')
 */
export interface Gevallen {
  juist: string[];
  bijna: string[];
  fout: string[];
}

const GECODEERD = [
  'eyJwMCI6eyJqdWlzdCI6WyIwMzA0IiwiMDMvMDQiLCIwMyAwNCIsIjAzLTA0Il0sImJpam5hIjpbXSwiZm91dCI6Wy',
  'IwNDAzIiwiMzA0MjAyMyIsIjE0MDMiLCJhcHJpbCJdfSwicDEiOnsianVpc3QiOlsiZGluc2RhZyBkb25kZXJkYWci',
  'LCJEaW5zZGFnIERvbmRlcmRhZyIsImRpbnNkYWcgZW4gZG9uZGVyZGFnIiwiZG9uZGVyZGFnLCBkaW5zZGFnIiwiZG',
  'kgZG8iLCJESS9ETyIsImRpbnNkYWdlbiBlbiBkb25kZXJkYWdlbiIsImVsa2UgZGluc2RhZyBlbiBkb25kZXJkYWci',
  'LCJkaW5zZGFnLWRvbmRlcmRhZyJdLCJiaWpuYSI6WyJkaW5zZGFnIiwiZG9uZGVyZGFnIiwiZGluc2RhZyB2cmlqZG',
  'FnIiwibWFhbmRhZyBkb25kZXJkYWciLCJkaSJdLCJmb3V0IjpbIm1hYW5kYWcgd29lbnNkYWciLCJ2cmlqZGFnIiwi',
  'd2Vla2VuZCJdfSwicDIiOnsianVpc3QiOlsiNzM5NCIsIjcgMyA5IDQiLCI3LTMtOS00Il0sImJpam5hIjpbXSwiZm',
  '91dCI6WyI3MzQ5IiwiMjE1NCIsIjAwMDAiXX0sInAzIjp7Imp1aXN0IjpbIjEwIiwiMTB1IiwiMTAgdXVyIiwidGll',
  'biB1dXIiLCJvbSB0aWVuIHV1ciIsIjEwOjAwIiwib20gMTB1IiwiMTBoIl0sImJpam5hIjpbXSwiZm91dCI6WyI5Ii',
  'wiMTEiLCI4dSIsIjEwOjMwIl19LCJwNCI6eyJqdWlzdCI6WyIyODUiLCLigqwyODUiLCIyODUgZXVybyIsIjIgOCA1',
  'Il0sImJpam5hIjpbXSwiZm91dCI6WyIyNDUiLCIyODAiLCIzMjUiXX0sInA1Ijp7Imp1aXN0IjpbIjA3OjUwIiwiN3',
  'U1MCIsIjc6NTAiLCIwNzUwIiwib20gN3U1MCIsIjcuNTAgdXVyIiwidGllbiB2b29yIGFjaHQiXSwiYmlqbmEiOlsi',
  'MDc6MzUiLCIwNzo0NSIsIjd1MzAiLCI3Il0sImZvdXQiOlsiMDg6MzAiLCIwNjo1MCJdfSwiYmVzdGVtbWluZyI6ey',
  'JqdWlzdCI6WyJEaWVzdCIsImRpZXN0IiwiR3JvdGUgTWFya3QgRGllc3QiLCJvcCBkZSBHcm90ZSBNYXJrdCBpbiBE',
  'aWVzdCIsIkRpw6tzdCIsImRpc3QiXSwiYmlqbmEiOlsiR3JvdGUgTWFya3QiLCJvcCBkZSBHcm90ZSBNYXJrdCIsIm',
  'RlIG1hcmt0IiwiZWVuIHBsZWluIiwiU2ludCBTdWxwaXRpdXNrZXJrIiwiZGUgU2ludC1TdWxwaXRpdXNrZXJrIiwi',
  'ZGUgTW9zdGVyZHBvdCJdLCJmb3V0IjpbIkdlZWwiLCJUdXJuaG91dCIsIkdyb3RlIE1hcmt0IFR1cm5ob3V0IiwiU2',
  'ludC1TdWxwaXRpdXNrZXJrIEdlZWwiLCJIYXNzZWx0Il19LCJ3aWUiOnsianVpc3QiOlsiaGFhciBkb2NodGVyIiwi',
  'Tm9vciIsImJpaiBOb29yIGVuIE1hcmllIiwiZG9jaHRlciBOb29yIiwiaGFhciBraW5kIiwiZG9jaHRlcnRqZSIsIk',
  '4uIiwidm9vciBOIiwiZWVuIG1laXNqZSIsImhhYXIga2luZGplIl0sImJpam5hIjpbIk1hcmllIiwiYmlqIE1hcmll',
  'IiwiTWFyaWUgU3RhcyIsIk0uIiwiaGFhciBwbGVlZ21vZWRlciJdLCJmb3V0IjpbIkthdHJpam4iLCJoYWFyIG91ZG',
  'VycyIsIlJpdGEiLCJhbGxlZW4iXX0sInZlcnZvZXIiOnsianVpc3QiOlsiYnVzIiwibWV0IGRlIGJ1cyIsImxpam4g',
  'MTkiLCJEZSBMaWpuIiwiYXV0b2J1cyIsInRlIHZvZXQgZW4gZGFuIGRlIGJ1cyJdLCJiaWpuYSI6W10sImZvdXQiOl',
  'sidHJlaW4iLCJtZXQgZGUgYXV0byB2YW4gTHVjIiwiYnVzIG9mIHRyZWluIl19LCJ0ZXJ1ZyI6eyJqdWlzdCI6WyIx',
  'Nzo1MSIsIjE3dTUxIiwiMTc6MDUiLCJvbSAxN3UwNSIsIjE3MDUiLCJ2aWpmIG92ZXIgdmlqZiIsIm9tIDUgb3Zlci',
  'A1IiwiNTowNSIsIjA1dTA1IiwidGllbiB2b29yIHplcyIsIm5lZ2VuIHZvb3IgemVzIl0sImJpam5hIjpbXSwiZm91',
  'dCI6WyIxNjoyNiIsIjE4OjMyIiwiMTd1MDAiLCI1IHV1ciIsImhhbGYgemVzIiwidmlqZiB2b29yIHZpamYiXX19',
].join('');

/** Per puzzel of rapportveld: schrijfwijzen die juist moeten zijn, bijna, en fout. */
export const GEVALLEN = JSON.parse(Buffer.from(GECODEERD, 'base64').toString('utf8')) as Record<
  string,
  Gevallen
>;

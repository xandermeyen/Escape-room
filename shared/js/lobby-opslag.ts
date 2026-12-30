/**
 * lobby-opslag.ts: wat de lobby in de browser onthoudt. De keuzes per toestel staan in
 * localStorage, wat bij één tabblad hoort in sessionStorage.
 */
const CODE_SLEUTEL = 'sessieCode';
const ROL_PREFIX = 'bureaux-rol-';
const WACHT_PREFIX = 'bureaux-wacht-';

/** De sessie waarvoor dit tabblad nu een rol kiest. */
export const huidigeCode = {
  lees: (): string | null => sessionStorage.getItem(CODE_SLEUTEL),
  bewaar: (code: string): void => sessionStorage.setItem(CODE_SLEUTEL, code),
};

/** De rol die dit toestel eerder in een sessie koos, om na een herlaad verder te kunnen. */
export const gekozenRol = {
  lees: (code: string): string | null => localStorage.getItem(ROL_PREFIX + code),
  bewaar: (code: string, rol: string): void => localStorage.setItem(ROL_PREFIX + code, rol),
  wis: (code: string): void => localStorage.removeItem(ROL_PREFIX + code),
};

/**
 * De rol waarmee dit tabblad op het wachtscherm staat. Wie even naar WhatsApp gaat en een
 * herladen pagina terugkrijgt, komt zo weer op het wachtscherm. Per tabblad, want twee
 * tabbladen in één browser kunnen elk een andere rol spelen.
 */
export const wachtendeRol = {
  lees: (code: string): string | null => sessionStorage.getItem(WACHT_PREFIX + code),
  bewaar: (code: string, rol: string): void => sessionStorage.setItem(WACHT_PREFIX + code, rol),
  wis: (code: string): void => sessionStorage.removeItem(WACHT_PREFIX + code),
};

/**
 * sessiecode.ts: hoe een sessiecode eruitziet. Zonder Firebase, zodat ook de landingspagina's
 * dit kunnen gebruiken. database.rules.json dwingt dezelfde vorm af.
 */
const GELDIGE_CODE = /^[A-Z0-9-]{3,20}$/;

export function isGeldigeSessieCode(code: string): boolean {
  return GELDIGE_CODE.test(code);
}

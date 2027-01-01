import * as Sentry from '@sentry/browser';

const dsn = import.meta.env.VITE_SENTRY_DSN;

/**
 * Initialiseert Sentry error monitoring.
 *
 * Activeert alleen in een productie-build mét VITE_SENTRY_DSN. De dev-server
 * rapporteert nooit — ook niet als er een DSN in een lokale .env staat —
 * zodat lokale tests geen ruis in Sentry veroorzaken.
 *
 * DSN instellen:
 *   - Productie: voeg VITE_SENTRY_DSN toe als GitHub Secret
 *   - Lokaal testen: `pnpm build && pnpm preview` met een DSN in .env
 */
if (dsn && import.meta.env.PROD) {
  Sentry.init({
    dsn,
    environment: import.meta.env.MODE, // 'production' of 'development'
    tracesSampleRate: 0, // geen performance monitoring
    replaysSessionSampleRate: 0, // geen session replay
    integrations: [
      // Fouten die geen enkele regel uit onze eigen bundles bevatten, komen
      // van iets anders: de automatische vertaling van Chrome, een extensie...
      // De sleutel zet vite.config.ts (sentryVitePlugin) in elk bestand.
      // "exclusively": zit er ook maar één frame van ons in, dan blijft de fout.
      Sentry.thirdPartyErrorFilterIntegration({
        filterKeys: ['bureau-x'],
        behaviour: 'drop-error-if-exclusively-contains-third-party-frames',
      }),
    ],
    ignoreErrors: [
      // Bekende Firebase Auth-eigenaardigheid op Safari/iOS: de interne
      // IndexedDB-polling voor multi-tab auth-sync loopt soms nog net op
      // het moment dat de tab sluit/navigeert, waardoor Safari de
      // IndexedDB-connectie al dicht heeft. Komt niet uit onze code en
      // breekt niets voor de speler — puur ruis in Sentry.
      /Failed to execute 'transaction' on 'IDBDatabase'/,
      // Firebase Auth vernieuwt de aanmeldsleutel elk uur, ook in een tab
      // die al uren openstaat. Valt het internet net weg (laptop in slaap,
      // wifi kwijt), dan mislukt die ene fetch en probeert Firebase later
      // opnieuw. Alleen deze exacte melding: andere fetch-fouten blijven zichtbaar.
      /^Failed to fetch \(securetoken\.googleapis\.com\)$/,
      // Linkcontrole van mailprogramma's (o.a. Outlook): die bot opent de link uit
      // de boekingsmail en gooit dan deze fout. Komt niet van een speler.
      /Object Not Found Matching Id:\d+, MethodName:\w+, ParamCount:\d+/,
    ],
  });
}

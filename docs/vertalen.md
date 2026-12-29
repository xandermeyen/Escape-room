# Vertalen

De site bestaat in het Nederlands (bron, op de root) en het Engels (`/en/`). De Engelse pagina's worden gegenereerd uit de Nederlandse HTML en `i18n/paginas/en.ts`; zie [ADR-001](adr/001-meertaligheid.md).

- Nieuwe of gewijzigde Nederlandse tekst: `pnpm i18n:sleutels` (nieuwe tekst krijgt een sleutel), daarna de vertaling aanvullen in `i18n/paginas/en.ts` en `pnpm i18n:bevestig <sleutel>` voor de sleutels die je bijwerkte. Een kopie van een element met `data-i18n` geeft een fout: verwijder het attribuut en draai `pnpm i18n:sleutels`.
- `pnpm i18n:controle` faalt bij ontbrekende of verouderde vertalingen (draait ook in CI).
- `pnpm dev`, `pnpm build` en `pnpm lint:html` genereren de Engelse pagina's eerst zelf.

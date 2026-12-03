import { join } from 'node:path';

/** Dossier des données locales : base SQLite, emetteur.json, signature.png. Exclu de Git. */
export function dossierDonnees(): string {
  return process.env.DATA_DIR ?? 'data';
}

export function fichierBase(): string {
  return process.env.DATABASE_FILE ?? join(dossierDonnees(), 'factures.sqlite');
}

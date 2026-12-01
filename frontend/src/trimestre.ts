import type { Trimestre } from './types';

export const TRIMESTRES: readonly Trimestre[] = [1, 2, 3, 4];

const PERIODES: Record<Trimestre, string> = {
  1: 'Janvier – Mars',
  2: 'Avril – Juin',
  3: 'Juillet – Septembre',
  4: 'Octobre – Décembre',
};

export function periodeTrimestre(t: Trimestre): string {
  return PERIODES[t];
}

/** Trimestre (1 à 4) d'une date AAAA-MM-JJ. */
export function trimestreDe(dateIso: string): Trimestre {
  const mois = Number(dateIso.slice(5, 7));
  return Math.ceil(mois / 3) as Trimestre;
}

export function trimestreCourant(): Trimestre {
  return Math.ceil((new Date().getMonth() + 1) / 3) as Trimestre;
}

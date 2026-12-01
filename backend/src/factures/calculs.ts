import type { Trimestre } from './statut.js';

/**
 * Les montants sont stockés en centimes (entiers) pour que les totaux
 * ne dérivent pas à cause des arrondis des nombres flottants.
 */
export function enCentimes(montant: number): number {
  return Math.round(montant * 100);
}

export function enMontant(centimes: number): number {
  return centimes / 100;
}

export function ttcEnCentimes(htCentimes: number, tauxTVA: number): number {
  return Math.round((htCentimes * (100 + tauxTVA)) / 100);
}

/** Trimestre (1 à 4) d'une date AAAA-MM-JJ. */
export function trimestreDe(dateIso: string): Trimestre {
  const mois = Number(dateIso.slice(5, 7));
  return Math.ceil(mois / 3) as Trimestre;
}

/**
 * Bornes [debut, fin[ d'une année ou d'un trimestre, en dates AAAA-MM-JJ.
 * Comparer des chaînes AAAA-MM-JJ revient à comparer des dates.
 */
export function periode(
  annee: number,
  trimestre?: Trimestre,
): { debut: string; fin: string } {
  if (!trimestre) {
    return { debut: `${annee}-01-01`, fin: `${annee + 1}-01-01` };
  }
  const moisDebut = (trimestre - 1) * 3 + 1;
  const debut = `${annee}-${String(moisDebut).padStart(2, '0')}-01`;
  const fin =
    trimestre === 4
      ? `${annee + 1}-01-01`
      : `${annee}-${String(moisDebut + 3).padStart(2, '0')}-01`;
  return { debut, fin };
}

/** Date du jour (fuseau local) au format AAAA-MM-JJ. */
export function aujourdhui(): string {
  const d = new Date();
  const mois = String(d.getMonth() + 1).padStart(2, '0');
  const jour = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mois}-${jour}`;
}

/** Vrai si la chaîne est une vraie date AAAA-MM-JJ (le 31 février est refusé). */
export function estDateValide(valeur: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valeur)) return false;
  const [a, m, j] = valeur.split('-').map(Number);
  const d = new Date(Date.UTC(a, m - 1, j));
  return (
    d.getUTCFullYear() === a && d.getUTCMonth() === m - 1 && d.getUTCDate() === j
  );
}

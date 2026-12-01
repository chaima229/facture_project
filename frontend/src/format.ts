// Devise utilisée pour l'affichage des montants (code ISO 4217).
const DEVISE = 'MAD';

const montantFmt = new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: DEVISE,
});

export function formatMontant(valeur: number): string {
  return montantFmt.format(valeur);
}

export function formatDate(iso: string | null): string {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export function aujourdhui(): string {
  const d = new Date();
  const mois = String(d.getMonth() + 1).padStart(2, '0');
  const jour = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mois}-${jour}`;
}

export function calculerTTC(ht: number, tauxTVA: number): number {
  return Math.round(ht * (1 + tauxTVA / 100) * 100) / 100;
}

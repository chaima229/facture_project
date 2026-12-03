const UNITES = [
  'zéro',
  'un',
  'deux',
  'trois',
  'quatre',
  'cinq',
  'six',
  'sept',
  'huit',
  'neuf',
  'dix',
  'onze',
  'douze',
  'treize',
  'quatorze',
  'quinze',
  'seize',
  'dix-sept',
  'dix-huit',
  'dix-neuf',
];
const DIZAINES = [
  '',
  '',
  'vingt',
  'trente',
  'quarante',
  'cinquante',
  'soixante',
];

/** 1 à 99. `final` : « quatre-vingts » prend un s seulement quand rien ne suit. */
function moinsDeCent(n: number, final: boolean): string {
  if (n < 20) return UNITES[n];
  if (n < 70) {
    const d = Math.floor(n / 10);
    const u = n % 10;
    if (u === 0) return DIZAINES[d];
    return u === 1 ? `${DIZAINES[d]} et un` : `${DIZAINES[d]}-${UNITES[u]}`;
  }
  if (n < 80) {
    const r = n - 60; // 70 à 79 : soixante + 10 à 19
    return r === 11 ? 'soixante et onze' : `soixante-${UNITES[r]}`;
  }
  const r = n - 80; // 80 à 99 : quatre-vingt + 0 à 19
  if (r === 0) return final ? 'quatre-vingts' : 'quatre-vingt';
  return `quatre-vingt-${UNITES[r]}`;
}

/** 1 à 999. */
function moinsDeMille(n: number, final: boolean): string {
  const centaines = Math.floor(n / 100);
  const reste = n % 100;
  let texte = '';
  if (centaines > 0) {
    texte = centaines === 1 ? 'cent' : `${UNITES[centaines]} cent`;
    if (reste === 0 && centaines > 1 && final) texte += 's';
  }
  if (reste > 0) {
    texte += (texte ? ' ' : '') + moinsDeCent(reste, final);
  }
  return texte;
}

/** Entier positif ou nul, jusqu'à 999 999 999 999, en toutes lettres. */
export function nombreEnLettres(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 999_999_999_999) {
    throw new RangeError(`Nombre hors limites : ${n}`);
  }
  if (n === 0) return UNITES[0];

  const milliards = Math.floor(n / 1_000_000_000);
  const millions = Math.floor((n % 1_000_000_000) / 1_000_000);
  const milliers = Math.floor((n % 1_000_000) / 1_000);
  const reste = n % 1_000;

  const parties: string[] = [];
  // « cents » et « quatre-vingts » s'accordent devant million / milliard (noms),
  // mais pas devant « mille » (invariable).
  if (milliards > 0) {
    parties.push(
      `${moinsDeMille(milliards, true)} milliard${milliards > 1 ? 's' : ''}`,
    );
  }
  if (millions > 0) {
    parties.push(
      `${moinsDeMille(millions, true)} million${millions > 1 ? 's' : ''}`,
    );
  }
  if (milliers > 0) {
    parties.push(
      milliers === 1 ? 'mille' : `${moinsDeMille(milliers, false)} mille`,
    );
  }
  if (reste > 0) {
    parties.push(moinsDeMille(reste, true));
  }
  return parties.join(' ');
}

/**
 * 200000 centimes → « Deux mille dirhams »
 * 200050 centimes → « Deux mille dirhams et cinquante centimes »
 */
export function montantEnLettres(centimes: number): string {
  const dirhams = Math.floor(centimes / 100);
  const cts = centimes % 100;

  let texte = `${nombreEnLettres(dirhams)} dirham${dirhams > 1 ? 's' : ''}`;
  if (cts > 0) {
    texte += ` et ${nombreEnLettres(cts)} centime${cts > 1 ? 's' : ''}`;
  }
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}

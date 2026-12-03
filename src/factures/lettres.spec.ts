import { montantEnLettres, nombreEnLettres } from './lettres.js';

describe('nombreEnLettres', () => {
  it.each([
    [0, 'zéro'],
    [1, 'un'],
    [16, 'seize'],
    [17, 'dix-sept'],
    [21, 'vingt et un'],
    [22, 'vingt-deux'],
    [61, 'soixante et un'],
    [70, 'soixante-dix'],
    [71, 'soixante et onze'],
    [77, 'soixante-dix-sept'],
    [80, 'quatre-vingts'],
    [81, 'quatre-vingt-un'],
    [91, 'quatre-vingt-onze'],
    [99, 'quatre-vingt-dix-neuf'],
    [100, 'cent'],
    [101, 'cent un'],
    [200, 'deux cents'],
    [201, 'deux cent un'],
    [280, 'deux cent quatre-vingts'],
    [999, 'neuf cent quatre-vingt-dix-neuf'],
    [1000, 'mille'],
    [1001, 'mille un'],
    [2000, 'deux mille'],
    [21_000, 'vingt et un mille'],
    [80_000, 'quatre-vingt mille'],
    [200_000, 'deux cent mille'],
    [1_000_000, 'un million'],
    [2_000_000, 'deux millions'],
    [200_000_000, 'deux cents millions'],
    [1_000_000_000, 'un milliard'],
    [
      1_234_567,
      'un million deux cent trente-quatre mille cinq cent soixante-sept',
    ],
  ])('%i → %s', (nombre, attendu) => {
    expect(nombreEnLettres(nombre)).toBe(attendu);
  });

  it.each([-1, 1.5, 1_000_000_000_000])('refuse %s', (valeur) => {
    expect(() => nombreEnLettres(valeur)).toThrow(RangeError);
  });
});

describe('montantEnLettres', () => {
  it.each([
    [200000, 'Deux mille dirhams'], // le cas du modèle de facture
    [100, 'Un dirham'],
    [0, 'Zéro dirham'],
    [200050, 'Deux mille dirhams et cinquante centimes'],
    [101, 'Un dirham et un centime'],
    [8000, 'Quatre-vingts dirhams'],
  ])('%i centimes → %s', (centimes, attendu) => {
    expect(montantEnLettres(centimes)).toBe(attendu);
  });
});

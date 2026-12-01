import {
  enCentimes,
  enMontant,
  estDateValide,
  periode,
  trimestreDe,
  ttcEnCentimes,
} from './calculs.js';

describe('trimestreDe', () => {
  it.each([
    ['2026-01-01', 1],
    ['2026-03-31', 1],
    ['2026-04-01', 2],
    ['2026-06-30', 2],
    ['2026-07-01', 3],
    ['2026-09-30', 3],
    ['2026-10-01', 4],
    ['2026-12-31', 4],
  ])('%s est dans le trimestre %i', (date, attendu) => {
    expect(trimestreDe(date)).toBe(attendu);
  });
});

describe('periode', () => {
  it('couvre toute l’année sans trimestre', () => {
    expect(periode(2026)).toEqual({ debut: '2026-01-01', fin: '2027-01-01' });
  });

  it.each([
    [1, '2026-01-01', '2026-04-01'],
    [2, '2026-04-01', '2026-07-01'],
    [3, '2026-07-01', '2026-10-01'],
    [4, '2026-10-01', '2027-01-01'],
  ] as const)('trimestre %i : [%s, %s[', (t, debut, fin) => {
    expect(periode(2026, t)).toEqual({ debut, fin });
  });
});

describe('montants', () => {
  it('convertit sans erreur d’arrondi flottant', () => {
    expect(enCentimes(0.1 + 0.2)).toBe(30);
    expect(enCentimes(19.99)).toBe(1999);
    expect(enMontant(1999)).toBe(19.99);
  });

  it('calcule le TTC en centimes', () => {
    expect(ttcEnCentimes(10000, 20)).toBe(12000);
    expect(ttcEnCentimes(10000, 0)).toBe(10000);
    expect(ttcEnCentimes(1999, 20)).toBe(2399); // 23,988 → 23,99
  });
});

describe('estDateValide', () => {
  it('accepte une vraie date', () => {
    expect(estDateValide('2026-02-28')).toBe(true);
    expect(estDateValide('2028-02-29')).toBe(true);
  });

  it.each(['2026-02-30', '2026-13-01', '2026-2-3', '26-01-01', '', 'abc'])(
    'refuse %j',
    (valeur) => {
      expect(estDateValide(valeur)).toBe(false);
    },
  );
});

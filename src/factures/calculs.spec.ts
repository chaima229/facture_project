import {
  enCentimes,
  enMontant,
  estDateValide,
  formaterDate,
  formaterDh,
  formaterMontant,
  formaterNumero,
  formaterQuantite,
  periode,
  totalLigneEnCentimes,
  trimestreDe,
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

describe('montants en centimes', () => {
  it('convertit sans erreur d’arrondi flottant', () => {
    expect(enCentimes(0.1 + 0.2)).toBe(30);
    expect(enCentimes(19.99)).toBe(1999);
    expect(enMontant(1999)).toBe(19.99);
  });

  it('calcule le total d’une ligne (quantité × prix unitaire)', () => {
    expect(totalLigneEnCentimes(1, 200000)).toBe(200000); // le cas du modèle : 1 × 2000,00
    expect(totalLigneEnCentimes(3, 10)).toBe(30);
    expect(totalLigneEnCentimes(1.5, 1999)).toBe(2999); // 2998,5 arrondi
    expect(totalLigneEnCentimes(2.5, 0)).toBe(0);
  });
});

describe('formats du modèle de facture', () => {
  it('formate le numéro sur 6 chiffres', () => {
    expect(formaterNumero(4)).toBe('000004');
    expect(formaterNumero(123456)).toBe('123456');
  });

  it('formate les montants comme le modèle (2000,00 sans séparateur de milliers)', () => {
    expect(formaterMontant(200000)).toBe('2000,00');
    expect(formaterMontant(5)).toBe('0,05');
    expect(formaterMontant(123456)).toBe('1234,56');
  });

  it('formate le total en DH', () => {
    expect(formaterDh(200000)).toBe('2000 DH');
    expect(formaterDh(200050)).toBe('2000,50 DH');
  });

  it('formate quantité et date', () => {
    expect(formaterQuantite(1)).toBe('1');
    expect(formaterQuantite(1.5)).toBe('1,5');
    expect(formaterDate('2026-05-20')).toBe('20/05/2026');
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

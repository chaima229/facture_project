export const STATUTS = ['DECLAREE', 'NON_DECLAREE'] as const;
export type Statut = (typeof STATUTS)[number];

export type Trimestre = 1 | 2 | 3 | 4;
export const TRIMESTRES: readonly Trimestre[] = [1, 2, 3, 4];

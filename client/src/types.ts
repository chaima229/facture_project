export type Statut = 'DECLAREE' | 'NON_DECLAREE';
export type Trimestre = 1 | 2 | 3 | 4;

export interface Ligne {
  designation: string;
  quantite: number;
  prixUnitaire: number;
  total: number;
}

export interface Facture {
  id: number;
  numero: number;
  numeroAffiche: string; // « 000004 »
  dateFacture: string; // AAAA-MM-JJ
  clientNom: string;
  clientIce: string | null;
  clientAdresse: string | null;
  lignes: Ligne[];
  total: number;
  modeReglement: string;
  statut: Statut;
  dateDeclaration: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LignePayload {
  designation: string;
  quantite: number;
  prixUnitaire: number;
}

export interface FacturePayload {
  numero?: number;
  dateFacture: string;
  clientNom: string;
  clientIce?: string | null;
  clientAdresse?: string | null;
  lignes: LignePayload[];
  modeReglement?: string;
  statut?: Statut;
  dateDeclaration?: string | null;
}

export interface ResumeTrimestre {
  trimestre: Trimestre;
  declarees: number;
  nonDeclarees: number;
}

export interface Client {
  nom: string;
  ice: string | null;
  adresse: string | null;
}

export interface FiltresFactures {
  annee: number;
  trimestre: Trimestre | null;
  statut: Statut | null;
  recherche: string;
}

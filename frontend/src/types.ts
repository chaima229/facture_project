export type Statut = 'DECLAREE' | 'NON_DECLAREE';
export type Trimestre = 1 | 2 | 3 | 4;

export interface Facture {
  id: number;
  numero: string;
  tiers: string;
  dateFacture: string; // AAAA-MM-JJ
  montantHT: number;
  tauxTVA: number;
  montantTTC: number;
  statut: Statut;
  dateDeclaration: string | null; // AAAA-MM-JJ
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FacturePayload {
  numero: string;
  tiers: string;
  dateFacture: string;
  montantHT: number;
  tauxTVA: number;
  statut: Statut;
  dateDeclaration?: string | null;
  notes?: string | null;
}

export interface Totaux {
  nombre: number;
  totalTTC: number;
}

export interface ResumeTrimestre {
  trimestre: Trimestre;
  declarees: Totaux;
  nonDeclarees: Totaux;
}

export interface FiltresFactures {
  annee: number;
  trimestre: Trimestre | null;
  statut: Statut | null;
  recherche: string;
}

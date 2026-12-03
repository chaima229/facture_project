import type {
  Client,
  Facture,
  FacturePayload,
  FiltresFactures,
  ResumeTrimestre,
  Statut,
} from './types';

const BASE = '/api/factures';

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });

  if (!res.ok) {
    let message = `Erreur ${res.status}`;
    try {
      const body = await res.json();
      message = Array.isArray(body.message)
        ? body.message.join(', ')
        : (body.message ?? message);
    } catch {
      // réponse sans corps JSON : on garde le message par défaut
    }
    throw new Error(message);
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export function listFactures(f: FiltresFactures): Promise<Facture[]> {
  const params = new URLSearchParams({ annee: String(f.annee) });
  if (f.trimestre) params.set('trimestre', String(f.trimestre));
  if (f.statut) params.set('statut', f.statut);
  if (f.recherche.trim()) params.set('q', f.recherche.trim());
  return request<Facture[]>(`${BASE}?${params}`);
}

export function getResume(annee: number): Promise<ResumeTrimestre[]> {
  return request<ResumeTrimestre[]>(`${BASE}/resume?annee=${annee}`);
}

export function getProchainNumero(): Promise<{
  numero: number;
  numeroAffiche: string;
}> {
  return request(`${BASE}/prochain-numero`);
}

export function listClients(): Promise<Client[]> {
  return request<Client[]>(`${BASE}/clients`);
}

export function createFacture(payload: FacturePayload): Promise<Facture> {
  return request<Facture>(BASE, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateFacture(
  id: number,
  payload: FacturePayload,
): Promise<Facture> {
  return request<Facture>(`${BASE}/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function setStatut(id: number, statut: Statut): Promise<Facture> {
  return request<Facture>(`${BASE}/${id}/statut`, {
    method: 'PATCH',
    body: JSON.stringify({ statut }),
  });
}

export function deleteFacture(id: number): Promise<void> {
  return request<void>(`${BASE}/${id}`, { method: 'DELETE' });
}

/** Adresse du PDF de la facture (s'ouvre dans un nouvel onglet). */
export function urlPdf(id: number): string {
  return `${BASE}/${id}/pdf`;
}

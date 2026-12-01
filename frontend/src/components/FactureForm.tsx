import { useState } from 'react';
import type { FormEvent } from 'react';
import { aujourdhui, calculerTTC, formatMontant } from '../format';
import type { Facture, FacturePayload, Statut } from '../types';

const TAUX_TVA = [20, 14, 10, 7, 0];

interface Props {
  facture: Facture | null; // null = création
  onSubmit: (payload: FacturePayload) => Promise<void>;
  onCancel: () => void;
}

export function FactureForm({ facture, onSubmit, onCancel }: Props) {
  const [numero, setNumero] = useState(facture?.numero ?? '');
  const [tiers, setTiers] = useState(facture?.tiers ?? '');
  const [dateFacture, setDateFacture] = useState(facture?.dateFacture ?? aujourdhui());
  const [montantHT, setMontantHT] = useState(facture ? String(facture.montantHT) : '');
  const [tauxTVA, setTauxTVA] = useState(facture?.tauxTVA ?? 20);
  const [statut, setStatut] = useState<Statut>(facture?.statut ?? 'NON_DECLAREE');
  const [dateDeclaration, setDateDeclaration] = useState(
    facture?.dateDeclaration ?? aujourdhui(),
  );
  const [notes, setNotes] = useState(facture?.notes ?? '');
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const ht = Number(montantHT);
  const ttc = Number.isFinite(ht) ? calculerTTC(ht, tauxTVA) : 0;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    setEnvoi(true);
    try {
      await onSubmit({
        numero: numero.trim(),
        tiers: tiers.trim(),
        dateFacture,
        montantHT: ht,
        tauxTVA,
        statut,
        dateDeclaration: statut === 'DECLAREE' ? dateDeclaration : null,
        notes: notes.trim() || null,
      });
    } catch (err) {
      setErreur(err instanceof Error ? err.message : 'Erreur inattendue');
      setEnvoi(false);
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <h2>{facture ? 'Modifier la facture' : 'Nouvelle facture'}</h2>

      <div className="grille">
        <label>
          N° de facture
          <input value={numero} onChange={(e) => setNumero(e.target.value)} required />
        </label>
        <label>
          Fournisseur / client
          <input value={tiers} onChange={(e) => setTiers(e.target.value)} required />
        </label>
        <label>
          Date de la facture
          <input
            type="date"
            value={dateFacture}
            onChange={(e) => setDateFacture(e.target.value)}
            required
          />
        </label>
        <label>
          Montant HT
          <input
            type="number"
            min="0"
            step="0.01"
            value={montantHT}
            onChange={(e) => setMontantHT(e.target.value)}
            required
          />
        </label>
        <label>
          Taux de TVA
          <select value={tauxTVA} onChange={(e) => setTauxTVA(Number(e.target.value))}>
            {TAUX_TVA.map((t) => (
              <option key={t} value={t}>
                {t} %
              </option>
            ))}
          </select>
        </label>
        <div className="ttc">
          Montant TTC
          <strong>{formatMontant(ttc)}</strong>
        </div>
      </div>

      <fieldset className="statut">
        <legend>Statut</legend>
        <label className="radio">
          <input
            type="radio"
            name="statut"
            checked={statut === 'NON_DECLAREE'}
            onChange={() => setStatut('NON_DECLAREE')}
          />
          Non déclarée
        </label>
        <label className="radio">
          <input
            type="radio"
            name="statut"
            checked={statut === 'DECLAREE'}
            onChange={() => setStatut('DECLAREE')}
          />
          Déclarée
        </label>
        {statut === 'DECLAREE' && (
          <label>
            Date de déclaration
            <input
              type="date"
              value={dateDeclaration}
              onChange={(e) => setDateDeclaration(e.target.value)}
              required
            />
          </label>
        )}
      </fieldset>

      <label>
        Notes (facultatif)
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
      </label>

      {erreur && (
        <p className="erreur" role="alert">
          {erreur}
        </p>
      )}

      <div className="boutons">
        <button type="button" className="secondaire" onClick={onCancel}>
          Annuler
        </button>
        <button type="submit" className="primaire" disabled={envoi}>
          {envoi ? 'Enregistrement…' : 'Enregistrer'}
        </button>
      </div>
    </form>
  );
}

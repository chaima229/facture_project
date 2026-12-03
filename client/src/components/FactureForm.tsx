import { useState } from 'react';
import type { FormEvent } from 'react';
import { aujourdhui, formatMontant, totalLigne } from '../format';
import type { Client, Facture, FacturePayload, Statut } from '../types';

/** Au-delà, le tableau déborderait de la page A4 du modèle (même limite que le serveur). */
const MAX_LIGNES = 12;
const MODES_REGLEMENT = ['Virement', 'Espèces', 'Chèque', 'Carte bancaire'];

interface LigneForm {
  designation: string;
  quantite: string;
  prixUnitaire: string;
}

interface Props {
  facture: Facture | null; // null = création
  numeroSuggere: number; // prochain numéro automatique
  clients: Client[];
  onSubmit: (payload: FacturePayload) => Promise<void>;
  onCancel: () => void;
}

export function FactureForm({
  facture,
  numeroSuggere,
  clients,
  onSubmit,
  onCancel,
}: Props) {
  const [numero, setNumero] = useState(
    String(facture?.numero ?? numeroSuggere),
  );
  const [dateFacture, setDateFacture] = useState(
    facture?.dateFacture ?? aujourdhui(),
  );
  const [clientNom, setClientNom] = useState(facture?.clientNom ?? '');
  const [clientIce, setClientIce] = useState(facture?.clientIce ?? '');
  const [clientAdresse, setClientAdresse] = useState(
    facture?.clientAdresse ?? '',
  );
  const [lignes, setLignes] = useState<LigneForm[]>(
    facture
      ? facture.lignes.map((l) => ({
          designation: l.designation,
          quantite: String(l.quantite),
          prixUnitaire: String(l.prixUnitaire),
        }))
      : [{ designation: '', quantite: '1', prixUnitaire: '' }],
  );
  const [modeReglement, setModeReglement] = useState(
    facture?.modeReglement ?? 'Virement',
  );
  const [statut, setStatut] = useState<Statut>(
    facture?.statut ?? 'NON_DECLAREE',
  );
  const [dateDeclaration, setDateDeclaration] = useState(
    facture?.dateDeclaration ?? aujourdhui(),
  );
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const total =
    lignes.reduce(
      (somme, l) =>
        somme +
        Math.round(
          totalLigne(Number(l.quantite) || 0, Number(l.prixUnitaire) || 0) *
            100,
        ),
      0,
    ) / 100;

  function changerClient(nom: string) {
    setClientNom(nom);
    // Client déjà facturé : on reprend son ICE et son adresse.
    const connu = clients.find(
      (c) => c.nom.toLowerCase() === nom.trim().toLowerCase(),
    );
    if (connu) {
      setClientIce(connu.ice ?? '');
      setClientAdresse(connu.adresse ?? '');
    }
  }

  function changerLigne(index: number, champ: keyof LigneForm, valeur: string) {
    setLignes(
      lignes.map((l, i) => (i === index ? { ...l, [champ]: valeur } : l)),
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    setEnvoi(true);
    try {
      await onSubmit({
        numero: Number(numero),
        dateFacture,
        clientNom: clientNom.trim(),
        clientIce: clientIce.trim() || null,
        clientAdresse: clientAdresse.trim() || null,
        lignes: lignes.map((l) => ({
          designation: l.designation.trim(),
          quantite: Number(l.quantite),
          prixUnitaire: Number(l.prixUnitaire),
        })),
        modeReglement: modeReglement.trim() || 'Virement',
        statut,
        dateDeclaration: statut === 'DECLAREE' ? dateDeclaration : null,
      });
    } catch (err) {
      setErreur(err instanceof Error ? err.message : 'Erreur inattendue');
      setEnvoi(false);
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <h2>
        {facture
          ? `Modifier la facture ${facture.numeroAffiche}`
          : 'Nouvelle facture'}
      </h2>

      <div className="grille">
        <label>
          N° de facture {facture ? '' : '(automatique)'}
          <input
            type="number"
            min="1"
            step="1"
            value={numero}
            onChange={(e) => setNumero(e.target.value)}
            required
          />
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
          Mode de règlement
          <input
            list="modes-reglement"
            value={modeReglement}
            onChange={(e) => setModeReglement(e.target.value)}
            required
          />
        </label>
      </div>

      <fieldset className="client">
        <legend>Client</legend>
        <div className="grille">
          <label>
            Nom
            <input
              list="clients-connus"
              value={clientNom}
              onChange={(e) => changerClient(e.target.value)}
              required
            />
          </label>
          <label>
            ICE
            <input
              value={clientIce}
              onChange={(e) => setClientIce(e.target.value)}
            />
          </label>
        </div>
        <label>
          Adresse
          <textarea
            value={clientAdresse}
            onChange={(e) => setClientAdresse(e.target.value)}
            rows={2}
          />
        </label>
      </fieldset>

      <fieldset className="lignes">
        <legend>Lignes de la facture</legend>
        <div className="ligne-form entete-lignes" aria-hidden="true">
          <span>Désignation</span>
          <span>Quantité</span>
          <span>Prix unitaire</span>
          <span>Total</span>
          <span />
        </div>
        {lignes.map((l, i) => (
          <div className="ligne-form" key={i}>
            <input
              aria-label={`Désignation de la ligne ${i + 1}`}
              value={l.designation}
              onChange={(e) => changerLigne(i, 'designation', e.target.value)}
              required
            />
            <input
              aria-label={`Quantité de la ligne ${i + 1}`}
              type="number"
              min="0.01"
              step="0.01"
              value={l.quantite}
              onChange={(e) => changerLigne(i, 'quantite', e.target.value)}
              required
            />
            <input
              aria-label={`Prix unitaire de la ligne ${i + 1}`}
              type="number"
              min="0"
              step="0.01"
              value={l.prixUnitaire}
              onChange={(e) => changerLigne(i, 'prixUnitaire', e.target.value)}
              required
            />
            <output className="total-ligne">
              {formatMontant(
                totalLigne(
                  Number(l.quantite) || 0,
                  Number(l.prixUnitaire) || 0,
                ),
              )}
            </output>
            <button
              type="button"
              className="lien danger"
              aria-label={`Supprimer la ligne ${i + 1}`}
              disabled={lignes.length === 1}
              onClick={() => setLignes(lignes.filter((_, j) => j !== i))}
            >
              ✕
            </button>
          </div>
        ))}
        <div className="pied-lignes">
          <button
            type="button"
            className="secondaire"
            disabled={lignes.length >= MAX_LIGNES}
            onClick={() =>
              setLignes([
                ...lignes,
                { designation: '', quantite: '1', prixUnitaire: '' },
              ])
            }
          >
            + Ajouter une ligne
          </button>
          <p className="total-general">
            Total net à payer TTC <strong>{formatMontant(total)}</strong>
          </p>
        </div>
      </fieldset>

      <fieldset className="statut">
        <legend>Déclaration</legend>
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

      <datalist id="clients-connus">
        {clients.map((c) => (
          <option key={c.nom} value={c.nom} />
        ))}
      </datalist>
      <datalist id="modes-reglement">
        {MODES_REGLEMENT.map((m) => (
          <option key={m} value={m} />
        ))}
      </datalist>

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
          {envoi
            ? 'Enregistrement…'
            : facture
              ? 'Enregistrer'
              : 'Générer la facture'}
        </button>
      </div>
    </form>
  );
}

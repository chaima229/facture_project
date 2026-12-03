import { useCallback, useEffect, useState } from 'react';
import {
  createFacture,
  deleteFacture,
  getProchainNumero,
  getResume,
  listClients,
  listFactures,
  setStatut,
  updateFacture,
  urlPdf,
} from './api';
import { FactureForm } from './components/FactureForm';
import { FactureTable } from './components/FactureTable';
import { ResumeTrimestres } from './components/ResumeTrimestres';
import { periodeTrimestre } from './trimestre';
import type {
  Client,
  Facture,
  FacturePayload,
  ResumeTrimestre,
  Statut,
  Trimestre,
} from './types';

const ANNEE_COURANTE = new Date().getFullYear();

interface Edition {
  facture: Facture | null; // null = nouvelle facture
  numeroSuggere: number;
}

export default function App() {
  const [annee, setAnnee] = useState(ANNEE_COURANTE);
  const [trimestre, setTrimestre] = useState<Trimestre | null>(null);
  const [statut, setStatutFiltre] = useState<Statut | null>(null);
  const [recherche, setRecherche] = useState('');

  const [factures, setFactures] = useState<Facture[]>([]);
  const [resume, setResume] = useState<ResumeTrimestre[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [edition, setEdition] = useState<Edition | null>(null);
  const [creee, setCreee] = useState<Facture | null>(null);

  const charger = useCallback(async () => {
    try {
      const [liste, synthese] = await Promise.all([
        listFactures({ annee, trimestre, statut, recherche }),
        getResume(annee),
      ]);
      setFactures(liste);
      setResume(synthese);
      setErreur(null);
    } catch (e) {
      setErreur(e instanceof Error ? e.message : 'Erreur de chargement');
    } finally {
      setChargement(false);
    }
  }, [annee, trimestre, statut, recherche]);

  // Petite temporisation pour ne pas interroger l'API à chaque frappe dans la recherche.
  useEffect(() => {
    const id = setTimeout(charger, recherche ? 250 : 0);
    return () => clearTimeout(id);
  }, [charger, recherche]);

  useEffect(() => {
    listClients().then(setClients, () => setClients([]));
  }, []);

  async function nouvelleFacture() {
    try {
      const { numero } = await getProchainNumero();
      setCreee(null);
      setEdition({ facture: null, numeroSuggere: numero });
    } catch (e) {
      setErreur(e instanceof Error ? e.message : 'Erreur');
    }
  }

  async function enregistrer(payload: FacturePayload) {
    if (edition?.facture) {
      await updateFacture(edition.facture.id, payload);
    } else {
      setCreee(await createFacture(payload));
      listClients().then(setClients, () => undefined);
    }
    setEdition(null);
    await charger();
  }

  async function basculerStatut(f: Facture) {
    try {
      await setStatut(
        f.id,
        f.statut === 'DECLAREE' ? 'NON_DECLAREE' : 'DECLAREE',
      );
      await charger();
    } catch (e) {
      setErreur(e instanceof Error ? e.message : 'Erreur');
    }
  }

  async function supprimer(f: Facture) {
    if (
      !window.confirm(
        `Supprimer la facture ${f.numeroAffiche} de ${f.clientNom} ?`,
      )
    )
      return;
    try {
      await deleteFacture(f.id);
      await charger();
    } catch (e) {
      setErreur(e instanceof Error ? e.message : 'Erreur');
    }
  }

  const portee = trimestre
    ? `T${trimestre} ${annee} (${periodeTrimestre(trimestre)})`
    : `année ${annee}`;

  return (
    <div className="app">
      <header className="entete">
        <h1>Mes factures</h1>
        <div className="annee">
          <button
            type="button"
            aria-label="Année précédente"
            onClick={() => setAnnee(annee - 1)}
          >
            ‹
          </button>
          <strong>{annee}</strong>
          <button
            type="button"
            aria-label="Année suivante"
            onClick={() => setAnnee(annee + 1)}
          >
            ›
          </button>
        </div>
        <button type="button" className="primaire" onClick={nouvelleFacture}>
          + Nouvelle facture
        </button>
      </header>

      {erreur && (
        <p className="erreur" role="alert">
          {erreur}
        </p>
      )}

      {creee && (
        <p className="succes" role="status">
          Facture N° {creee.numeroAffiche} générée.{' '}
          <a href={urlPdf(creee.id)} target="_blank" rel="noreferrer">
            Ouvrir le PDF
          </a>
          <button type="button" className="lien" onClick={() => setCreee(null)}>
            Fermer
          </button>
        </p>
      )}

      <ResumeTrimestres
        resume={resume}
        selection={trimestre}
        onSelect={setTrimestre}
      />

      {edition && (
        <FactureForm
          key={edition.facture?.id ?? 'nouvelle'}
          facture={edition.facture}
          numeroSuggere={edition.numeroSuggere}
          clients={clients}
          onSubmit={enregistrer}
          onCancel={() => setEdition(null)}
        />
      )}

      <section className="liste">
        <div className="filtres">
          <h2>
            Factures — {portee}
            <small>
              {factures.length} facture{factures.length > 1 ? 's' : ''}
            </small>
          </h2>
          <div className="filtres-controles">
            <div
              className="segment"
              role="group"
              aria-label="Filtrer par statut"
            >
              <button
                type="button"
                aria-pressed={statut === null}
                onClick={() => setStatutFiltre(null)}
              >
                Toutes
              </button>
              <button
                type="button"
                aria-pressed={statut === 'NON_DECLAREE'}
                onClick={() => setStatutFiltre('NON_DECLAREE')}
              >
                Non déclarées
              </button>
              <button
                type="button"
                aria-pressed={statut === 'DECLAREE'}
                onClick={() => setStatutFiltre('DECLAREE')}
              >
                Déclarées
              </button>
            </div>
            <input
              type="search"
              placeholder="Rechercher un n° ou un client…"
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              aria-label="Rechercher"
            />
          </div>
        </div>

        {chargement ? (
          <p className="vide">Chargement…</p>
        ) : (
          <FactureTable
            factures={factures}
            onToggleStatut={basculerStatut}
            onEdit={(f) => setEdition({ facture: f, numeroSuggere: f.numero })}
            onDelete={supprimer}
          />
        )}
      </section>
    </div>
  );
}

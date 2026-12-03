import { urlPdf } from '../api';
import { formatDate, formatMontant } from '../format';
import type { Facture } from '../types';

interface Props {
  factures: Facture[];
  onToggleStatut: (f: Facture) => void;
  onEdit: (f: Facture) => void;
  onDelete: (f: Facture) => void;
}

export function FactureTable({
  factures,
  onToggleStatut,
  onEdit,
  onDelete,
}: Props) {
  if (factures.length === 0) {
    return <p className="vide">Aucune facture pour ces critères.</p>;
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>N°</th>
            <th>Date</th>
            <th>Client</th>
            <th className="num">Montant</th>
            <th>Statut</th>
            <th aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {factures.map((f) => {
            const declaree = f.statut === 'DECLAREE';
            return (
              <tr key={f.id}>
                <td className="numero">{f.numeroAffiche}</td>
                <td>{formatDate(f.dateFacture)}</td>
                <td>{f.clientNom}</td>
                <td className="num">{formatMontant(f.total)}</td>
                <td>
                  <button
                    type="button"
                    className={`badge ${declaree ? 'declaree' : 'non-declaree'}`}
                    onClick={() => onToggleStatut(f)}
                    title={
                      declaree
                        ? `Déclarée le ${formatDate(f.dateDeclaration)} — cliquer pour repasser en non déclarée`
                        : 'Cliquer pour marquer comme déclarée'
                    }
                  >
                    {declaree ? 'Déclarée' : 'Non déclarée'}
                  </button>
                </td>
                <td className="actions">
                  <a
                    className="lien"
                    href={urlPdf(f.id)}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Ouvrir le PDF de la facture ${f.numeroAffiche}`}
                  >
                    PDF
                  </a>
                  <button
                    type="button"
                    className="lien"
                    onClick={() => onEdit(f)}
                  >
                    Modifier
                  </button>
                  <button
                    type="button"
                    className="lien danger"
                    onClick={() => onDelete(f)}
                  >
                    Supprimer
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

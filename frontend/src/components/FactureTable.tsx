import { formatDate, formatMontant } from '../format';
import type { Facture } from '../types';

interface Props {
  factures: Facture[];
  onToggleStatut: (f: Facture) => void;
  onEdit: (f: Facture) => void;
  onDelete: (f: Facture) => void;
}

export function FactureTable({ factures, onToggleStatut, onEdit, onDelete }: Props) {
  if (factures.length === 0) {
    return <p className="vide">Aucune facture pour ces critères.</p>;
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>N° facture</th>
            <th>Fournisseur / client</th>
            <th className="num">HT</th>
            <th className="num">TVA</th>
            <th className="num">TTC</th>
            <th>Statut</th>
            <th aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {factures.map((f) => {
            const declaree = f.statut === 'DECLAREE';
            return (
              <tr key={f.id}>
                <td>{formatDate(f.dateFacture)}</td>
                <td>{f.numero}</td>
                <td>
                  {f.tiers}
                  {f.notes && <span className="note" title={f.notes}> 📝</span>}
                </td>
                <td className="num">{formatMontant(f.montantHT)}</td>
                <td className="num">{f.tauxTVA} %</td>
                <td className="num">{formatMontant(f.montantTTC)}</td>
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
                  <button type="button" className="lien" onClick={() => onEdit(f)}>
                    Modifier
                  </button>
                  <button type="button" className="lien danger" onClick={() => onDelete(f)}>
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

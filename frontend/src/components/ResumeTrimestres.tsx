import { formatMontant } from '../format';
import { TRIMESTRES, periodeTrimestre } from '../trimestre';
import type { ResumeTrimestre, Trimestre } from '../types';

interface Props {
  resume: ResumeTrimestre[];
  selection: Trimestre | null;
  onSelect: (t: Trimestre | null) => void;
}

export function ResumeTrimestres({ resume, selection, onSelect }: Props) {
  const parTrimestre = new Map(resume.map((r) => [r.trimestre, r]));

  return (
    <section className="resume" aria-label="Résumé par trimestre">
      {TRIMESTRES.map((t) => {
        const r = parTrimestre.get(t);
        const nonDecl = r?.nonDeclarees.nombre ?? 0;
        const decl = r?.declarees.nombre ?? 0;
        const actif = selection === t;
        const classes = ['carte-trimestre'];
        if (actif) classes.push('actif');
        if (nonDecl > 0) classes.push('a-declarer');

        return (
          <button
            key={t}
            type="button"
            className={classes.join(' ')}
            aria-pressed={actif}
            onClick={() => onSelect(actif ? null : t)}
          >
            <span className="carte-titre">
              T{t} <small>{periodeTrimestre(t)}</small>
            </span>
            <span className="ligne declaree">
              <span>Déclarées</span>
              <strong>
                {decl} · {formatMontant(r?.declarees.totalTTC ?? 0)}
              </strong>
            </span>
            <span className="ligne non-declaree">
              <span>Non déclarées</span>
              <strong>
                {nonDecl} · {formatMontant(r?.nonDeclarees.totalTTC ?? 0)}
              </strong>
            </span>
          </button>
        );
      })}
    </section>
  );
}

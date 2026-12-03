import { TRIMESTRES, periodeTrimestre } from '../trimestre';
import type { ResumeTrimestre, Trimestre } from '../types';

interface Props {
  resume: ResumeTrimestre[];
  selection: Trimestre | null;
  onSelect: (t: Trimestre | null) => void;
}

/** Nombre de factures déclarées / non déclarées pour chaque trimestre. Cliquer filtre la liste. */
export function ResumeTrimestres({ resume, selection, onSelect }: Props) {
  const parTrimestre = new Map(resume.map((r) => [r.trimestre, r]));

  return (
    <section className="resume" aria-label="Factures par trimestre">
      {TRIMESTRES.map((t) => {
        const r = parTrimestre.get(t);
        const declarees = r?.declarees ?? 0;
        const nonDeclarees = r?.nonDeclarees ?? 0;
        const actif = selection === t;
        const classes = ['carte-trimestre'];
        if (actif) classes.push('actif');
        if (nonDeclarees > 0) classes.push('a-declarer');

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
              <strong>{declarees}</strong>
            </span>
            <span className="ligne non-declaree">
              <span>Non déclarées</span>
              <strong>{nonDeclarees}</strong>
            </span>
          </button>
        );
      })}
    </section>
  );
}

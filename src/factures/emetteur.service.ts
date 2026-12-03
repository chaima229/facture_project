import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { dossierDonnees } from '../config.js';

/** Vos informations, imprimées sur chaque facture. Lues dans data/emetteur.json. */
export interface Emetteur {
  nomAffiche: string;
  nomSociete: string;
  statutJuridique?: string;
  ice: string;
  adresse?: string;
  taxeProfessionnelle?: string;
  telephone?: string;
  cnie?: string;
  identifiantFiscal?: string;
  rib?: string;
  email?: string;
}

const OBLIGATOIRES = ['nomAffiche', 'nomSociete', 'ice'] as const;

/**
 * Les informations de l'émetteur et la signature restent dans le dossier de données
 * local (hors Git) : ICE, RIB, CNIE et signature ne doivent pas être publiés.
 * Les fichiers sont relus à chaque facture : une modification s'applique sans redémarrage.
 */
@Injectable()
export class EmetteurService {
  async charger(): Promise<{ emetteur: Emetteur; signature: Buffer | null }> {
    const dossier = dossierDonnees();
    const fichier = join(dossier, 'emetteur.json');

    let texte: string;
    try {
      texte = await readFile(fichier, 'utf8');
    } catch {
      throw new ServiceUnavailableException(
        `Informations de l'émetteur introuvables : copiez emetteur.example.json vers ${fichier} puis complétez-le`,
      );
    }

    let emetteur: Record<string, unknown>;
    try {
      emetteur = JSON.parse(texte) as Record<string, unknown>;
    } catch {
      throw new ServiceUnavailableException(
        `${fichier} n'est pas un JSON valide`,
      );
    }

    for (const cle of OBLIGATOIRES) {
      if (typeof emetteur[cle] !== 'string' || !emetteur[cle].trim()) {
        throw new ServiceUnavailableException(
          `${fichier} : le champ « ${cle} » est obligatoire`,
        );
      }
    }

    const signature = await readFile(join(dossier, 'signature.png')).catch(
      () => null,
    );
    return { emetteur: emetteur as unknown as Emetteur, signature };
  }
}

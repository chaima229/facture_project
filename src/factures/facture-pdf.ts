import PDFDocument from 'pdfkit';
import {
  formaterDate,
  formaterDh,
  formaterMontant,
  formaterQuantite,
} from './calculs.js';
import type { Emetteur } from './emetteur.service.js';
import { montantEnLettres } from './lettres.js';

export interface DonneesPdf {
  numeroAffiche: string;
  dateFacture: string; // AAAA-MM-JJ
  clientNom: string;
  clientIce: string | null;
  clientAdresse: string | null;
  lignes: {
    designation: string;
    quantite: number;
    prixUnitaireCentimes: number;
    totalCentimes: number;
  }[];
  totalCentimes: number;
  modeReglement: string;
}

// Palette et mise en page du modèle de facture (A4, points PDF).
const BLEU = '#1F4E79';
const BLEU_CLAIR = '#2E75B6';
const FOND_CLAIR = '#D6E4F0';
const BORDURE = '#BFBFBF';
const TEXTE = '#222222';
const MARGE = 38;
const LARGEUR = 595.28 - 2 * MARGE;
const LIGNES_MINIMUM = 7; // le modèle affiche toujours au moins 7 lignes
const HAUTEUR_LIGNE = 21;

export function rendreFacturePdf(
  d: DonneesPdf,
  e: Emetteur,
  signature: Buffer | null,
): Promise<Buffer> {
  const doc = new PDFDocument({
    size: 'A4',
    margin: 0,
    info: { Title: `Facture N° ${d.numeroAffiche}`, Author: e.nomSociete },
  });
  const morceaux: Buffer[] = [];
  doc.on('data', (m: Buffer) => morceaux.push(m));
  const termine = new Promise<Buffer>((resolve, reject) => {
    doc.on('end', () => resolve(Buffer.concat(morceaux)));
    doc.on('error', reject);
  });

  // ---------- Titre ----------
  doc.rect(MARGE, 58, LARGEUR, 28).fill(BLEU);
  doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(20);
  doc.text('FACTURE', MARGE, 64, {
    width: LARGEUR,
    align: 'center',
    lineBreak: false,
  });
  doc.rect(MARGE, 86, LARGEUR, 17).fill(BLEU_CLAIR);
  doc.fillColor('#FFFFFF').font('Helvetica').fontSize(10.5);
  doc.text(`N° ${d.numeroAffiche}`, MARGE, 90, {
    width: LARGEUR,
    align: 'center',
    lineBreak: false,
  });

  // ---------- Émetteur (gauche) et client (droite) ----------
  doc.fillColor(TEXTE).font('Helvetica').fontSize(9);
  doc.text(`Date : ${formaterDate(d.dateFacture)}`, MARGE + 2, 120, {
    lineBreak: false,
  });
  doc.font('Times-Roman');
  doc.text(e.nomAffiche, MARGE + 2, 133, { lineBreak: false });
  doc.text(`ICE  ${e.ice}`, MARGE + 2, 146, { lineBreak: false });

  const boiteX = MARGE + LARGEUR * 0.4;
  const boiteL = LARGEUR * 0.6;
  const rembourrage = 8;
  const largeurTexte = boiteL - 2 * rembourrage;
  const blocs: {
    texte: string;
    police: string;
    couleur: string;
    taille: number;
  }[] = [
    {
      texte: `Client : ${d.clientNom}`,
      police: 'Helvetica-Bold',
      couleur: BLEU,
      taille: 8.5,
    },
  ];
  if (d.clientIce) {
    blocs.push({
      texte: `ICE : ${d.clientIce}`,
      police: 'Helvetica-Bold',
      couleur: BLEU,
      taille: 8.5,
    });
  }
  if (d.clientAdresse) {
    blocs.push({
      texte: `Adresse : ${d.clientAdresse}`,
      police: 'Helvetica',
      couleur: '#333333',
      taille: 8.5,
    });
  }
  const hauteurs = blocs.map((b) => {
    doc.font(b.police).fontSize(b.taille);
    return doc.heightOfString(b.texte, { width: largeurTexte });
  });
  const hauteurBoite =
    hauteurs.reduce((s, h) => s + h, 0) +
    (blocs.length - 1) * 5 +
    2 * rembourrage;
  doc.rect(boiteX, 114, boiteL, hauteurBoite).fill(FOND_CLAIR);
  doc.rect(boiteX, 114, 1.5, hauteurBoite).fill(BLEU_CLAIR);
  let y = 114 + rembourrage;
  blocs.forEach((b, i) => {
    doc.fillColor(b.couleur).font(b.police).fontSize(b.taille);
    doc.text(b.texte, boiteX + rembourrage, y, { width: largeurTexte });
    y += hauteurs[i] + 5;
  });

  // ---------- Tableau des lignes ----------
  const colonnes = [0.52, 0.123, 0.177, 0.18].map((p) => p * LARGEUR);
  const [c0, c1, c2, c3] = colonnes;
  const x1 = MARGE + c0;
  const x2 = x1 + c1;
  const x3 = x2 + c2;
  y = Math.max(114 + hauteurBoite + 20, 206);

  const cellule = (
    x: number,
    yy: number,
    w: number,
    h: number,
    fond: string | null,
    bord: string,
  ) => {
    if (fond) doc.rect(x, yy, w, h).fill(fond);
    doc.rect(x, yy, w, h).lineWidth(0.5).strokeColor(bord).stroke();
  };
  const texteCentre = (
    t: string,
    x: number,
    yy: number,
    w: number,
    h: number,
  ) => {
    const hauteurTexte = doc.heightOfString(t, { width: w - 8 });
    doc.text(t, x + 4, yy + (h - hauteurTexte) / 2, {
      width: w - 8,
      align: 'center',
    });
  };

  const entetes: [string, number, number][] = [
    ['Désignation', MARGE, c0],
    ['Quantité', x1, c1],
    ['Prix unitaire', x2, c2],
    ['Total (MAD)', x3, c3],
  ];
  entetes.forEach(([titre, x, w], i) => {
    cellule(x, y, w, HAUTEUR_LIGNE, BLEU, '#FFFFFF');
    doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(8.5);
    if (i === 0) doc.text(titre, x + 6, y + 6.5, { lineBreak: false });
    else texteCentre(titre, x, y, w, HAUTEUR_LIGNE);
  });
  y += HAUTEUR_LIGNE;

  const nbLignes = Math.max(LIGNES_MINIMUM, d.lignes.length);
  for (let i = 0; i < nbLignes; i++) {
    const ligne = d.lignes[i];
    let h = HAUTEUR_LIGNE;
    if (ligne) {
      doc.font('Helvetica').fontSize(8.5);
      h = Math.max(
        h,
        doc.heightOfString(ligne.designation, { width: c0 - 12 }) + 11,
      );
    }
    const fond = ligne && i % 2 === 0 ? FOND_CLAIR : null;
    cellule(MARGE, y, c0, h, fond, BORDURE);
    cellule(x1, y, c1, h, fond, BORDURE);
    cellule(x2, y, c2, h, fond, BORDURE);
    cellule(x3, y, c3, h, fond, BORDURE);
    if (ligne) {
      doc.fillColor(TEXTE).font('Helvetica').fontSize(8.5);
      doc.text(ligne.designation, MARGE + 6, y + 5.5, { width: c0 - 12 });
      texteCentre(formaterQuantite(ligne.quantite), x1, y, c1, h);
      texteCentre(formaterMontant(ligne.prixUnitaireCentimes), x2, y, c2, h);
      doc.fillColor(BLEU).font('Helvetica-Bold');
      texteCentre(formaterMontant(ligne.totalCentimes), x3, y, c3, h);
    }
    y += h;
  }

  // ---------- Total ----------
  const hTotal = 33;
  cellule(MARGE, y, c0 + c1, hTotal, '#F2F2F2', BORDURE);
  doc.fillColor(TEXTE).font('Times-Roman').fontSize(9);
  doc.text(
    `Total net à payer TTC : ${formaterDh(d.totalCentimes)}`,
    MARGE + 6,
    y + 12,
    { lineBreak: false },
  );
  cellule(x2, y, c2, hTotal, BLEU, '#FFFFFF');
  cellule(x3, y, c3, hTotal, BLEU, '#FFFFFF');
  doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(8.5);
  texteCentre('Total net à payer', x2, y, c2, hTotal);
  doc.fontSize(9.5);
  texteCentre(`${formaterMontant(d.totalCentimes)} MAD`, x3, y, c3, hTotal);
  y += hTotal + 18;

  // ---------- Montant en lettres ----------
  const etiquette = 'Arrêté la présente facture à la somme de : ';
  const lettres = `${montantEnLettres(d.totalCentimes)} TTC`;
  doc.font('Helvetica').fontSize(8.5);
  const hLettres = doc.heightOfString(etiquette + lettres, {
    width: LARGEUR - 16,
  });
  const hBande = Math.max(16, hLettres + 8);
  doc.rect(MARGE, y, LARGEUR, hBande).fill(FOND_CLAIR);
  doc.rect(MARGE, y, 2, hBande).fill(BLEU_CLAIR);
  doc.fillColor(BLEU).font('Helvetica-Bold').fontSize(8.5);
  doc.text(etiquette, MARGE + 8, y + 4, {
    width: LARGEUR - 16,
    continued: true,
  });
  doc.fillColor(TEXTE).font('Helvetica-Oblique').text(lettres);
  y += hBande + 26;

  // ---------- Règlement et signature ----------
  doc.fillColor(TEXTE).font('Helvetica').fontSize(8.5);
  doc.text(`Mode de règlement : ${d.modeReglement}`, MARGE + 2, y, {
    lineBreak: false,
  });
  doc.fillColor(BLEU).font('Helvetica-Bold').fontSize(9);
  doc.text('Signature :', MARGE, y, {
    width: LARGEUR - 4,
    align: 'right',
    lineBreak: false,
  });
  if (signature) {
    doc.image(signature, MARGE + LARGEUR - 175, y + 12, {
      fit: [170, 70],
      align: 'right',
    });
  }

  // ---------- Pied de page : informations de l'émetteur ----------
  const pied = 842 - 122;
  doc
    .moveTo(MARGE, pied)
    .lineTo(MARGE + LARGEUR, pied)
    .lineWidth(0.7)
    .strokeColor('#7F7F7F')
    .stroke();
  const titrePied = e.statutJuridique
    ? `${e.nomSociete} — ${e.statutJuridique}`
    : e.nomSociete;
  doc.fillColor(BLEU).font('Helvetica-Bold').fontSize(8.5);
  doc.text(titrePied, MARGE, pied + 9, {
    width: LARGEUR,
    align: 'center',
    lineBreak: false,
  });

  const gauche = [
    e.adresse && `Adresse : ${e.adresse}`,
    `ICE : ${e.ice}`,
    e.taxeProfessionnelle &&
      `Taxe Professionnelle N° : ${e.taxeProfessionnelle}`,
    e.telephone && `Tél : ${e.telephone}`,
  ].filter((t): t is string => Boolean(t));
  const droite = [
    e.cnie && `CNIE : ${e.cnie}`,
    e.identifiantFiscal && `IF : ${e.identifiantFiscal}`,
    e.rib && `RIB : ${e.rib}`,
    e.email && `Email : ${e.email}`,
  ].filter((t): t is string => Boolean(t));

  const colG = MARGE + 2;
  const colD = MARGE + LARGEUR * 0.58;
  const largeurG = LARGEUR * 0.44;
  let yp = pied + 26;
  doc.font('Helvetica').fontSize(7.5);
  for (let i = 0; i < Math.max(gauche.length, droite.length); i++) {
    doc.fillColor('#333333');
    let h = 11;
    if (gauche[i]) {
      h = Math.max(h, doc.heightOfString(gauche[i], { width: largeurG }));
      doc.text(gauche[i], colG, yp, { width: largeurG });
    }
    const t = droite[i];
    if (t) {
      if (t.startsWith('Email : ') && e.email) {
        doc.text('Email : ', colD, yp, { continued: true, lineBreak: false });
        doc
          .fillColor('#0563C1')
          .text(e.email, { link: `mailto:${e.email}`, underline: true });
      } else {
        doc.text(t, colD, yp, { lineBreak: false });
      }
    }
    yp += h + 3;
  }

  doc.end();
  return termine;
}

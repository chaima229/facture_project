import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configurerApp } from '../src/app.setup.js';

const EMETTEUR_DE_TEST = {
  nomAffiche: 'Test Émetteur',
  nomSociete: 'TEST ÉMETTEUR',
  statutJuridique: 'Auto-Entrepreneur',
  ice: '000000000000001',
  adresse: 'Rue de Test, Casablanca',
  email: 'test@exemple.com',
};

describe('Factures (e2e)', () => {
  let app: INestApplication<App>;
  let dossierEmetteur: string;
  let dossierVide: string;

  beforeAll(async () => {
    dossierEmetteur = await mkdtemp(join(tmpdir(), 'factures-emetteur-'));
    dossierVide = await mkdtemp(join(tmpdir(), 'factures-vide-'));
    await writeFile(
      join(dossierEmetteur, 'emetteur.json'),
      JSON.stringify(EMETTEUR_DE_TEST),
    );
  });

  afterAll(async () => {
    await rm(dossierEmetteur, { recursive: true, force: true });
    await rm(dossierVide, { recursive: true, force: true });
  });

  beforeEach(async () => {
    // Base vierge pour chaque test ; les données personnelles ne sont jamais lues.
    process.env.DATABASE_FILE = ':memory:';
    process.env.DATA_DIR = dossierEmetteur;
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    configurerApp(app);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  const nouvelle = (extra: Record<string, unknown> = {}) => ({
    dateFacture: '2026-05-20',
    clientNom: 'Client Exemple SA',
    clientIce: '000000000000002',
    clientAdresse: "1 rue de l'Exemple, Casablanca",
    lignes: [
      { designation: 'Frais de stage', quantite: 1, prixUnitaire: 2000 },
    ],
    ...extra,
  });

  const creer = (extra: Record<string, unknown> = {}) =>
    http().post('/api/factures').send(nouvelle(extra));

  it('numérote automatiquement : 1, 2, 3…', async () => {
    const a = await creer().expect(201);
    const b = await creer({ clientNom: 'Autre client' }).expect(201);
    expect(a.body).toMatchObject({ numero: 1, numeroAffiche: '000001' });
    expect(b.body).toMatchObject({ numero: 2, numeroAffiche: '000002' });
    const suivant = await http()
      .get('/api/factures/prochain-numero')
      .expect(200);
    expect(suivant.body).toEqual({ numero: 3, numeroAffiche: '000003' });
  });

  it('accepte un numéro explicite puis continue à partir de lui', async () => {
    const a = await creer({ numero: 4 }).expect(201);
    expect(a.body.numeroAffiche).toBe('000004');
    const b = await creer().expect(201);
    expect(b.body.numero).toBe(5);
  });

  it('refuse un numéro déjà utilisé avec 409', async () => {
    await creer({ numero: 4 }).expect(201);
    const res = await creer({ numero: 4 }).expect(409);
    expect(res.body.message).toContain('000004');
  });

  it('calcule les totaux des lignes et crée une facture non déclarée par défaut', async () => {
    const res = await creer({
      lignes: [
        { designation: 'Frais de stage', quantite: 1, prixUnitaire: 2000 },
        { designation: 'Heures', quantite: 2.5, prixUnitaire: 199.99 },
      ],
    }).expect(201);
    // 2,5 × 199,99 = 499,975 → arrondi au centime : 499,98 ; total : 2000 + 499,98
    expect(res.body.lignes[1]).toMatchObject({ total: 499.98 });
    expect(res.body.total).toBe(2499.98);
    expect(res.body).toMatchObject({
      statut: 'NON_DECLAREE',
      dateDeclaration: null,
      modeReglement: 'Virement',
      clientIce: '000000000000002',
    });
  });

  it('refuse les données invalides avec 400', async () => {
    const ligne = { designation: 'x', quantite: 1, prixUnitaire: 10 };
    await creer({ lignes: [] }).expect(400);
    await creer({ lignes: Array(13).fill(ligne) }).expect(400);
    await creer({ lignes: [{ ...ligne, quantite: 0 }] }).expect(400);
    await creer({ lignes: [{ ...ligne, prixUnitaire: -1 }] }).expect(400);
    await creer({ lignes: [{ ...ligne, designation: '  ' }] }).expect(400);
    await creer({ lignes: [{ ...ligne, extra: 1 }] }).expect(400);
    await creer({ dateFacture: '2026-02-30' }).expect(400);
    await creer({ clientNom: '' }).expect(400);
    await creer({ statut: 'PAYEE' }).expect(400);
    await creer({ numero: 0 }).expect(400);
    await creer({ inconnu: 'x' }).expect(400);
  });

  it('liste, filtre par trimestre et statut, et recherche', async () => {
    await creer({ dateFacture: '2026-01-15', clientNom: 'Alpha' }).expect(201); // 1, T1
    await creer({
      dateFacture: '2026-05-02',
      clientNom: 'Beta',
      statut: 'DECLAREE',
    }).expect(201); // 2, T2
    await creer({ dateFacture: '2026-05-20', clientNom: 'Gamma' }).expect(201); // 3, T2
    await creer({ dateFacture: '2025-11-05', clientNom: 'Delta' }).expect(201); // 4, autre année

    const clients = (res: { body: { clientNom: string }[] }) =>
      res.body.map((f) => f.clientNom);

    expect(
      clients(await http().get('/api/factures?annee=2026').expect(200)),
    ).toEqual(['Gamma', 'Beta', 'Alpha']);
    expect(
      clients(
        await http().get('/api/factures?annee=2026&trimestre=2').expect(200),
      ),
    ).toEqual(['Gamma', 'Beta']);
    expect(
      clients(
        await http()
          .get('/api/factures?annee=2026&trimestre=2&statut=NON_DECLAREE')
          .expect(200),
      ),
    ).toEqual(['Gamma']);
    expect(
      clients(await http().get('/api/factures?q=bet').expect(200)),
    ).toEqual(['Beta']);
    expect(clients(await http().get('/api/factures?q=3').expect(200))).toEqual([
      'Gamma',
    ]);
    await http().get('/api/factures?trimestre=2').expect(400);
  });

  it('résume le nombre de factures déclarées / non déclarées par trimestre', async () => {
    await creer({ dateFacture: '2026-01-15' }).expect(201);
    await creer({ dateFacture: '2026-02-01', statut: 'DECLAREE' }).expect(201);
    await creer({ dateFacture: '2026-11-20' }).expect(201);

    const res = await http().get('/api/factures/resume?annee=2026').expect(200);
    expect(res.body).toEqual([
      { trimestre: 1, declarees: 1, nonDeclarees: 1 },
      { trimestre: 2, declarees: 0, nonDeclarees: 0 },
      { trimestre: 3, declarees: 0, nonDeclarees: 0 },
      { trimestre: 4, declarees: 0, nonDeclarees: 1 },
    ]);
  });

  it('bascule le statut puis le repasse en non déclarée', async () => {
    const { body } = await creer().expect(201);

    const declaree = await http()
      .patch(`/api/factures/${body.id}/statut`)
      .send({ statut: 'DECLAREE', dateDeclaration: '2026-07-10' })
      .expect(200);
    expect(declaree.body).toMatchObject({
      statut: 'DECLAREE',
      dateDeclaration: '2026-07-10',
    });

    const nonDeclaree = await http()
      .patch(`/api/factures/${body.id}/statut`)
      .send({ statut: 'NON_DECLAREE' })
      .expect(200);
    expect(nonDeclaree.body).toMatchObject({
      statut: 'NON_DECLAREE',
      dateDeclaration: null,
    });
  });

  it('modifie une facture et recalcule le total ; refuse un numéro pris', async () => {
    const a = await creer().expect(201);
    await creer({ clientNom: 'Autre' }).expect(201);

    const res = await http()
      .patch(`/api/factures/${a.body.id}`)
      .send({
        lignes: [{ designation: 'Formation', quantite: 3, prixUnitaire: 150 }],
      })
      .expect(200);
    expect(res.body).toMatchObject({
      total: 450,
      clientNom: 'Client Exemple SA',
    });

    await http()
      .patch(`/api/factures/${a.body.id}`)
      .send({ numero: 2 })
      .expect(409);
  });

  it('supprime une facture puis répond 404', async () => {
    const { body } = await creer().expect(201);
    await http().delete(`/api/factures/${body.id}`).expect(204);
    await http().delete(`/api/factures/${body.id}`).expect(404);
    await http().get(`/api/factures/${body.id}`).expect(404);
    await http()
      .patch(`/api/factures/${body.id}`)
      .send({ modeReglement: 'Espèces' })
      .expect(404);
    await http().get('/api/factures/abc').expect(400);
  });

  it('propose les clients déjà facturés avec leurs dernières coordonnées', async () => {
    await creer({
      clientNom: 'ZETA',
      clientIce: '111',
      clientAdresse: 'Ancienne adresse',
    }).expect(201);
    await creer({
      clientNom: 'zeta',
      clientIce: '222',
      clientAdresse: 'Nouvelle adresse',
    }).expect(201);
    await creer({
      clientNom: 'Alpha',
      clientIce: null,
      clientAdresse: null,
    }).expect(201);

    const res = await http().get('/api/factures/clients').expect(200);
    expect(res.body).toEqual([
      { nom: 'Alpha', ice: null, adresse: null },
      { nom: 'zeta', ice: '222', adresse: 'Nouvelle adresse' },
    ]);
  });

  describe('PDF', () => {
    it('génère le PDF de la facture', async () => {
      const { body } = await creer().expect(201);
      const res = await http()
        .get(`/api/factures/${body.id}/pdf`)
        .responseType('blob')
        .expect(200);

      expect(res.headers['content-type']).toContain('application/pdf');
      expect(res.headers['content-disposition']).toContain(
        'Facture-000001.pdf',
      );
      const pdf = res.body as Buffer;
      expect(pdf.subarray(0, 5).toString('latin1')).toBe('%PDF-');
      expect(pdf.length).toBeGreaterThan(2000);
    });

    it('répond 404 pour une facture inconnue', async () => {
      await http().get('/api/factures/999/pdf').expect(404);
    });

    it('répond 503 avec une consigne si emetteur.json est absent', async () => {
      const { body } = await creer().expect(201);
      process.env.DATA_DIR = dossierVide;
      const res = await http().get(`/api/factures/${body.id}/pdf`).expect(503);
      expect(res.body.message).toContain('emetteur.example.json');
    });
  });
});

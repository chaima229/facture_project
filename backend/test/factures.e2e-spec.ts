import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configurerApp } from '../src/app.setup.js';

describe('Factures (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    // Base vierge pour chaque test.
    process.env.DATABASE_FILE = ':memory:';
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

  const nouvelle = (extra: Record<string, unknown> = {}) => ({
    numero: 'F-001',
    tiers: 'Maroc Telecom',
    dateFacture: '2026-02-10',
    montantHT: 1000,
    tauxTVA: 20,
    ...extra,
  });

  const creer = (extra: Record<string, unknown> = {}) =>
    request(app.getHttpServer()).post('/api/factures').send(nouvelle(extra));

  it('crée une facture non déclarée par défaut et calcule le TTC', async () => {
    const res = await creer().expect(201);
    expect(res.body).toMatchObject({
      numero: 'F-001',
      montantHT: 1000,
      montantTTC: 1200,
      statut: 'NON_DECLAREE',
      dateDeclaration: null,
    });
  });

  it('crée une facture déclarée avec une date de déclaration', async () => {
    const res = await creer({
      statut: 'DECLAREE',
      dateDeclaration: '2026-04-15',
    }).expect(201);
    expect(res.body.statut).toBe('DECLAREE');
    expect(res.body.dateDeclaration).toBe('2026-04-15');
  });

  it('refuse un doublon (même numéro, même tiers, casse ignorée) avec 409', async () => {
    await creer().expect(201);
    await creer({ numero: 'f-001', tiers: 'MAROC TELECOM' }).expect(409);
    // Même numéro chez un autre tiers : autorisé.
    await creer({ tiers: 'Orange' }).expect(201);
  });

  it('refuse les données invalides avec 400', async () => {
    await creer({ montantHT: -5 }).expect(400);
    await creer({ montantHT: 10.123 }).expect(400);
    await creer({ dateFacture: '2026-02-30' }).expect(400);
    await creer({ statut: 'PAYEE' }).expect(400);
    await creer({ inconnu: 'x' }).expect(400);
    await creer({ numero: '   ' }).expect(400);
  });

  it('filtre par année, trimestre et statut', async () => {
    await creer({ numero: 'A', dateFacture: '2026-01-15' }).expect(201); // T1
    await creer({
      numero: 'B',
      dateFacture: '2026-05-02',
      statut: 'DECLAREE',
    }).expect(201); // T2
    await creer({ numero: 'C', dateFacture: '2026-05-20' }).expect(201); // T2
    await creer({ numero: 'D', dateFacture: '2025-11-05' }).expect(201); // autre année

    const http = () => request(app.getHttpServer());
    const numeros = (res: { body: { numero: string }[] }) =>
      res.body.map((f) => f.numero);

    expect(
      numeros(await http().get('/api/factures?annee=2026').expect(200)),
    ).toEqual(['C', 'B', 'A']);
    expect(
      numeros(
        await http().get('/api/factures?annee=2026&trimestre=2').expect(200),
      ),
    ).toEqual(['C', 'B']);
    expect(
      numeros(
        await http()
          .get('/api/factures?annee=2026&trimestre=2&statut=NON_DECLAREE')
          .expect(200),
      ),
    ).toEqual(['C']);
    expect(
      numeros(await http().get('/api/factures?q=b').expect(200)),
    ).toEqual(['B']);
    await http().get('/api/factures?trimestre=2').expect(400);
  });

  it('résume les totaux déclarés / non déclarés par trimestre', async () => {
    await creer({ numero: 'A', dateFacture: '2026-01-15' }).expect(201);
    await creer({
      numero: 'B',
      dateFacture: '2026-02-01',
      statut: 'DECLAREE',
      montantHT: 500,
    }).expect(201);
    await creer({ numero: 'C', dateFacture: '2026-11-20', montantHT: 0.1 }).expect(
      201,
    );

    const res = await request(app.getHttpServer())
      .get('/api/factures/resume?annee=2026')
      .expect(200);

    expect(res.body).toHaveLength(4);
    expect(res.body[0]).toEqual({
      trimestre: 1,
      declarees: { nombre: 1, totalTTC: 600 },
      nonDeclarees: { nombre: 1, totalTTC: 1200 },
    });
    expect(res.body[1].declarees.nombre).toBe(0);
    expect(res.body[3].nonDeclarees).toEqual({ nombre: 1, totalTTC: 0.12 });
  });

  it('bascule le statut puis le repasse en non déclarée', async () => {
    const { body } = await creer().expect(201);
    const http = () => request(app.getHttpServer());

    const declaree = await http()
      .patch(`/api/factures/${body.id}/statut`)
      .send({ statut: 'DECLAREE', dateDeclaration: '2026-04-10' })
      .expect(200);
    expect(declaree.body).toMatchObject({
      statut: 'DECLAREE',
      dateDeclaration: '2026-04-10',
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

  it('modifie une facture et recalcule le TTC', async () => {
    const { body } = await creer().expect(201);
    const res = await request(app.getHttpServer())
      .patch(`/api/factures/${body.id}`)
      .send({ montantHT: 2000, tauxTVA: 10, notes: 'à vérifier' })
      .expect(200);
    expect(res.body).toMatchObject({
      numero: 'F-001',
      montantHT: 2000,
      montantTTC: 2200,
      notes: 'à vérifier',
    });
  });

  it('supprime une facture puis répond 404', async () => {
    const { body } = await creer().expect(201);
    const http = () => request(app.getHttpServer());
    await http().delete(`/api/factures/${body.id}`).expect(204);
    await http().delete(`/api/factures/${body.id}`).expect(404);
    await http().get(`/api/factures/${body.id}`).expect(404);
    await http()
      .patch(`/api/factures/${body.id}`)
      .send({ notes: 'x' })
      .expect(404);
    await http().get('/api/factures/abc').expect(400);
  });
});

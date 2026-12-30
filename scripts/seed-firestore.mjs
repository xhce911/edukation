/**
 * Seed the Firestore `resources` collection with the initial demo catalog.
 *
 * Usage:
 *   GOOGLE_APPLICATION_CREDENTIALS=/path/to/serviceAccount.json npm run seed
 *
 * The service account JSON is exported from Firebase console:
 * Project settings > Service accounts > Generate new private key.
 */
import admin from 'firebase-admin';
import { seedMaterials } from '../src/data/seed.js';

if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  console.error(
    'GOOGLE_APPLICATION_CREDENTIALS is not set. Provide the path to your service account JSON.',
  );
  process.exit(1);
}

if (!admin.apps.length) {
  admin.initializeApp({ credential: admin.credential.applicationDefault() });
}

const db = admin.firestore();
const collection = db.collection('resources');

async function seed() {
  console.log(`Seeding ${seedMaterials.length} resources...`);
  const batch = db.batch();
  seedMaterials.forEach((m) => {
    const { id, ...data } = m;
    const ref = collection.doc();
    batch.set(ref, { ...data, createdAt: admin.firestore.Timestamp.now() });
  });
  await batch.commit();
  console.log('Done. Seed documents created.');
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
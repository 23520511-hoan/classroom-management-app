import fs from "fs";
import path from "path";
import admin from "firebase-admin";
import dotenv from "dotenv";

dotenv.config();

/**
 * We try to initialize the real Firebase Admin SDK using a service account
 * file. If that file does not exist (e.g. during a quick local demo), we fall
 * back to a tiny in-memory store that mimics the small slice of the Firestore
 * API this project uses. This lets the whole app run without any paid setup.
 */

let db;
let usingRealFirebase = false;

const serviceAccountPath =
  process.env.FIREBASE_SERVICE_ACCOUNT || "./serviceAccountKey.json";

const resolvedPath = path.resolve(process.cwd(), serviceAccountPath);

if (fs.existsSync(resolvedPath)) {
  const serviceAccount = JSON.parse(fs.readFileSync(resolvedPath, "utf-8"));
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
  db = admin.firestore();
  usingRealFirebase = true;
  console.log("✅ Firebase Admin initialized (Firestore).");
} else {
  console.warn(
    "⚠️  No Firebase service account found at " +
      resolvedPath +
      "\n    Falling back to an IN-MEMORY database. Data resets on restart."
  );
  db = createInMemoryDb();
}

/**
 * Minimal in-memory implementation of the Firestore methods used in this app:
 *   db.collection(name).doc(id).get()/set()/update()/delete()
 *   db.collection(name).get()
 *   db.collection(name).add()
 * Documents are stored as plain objects keyed by id.
 */
function createInMemoryDb() {
  const store = {}; // { collectionName: { docId: data } }

  function collection(name) {
    if (!store[name]) store[name] = {};
    const col = store[name];

    return {
      doc(id) {
        return {
          id,
          async get() {
            const data = col[id];
            return {
              exists: data !== undefined,
              id,
              data: () => (data ? { ...data } : undefined),
            };
          },
          async set(data, options = {}) {
            if (options.merge && col[id]) {
              col[id] = { ...col[id], ...data };
            } else {
              col[id] = { ...data };
            }
          },
          async update(data) {
            col[id] = { ...(col[id] || {}), ...data };
          },
          async delete() {
            delete col[id];
          },
        };
      },
      async add(data) {
        const id = "doc_" + Math.random().toString(36).slice(2, 11);
        col[id] = { ...data };
        return { id };
      },
      async get() {
        const docs = Object.entries(col).map(([id, data]) => ({
          id,
          exists: true,
          data: () => ({ ...data }),
        }));
        return { empty: docs.length === 0, docs, forEach: (fn) => docs.forEach(fn) };
      },
    };
  }

  return { collection };
}

export { db, admin, usingRealFirebase };

// Better Auth configuration using official MongoDB adapter.
// Requires MONGODB_URI and BETTER_AUTH_SECRET in .env.local.
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { MongoClient } from "mongodb";

let authInstance = null;

export function getBetterAuth() {
  if (authInstance) return authInstance;

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    return null;
  }

  const client = globalThis.__vibesphereMongoClient || new MongoClient(uri);
  globalThis.__vibesphereMongoClient = client;
  const db = client.db();

  authInstance = betterAuth({
    database: mongodbAdapter(db),
    secret: process.env.BETTER_AUTH_SECRET || "vibesphere-dev-only-secret-change-in-production",
    baseURL: process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
    emailAndPassword: {
      enabled: true,
    },
    socialProviders:
      process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
        ? {
            google: {
              clientId: process.env.GOOGLE_CLIENT_ID,
              clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            },
          }
        : {},
    trustedOrigins: [
      process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
    ],
  });

  return authInstance;
}

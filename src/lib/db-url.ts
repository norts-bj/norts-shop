// Trouve l'adresse de la base Neon parmi les variables posées par Vercel.
// L'intégration Neon peut ajouter un préfixe (ex : STORAGE_DATABASE_URL), d'où la recherche par suffixe.

const DIRECT = ["DATABASE_URL_UNPOOLED", "POSTGRES_URL_NON_POOLING", "DIRECT_URL"];
const POOLED = ["DATABASE_URL", "POSTGRES_URL", "DATABASE_URI"];

function lookup(names: string[]) {
  const env = process.env;
  for (const n of names) if (env[n]) return env[n];
  for (const n of names) {
    const key = Object.keys(env).find((k) => k.endsWith(`_${n}`) && env[k]);
    if (key) return env[key];
  }
  return undefined;
}

// direct = true pour les migrations (connexion non poolée), sinon URL poolée pour le site.
export function databaseUrl(direct = false) {
  if (process.env.PAYLOAD_DB_URL) return process.env.PAYLOAD_DB_URL;
  return direct ? lookup(DIRECT) || lookup(POOLED) : lookup(POOLED) || lookup(DIRECT);
}

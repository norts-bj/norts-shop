// Vérifie avant le build que les variables indispensables sont là, avec un message clair.
const env = process.env;
const hasDb = Object.keys(env).some(
  (k) => /(DATABASE_URL|POSTGRES_URL|DATABASE_URI|DIRECT_URL)/.test(k) && env[k],
);
const missing = [];
if (!hasDb) missing.push("adresse de la base (DATABASE_URL) : reliez la base Neon au projet dans l'onglet Storage de Vercel");
if (!env.PAYLOAD_SECRET) missing.push("PAYLOAD_SECRET : à ajouter dans Settings > Environment Variables");
if (missing.length) {
  console.error("\nVariables manquantes pour ce déploiement :\n- " + missing.join("\n- ") +
    "\nVérifiez qu'elles sont actives pour cet environnement (Production / Preview), puis redéployez.\n");
  process.exit(1);
}
console.log("Variables OK.");

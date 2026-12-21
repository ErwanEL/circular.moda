This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Dashboard local

Lancer `npm run dashboard:dev` depuis la racine puis ouvrir
[Moda Circular](http://127.0.0.1:3001/). L’application Next.js dans
`dashboard/` utilise les dépendances de la racine et sa propre feuille de
styles. Vérifier la compilation avec `npm run dashboard:build`.

La recherche (⌘ K ou Ctrl K) parcourt les titres et les services.
Dans [Documentation](http://127.0.0.1:3001/?section=docs), la recherche porte
aussi sur le contenu des fichiers texte. Les PDF et images sont indexés
par leur nom. Pour les outils du site, lancer en parallèle
`npm run dev -- -H 127.0.0.1` (port 3000).

[Liens utiles](http://127.0.0.1:3001/?section=links) regroupe les consoles
externes. Si Chrome bloque des onglets lors de l’ouverture groupée, chaque
lien reste accessible séparément. Les services conservent leurs propres accès.

La galerie dans [Paramètres](http://127.0.0.1:3001/?section=settings)
utilise les composants et les thèmes de l’archive `@personal-hub/ui`
installée depuis `vendor/`. Le HUB peut rester fermé.

## Documentation locale

Le dashboard affiche directement les sources de `docs-site/content/`,
`docs/`, `reports/` et les guides du dépôt. Les rubriques et les guides
complémentaires sont définis dans `dashboard/app/library.ts`. Les fichiers
SQL, les exemples et les rapports sont en lecture seule. Les médias restent
dans `docs/imports/`. Après modification, recharger la page pour relire le fichier.

Vérifier le lecteur avec `npm run dashboard:test`. Nextra reste disponible
pour contrôler la compatibilité des sources MDX avec l’ancienne interface.

Installer les dependances :

```bash
npm install
npm install --prefix docs-site
```

Ouvrir la documentation locale :

```bash
npm run docs:dev
```

Ouvrir ensuite [http://localhost:3002](http://localhost:3002).

Verifier que la documentation compile sans lancer de serveur :

```bash
npm run docs:build
```

Avant un refactoring ou une modification de feature importante, lire les pages
correspondantes dans `docs-site/content/features/`. La page
`docs-site/content/features/index.mdx` liste les features documentees, et chaque
sous-page explique le comportement simplement, puis detaille les services,
tables, routes, fichiers de code, variables d'environnement et tests utiles.
Cette structure doit permettre a un developpeur humain ou a un agent IA de
retrouver rapidement le contexte et de modifier le code sans repartir de zero.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

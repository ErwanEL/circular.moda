# Moda Circular · circular.moda

Lire README.md et les pages concernées dans docs-site/content/features/ avant
toute évolution métier. Le back-office existant est décrit dans
docs-site/content/features/back-office-admin-ia.mdx.

## Connexion au Personal HUB

Racine locale du HUB : /Users/erwan/UNSYNC/PERSONAL-HUB.
Pour toute opération entre dépôts, lire depuis cette racine les fichiers suivants.

- AGENTS.md et resources/skills/connect-hub-project/SKILL.md
- resources/projects/CONNECTIVITY.md et data/projects/external.json
- resources/projects/modacircular.md (fiche de ce projet)

Les échanges se font sur demande. Conserver la provenance et la séparation
des dépôts. Ne transférer ni secrets, ni sessions, ni fichiers .env.

## Futur dashboard

Lire src/design-system/README.md dans le HUB. Référence visuelle dans le HUB
sous Paramètres → Design system (#/config/design-system), exemples dans
src/modules/config/pages/DesignSystem.tsx. La logique métier et les contrôles
d’accès restent dans Moda Circular.

Utiliser la dépendance locale versionnée @personal-hub/ui (archive dans vendor/).
Partir de DashboardFrame pour la navigation et la structure responsive.
Exemple d’imports dans le périmètre du dashboard Next.js :

```tsx
'use client';
import '@personal-hub/ui/styles.css';
import { DashboardFrame, Card, Button, DataTable } from '@personal-hub/ui';
```

Vérifier que les styles et tokens ne modifient pas la vitrine publique.
Conserver clair/sombre, mobile, clavier et réduction des animations.
Pour les composants génériques manquants, contribuer dans le HUB, y ajouter
un exemple puis installer la nouvelle archive versionnée ici via npm.
Ne pas modifier node_modules ni importer le HUB par chemin absolu au runtime.

## Reprise de la roadmap de capacité

Dans le dashboard local, ouvrir « Capacité » à http://127.0.0.1:3001/?section=capacity.
Le point de départ est reports/capacite-2026-12-21.md, avec les relevés datés
reports/vercel-2026-12-21.md et reports/supabase-2026-12-21.md. Les jauges
sont des instantanés et les gains sont des objectifs à vérifier.

État au 21 décembre 2026 — le lot 01 reste partiel. Lire reports/continuite.md.
Le catalogue a été restauré en local avec contrôle des images. La copie complète hors disque reste à faire.
Le lot 02 a été testé localement sans déploiement. Voir reports/isr-2026-12-21.md.
Conserver le délai d’une heure par défaut. Avant tout pilote à six heures,
vérifier les invalidations des mises à jour externes. Comparer les unités ISR
par millier de requêtes CDN sur deux semaines après mise en ligne.

Le lot 03 est testé en local. Voir reports/images-2026-12-21.md.
Les 196 WebP sont hors Git. Aucun remplacement sur Supabase sans validation.

Le lot 04 est testé localement, sans migration SQL. Voir reports/lectures-2026-12-21.md.
Le gain global et les 404 restent à mesurer après déploiement.

Le lot 05 est documenté dans reports/trafic-2026-12-21.md. Essai local arrêté
à ×2 sur le P95 robot. Comparaison de deux semaines en attente des relevés.
Ne jamais diriger le test de charge vers la production.

Les compteurs Free ont été vérifiés dans Chrome le 21 décembre 2026.
Garder les relevés privés dans dashboard/.local et les images de sauvegarde
dans .local-backups, hors Git. Ne pas effacer ces dossiers lors d’un nettoyage.

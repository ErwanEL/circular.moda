# Point 01 · Continuité de service

**21 décembre 2026 · en cours** — [Retour à la feuille de route](./capacite-2026-12-21.md). Aucun changement en production. Les contrôles locaux sont actifs. L’hébergement du secours, les notifications externes et la restauration de production restent à valider.

## État et décision

- L’accueil et le catalogue ont renvoyé HTTP 200 et des liens produit ont été détectés. Le 20 décembre UTC, 1 448 requêtes REST et 253 requêtes Storage ont été comptées.
- 2 337 fichiers, 948,52 Mo instantanés et 21,20 Mo de base. **Geler les imports massifs** jusqu’au lot 03. Ne pas rejouer les anciens scripts de nettoyage. Le gel est une consigne opérationnelle. Les publications individuelles restent accessibles.
- Le [27 août 2026](../docs-site/content/features/operations-scripts.mdx), un dépassement Supabase concernait des images orphelines. Aucun avis Vercel retrouvé dans la boîte consultée. Ne pas attribuer la suspension à l’ISR sans l’avis original.
- Le catalogue facilite des ventes. Retenir [Vercel Pro](https://vercel.com/pricing) comme option de continuité si l’activité est commerciale. Hobby est réservé aux usages personnels non commerciaux. Budget indicatif de 20 USD par mois avant dépassements et taxes. Aucune souscription engagée. Confirmer l’usage et le budget avant campagne.

## Routine quotidienne

Sur ce Mac, le service utilisateur `moda.circular.capacity` exécute le relevé à 9 h locales. Il dépend de la session macOS, du chemin du dépôt, de la branche contenant le collecteur et du Node installé. Le lancement manuel se fait depuis la racine avec `npm run capacity:check`. Recharger Capacité. Une mesure absente n’est jamais assimilée à zéro. Le journal affiche les 180 dernières entrées et conserve les fichiers privés dans `dashboard/.local/capacity`.

1. Contrôler le dernier horodatage UTC et les réponses HTTP. Une date de plus de 36 h signale un relevé à reprendre. Un zéro HTTP signale un contenu inattendu. Une valeur absente signale un contrôle impossible.
2. Dans [Vercel Usage](https://vercel.com/circular-modas-projects/~/usage), noter les dix valeurs sur 30 jours glissants. Saisir séparément les valeurs de la veille UTC avec déploiements et robots disponibles. Ne pas soustraire deux cumuls glissants pour déduire le trafic quotidien.
3. Dans [Supabase Usage](https://supabase.com/dashboard/org/xsxsigarjevpmeokagbn/usage), confirmer le plan, le périmètre, le début et le dernier jour inclus du cycle, les deux transferts et le stockage moyen. L’API d’organisation répond 403. Reporter les valeurs en Go décimaux. Après 24 h du cycle, projection linéaire des seuls transferts à rythme constant. Les consommations de l’organisation peuvent inclure d’autres projets.
4. Enregistrer chaque série dans « Ajouter un relevé manuel ». Vérifier les avertissements et les données manquantes. Le test d’alerte simule 180 000 unités ISR sans écrire dans le journal. Aucun message externe envoyé.
5. À 70 %, contrôler la tendance. À 85 %, reporter les campagnes et traitements lourds. À 90 % ou sous 72 h avant épuisement estimé, isoler la ressource, décider d’un allègement ou d’une offre adaptée. Relever la mesure après intervention.

Pour contrôler la programmation, utiliser `launchctl print gui/$(id -u)/moda.circular.capacity`. Pour la suspendre, utiliser `launchctl bootout gui/$(id -u)/moda.circular.capacity` puis déplacer le fichier `~/Library/LaunchAgents/moda.circular.capacity.plist` hors de LaunchAgents pour empêcher son retour à la connexion. L’installateur `cd dashboard && node schedule.mjs` refuse d’écraser un fichier existant.

## Contrôle externe et secours

Le workflow GitHub Actions dans `.github/workflows/availability.yml` reste inactif tant qu’il n’est pas intégré à la branche par défaut et autorisé. Il prévoit un HEAD par heure, un contrôle HTML du catalogue toutes les six heures et un lancement manuel. Aucun secret requis. Vérifier le budget Actions et les abonnements aux échecs, tester une panne simulée sur une copie puis confirmer la réception. Les contrôles planifiés peuvent être retardés.

Publier uniquement le répertoire `operations/secours` chez un hébergeur indépendant après choix du compte et du domaine. Tester hors connexion le fichier HTML, puis en HTTPS depuis un autre réseau. Vérifier les liens de contact sans envoyer de message. Communiquer l’adresse de secours avant une campagne. Aucun basculement DNS automatique.

Si le contrôle échoue, vérifier depuis deux réseaux, puis [Vercel Status](https://www.vercel-status.com/) et [Supabase Status](https://status.supabase.com/). Confirmer l’incident avant de mettre à jour le texte du secours en espagnol avec heure UTC et prochain point. Suspendre les écritures incertaines. Conserver la configuration DNS antérieure. Rouvrir après deux contrôles réussis et vérification manuelle du catalogue. Revenir à la page neutre et consigner la durée de l’incident.

## Copie locale des images vérifiée

Le 21 décembre 2026 à 13 h 10 UTC, les 2 337 images du bucket Storage ont été copiées dans `.local-backups/supabase-2026-12-21/storage/` à la racine du projet sur le Mac. Les 2 218 JPEG, 114 PNG et 5 WebP totalisent 948 515 465 octets. Les chemins sont conservés. Aucun original distant modifié.

Les deux inventaires distants concordent. Taille et empreinte contrôlées pour chaque objet, relecture locale par SHA-256 et décodage de dix images. Le fichier `manifest.json` est à côté du dossier `storage/`. Pour répéter le contrôle sans téléchargement sur ce Mac, lancer `node .local-backups/verify.mjs` depuis la racine.

Le dossier entier est exclu de Git. Il ne sera pas récupéré lors d’un clonage et peut être perdu avec le disque ou lors d’un nettoyage des fichiers ignorés. Conserver cette copie avant toute optimisation des médias.

## Restauration locale du catalogue vérifiée

**21 décembre 2026, 14 h 34 UTC** — copie du catalogue dans `.local-backups/supabase-2026-12-21/catalogue.json` avec empreinte SHA-256 séparée. Volume de 724 691 octets hors photos. Les deux fichiers sont réservés au compte local et exclus de Git. La lecture Supabase a vérifié que les 980 produits avaient chacun un vendeur existant. Les 128 identifiants vendeur sont conservés sans exporter les comptes.

- PostgreSQL en mémoire avec PGlite a restauré les 980 produits dans une table isolée. Les 980 adresses produit sont distinctes. Les 2 322 références photo correspondent aux empreintes et tailles de la sauvegarde locale. Restauration, contrôles et décodage de l’échantillon en 3,4 secondes, hors compilation. Une copie volontairement altérée a été refusée.
- Une copie temporaire du site Next.js 16.0.7 a servi dix fiches réparties dans le catalogue. Les dix réponses HTTP 200 contenaient leur adresse canonique. Le proxy local a servi les 27 photos en WebP. Le test remplace les vendeurs par un profil fictif et simule l’API en local. Il ne vérifie ni les sessions réelles ni la mise en page dans un navigateur.
- Pour rejouer sans télécharger de données, lancer depuis la racine les commandes suivantes. La seconde démarre deux serveurs sur la boucle locale puis les ferme.

```sh
node --experimental-strip-types scripts/capacity/catalogue.mjs restore 2026-12-21
node --experimental-strip-types scripts/capacity/catalogue.mjs preview 2026-12-21
```

Pour une nouvelle sauvegarde, utiliser `snapshot AAAA-MM-JJ` à la place de `restore 2026-12-21` avec un inventaire média de la même date. Cette opération lit Supabase et refuse d’écraser un fichier existant. Rejouer les contrôles sur la nouvelle copie.

## Sauvegarde complète et restauration à valider

Les comptes, droits, autres tables et fonctions de la base ne sont pas couverts. Le catalogue et les images restent sur le même disque que le projet. Seul le volume interne était monté lors du contrôle et aucun accès PostgreSQL direct n’était configuré dans le projet. Ne pas utiliser cet essai comme validation d’une bascule complète.

**Contrôle du 21 décembre, 12 h 48 UTC** — [compteurs Free vérifiés](./supabase-2026-12-21.md). Le stockage moyen atteint 94,4 %. Les marges de 3,712 Go hors cache et 4,386 Go en cache permettent une première copie de 948,52 Mo au rythme observé. FileVault est actif sur le Mac. La destination de la sauvegarde de base et l’accès PostgreSQL restent à valider. Les dix compteurs Vercel ont également été relevés à 12 h 49 UTC et consignés dans le journal privé.

- Sur un volume chiffré distinct du dépôt, exporter les rôles, le schéma et les données avec la CLI Supabase. Conserver séparément les objets, leurs chemins, leurs types et le manifeste de tailles et empreintes SHA-256. Les [sauvegardes PostgreSQL](https://supabase.com/docs/guides/platform/backups) ne comprennent pas le contenu des médias.
- Restaurer dans une instance de test isolée, sans envoi Brevo, WhatsApp, Instagram ni tâches planifiées. Vérifier les nombres de lignes, les relations, les règles d’accès anonyme et vendeur, puis ouvrir dix fiches et comparer les empreintes de leurs médias.
- Consigner date, emplacement protégé, version, durée et résultats. Refuser la bascule en cas de divergence. Ne jamais restaurer sur la production pour cet essai.

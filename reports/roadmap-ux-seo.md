# Roadmap UX, acquisition et référencement · 23 décembre 2026

Branche `feat/roadmap-ux-seo` depuis `bfd7c65`. Audit Circular du 23 décembre et contrôles locaux. Ordre de réalisation 01, 02, 08 (mesure), 03 à 07. Aucune mise en production dans ces lots.

## 01 · Actions mobiles
Flottant réservé au bureau, accès par le menu et dialogue natif. Tests locaux à 320, 375, 390 et 430 px, Échap, annulation, rotation simulée et affichage bureau réussis. À confirmer sur appareils physiques avec clavier.

## 02 · Contact et confiance
Les deux chemins visent Circular. Étoiles sans source retirées. Le webhook exige une signature et le message initial avec consentement. En cas de modification, traiter manuellement sans partage automatique. Vérifier WHATSAPP_APP_SECRET dans Vercel avant livraison. Tests locaux sur deux fiches avec API et sortie WhatsApp simulées, 64 tests unitaires. Aucune notification réelle.

## 08 · Mesure avant optimisation
Accord facultatif dans le pied de page avant GTM, retrait par décochage et rechargement. Les événements applicatifs du parcours ne transmettent que leur nom et la classe de largeur. Contrôler le conteneur externe avant livraison, notamment pour exclure URL complètes, paramètres de recherche et suivi automatique des liens WhatsApp.

Suivre par appareil catalog_view → product_view → offer_click → whatsapp_redirect (tentative uniquement), search_submit → product_view, filter_apply → filter_result et search_zero_results → search_recovery (prochain catalogue non vide de la session de navigation SPA). seller_start mesure le clic initial. Les volumes agrégés ne sont pas des taux par personne. Responsable produit à désigner. Comparer deux fenêtres de 14 jours à consentement et trafic comparables. Baseline de conversion non disponible, aucune causalité établie. 65 tests unitaires.

## 03 · Performance
WebP statiques, priorité haute et source unique sur accueil et Cómo funciona. Original conservé. Fallback produit local. Chrome local en développement, trois navigations à 375 × 667 DPR 2, images API bloquées. Image principale de 1 317 194 à 24 932 octets (-98,1 %). LCP avant 1496/656/536 ms et après 2280/572/540 ms. Médianes 656 et 572 ms, résultats sensibles à la compilation. Bureau DPR 2 à 1440 px, 65 016 octets. Ne pas extrapoler au mobile réel. PSI initial fourni 74 / LCP 11,4 s. Refaire trois passages PSI par appareil sur URL comparable après livraison et surveiller CLS, INP et quotas.

## 04 · Recherche et reprise
Recherche et filtres en tête, raccourcis de catégories disponibles, découverte réservée à la navigation sans critères. Aucun appel aux sélections en cas de recherche. État vide avec reprise ciblée. Chrome local confirme la recherche dans le premier écran, la combinaison vestido + Vestidos, le retrait des filtres sans perte de la requête et le retour au catalogue. Comparer les conversions et la découverte des sélections après livraison.

## 05 · Accessibilité
Lien d’évitement, ordre DOM de l’en-tête, focus renforcé, boutons et logo plus contrastés, galerie nommée, réduction des animations. Chrome confirme Tab, Entrée et Échap avec menu replié et déplié. Reste à contrôler VoiceOver, TalkBack, zoom natif à 200 %, clavier virtuel, thèmes et appareils physiques.

## 06 · SEO technique
Canonicales publiques www, robots, sitemap, catégories seules choisies et non vides, balisage Organization, WebSite, ItemList, Product, Offer et BreadcrumbList. Prix ARS, stock nul préservé et aucune disponibilité supposée. Tests HTML locaux via node scripts/test-seo.mjs et tests JSON-LD. Les redirections du domaine nu sont gérées hors dépôt (307 constatée). À contrôler dans Vercel, Search Console et Rich Results après livraison. Évaluer les requêtes du robot sur le proxy image avec les quotas.

## 07 · Acquisition et contenu local
Les deux actions de l’accueil et de Cómo funciona sont visibles à 320, 375 et 390 × 667 px. Entrée vendeur par email, entrée acheteur par le catalogue. Guide de taille pour cinq catégories, questions sur l’intermédiation, la commission, le paiement et les échanges. La zone est à confirmer avec la personne qui vend. Aucune couverture GBA garantie. Ville sur fiche uniquement si renseignée.

### Référence et suivi
Audit fourni du 23 décembre 2026. La requête personnalisée depuis les Philippines ne fournit aucun classement argentin. [La Feri](https://laferi.com.ar/como-vender/) présente des indications sur les frais et la livraison. [Renová Tu Vestidor](https://www.renovatuvestidor.com/) sert de référence de découverte selon le rapport, son parcours interactif reste à comparer. Ne pas déduire de conditions commerciales pour Circular.

Après publication, relever à J0, J14 et J28 depuis Buenos Aires en navigation non connectée, mobile puis ordinateur, les requêtes « vender ropa usada Buenos Aires online », « comprar ropa de segunda mano CABA », « vestidos usados Buenos Aires » et « Circular.moda ». Consigner date, appareil, localisation, URL, position, citations éventuelles et captures privées. Comparer avec les impressions, clics et pages indexées de Search Console pour l’Argentine. Tester avec vendeurs et acheteurs la compréhension du destinataire, du compte requis et de la reprise après zéro résultat.

### Vérifications locales
Avec le serveur local et TEST_URL explicite, exécuter npm run test:mobile, node --experimental-strip-types scripts/test-contact.mjs et node scripts/test-seo.mjs. Les trois vérifications passent. 66 tests unitaires, TypeScript, lint ciblé et compilation Next en mode compile réussis. Pas de génération exhaustive du catalogue, de mesure terrain ni de validation des services externes.

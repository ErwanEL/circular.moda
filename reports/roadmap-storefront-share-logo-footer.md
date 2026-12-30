# Roadmap — partage des boutiques et retrait du contrôle GTM

Branche : `feat/storefront-share-logo-footer`

## Objectifs

1. Utiliser le logo/photo de boutique déjà téléversé comme image Open Graph et
   Twitter lors du partage public de la boutique. Garder une image de repli
   quand le vendeur n’a pas de photo.
2. Retirer du footer la case de consentement Google Tag Manager et le code
   devenu inutile associé à ce contrôle, sans toucher aux autres liens du footer.
3. Ajouter au footer un lien de contact marketing et collaborations vers
   `hola@circular.moda`.

## Étapes

1. Suivre `generateMetadata` de `src/app/[handle]/page.tsx` jusqu’aux données
   publiques vendeur et confirmer comment `avatar_url` est stocké et exposé.
2. Ajouter l’image de boutique aux métadonnées Open Graph/Twitter avec une URL
   exploitable par les robots sociaux, puis couvrir le cas avec et sans logo.
3. Retirer le contrôle GTM du footer et supprimer les éléments de consentement
   devenus orphelins ; vérifier les références de documentation concernées.
4. Ajouter le lien mailto marketing/collaborations et vérifier son adresse et
   son sujet prérempli.
5. Vérifier le rendu des métadonnées d’une boutique, le fallback, le footer et
   lancer les contrôles ciblés du dépôt.
6. Relire le diff, stage les changements de ce lot et créer un commit dédié sur
   cette branche.

## Points de contrôle

- Aucun changement de stockage ou de migration Supabase n’est prévu : la photo
  de boutique existe déjà dans `avatar_url`.
- Une boutique sans photo doit garder une preview partageable valide.
- Le partage par lien doit afficher la photo dans les aperçus sociaux après
  rafraîchissement du cache de la plateforme concernée.

# @beautygo/site : règles pour un agent de code

Consignes pour un assistant de code qui construit le site d'un salon ou d'une professionnelle de la beauté branché sur BeautyGo. Appliquez-les dans le projet de l'utilisateur, pas dans ce dépôt.

**Lisez d'abord le skill livré avec le paquet : `node_modules/@beautygo/site/skills/site-de-salon/SKILL.md`** ([dans ce dépôt](skills/site-de-salon/SKILL.md)). Il donne la marche complète : la marque, le branchement, chaque section, ce qu'il faut vérifier avant de livrer. Le README détaille chaque appel.

## L'essentiel

1. Installez : `npm install @beautygo/site`. Next.js, React ou JavaScript nu ; côté serveur ou dans le navigateur.
2. La clé est **publique** (`bgo_pk_…`) et ne lit que cette professionnelle. C'est elle qui la donne, depuis l'app BeautyGo Pro (Profil, Mon site, Site fait par un développeur). Pour commencer sans cliente, prenez la clé de démonstration du README (le Studio Azur, un salon fictif), et remplacez-la à la fin : le code ne change pas. **N'inventez pas de clé.**
3. Tout ce qui change (prestations, prix, créneaux, offres, produits, photos, avis, horaires, adresse) se **lit** par le paquet. N'écrivez rien de cela en dur : quand le salon change un prix dans son app, le site doit suivre.
4. Le site est dessiné à la marque du salon : aucune interface n'est imposée. Seule la dernière étape se passe sur BeautyGo : « Réserver » ouvre la réservation de la professionnelle sur la prestation choisie, « Payer » ouvre la commande avec le panier déjà rempli. **Ne construisez ni compte client, ni paiement, ni prise de rendez-vous à la main.**
5. Les avis de la clé de démonstration sont des exemples (leur texte le dit) : ne les présentez jamais comme de vrais avis.

## Ce que ce paquet ne fait pas

Il ne crée pas de réservation ni de paiement depuis votre site, et ne gère pas de compte client : cela se passe dans BeautyGo. Pour encaisser dans une application quelconque, voyez [Technas Pay](https://github.com/Technas-Organization/technas-pay).

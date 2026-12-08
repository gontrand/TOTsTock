# Recette — TOT Stock 5.28.15

Cocher chaque point sur une instance Supabase de test, puis conserver cette fiche signée avec la date. Reprendre aussi `docs/RECETTE_5.28.9.md`.

## Base de données
- [ ] `npm run check:db` : « Schéma conforme » (archiver la sortie).

## Emplacement seul
- [ ] Modifier uniquement l'emplacement d'un article (quantité inchangée) : après rechargement, le nouvel emplacement apparaît dans le dépôt concerné ; un mouvement « Changement d'emplacement » (quantité 0) est visible.

## Analyse des coûts par chantier
- [ ] Rôle sans la permission : le bouton n'apparaît pas. Rôle avec `perm_project_cost_analysis` mais sans `perm_prod_view_price` : pas de bouton.
- [ ] Sorties de 10 × article à 2 € puis retour de 2 : coût net 16 €.
- [ ] Article sans prix : alerte rouge, compté 0.
- [ ] Filtre par dates cohérent ; export CSV s'ouvre dans Excel (accents, montants à virgule).
- [ ] Chantier ayant des mouvements de plus de 7 jours : ils sont bien comptés.

## Bureau, retours et saisies explicites (5.28.11 – 5.28.12)
- [ ] Application de bureau : Paramètres → Départements & Projets : le bouton « Analyse des coûts » apparaît sur chaque chantier avec les deux droits, et disparaît sans l'un des deux.
- [ ] Mobile, panier en mode Entrée : le champ chantier affiche « Entrée générale » par défaut ; une entrée sans chantier ne change pas le coût d'un chantier.
- [ ] Entrée avec un chantier choisi : le retour est déduit du coût de ce chantier.
- [ ] Commande (mobile et bureau) : chantier et dépôt vides au départ ; bouton grisé tant qu'ils ne sont pas choisis ; aucune commande créée avec « CH-00 » ou « CHANTIER ».
- [ ] Transfert : dépôts source et destination vides au départ (sauf ouverture depuis une fiche article) ; validation impossible sans les deux.
- [ ] Suppression d'un dépôt contenant du stock : dépôt de destination vide au départ ; confirmation impossible sans choix.
- [ ] Nouvel utilisateur (mobile et bureau) : département vide au départ ; création impossible sans département.

## Commandes créées hors-ligne (5.28.13 – 5.28.15)
- [ ] Couper le réseau sur un mobile ; créer une commande (numéro terminé par `_OFF`) ; la faire approuver, préparer et marquer prête depuis un appareil ayant les droits (en local).
- [ ] Rétablir le réseau : la commande se synchronise sans message « row-level security policy » ; son statut serveur est identique au statut local.
- [ ] « Confirmer le retrait » avec signature sur cette commande : la commande passe à « Retirée », la signature est enregistrée une seule fois.
- [ ] Interruption : couper le réseau pendant la synchronisation (après « En préparation »), puis le rétablir : la commande n'est pas remise en attente ; les étapes manquantes sont rejouées ; aucun doublon de retrait.
- [ ] Rejouer la synchronisation sur une commande déjà retirée sur le serveur : aucune erreur, aucune modification (5.28.15).
- [ ] Copie locale en retard (statut « Prête » alors que le serveur est « Retirée ») : le serveur ne recule pas.
- [ ] Commande annulée sur le serveur mais retirée en local : message d'erreur clair, statut serveur inchangé.

## Intégrité
- [ ] Workflow « TOT Stock — Tests » vert ; artefact `resultats-tests` téléchargé et archivé.
- [ ] Version affichée dans « À propos » : 5.28.15.

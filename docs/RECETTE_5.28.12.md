# Recette — TOT Stock 5.28.12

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

## Intégrité
- [ ] Workflow « TOT Stock — Tests » vert ; artefact `resultats-tests` téléchargé et archivé.
- [ ] Version affichée dans « À propos » : 5.28.12.

# Recette — TOT Stock 5.28.9

Cocher chaque point sur une instance Supabase de test, puis conserver cette fiche signée avec la date.

## Base de données
- [ ] `dist/install.sql` s'exécute sans erreur, y compris une seconde fois (rejouable).
- [ ] `stk_products` contient les colonnes `qr_code` et `rack_location`.
- [ ] `NOTIFY pgrst, 'reload schema'` effectué ; plus de message « schema cache ».

## Enregistrement d'un article (bureau et mobile)
- [ ] Modifier prix, seuil, fournisseur, description, tags : les valeurs sont conservées après rechargement.
- [ ] Saisir un emplacement dans la fiche : il apparaît dans le niveau de stock du dépôt concerné.
- [ ] Sur une base SANS l'étape 26 : l'enregistrement réussit avec l'avertissement « colonne qr_code / rack_location absente ».
- [ ] Sur une base à laquelle il manque une autre colonne : l'enregistrement ÉCHOUE avec le nom de la colonne (aucune perte silencieuse).

## Import CSV
- [ ] Le fichier modèle se télécharge et se ré-importe sans erreur.
- [ ] Tags, fournisseur 2, pièce, étagère, QR Code sont importés ; une cellule vide conserve la valeur existante.
- [ ] Un code-barres `AB_12-x` est retrouvé au scan.

## Intégrité
- [ ] `npm test` et `npm run build` verts sur la CI (Ubuntu, macOS, Windows).
- [ ] Version affichée dans « À propos » : 5.28.9.

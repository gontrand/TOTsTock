# Import CSV des articles — TOT Stock (version 5.28.9)

Fenêtre « Importer » de la version Bureau → « Télécharger un fichier modèle » pour obtenir un fichier prêt à remplir.

## Format

- CSV UTF-8 (avec ou sans BOM), séparateur `;` ou `,` détecté automatiquement.
- Une ligne d'en-têtes, puis une ligne par article (5 000 lignes et 5 Mo maximum).
- Un champ contenant le séparateur doit être entouré de guillemets (`"électricité; tableau"`). Pour plusieurs tags, séparez-les par une virgule dans un fichier à `;`.
- Seule la **référence** est obligatoire. Marque et modèle sont repris de l'article existant, sinon « Générique » et la référence.

## Colonnes reconnues automatiquement

| Champ | Noms d'en-tête reconnus |
|---|---|
| Référence | référence, ref, code_article, sku, article_ref |
| Marque | marque, brand, fabricant |
| Modèle / désignation | modèle, model, désignation, nom, libellé, name, title |
| Description | description, détail, notes |
| Tags | tags, tag, étiquettes, mots-clés |
| Catégorie | catégorie, sous-catégorie, category, famille |
| Dépôt | dépôt, magasin, store, depot, warehouse |
| Pièce | pièce, salle, room, room_name |
| Étagère | étagère, shelf, shelf_name |
| Emplacement | emplacement, casier, rayon, rack, location |
| Quantité | quantité, stock, qty, quantity, qte |
| Seuil d'alerte | seuil, alerte, min_stock, stock_min, seuil_alerte |
| Prix unitaire | prix, prix_ht, prix_unitaire, unit_price, price, pu |
| Code-barres | code-barres, ean, barcode, gtin |
| QR Code | qr code, qr_code, qr (sinon = référence) |
| Réf fabricant | réf fabricant, oem, manufacturer_ref |
| Fournisseur 1 | fournisseur, fournisseur 1, supplier, supplier_1 |
| Réf fournisseur 1 | réf fournisseur, réf fournisseur 1, supplier_ref, ref_supplier_1 |
| Fournisseur 2 | fournisseur 2, supplier 2, supplier_2_name |
| Réf fournisseur 2 | réf fournisseur 2, supplier_ref_2, ref_supplier_2 |

Une colonne non reconnue peut être associée à la main dans l'écran de correspondance des colonnes.

## Règles

- **Cellule vide** : la valeur déjà enregistrée est conservée (l'import n'efface jamais).
- **Code-barres et QR Code** : texte libre. Lettres, chiffres, `-` et `_` sont acceptés ; l'étiquette est dessinée en Code 128 dès que le code n'est pas un EAN-13, EAN-8 ou UPC numérique.
- **Prix** : point ou virgule décimale.
- **Sécurité** : une cellule qui commence par `=`, `+`, `-` ou `@` est neutralisée (injection de formules).
- **Quota** : l'import est refusé si le plafond de références de la licence serait dépassé.
- **Rapport** : un CSV de résultat (créé, mis à jour, ignoré, erreur) est proposé à la fin.

## Prérequis base de données

Les colonnes `qr_code` et `rack_location` de `stk_products` sont créées par l'étape SQL 26 (`dist/install.sql`). Sans elles, ces deux valeurs ne sont pas conservées (un avertissement s'affiche). Voir `GUIDE_EXPLOITATION.md` § 9.

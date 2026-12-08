# Preuves d'exécution — TOT Stock

Ce document dit **ce qui est prouvé, comment, et où se trouve la preuve**. Il ne remplace pas les essais sur votre propre instance : il les organise.

## 1. Tests automatiques (preuve conservée)
- Workflow GitHub **« TOT Stock — Tests »** (`.github/workflows/ci-tests.yml`), lancé à chaque push / PR : contrôle version, génération et contrôle du SQL, `tsc --noEmit`, `vitest run`.
- Résultat conservé **90 jours** dans l'artefact **`resultats-tests`** (onglet *Actions* → l'exécution → *Artifacts*) : `junit.xml`, `vitest.log`, `typage.log`, `controles.log`. Le résumé (version, commit, dernières lignes) s'affiche aussi sur la page de l'exécution.
- Pour une version livrée : télécharger l'artefact de l'exécution verte du commit correspondant et l'archiver avec la recette signée.

## 2. Contrôle du schéma d'une instance réelle
```
SUPABASE_URL=https://xxxx.supabase.co SUPABASE_KEY=<clé anon> npm run check:db
```
Compare les colonnes de `dist/install.sql` à celles réellement exposées par l'instance (description OpenAPI de PostgREST). Lecture seule, sans dépendance. Code de sortie 1 s'il manque des colonnes, avec le correctif à appliquer (`dist/install.sql` puis `NOTIFY pgrst, 'reload schema';`). Option `--tables stk_products,stk_stock_levels` pour cibler.
Archiver la sortie datée du script : c'est la preuve que les colonnes exposées sont conformes à la version. Ce contrôle ne vérifie ni la présence de toutes les tables, ni les politiques RLS, ni les fonctions RPC, ni les autorisations : ne pas conclure à une base « entièrement conforme » sur sa seule base.

## 3. Ce qui reste à prouver par vous (non automatisable ici)
| Preuve | Comment | Où l'archiver |
|---|---|---|
| Recette fonctionnelle signée | `docs/RECETTE_5.28.15.md` sur une instance de test | dossier de livraison |
| Restauration réelle d'une sauvegarde | restaurer sur une instance vide, puis `npm run check:db` | PV daté |
| Synchro hors ligne sous charge | scénario de la recette (coupure réseau pendant des saisies) | PV daté |
| Pilote utilisateur | 1 à 2 semaines avec un site réel, anomalies notées | rapport de pilote |

## 4. Limites assumées
Les tests automatiques ne remplacent ni un essai sur instance Supabase réelle ni un pilote. Tant que les lignes du § 3 ne sont pas renseignées, la version ne doit pas être présentée comme « éprouvée en production ».

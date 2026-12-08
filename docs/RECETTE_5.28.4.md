# Recette de stabilisation — TOT Stock 5.28.4

À remplir avant toute publication. Cocher chaque ligne ; noter la date, l'appareil et le résultat.

## 1. Contrôles automatiques (poste de développement ou CI)

| Commande | Attendu | Résultat |
|---|---|---|
| `npm install --legacy-peer-deps` | installation sans erreur | |
| `npx tsc --noEmit` | 0 erreur | |
| `npm test` (Vitest) | tous les tests passent | |
| `npm run build` | build complet sans erreur | |
| `node scripts/build-sql.mjs --check` | OK (migrations, `dist/install.sql`, Edge Functions synchronisés) | |
| `node scripts/check-version.mjs` | OK (versions alignées) | |

## 2. Installation neuve (projet Supabase vide)

1. Exécuter `dist/install.sql` dans le SQL Editor (ou `npm run install:tot`).
2. Déployer les 4 Edge Functions (`admin-users`, `sync-license`, `send-report-email`, `password-reset`).
3. `SELECT * FROM public.diagnostic_installation();` → tous les contrôles `OK` (ou `ATTENTION` seulement si aucune licence liée).
4. Créer le premier super administrateur, se connecter, créer un utilisateur par rôle de base (1, 2, 5, 6, 8) et vérifier ses menus.
5. Vérifier dans *Utilisateurs & rôles* que chaque rôle de base porte les permissions attendues (voir `INSTALL.md`, « Rôles de départ et permissions »).

## 3. Mise à jour d'une base client existante (sur une COPIE)

1. Sauvegarder la base (ou travailler sur une copie du projet).
2. Rejouer `dist/install.sql`, puis redéployer les 4 Edge Functions.
3. `diagnostic_installation()` → tout `OK`.
4. Vérifier : connexion de chaque type d'utilisateur, commandes (lecture / modification), transferts, impression d'étiquettes, mailing, journal d'audit.
5. Vérifier qu'un rôle personnalisé n'a perdu aucun droit.

## 4. Dépôts

| Test | Attendu | Résultat |
|---|---|---|
| Supprimer un dépôt vide, connecté | supprimé | |
| Supprimer un dépôt avec contenu → choisir un dépôt cible | contenu migré, dépôt supprimé, entrée au journal d'activité | |
| Historique des mouvements après migration | les mouvements anciens affichent encore le dépôt d'origine | |
| Couper le réseau, tenter de supprimer / migrer un dépôt | refus avec message clair, rien ne change | |
| Mode démo local (sans Supabase), tenter de supprimer un dépôt | refus avec message clair | |

## 5. Scans — Android, tablette, ordinateur

À répéter sur chaque appareil (téléphone Android, tablette, PC) et chaque navigateur / l'application.

| Test | Attendu | Android | Tablette | PC |
|---|---|---|---|---|
| Ouverture de la caméra arrière | < 1 s, caméra arrière par défaut | | | |
| Scan d'un code-barres / QR en bonne lumière | lecture quasi immédiate | | | |
| Scan en faible lumière | lecture possible (zoom ×2 / ×3, mise au point tactile) | | | |
| Scan en lot (plusieurs articles à la suite) | pas de doublon, pas de blocage | | | |
| Fermeture de l'écran de scan | la caméra s'éteint (voyant éteint) | | | |
| Mise en veille / retour d'application | caméra fermée puis rouverte proprement | | | |
| Déconnexion automatique pendant un scan | la caméra se ferme, retour à la connexion | | | |
| Animation de connexion | le tapis roulant défile (aussi sous Windows) | | | |

## 6. Décision

- [ ] Tous les points ci-dessus sont validés → publication possible.
- [ ] Points à corriger : …

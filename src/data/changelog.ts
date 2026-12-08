export interface ChangelogEntry {
  version: string;
  schemaVersion: string;
  date: string;
  title: {
    fr: string;
    en: string;
    nl: string;
  };
  highlights: {
    fr: string[];
    en: string[];
    nl: string[];
  };
}

/**
 * Nouveautés des 5 dernières versions de TOT Stock (affichées dans la page « À propos »).
 */
export const RECENT_CHANGELOG: readonly ChangelogEntry[] = [
  {
    version: '5.28.15',
    schemaVersion: '2.10.0',
    date: '2026-12-08',
    title: {
      fr: 'Reprise des commandes hors-ligne : cas des commandes déjà clôturées',
      en: 'Offline order resume: already closed orders',
      nl: 'Hervatten van offline bestellingen: reeds afgesloten bestellingen',
    },
    highlights: {
      fr: [
        "Une commande déjà retirée sur le serveur ne provoque plus d'erreur lors d'une nouvelle synchronisation : l'application constate qu'elle est à jour et ne modifie rien.",
        "Une copie locale en retard ne fait jamais reculer une commande déjà avancée sur le serveur.",
      ],
      en: [
        'An order already picked up on the server no longer raises an error on a new sync: the app sees it is up to date and changes nothing.',
        'A stale local copy never moves a server order backwards.',
      ],
      nl: [
        'Een reeds afgehaalde bestelling geeft bij een nieuwe synchronisatie geen fout meer: de app ziet dat ze up-to-date is en wijzigt niets.',
        'Een verouderde lokale kopie zet een bestelling op de server nooit terug.',
      ],
    },
  },
  {
    version: '5.28.14',
    schemaVersion: '2.10.0',
    date: '2026-12-07',
    title: {
      fr: 'Synchronisation hors-ligne fiabilisée et CI corrigée',
      en: 'More reliable offline sync and fixed CI',
      nl: 'Betrouwbaardere offline synchronisatie en CI hersteld',
    },
    highlights: {
      fr: [
        "Si la connexion est coupée en pleine synchronisation d'une commande hors-ligne, la reprise repart du statut réel du serveur : aucune régression, aucun double retrait.",
        "Le workflow GitHub des tests s'installe désormais sans package-lock.json.",
      ],
      en: [
        'If the connection drops during an offline order sync, the retry resumes from the real server status: no regression, no double pick-up.',
        'The GitHub tests workflow now installs without package-lock.json.',
      ],
      nl: [
        'Als de verbinding wegvalt tijdens de synchronisatie van een offline bestelling, hervat de volgende poging vanaf de echte serverstatus: geen terugval, geen dubbele afhaling.',
        'De GitHub-testworkflow installeert nu zonder package-lock.json.',
      ],
    },
  },
  {
    version: '5.28.13',
    schemaVersion: '2.10.0',
    date: '2026-12-07',
    title: {
      fr: 'Commandes créées hors-ligne : synchronisation et retrait corrigés',
      en: 'Orders created offline: sync and pick-up fixed',
      nl: 'Offline aangemaakte bestellingen: synchronisatie en afhaling hersteld',
    },
    highlights: {
      fr: [
        "Une commande créée hors-ligne (suffixe _OFF), préparée puis prête, ne provoque plus l'erreur « row-level security policy » : ses étapes sont rejouées à la synchronisation.",
        "Le bouton « Confirmer le retrait » aboutit désormais pour ces commandes.",
      ],
      en: [
        'An order created offline (_OFF suffix), prepared and ready, no longer triggers the "row-level security policy" error: its steps are replayed on sync.',
        'The "Confirm pick-up" button now works for these orders.',
      ],
      nl: [
        'Een offline aangemaakte bestelling (_OFF), voorbereid en klaar, geeft geen "row-level security"-fout meer: de stappen worden bij synchronisatie opnieuw afgespeeld.',
        'De knop "Afhaling bevestigen" werkt nu voor deze bestellingen.',
      ],
    },
  },
  {
    version: '5.28.12',
    schemaVersion: '2.10.0',
    date: '2026-12-05',
    title: {
      fr: 'Saisies explicites : chantier, dépôts et département ne sont plus présélectionnés',
      en: 'Explicit entries: project, depots and department are no longer preselected',
      nl: 'Expliciete invoer: project, depots en afdeling zijn niet meer vooraf geselecteerd',
    },
    highlights: {
      fr: [
        'Panier de mouvements (mobile) : en mode Entrée, le champ chantier est vide par défaut (« Entrée générale »). Avant, le premier chantier de la liste était présélectionné et un simple réapprovisionnement était compté comme un retour, ce qui faussait l’analyse des coûts.',
        'Un retour de chantier se fait en choisissant explicitement le chantier sur une entrée de stock ; il est déduit du coût du chantier.',
        'Commandes (mobile et bureau) : chantier et dépôt de retrait à choisir explicitement, bouton de validation grisé tant qu’ils ne le sont pas. Transferts : dépôt source et dépôt destination à choisir. Migration de dépôt : dépôt de destination à choisir. Nouvel utilisateur : département obligatoire.',
      ],
      en: [
        'Movement cart (mobile): in Entry mode the project field is empty by default (“General stock entry”). Previously the first project in the list was preselected, so a plain restock was counted as a return and skewed the cost analysis.',
        'A project return is done by explicitly choosing the project on a stock entry; it is deducted from the project cost.',
        'Orders (mobile and desktop): job site and pickup depot must be chosen explicitly, the submit button stays disabled until they are. Transfers: source and destination depots must be chosen. Depot migration: destination depot must be chosen. New user: department is required.',
      ],
      nl: [
        'Bewegingsmandje (mobiel): in de modus Invoer is het projectveld standaard leeg (“Algemene invoer”). Voorheen stond het eerste project vooraf geselecteerd, waardoor een gewone aanvulling als retour telde en de kostenanalyse vertekende.',
        'Een projectretour doe je door expliciet het project te kiezen bij een voorraadinvoer; het wordt van de projectkosten afgetrokken.',
        'Bestellingen (mobiel en desktop): werf en afhaaldepot moeten expliciet gekozen worden, de verzendknop blijft uitgeschakeld tot dan. Overdrachten: bron- en doeldepot kiezen. Depotmigratie: doeldepot kiezen. Nieuwe gebruiker: afdeling verplicht.',
      ],
    },
  },
  {
    version: '5.28.11',
    schemaVersion: '2.10.0',
    date: '2026-12-05',
    title: {
      fr: 'Analyse des coûts par chantier disponible dans l’application de bureau',
      en: 'Project cost analysis now available in the desktop app',
      nl: 'Kostenanalyse per project nu beschikbaar in de desktop-app',
    },
    highlights: {
      fr: [
        'Application de bureau : le bouton « Analyse des coûts » apparaît désormais sur chaque chantier (Paramètres > Départements & Projets), avec les mêmes droits que sur mobile (analyse des coûts par chantier + affichage des prix).',
        'Correctif : en 5.28.10 le bouton n’existait que dans la fenêtre mobile « Départements & chantiers » ; la liste des chantiers du bureau n’en avait pas.',
      ],
      en: [
        'Desktop app: the “Cost analysis” button now appears on every project (Settings > Departments & Projects), with the same permissions as on mobile (project cost analysis + price display).',
        'Fix: in 5.28.10 the button only existed in the mobile “Departments & projects” window; the desktop project list did not have it.',
      ],
      nl: [
        'Desktop-app: de knop “Kostenanalyse” staat nu bij elk project (Instellingen > Afdelingen & Projecten), met dezelfde rechten als op mobiel (kostenanalyse per project + prijsweergave).',
        'Correctie: in 5.28.10 bestond de knop alleen in het mobiele venster “Afdelingen & projecten”; de desktoplijst had hem niet.',
      ],
    },
  },
  {
    version: '5.28.10',
    schemaVersion: '2.10.0',
    date: '2026-12-05',
    title: {
      fr: 'Analyse des coûts par chantier, emplacement enregistré seul et preuves d’exécution',
      en: 'Project cost analysis, location-only edits saved and execution evidence',
      nl: 'Kostenanalyse per project, alleen-locatie-wijziging opgeslagen en uitvoeringsbewijzen',
    },
    highlights: {
      fr: [
        'Départements & chantiers : nouveau bouton « Analyse des coûts » par chantier (sorties moins retours, par article, catégorie, mois, utilisateur et dépôt, filtre par dates, export CSV, articles sans prix signalés). Nouvelle permission « perm_project_cost_analysis », qui exige aussi l’affichage des prix.',
        'Modifier uniquement l’emplacement d’un article existant (sans changer la quantité) est désormais enregistré (mouvement d’inventaire de quantité nulle « Changement d’emplacement »).',
        'Preuves d’exécution : workflow GitHub « TOT Stock — Tests » (résultats JUnit conservés 90 jours) et script scripts/check-db-schema.mjs qui compare le schéma d’une instance Supabase réelle à dist/install.sql. Procédures PDF régénérées.',
      ],
      en: [
        'Departments & projects: new “Cost analysis” button per project (issues minus returns, by item, category, month, user and depot, date filter, CSV export, items without price flagged). New permission “perm_project_cost_analysis”, which also requires price display.',
        'Editing only the location of an existing item (quantity unchanged) is now saved (zero-quantity inventory movement “Location change”).',
        'Execution evidence: GitHub workflow “TOT Stock — Tests” (JUnit results kept 90 days) and scripts/check-db-schema.mjs, which compares a real Supabase instance schema with dist/install.sql. Procedure PDFs regenerated.',
      ],
      nl: [
        'Afdelingen & projecten: nieuwe knop “Kostenanalyse” per project (uitgiften min retouren, per artikel, categorie, maand, gebruiker en depot, datumfilter, CSV-export, artikelen zonder prijs gemarkeerd). Nieuwe permissie “perm_project_cost_analysis”, die ook prijsweergave vereist.',
        'Alleen de locatie van een bestaand artikel wijzigen (hoeveelheid ongewijzigd) wordt nu opgeslagen (inventarisbeweging met hoeveelheid nul “Locatiewijziging”).',
        'Uitvoeringsbewijzen: GitHub-workflow “TOT Stock — Tests” (JUnit-resultaten 90 dagen bewaard) en scripts/check-db-schema.mjs, dat het schema van een echte Supabase-instantie met dist/install.sql vergelijkt. Procedure-PDF’s opnieuw gegenereerd.',
      ],
    },
  },
  {
    version: '5.28.9',
    schemaVersion: '2.10.0',
    date: '2026-12-05',
    title: {
      fr: 'Import CSV complet et enregistrement sans perte silencieuse',
      en: 'Complete CSV import and no silent data loss on save',
      nl: 'Volledige CSV-import en geen stille gegevensverlies bij opslaan',
    },
    highlights: {
      fr: [
        'Import CSV : tags, fournisseur 2 et sa référence, pièce, étagère et QR Code sont désormais importables, en plus des champs existants ; une cellule vide conserve la valeur déjà enregistrée. Le fichier modèle est complété.',
        'Enregistrement d’un article : seules les colonnes qr_code et rack_location peuvent être écartées si la base ne les a pas encore, avec un avertissement affiché. Toute autre colonne manquante fait échouer l’enregistrement avec un message explicite, sans perdre de donnée.',
        'Nouvelle étape SQL 26 (rejouable) : crée les colonnes qr_code et rack_location de stk_products. Exécutez dist/install.sql.',
      ],
      en: [
        'CSV import: tags, supplier 2 and its reference, room, shelf and QR code can now be imported in addition to the existing fields; an empty cell keeps the stored value. The template file is completed.',
        'Saving a product: only the qr_code and rack_location columns may be dropped when the database does not have them yet, with a visible warning. Any other missing column makes the save fail with an explicit message, without losing data.',
        'New SQL step 26 (re-runnable): creates the qr_code and rack_location columns of stk_products. Run dist/install.sql.',
      ],
      nl: [
        'CSV-import: tags, leverancier 2 en zijn referentie, ruimte, plank en QR-code kunnen nu worden geïmporteerd naast de bestaande velden; een lege cel behoudt de opgeslagen waarde. Het sjabloonbestand is aangevuld.',
        'Een artikel opslaan: alleen de kolommen qr_code en rack_location mogen worden weggelaten als de database ze nog niet heeft, met een zichtbare waarschuwing. Elke andere ontbrekende kolom laat het opslaan mislukken met een duidelijke melding, zonder gegevens te verliezen.',
        'Nieuwe SQL-stap 26 (herhaalbaar): maakt de kolommen qr_code en rack_location van stk_products aan. Voer dist/install.sql uit.',
      ],
    },
  },
  {
    version: '5.28.8',
    schemaVersion: '2.10.0',
    date: '2026-12-05',
    title: {
      fr: 'Correctif : intégrité de la suite de tests et du guide d’installation',
      en: 'Fix: test suite and installation guide integrity',
      nl: 'Correctie: integriteit van de testsuite en de installatiegids',
    },
    highlights: {
      fr: [
        'Les entrées du journal des nouveautés 5.28.5 à 5.28.7 comptent au moins deux points chacune, comme l’exige la recette.',
        'Le guide d’installation Supabase n’annonce plus l’ancienne valeur latest_version = 5.16.0.',
      ],
      en: [
        'Release-notes entries 5.28.5 to 5.28.7 now have at least two points each, as the acceptance checklist requires.',
        'The Supabase installation guide no longer announces the old latest_version = 5.16.0.',
      ],
      nl: [
        'De items 5.28.5 tot 5.28.7 van het wijzigingslogboek hebben nu minstens twee punten, zoals de acceptatielijst vereist.',
        'De Supabase-installatiegids vermeldt niet langer de oude latest_version = 5.16.0.',
      ],
    },
  },
  {
    version: '5.28.7',
    schemaVersion: '2.10.0',
    date: '2026-12-04',
    title: {
      fr: 'Correctif : emplacement saisi dans la fiche article',
      en: 'Fix: location entered in the product form',
      nl: 'Correctie: locatie ingevoerd in het artikelformulier',
    },
    highlights: {
      fr: [
        'L’emplacement saisi dans la fiche article (bureau) est maintenant enregistré par dépôt dans les niveaux de stock, au lieu d’être envoyé à la table des articles qui n’a pas cette colonne.',
        'Le mouvement de stock associé à la fiche reçoit le même emplacement que celui saisi, pour que les deux restent cohérents.',
      ],
      en: [
        'The location entered in the product form (desktop) is now stored per depot in the stock levels instead of being sent to the products table, which has no such column.',
        'The stock movement tied to the form receives the same location as the one entered, so both stay consistent.',
      ],
      nl: [
        'De locatie die in het artikelformulier (desktop) wordt ingevoerd, wordt nu per depot in de voorraadniveaus opgeslagen in plaats van naar de artikeltabel te worden gestuurd, die deze kolom niet heeft.',
        'De voorraadbeweging bij het formulier krijgt dezelfde locatie als de ingevoerde, zodat beide consistent blijven.',
      ],
    },
  },
  {
    version: '5.28.6',
    schemaVersion: '2.10.0',
    date: '2026-12-04',
    title: {
      fr: 'Correctif : enregistrement tolérant aux colonnes absentes (toutes les tables)',
      en: 'Fix: saving tolerates missing columns (all tables)',
      nl: 'Correctie: opslaan tolereert ontbrekende kolommen (alle tabellen)',
    },
    highlights: {
      fr: [
        'Rôles, sous-catégories, projets, départements, commandes, articles et import en masse : si la base répond « Could not find the \'X\' column … in the schema cache », la colonne signalée est écartée et l’enregistrement est rejoué, au lieu d’échouer.',
        'Les colonnes écartées (absentes du schéma) sont consignées dans la console du navigateur pour faciliter le diagnostic.',
      ],
      en: [
        'Roles, sub-categories, projects, departments, orders, products and bulk import: if the database answers “Could not find the \'X\' column … in the schema cache”, the reported column is dropped and the save is retried instead of failing.',
        'Dropped columns (missing from the schema) are logged in the browser console to ease diagnosis.',
      ],
      nl: [
        'Rollen, subcategorieën, projecten, afdelingen, bestellingen, artikelen en bulkimport: als de database antwoordt “Could not find the \'X\' column … in the schema cache”, wordt de gemelde kolom weggelaten en de opslag opnieuw geprobeerd.',
        'Weggelaten kolommen (ontbreken in het schema) worden in de browserconsole gelogd om de diagnose te vergemakkelijken.',
      ],
    },
  },
  {
    version: '5.28.5',
    schemaVersion: '2.10.0',
    date: '2026-12-04',
    title: {
      fr: 'Correctif : enregistrement des articles depuis le bureau',
      en: 'Fix: saving products from the desktop app',
      nl: 'Correctie: artikelen opslaan vanuit de desktopapp',
    },
    highlights: {
      fr: [
        'Modifier un article n’échoue plus avec « Could not find the \'rack_location\' column of \'stk_products\' in the schema cache » : les champs qui ne sont pas des colonnes de la table (emplacement, QR Code sur un ancien schéma) sont écartés automatiquement, l’emplacement restant enregistré par dépôt dans les niveaux de stock.',
        'Le repli ne se limite plus à qr_code : toute colonne inconnue signalée par la base est retirée puis l’enregistrement est rejoué.',
      ],
      en: [
        'Editing a product no longer fails with “Could not find the \'rack_location\' column of \'stk_products\' in the schema cache”: fields that are not table columns (location, QR code on an older schema) are dropped automatically, the location still being stored per depot in the stock levels.',
        'The fallback is no longer limited to qr_code: any unknown column reported by the database is dropped and the save is retried.',
      ],
      nl: [
        'Een artikel wijzigen mislukt niet meer met “Could not find the \'rack_location\' column of \'stk_products\' in the schema cache”: velden die geen tabelkolommen zijn (locatie, QR-code in een ouder schema) worden automatisch weggelaten; de locatie blijft per depot in de voorraadniveaus opgeslagen.',
        'De terugval beperkt zich niet meer tot qr_code: elke onbekende kolom die de database meldt wordt weggelaten en de opslag opnieuw geprobeerd.',
      ],
    },
  },
  {
    version: '5.28.4',
    schemaVersion: '2.10.0',
    date: '2026-11-29',
    title: {
      fr: 'Stabilisation : dépôts, traçabilité et guide d’installation',
      en: 'Stabilisation: depots, traceability and installation guide',
      nl: 'Stabilisatie: depots, traceerbaarheid en installatiegids',
    },
    highlights: {
      fr: [
        'La suppression et la migration d’un dépôt sont refusées sans connexion à la base Supabase (aucune opération locale seule, y compris en mode démo local).',
        'Règle de traçabilité : l’historique des mouvements conserve le dépôt d’origine après une migration de dépôt ; elle est documentée et rappelée dans la boîte de suppression.',
        'Guide d’installation Supabase mis à jour (version, scripts 00 à 25, ordre de rejeu, rôles de départ de l’étape 24) et recette de publication ajoutée (docs/RECETTE_5.28.4.md).',
      ],
      en: [
        'Deleting or migrating a depot is refused without a connection to the Supabase database (no local-only operation, including in local demo mode).',
        'Traceability rule: the movement history keeps the original depot after a depot migration; it is documented and shown in the delete dialog.',
        'Supabase installation guide updated (version, scripts 00 to 25, replay order, step 24 starting roles) and a release acceptance checklist added (docs/RECETTE_5.28.4.md).',
      ],
      nl: [
        'Het verwijderen of migreren van een depot wordt geweigerd zonder verbinding met de Supabase-database (geen enkel lokaal-alleen-uitgevoerde bewerking, ook niet in lokale demomodus).',
        'Traceerbaarheidsregel: de bewegingsgeschiedenis behoudt het oorspronkelijke depot na een depotmigratie; dit is gedocumenteerd en wordt getoond in het verwijderdialoogvenster.',
        'Supabase-installatiegids bijgewerkt (versie, scripts 00 tot 25, volgorde van herhaling, startrollen van stap 24) en een acceptatielijst voor publicatie toegevoegd (docs/RECETTE_5.28.4.md).',
      ],
    },
  },
  {
    version: '5.28.3',
    schemaVersion: '2.10.0',
    date: '2026-11-29',
    title: {
      fr: 'Correctif SQL : politiques RLS des commandes',
      en: 'SQL fix: orders RLS policies',
      nl: 'SQL-fix: RLS-beleid voor bestellingen',
    },
    highlights: {
      fr: [
        'Les politiques RLS de lecture et de modification des commandes ne sont plus supprimées en cascade à l’étape SQL 04 : elles restent en place après l’installation.',
        'Journal des nouveautés : chaque version récente détaille au moins deux points dans les trois langues.',
      ],
      en: [
        'The read and update RLS policies of orders are no longer dropped in cascade at SQL step 04: they stay in place after installation.',
        'Changelog: every recent version now lists at least two points in all three languages.',
      ],
      nl: [
        'De RLS-beleidsregels voor lezen en wijzigen van bestellingen worden bij SQL-stap 04 niet meer in cascade verwijderd: ze blijven na de installatie bestaan.',
        'Wijzigingslogboek: elke recente versie bevat nu minstens twee punten in alle drie de talen.',
      ],
    },
  },
  {
    version: '5.28.2',
    schemaVersion: '2.10.0',
    date: '2026-11-29',
    title: {
      fr: 'Correctif SQL : rôle serveur et diagnostic',
      en: 'SQL fix: server role and diagnostic',
      nl: 'SQL-fix: serverrol en diagnose',
    },
    highlights: {
      fr: [
        'Les fonctions SQL qui reconnaissent une session serveur (service_role / postgres) comme super administrateur conservent ce comportement après le passage aux permissions : diagnostic d’installation, transferts, commandes, recherche, lots de stock.',
        'L’étape SQL 04 ne supprime plus la fonction is_administrator() en cascade : les politiques RLS des commandes (lecture, modification) ne disparaissent plus à l’installation.',
      ],
      en: [
        'SQL functions that recognise a server session (service_role / postgres) as super administrator keep that behaviour after the move to permissions: installation diagnostic, transfers, orders, search, stock batches.',
        'SQL step 04 no longer drops is_administrator() in cascade: the orders RLS policies (read, update) no longer disappear during installation.',
      ],
      nl: [
        'SQL-functies die een serversessie (service_role / postgres) als superbeheerder herkennen behouden dat gedrag na de overstap naar machtigingen: installatiediagnose, transfers, bestellingen, zoeken, voorraadbatches.',
        'SQL-stap 04 verwijdert is_administrator() niet meer in cascade: de RLS-beleidsregels voor bestellingen (lezen, wijzigen) verdwijnen niet meer bij de installatie.',
      ],
    },
  },
  {
    version: '5.28.1',
    schemaVersion: '2.10.0',
    date: '2026-11-29',
    title: {
      fr: 'Animation de connexion visible sous Windows',
      en: 'Login animation visible on Windows',
      nl: 'Aanmeldanimatie zichtbaar op Windows',
    },
    highlights: {
      fr: [
        'L’animation du tapis roulant de l’écran de connexion n’est plus figée quand Windows désactive « Afficher les animations » : seul le petit rebond des cartons est coupé, le défilement lent reste actif.',
        'Correction du test d’identité entre supabase-client/15 et scripts/15 (CI).',
      ],
      en: [
        'The login conveyor animation is no longer frozen when Windows has « Show animations » turned off: only the small box bounce is cut, the slow scrolling stays active.',
        'Fixed the identity test between supabase-client/15 and scripts/15 (CI).',
      ],
      nl: [
        'De loopbandanimatie op het aanmeldscherm staat niet meer stil wanneer Windows « Animaties weergeven » uitschakelt: enkel het kleine botsen van de dozen valt weg, het trage scrollen blijft actief.',
        'Identiteitstest tussen supabase-client/15 en scripts/15 hersteld (CI).',
      ],
    },
  },
  {
    version: '5.28.0',
    schemaVersion: '2.10.0',
    date: '2026-11-29',
    title: {
      fr: '100 % permissions : plus de rôles codés en dur',
      en: '100% permissions: no more hard-coded roles',
      nl: '100 % machtigingen: geen vastgecodeerde rollen meer',
    },
    highlights: {
      fr: [
        'Les droits d’administration (plafond d’inactivité, clé Supabase, transferts, impression, e-mails, diagnostic, journal) reposent sur les permissions (perm_admin_level…) et plus sur les numéros de rôle 1, 2, 5 ou 8. Seul le rôle 0 (super administrateur) reste reconnu par son numéro.',
        'Nouvelle permission « Gérer toutes les commandes » (perm_orders_manage), désormais assignable dans l’écran des rôles.',
        'Un responsable délégué ne peut créer que des comptes dont le rôle n’a aucun droit de gestion (vérifié par permissions, plus par les numéros 4 et 9).',
        'Suppression d’un rôle : refusée s’il est encore attribué à des utilisateurs, avec un message clair (la base le refusait déjà sans prévenir).',
        'À faire : relancer dist/install.sql sur chaque base client et redéployer les fonctions Edge admin-users et send-report-email.',
      ],
      en: [
        'Administration rights (inactivity cap, Supabase key, transfers, printing, e-mails, diagnostic, audit log) now rely on permissions (perm_admin_level…) instead of role numbers 1, 2, 5 or 8. Only role 0 (super administrator) is still recognised by its number.',
        'New permission « Manage all orders » (perm_orders_manage), now assignable in the roles screen.',
        'A delegated manager can only create accounts whose role carries no management right (checked by permissions, no longer by role numbers 4 and 9).',
        'Deleting a role is refused while users still hold it, with a clear message (the database already refused it silently).',
        'To do: re-run dist/install.sql on every client database and redeploy the admin-users and send-report-email Edge functions.',
      ],
      nl: [
        'Beheerrechten (inactiviteitsplafond, Supabase-sleutel, transfers, afdrukken, e-mails, diagnose, auditlog) steunen nu op machtigingen (perm_admin_level…) in plaats van rolnummers 1, 2, 5 of 8. Enkel rol 0 (superbeheerder) wordt nog op nummer herkend.',
        'Nieuwe machtiging « Alle bestellingen beheren » (perm_orders_manage), nu toewijsbaar in het rollenscherm.',
        'Een gedelegeerde verantwoordelijke kan enkel accounts aanmaken waarvan de rol geen beheerrecht heeft (gecontroleerd via machtigingen, niet meer via rolnummers 4 en 9).',
        'Een rol verwijderen wordt geweigerd zolang gebruikers die nog hebben, met een duidelijke melding (de database weigerde dit al stilzwijgend).',
        'Te doen: dist/install.sql opnieuw uitvoeren op elke klantdatabase en de Edge-functies admin-users en send-report-email opnieuw uitrollen.',
      ],
    },
  },
  {
    version: '5.27.8',
    schemaVersion: '2.10.0',
    date: '2026-11-29',
    title: {
      fr: 'Compte démo utilisable en mode local',
      en: 'Demo account usable in local mode',
      nl: 'Demo-account bruikbaar in lokale modus',
    },
    highlights: {
      fr: [
        'Le bouton « Démo Rapide Admin » connecte désormais aussi sans base Supabase (mode local hors ligne) pour essayer l’application.',
        'Avec une base Supabase liée, rien ne change : le compte d’amorçage n’est accepté que s’il n’existe aucun vrai administrateur.',
      ],
      en: [
        'The « Quick Admin Demo » button now also signs in without a Supabase database (offline local mode) so you can try the app.',
        'With a linked Supabase database nothing changes: the bootstrap account is accepted only if no real administrator exists.',
      ],
      nl: [
        'De knop « Snelle Admin-demo » meldt nu ook aan zonder Supabase-database (offline lokale modus) om de app uit te proberen.',
        'Met een gekoppelde Supabase-database verandert niets: het bootstrap-account wordt alleen aanvaard als er geen echte beheerder bestaat.',
      ],
    },
  },
  {
    version: '5.27.7',
    schemaVersion: '2.10.0',
    date: '2026-11-29',
    title: {
      fr: 'Correctif : « Cannot read properties of undefined (auth-token) » à la connexion Supabase',
      en: 'Fix: « Cannot read properties of undefined (auth-token) » on Supabase connection',
      nl: 'Fix: « Cannot read properties of undefined (auth-token) » bij Supabase-verbinding',
    },
    highlights: {
      fr: [
        'Retour au chargement classique des écrans (le chargement différé introduit en 5.27.4 empêchait de créer le client Supabase : démarrage en erreur, test de connexion en échec).',
        'Les autres économies de données et de batterie de la 5.27.4 sont conservées (compte à rebours isolé, pauses en arrière-plan, temps réel filtré, logo allégé).',
      ],
      en: [
        'Back to classic screen loading (the lazy loading introduced in 5.27.4 prevented creating the Supabase client: startup error, failing connection test).',
        'The other data and battery savings from 5.27.4 are kept (isolated countdown, background pauses, filtered realtime, lighter logo).',
      ],
      nl: [
        'Terug naar klassiek laden van schermen (het uitgestelde laden uit 5.27.4 verhinderde het aanmaken van de Supabase-client: opstartfout, mislukte verbindingstest).',
        'De overige data- en batterijbesparingen van 5.27.4 blijven behouden (afgezonderde afteller, pauzes op de achtergrond, gefilterde realtime, lichter logo).',
      ],
    },
  },
  {
    version: '5.27.6',
    schemaVersion: '2.10.0',
    date: '2026-11-29',
    title: {
      fr: 'Correctif : erreur au démarrage de l’application bureau',
      en: 'Fix: startup error in the desktop app',
      nl: 'Fix: opstartfout in de desktop-app',
    },
    highlights: {
      fr: [
        'Corrige l’écran « TOT Stock — erreur au démarrage » (Cannot read properties of undefined … auth-token) : le client de la base Éditeur est désormais créé à la première utilisation et non au chargement du fichier.',
        'Un test vérifie qu’aucun client Supabase n’est créé au niveau d’un module.',
      ],
      en: [
        'Fixes the « TOT Stock — startup error » screen (Cannot read properties of undefined … auth-token): the publisher database client is now created on first use, not at file load.',
        'A test checks that no Supabase client is created at module level.',
      ],
      nl: [
        'Verhelpt het scherm « TOT Stock — opstartfout » (Cannot read properties of undefined … auth-token): de client van de uitgeversdatabase wordt nu bij eerste gebruik gemaakt, niet bij het laden van het bestand.',
        'Een test controleert dat geen Supabase-client op moduleniveau wordt gemaakt.',
      ],
    },
  },
  {
    version: '5.27.5',
    schemaVersion: '2.10.0',
    date: '2026-11-29',
    title: {
      fr: 'Correctif : tests d’intégration continue et lecture du stockage',
      en: 'Fix: continuous-integration tests and storage reading',
      nl: 'Fix: continue-integratietests en uitlezen van opslag',
    },
    highlights: {
      fr: [
        'La lecture du stockage local ne plante plus dans un environnement sans navigateur (tests, démarrage précoce).',
        'Tests rendus indépendants du système (fins de ligne Windows) : la construction passe sur Windows, macOS et Linux.',
      ],
      en: [
        'Reading local storage no longer crashes in a browserless environment (tests, early startup).',
        'Tests made OS-independent (Windows line endings): the build passes on Windows, macOS and Linux.',
      ],
      nl: [
        'Het lezen van lokale opslag crasht niet meer in een omgeving zonder browser (tests, vroege start).',
        'Tests onafhankelijk van het besturingssysteem (Windows-regeleinden): de build slaagt op Windows, macOS en Linux.',
      ],
    },
  },
  {
    version: '5.27.4',
    schemaVersion: '2.10.0',
    date: '2026-11-29',
    title: {
      fr: 'Moins de données, de batterie et de mémoire',
      en: 'Less data, battery and memory',
      nl: 'Minder data, batterij en geheugen',
    },
    highlights: {
      fr: [
        'L’application ne se redessine plus chaque seconde au repos (compte à rebours d’inactivité isolé) : batterie et processeur ménagés.',
        'Transferts et postes d’impression mobiles en pause quand l’écran est caché ; le temps réel ignore les journaux (audit, connexions, e-mails) et évite des synchronisations inutiles.',
        'Pages PC lourdes et fenêtres d’administration chargées à la demande : démarrage plus léger. Le scanner reste chargé d’emblée. Logo allégé (169 → 77 Ko).',
      ],
      en: [
        'The app no longer repaints every second while idle (inactivity countdown isolated): saves battery and CPU.',
        'Transfers and mobile print stations pause while the screen is hidden; realtime ignores logs (audit, sign-ins, e-mails) and avoids useless syncs.',
        'Heavy PC pages and admin windows load on demand: lighter startup. The scanner stays preloaded. Lighter logo (169 → 77 KB).',
      ],
      nl: [
        'De app hertekent niet meer elke seconde in rust (afteller voor inactiviteit afgezonderd): spaart batterij en processor.',
        'Overdrachten en mobiele afdrukstations pauzeren bij verborgen scherm; realtime negeert logboeken (audit, aanmeldingen, e-mails) en vermijdt nutteloze synchronisaties.',
        'Zware pc-pagina’s en beheervensters laden op aanvraag: lichtere start. De scanner blijft vooraf geladen. Lichter logo (169 → 77 KB).',
      ],
    },
  },
  {
    version: '5.27.3',
    schemaVersion: '2.10.0',
    date: '2026-11-29',
    title: {
      fr: 'Message d’accueil et journal accessible depuis le tableau de bord PC',
      en: 'Greeting message and audit log reachable from the PC dashboard',
      nl: 'Welkomstbericht en logboek bereikbaar vanaf het pc-dashboard',
    },
    highlights: {
      fr: [
        'Bandeau d’une minute (fermable d’un clic) à la connexion : « Bienvenue Prénom sur TOT Stock » la première fois, puis « Bonjour Prénom » (« Bonsoir » après 18 h).',
        'Sur PC, « Voir tout le journal » ouvre enfin le Journal d’audit (ou Mouvements sans permission d’audit).',
      ],
      en: [
        'One-minute banner (click to dismiss) at sign-in: « Welcome Name to TOT Stock » the first time, then « Hello Name » (« Good evening » after 6 pm).',
        'On PC, « See full log » now opens the Audit log (or Movements without the audit permission).',
      ],
      nl: [
        'Banner van één minuut (sluit met een klik) bij het aanmelden: « Welkom Naam bij TOT Stock » de eerste keer, daarna « Hallo Naam » (« Goedenavond » na 18 u).',
        'Op pc opent « Volledig logboek bekijken » nu het Auditlogboek (of Bewegingen zonder auditrecht).',
      ],
    },
  },
  {
    version: '5.27.2',
    schemaVersion: '2.10.0',
    date: '2026-11-29',
    title: {
      fr: 'Journal d’audit : connexion serveur fiabilisée',
      en: 'Audit log: reliable server connection',
      nl: 'Auditlogboek: betrouwbare serververbinding',
    },
    highlights: {
      fr: [
        'Le journal d’audit serveur n’affiche plus « Base Supabase non connectée » alors que l’application est connectée (stockage local chiffré, Electron et APK).',
        'Tous les écrans utilisant le client serveur sans paramètre reprennent la configuration active de l’application.',
      ],
      en: [
        'The server audit log no longer shows « Supabase database not connected » while the app is connected (encrypted local storage, Electron and APK).',
        'Every screen using the server client without parameters now reuses the app’s active configuration.',
      ],
      nl: [
        'Het serverauditlogboek toont niet langer « Supabase-database niet verbonden » terwijl de app verbonden is (versleutelde lokale opslag, Electron en APK).',
        'Alle schermen die de serverclient zonder parameters gebruiken, hergebruiken nu de actieve configuratie van de app.',
      ],
    },
  },
  {
    version: '5.27.1',
    schemaVersion: '2.10.0',
    date: '2026-11-29',
    title: {
      fr: 'Caméra : démarrage rapide fiable même sans stockage local',
      en: 'Camera: reliable fast start even without local storage',
      nl: 'Camera: betrouwbare snelle start, ook zonder lokale opslag',
    },
    highlights: {
      fr: [
        'La caméra arrière mémorisée est aussi conservée en mémoire : le démarrage rapide ne dépend plus de la disponibilité du stockage local (navigation privée, environnements restreints).',
        'Correctif du test de non-régression de la caméra qui échouait en intégration continue.',
      ],
      en: [
        'The remembered rear camera is also kept in memory: fast start no longer depends on local storage availability (private browsing, restricted environments).',
        'Fixed the camera regression test that failed in continuous integration.',
      ],
      nl: [
        'De onthouden achtercamera wordt ook in het geheugen bewaard: de snelle start hangt niet meer af van lokale opslag (privénavigatie, beperkte omgevingen).',
        'Regressietest van de camera hersteld die in continue integratie faalde.',
      ],
    },
  },
  {
    version: '5.27.0',
    schemaVersion: '2.10.0',
    date: '2026-11-29',
    title: {
      fr: 'Caméra plus rapide, tablette optimisée, animation de connexion',
      en: 'Faster camera, tablet optimisation, login animation',
      nl: 'Snellere camera, tabletoptimalisatie, aanmeldanimatie',
    },
    highlights: {
      fr: [
        'Démarrage de la caméra accéléré : la caméra arrière trouvée est mémorisée et rouverte en un seul appel ; plus d\'essais en cascade quand le système ignore la demande de caméra arrière.',
        'La caméra est libérée dès qu\'elle n\'est plus utilisée : un préchauffage non consommé est fermé après 5 s, et à la fermeture de la page.',
        'Tablettes : l\'application utilise toute la largeur (menu du bas, contenu, liste des articles sur 2 à 3 colonnes).',
        'Écran de connexion bureau : animation d\'un tapis roulant avec cartons (entrée, transfert, commande, retrait).',
      ],
      en: [
        'Faster camera start: the rear camera found is remembered and reopened in a single call; no more cascading attempts when the system ignores the rear camera request.',
        'The camera is released as soon as it is no longer used: an unused warm-up is closed after 5 s, and when the page is closed.',
        'Tablets: the app uses the full width (bottom menu, content, item list on 2 to 3 columns).',
        'Desktop login screen: conveyor belt animation with cardboard boxes (in, transfer, order, pick-up).',
      ],
      nl: [
        'Snellere camerastart: de gevonden achtercamera wordt onthouden en met één oproep heropend; geen opeenvolgende pogingen meer als het systeem het verzoek om de achtercamera negeert.',
        'De camera wordt vrijgegeven zodra ze niet meer gebruikt wordt: een ongebruikte voorverwarming wordt na 5 s gesloten, en bij het sluiten van de pagina.',
        'Tablets: de app gebruikt de volledige breedte (onderste menu, inhoud, artikellijst in 2 tot 3 kolommen).',
        'Desktop-aanmeldscherm: transportbandanimatie met kartonnen dozen (ingang, overdracht, bestelling, afhaling).',
      ],
    },
  },
  {
    version: '5.26.1',
    schemaVersion: '2.10.0',
    date: '2026-11-29',
    title: {
      fr: 'Version bureau : nouvel écran de connexion pleine largeur',
      en: 'Desktop version: new full-width login screen',
      nl: 'Desktopversie: nieuw aanmeldscherm op volledige breedte',
    },
    highlights: {
      fr: [
        'Sur grand écran, la connexion n\'est plus enfermée dans un cadre de téléphone : panneau de présentation à gauche, carte de connexion à droite.',
        'Même fonctionnement qu\'avant (Se connecter, Liaison / Changer d\'entreprise), en français, anglais et néerlandais.',
      ],
      en: [
        'On large screens, sign-in is no longer locked in a phone-sized frame: presentation panel on the left, sign-in card on the right.',
        'Same behaviour as before (Sign in, Link / Change company), in French, English and Dutch.',
      ],
      nl: [
        'Op grote schermen zit het aanmelden niet meer opgesloten in een telefoonframe: presentatiepaneel links, aanmeldkaart rechts.',
        'Zelfde werking als voorheen (Aanmelden, Koppelen / Bedrijf wijzigen), in het Frans, Engels en Nederlands.',
      ],
    },
  },
  {
    version: '5.26.0',
    schemaVersion: '2.10.0',
    date: '2026-11-29',
    title: {
      fr: 'Scan : zoom pour les petites étiquettes',
      en: 'Scanning: zoom for small labels',
      nl: 'Scannen: zoom voor kleine etiketten',
    },
    highlights: {
      fr: [
        'Boutons de zoom − / ×1 / ×2 / ×3 / + sur tous les écrans de scan (affichés si la caméra supporte le zoom).',
        'Zoom au pincement à deux doigts sur l\'image ; la lampe torche reste allumée pendant le zoom.',
      ],
      en: [
        'Zoom buttons − / ×1 / ×2 / ×3 / + on every scan screen (shown when the camera supports zoom).',
        'Two-finger pinch zoom on the image; the torch stays on while zooming.',
      ],
      nl: [
        'Zoomknoppen − / ×1 / ×2 / ×3 / + op alle scanschermen (zichtbaar als de camera zoom ondersteunt).',
        'Zoomen met twee vingers op het beeld; de zaklamp blijft aan tijdens het zoomen.',
      ],
    },
  },
  {
    version: '5.25.3',
    schemaVersion: '2.10.0',
    date: '2026-11-29',
    title: {
      fr: 'Scan : mise au point plus rapide',
      en: 'Scanning: faster focus',
      nl: 'Scannen: snellere scherpstelling',
    },
    highlights: {
      fr: [
        'Le zoom forcé (×1,5) est supprimé : il ralentissait la mise au point sur plusieurs téléphones.',
        'Chaque réglage caméra (autofocus continu, exposition, balance des blancs) est appliqué séparément : un réglage non supporté n\'annule plus les autres.',
      ],
      en: [
        'The forced zoom (×1.5) is removed: it slowed focusing on several phones.',
        'Each camera setting (continuous autofocus, exposure, white balance) is applied separately: an unsupported setting no longer cancels the others.',
      ],
      nl: [
        'De afgedwongen zoom (×1,5) is verwijderd: die vertraagde het scherpstellen op meerdere telefoons.',
        'Elke camera-instelling (continue autofocus, belichting, witbalans) wordt apart toegepast: een niet-ondersteunde instelling annuleert de andere niet meer.',
      ],
    },
  },
  {
    version: '5.25.2',
    schemaVersion: '2.10.0',
    date: '2026-11-29',
    title: {
      fr: 'Scan : démarrage de la caméra plus rapide',
      en: 'Scanning: faster camera start',
      nl: 'Scannen: snellere camerastart',
    },
    highlights: {
      fr: [
        'La caméra arrière est ouverte dès le premier essai en 1280×720 (caméra imposée), au lieu d\'un Full HD plus lent à initialiser.',
        'Délais d\'attente réduits lors d\'un changement de caméra.',
      ],
      en: [
        'The rear camera now opens on the first attempt at 1280×720 (camera enforced), instead of a slower-to-initialise Full HD.',
        'Shorter waits when switching cameras.',
      ],
      nl: [
        'De achtercamera opent nu bij de eerste poging in 1280×720 (camera afgedwongen), in plaats van een tragere Full HD-initialisatie.',
        'Kortere wachttijden bij het wisselen van camera.',
      ],
    },
  },
  {
    version: '5.25.1',
    schemaVersion: '2.10.0',
    date: '2026-11-29',
    title: {
      fr: 'Scan : détection de la caméra selfie fiable sur tous les Android',
      en: 'Scanning: reliable selfie camera detection on all Android phones',
      nl: 'Scannen: betrouwbare selfiecameradetectie op alle Android-toestellen',
    },
    highlights: {
      fr: [
        'La caméra selfie est détectée via les réglages, les capacités du capteur puis le nom, pour les WebView qui ne renseignent pas l\'orientation.',
        'Libellés de caméras frontales reconnus pour de nombreux fabricants et langues (FR, EN, NL, DE, ES, IT, ZH, KO, JA…).',
      ],
      en: [
        'The selfie camera is detected through settings, sensor capabilities, then name, for WebViews that do not report orientation.',
        'Front camera labels recognised for many manufacturers and languages (FR, EN, NL, DE, ES, IT, ZH, KO, JA…).',
      ],
      nl: [
        'De selfiecamera wordt herkend via instellingen, sensorcapaciteiten en daarna naam, voor WebViews die de oriëntatie niet doorgeven.',
        'Labels van frontcamera\'s worden herkend voor veel fabrikanten en talen (FR, EN, NL, DE, ES, IT, ZH, KO, JA…).',
      ],
    },
  },
  {
    version: '5.25.0',
    schemaVersion: '2.10.0',
    date: '2026-11-29',
    title: {
      fr: 'Scan : caméras arrière uniquement, caméra selfie bloquée',
      en: 'Scanning: rear cameras only, selfie camera blocked',
      nl: 'Scannen: enkel achtercamera\'s, selfiecamera geblokkeerd',
    },
    highlights: {
      fr: [
        'Tous les scanners n\'utilisent plus que les caméras arrière : un flux selfie est systématiquement refusé et remplacé par une caméra arrière.',
        'Le bouton de bascule selfie est supprimé ; le bouton de changement d\'objectif ne fait défiler que les caméras arrière.',
        'Si le téléphone n\'a aucune caméra arrière accessible, un message clair propose la saisie manuelle.',
      ],
      en: [
        'All scanners now use rear cameras only: a selfie stream is always rejected and replaced by a rear camera.',
        'The selfie toggle is removed; the lens switch button only cycles through rear cameras.',
        'If the phone has no accessible rear camera, a clear message suggests manual entry.',
      ],
      nl: [
        'Alle scanners gebruiken enkel nog achtercamera\'s: een selfiestream wordt altijd geweigerd en vervangen door een achtercamera.',
        'De selfie-wisselknop is verwijderd; de lenswisselknop doorloopt enkel achtercamera\'s.',
        'Als de telefoon geen toegankelijke achtercamera heeft, stelt een duidelijke melding handmatige invoer voor.',
      ],
    },
  },
  {
    version: '5.24.11',
    schemaVersion: '2.10.0',
    date: '2026-11-29',
    title: {
      fr: 'Scanner : le bon bouton s\'anime',
      en: 'Scanner: the right button animates',
      nl: 'Scanner: de juiste knop animeert',
    },
    highlights: {
      fr: [
        'Le bouton de changement de caméra s\'anime désormais lui-même ; seul « Relancer la caméra » fait tourner sa flèche de synchronisation.',
        'Le bouton de changement d\'objectif a sa propre icône, distincte de la bascule arrière / selfie.',
      ],
      en: [
        'The camera switch button now animates itself; only "Restart camera" spins its sync arrow.',
        'The lens switch button has its own icon, distinct from the rear / selfie toggle.',
      ],
      nl: [
        'De camerawisselknop animeert nu zelf; alleen "Camera herstarten" laat zijn synchronisatiepijl draaien.',
        'De lenswisselknop heeft een eigen icoon, los van de wissel achter / selfie.',
      ],
    },
  },
  {
    version: '5.24.10',
    schemaVersion: '2.10.0',
    date: '2026-11-29',
    title: {
      fr: 'Scan : la caméra arrière est retrouvée même si le système ne renvoie que le selfie',
      en: 'Scanning: rear camera recovered even when the system only returns the selfie camera',
      nl: 'Scannen: achtercamera wordt teruggevonden, ook als het systeem enkel de selfiecamera geeft',
    },
    highlights: {
      fr: [
        'Si la WebView ou le navigateur ignore la demande « caméra arrière » et renvoie le selfie, l\'application liste les caméras et ouvre explicitement une caméra arrière.',
        'Un flux selfie n\'est plus jamais réutilisé comme caméra par défaut ; en dernier recours seulement, la caméra par défaut est conservée plutôt que d\'afficher une erreur.',
      ],
      en: [
        'If the WebView or browser ignores the "rear camera" request and returns the selfie camera, the app lists the cameras and explicitly opens a rear one.',
        'A selfie stream is never reused as the default camera again; only as a last resort is the default camera kept instead of showing an error.',
      ],
      nl: [
        'Als de WebView of browser het verzoek om de achtercamera negeert en de selfiecamera geeft, toont de app de camera\'s en opent expliciet een achtercamera.',
        'Een selfiestream wordt nooit meer als standaardcamera hergebruikt; enkel als laatste redmiddel blijft de standaardcamera in plaats van een foutmelding.',
      ],
    },
  },
  {
    version: '5.24.9',
    schemaVersion: '2.10.0',
    date: '2026-11-29',
    title: {
      fr: 'Scan : bouton arrière / selfie fiable',
      en: 'Scanning: reliable rear / selfie button',
      nl: 'Scannen: betrouwbare knop achter / selfie',
    },
    highlights: {
      fr: [
        'Nouveau bouton de bascule caméra arrière ↔ selfie dans le scanner, indépendant de la liste des capteurs du téléphone.',
        'La caméra arrière est demandée en mode strict (« exact ») à chaque ouverture : le navigateur ne choisit plus la caméra selfie à notre place.',
      ],
      en: [
        'New rear ↔ selfie camera toggle in the scanner, independent of the phone\'s sensor list.',
        'The rear camera is requested in strict ("exact") mode on every open: the browser no longer picks the selfie camera for us.',
      ],
      nl: [
        'Nieuwe wisselknop achtercamera ↔ selfie in de scanner, los van de sensorlijst van de telefoon.',
        'De achtercamera wordt bij elke opening strikt ("exact") gevraagd: de browser kiest niet meer zelf de selfiecamera.',
      ],
    },
  },
  {
    version: '5.24.8',
    schemaVersion: '2.10.0',
    date: '2026-11-29',
    title: {
      fr: 'Scan : retour fiable à la caméra arrière et bouton de changement de caméra réparé',
      en: 'Scanning: reliable return to the rear camera and fixed camera switch button',
      nl: 'Scannen: betrouwbaar terug naar de achtercamera en herstelde camerawisselknop',
    },
    highlights: {
      fr: [
        'Si la caméra selfie est active, « Relancer la caméra » repart toujours sur la caméra arrière au lieu de réutiliser le flux frontal.',
        'Le bouton de changement de caméra parcourt toutes les caméras (arrière d\'abord, selfie en dernier) à partir de la caméra réellement active, avec un court délai de libération du capteur.',
      ],
      en: [
        'If the selfie camera is active, "Restart camera" now always goes back to the rear camera instead of reusing the front stream.',
        'The camera switch button cycles through all cameras (rear first, selfie last) starting from the camera actually in use, with a short sensor release delay.',
      ],
      nl: [
        'Als de selfiecamera actief is, gaat "Camera herstarten" nu altijd terug naar de achtercamera in plaats van de frontale stream te hergebruiken.',
        'De camerawisselknop doorloopt alle camera\'s (achter eerst, selfie laatst) vanaf de daadwerkelijk actieve camera, met een korte vertraging voor het vrijgeven van de sensor.',
      ],
    },
  },
  {
    version: '5.24.7',
    schemaVersion: '2.10.0',
    date: '2026-11-29',
    title: {
      fr: 'Scan stabilisé et QR de configuration plus facile à lire',
      en: 'Stabilized scanning and easier-to-read configuration QR',
      nl: 'Stabielere scan en beter leesbare configuratie-QR',
    },
    highlights: {
      fr: [
        'Moteur de lecture commun à tous les scanners : cadence maîtrisée (plus de saccades en Full HD), lecteur mis en cache, QR inversés pris en charge.',
        'Les codes-barres 1D sont validés par deux lectures identiques : fini les fausses lectures.',
        'QR de configuration : correction d\'erreurs adaptée, sans logo central, image 720 px avec marge calme et affichage agrandi pour un scan rapide.',
      ],
      en: [
        'One shared decoding engine for all scanners: controlled frame rate (no more stutter in Full HD), cached reader, inverted QR support.',
        '1D barcodes are confirmed by two identical reads: no more false reads.',
        'Configuration QR: adapted error correction, no center logo, 720 px image with quiet zone and larger display for fast scanning.',
      ],
      nl: [
        'Eén gedeelde leesmotor voor alle scanners: beheerste framerate (geen haperingen meer in Full HD), gecachte lezer, ondersteuning voor omgekeerde QR.',
        '1D-barcodes worden bevestigd door twee identieke lezingen: geen valse lezingen meer.',
        'Configuratie-QR: aangepaste foutcorrectie, geen logo in het midden, 720 px-afbeelding met stille zone en groter getoond voor snel scannen.',
      ],
    },
  },
  {
    version: '5.24.6',
    schemaVersion: '2.10.0',
    date: '2026-11-29',
    title: {
      fr: 'Scan : mise au point de la caméra améliorée',
      en: 'Scanning: improved camera focus',
      nl: 'Scannen: verbeterde camerafocus',
    },
    highlights: {
      fr: [
        'Autofocus continu, exposition et balance des blancs automatiques, résolution Full HD et léger zoom pour des codes-barres plus nets.',
        'Appuyez sur l\'aperçu de la caméra pour forcer la mise au point sur un point précis ; la lampe torche conserve la netteté.',
      ],
      en: [
        'Continuous autofocus, automatic exposure and white balance, Full HD resolution and a slight zoom for sharper barcodes.',
        'Tap the camera preview to focus on a specific point; the torch keeps the focus settings.',
      ],
      nl: [
        'Continue autofocus, automatische belichting en witbalans, Full HD-resolutie en lichte zoom voor scherpere barcodes.',
        'Tik op het camerabeeld om op een bepaald punt scherp te stellen; de zaklamp behoudt de scherpstelling.',
      ],
    },
  },
  {
    version: '5.24.5',
    schemaVersion: '2.10.0',
    date: '2026-11-28',
    title: {
      fr: 'Audit : suppression de dépôt fiabilisée, droits anonymes réduits, documentation alignée',
      en: 'Audit: reliable depot deletion, reduced anonymous rights, aligned documentation',
      nl: 'Audit: betrouwbare depotverwijdering, beperkte anonieme rechten, uitgelijnde documentatie',
    },
    highlights: {
      fr: [
        'La suppression d\'un dépôt n\'est plus annoncée qu\'après confirmation du serveur ; en cas de refus, le dépôt est conservé et l\'erreur est affichée.',
        'Un dépôt contenant du stock ne peut plus être « détaché » : la migration vers un autre dépôt est obligatoire (stock, mouvements et références inclus).',
        'Étape SQL 24 : le rôle anonyme n\'a plus qu\'une liste blanche minimale (paramètres publics, plan_limits, log_login_failure) au lieu de lire toutes les tables.',
        'README et INSTALL.md alignés sur la version courante et les scripts 00 à 25.',
      ],
      en: [
        'Depot deletion is only announced once the server confirms it; if refused, the depot is kept and the error is shown.',
        'A depot holding stock can no longer be "detached": migration to another depot is mandatory (stock, movements and references included).',
        'SQL step 24: the anonymous role now only has a minimal whitelist (public settings, plan_limits, log_login_failure) instead of reading every table.',
        'README and INSTALL.md aligned with the current version and scripts 00 to 25.',
      ],
      nl: [
        'Het verwijderen van een depot wordt pas gemeld nadat de server het bevestigt; bij weigering blijft het depot behouden en wordt de fout getoond.',
        'Een depot met voorraad kan niet meer worden "losgekoppeld": migratie naar een ander depot is verplicht (voorraad, bewegingen en referenties inbegrepen).',
        'SQL-stap 24: de anonieme rol heeft nog slechts een minimale whitelist (openbare instellingen, plan_limits, log_login_failure) in plaats van alle tabellen te lezen.',
        'README en INSTALL.md afgestemd op de huidige versie en scripts 00 tot 25.',
      ],
    },
  },
  {
    version: '5.24.4',
    schemaVersion: '2.10.0',
    date: '2026-11-28',
    title: {
      fr: 'Envoi de code depuis le menu Utilisateurs : retours explicites',
      en: 'Sending a code from the Users menu: explicit feedback',
      nl: 'Code versturen vanuit het gebruikersmenu: duidelijke meldingen',
    },
    highlights: {
      fr: [
        'Le bouton e-mail avertit désormais quand le compte est bloqué, sans compte d\'authentification ou sans adresse valide, au lieu d\'annoncer un envoi qui n\'a pas lieu.',
        'Le message de succès renvoie vers Paramètres › E-mails › Journal pour vérifier un éventuel échec d\'envoi.',
      ],
      en: [
        'The email button now warns when the account is blocked, has no authentication account or no valid address, instead of announcing a send that never happens.',
        'The success message points to Settings › Emails › Log to check for a possible send failure.',
      ],
      nl: [
        'De e-mailknop waarschuwt nu wanneer het account geblokkeerd is, geen authenticatieaccount of geen geldig adres heeft, in plaats van een verzending aan te kondigen die niet plaatsvindt.',
        'De succesmelding verwijst naar Instellingen › E-mails › Logboek om een eventuele verzendfout te controleren.',
      ],
    },
  },
  {
    version: '5.24.3',
    schemaVersion: '2.10.0',
    date: '2026-11-27',
    title: {
      fr: 'Correctif : modification d\'un compte administrateur',
      en: 'Fix: editing an administrator account',
      nl: 'Fix: een beheerdersaccount wijzigen',
    },
    highlights: {
      fr: [
        'Modifier un utilisateur de niveau administrateur (accès implicite à tous les dépôts) ne déclenche plus « Seul un Super Administrateur peut attribuer l\'accès universel ».',
        'Seul un Super Administrateur peut toujours attribuer explicitement l\'accès à tous les dépôts (*) ; la valeur existante est conservée sinon.',
      ],
      en: [
        'Editing an administrator-level user (implicit access to all depots) no longer raises « Only a Super Administrator can grant universal access ».',
        'Only a Super Administrator can still explicitly grant access to all depots (*); the existing value is otherwise preserved.',
      ],
      nl: [
        'Een gebruiker op beheerdersniveau (impliciete toegang tot alle depots) wijzigen geeft niet langer de fout « Alleen een Super Administrator kan universele toegang geven ».',
        'Alleen een Super Administrator kan nog steeds expliciet toegang tot alle depots (*) geven; de bestaande waarde blijft anders behouden.',
      ],
    },
  },
  {
    version: '5.24.2',
    schemaVersion: '2.10.0',
    date: '2026-11-26',
    title: {
      fr: 'Validation claire des expéditeurs et comptes Microsoft 365',
      en: 'Clear validation of senders and Microsoft 365 accounts',
      nl: 'Duidelijke validatie van afzenders en Microsoft 365-accounts',
    },
    highlights: {
      fr: [
        'Le nom affiché d\'un expéditeur est vérifié (1 à 120 caractères) avant l\'envoi à la base.',
        'Un compte Microsoft 365 exige un Tenant ID et un Client ID valides, avec un message explicite au lieu d\'une erreur SQL.',
      ],
      en: [
        'A sender display name is checked (1 to 120 characters) before it reaches the database.',
        'A Microsoft 365 account requires a valid Tenant ID and Client ID, with a clear message instead of a SQL error.',
      ],
      nl: [
        'De weergavenaam van een afzender wordt gecontroleerd (1 tot 120 tekens) voordat hij de database bereikt.',
        'Een Microsoft 365-account vereist een geldig Tenant ID en Client ID, met een duidelijke melding in plaats van een SQL-fout.',
      ],
    },
  },
  {
    version: '5.24.1',
    schemaVersion: '2.10.0',
    date: '2026-11-26',
    title: {
      fr: 'Correctif : expéditeur e-mail vide enregistrable',
      en: 'Fix: empty email sender can be saved',
      nl: 'Fix: lege e-mailafzender kan worden opgeslagen',
    },
    highlights: {
      fr: [
        'Enregistrer un expéditeur sans adresse (repli sur le compte d\'envoi actif) ne provoque plus l\'erreur « core_mail_senders_from_email_chk ».',
        'La correction est incluse dans l\'étape SQL 25 : ré-exécutez install.sql sur la base cliente.',
      ],
      en: [
        'Saving a sender without an address (falling back to the active sending account) no longer raises « core_mail_senders_from_email_chk ».',
        'The fix is part of SQL step 25: re-run install.sql on the client database.',
      ],
      nl: [
        'Een afzender zonder adres opslaan (terugval op het actieve verzendaccount) geeft niet langer de fout « core_mail_senders_from_email_chk ».',
        'De fix zit in SQL-stap 25: voer install.sql opnieuw uit op de klantdatabase.',
      ],
    },
  },
  {
    version: '5.24.0',
    schemaVersion: '2.10.0',
    date: '2026-11-26',
    title: {
      fr: 'Suppression multiple de références, migration de dépôt et boutons toujours visibles',
      en: 'Bulk item deletion, depot migration and always-visible buttons',
      nl: 'Meervoudig verwijderen van referenties, depotmigratie en altijd zichtbare knoppen',
    },
    highlights: {
      fr: [
        'Inventaire (bureau) : « Supprimer la sélection » supprime plusieurs références en une fois, après confirmation obligatoire (saisie de SUPPRIMER au-delà de 10), réservé à la permission perm_prod_delete.',
        'Suppression d\'un dépôt : le contenu complet (références et lignes de stock, quantités additionnées si la référence existe déjà) est migré vers le dépôt choisi avant la suppression, de façon transactionnelle côté serveur (étape SQL 25).',
        'Présentation : fenêtres de confirmation toujours entièrement visibles (boutons fixes en bas), barre d\'actions de sélection qui passe à la ligne, colonne Actions du tableau des utilisateurs collée à droite.',
        'Correctif : une référence à une variable inexistante dans la découverte de licence est corrigée.',
      ],
      en: [
        'Inventory (desktop): "Delete selection" removes several items at once after mandatory confirmation (type DELETE beyond 10), restricted to the perm_prod_delete permission.',
        'Deleting a depot: its full content (items and stock lines, quantities added when the item already exists) is migrated to the chosen depot first, transactionally on the server (SQL step 25).',
        'Layout: confirmation dialogs always fully visible (fixed buttons at the bottom), selection action bar wraps, Actions column of the users table pinned to the right.',
        'Fix: a reference to a non-existent variable in license discovery has been corrected.',
      ],
      nl: [
        'Inventaris (desktop): "Selectie verwijderen" verwijdert meerdere referenties tegelijk na verplichte bevestiging (typ VERWIJDEREN vanaf 10), voorbehouden aan het recht perm_prod_delete.',
        'Depot verwijderen: de volledige inhoud (referenties en voorraadlijnen, hoeveelheden opgeteld als de referentie al bestaat) wordt eerst naar het gekozen depot gemigreerd, transactioneel op de server (SQL-stap 25).',
        'Weergave: bevestigingsvensters altijd volledig zichtbaar (vaste knoppen onderaan), actiebalk van de selectie loopt door op een nieuwe regel, kolom Acties van de gebruikerstabel rechts vastgezet.',
        'Fix: een verwijzing naar een niet-bestaande variabele in de licentie-ontdekking is hersteld.',
      ],
    },
  },
  {
    version: '5.23.8',
    schemaVersion: '2.10.0',
    date: '2026-11-26',
    title: {
      fr: 'Exemple d\'amorçage du compte admin avec données virtuelles',
      en: 'Admin account bootstrap example with sample data',
      nl: 'Voorbeeld van opstart van het beheerdersaccount met voorbeeldgegevens',
    },
    highlights: {
      fr: [
        'Nouveau script d\'exemple (docs/exemples) : liaison du compte administrateur et données fictives (dépôt, catégories, 3 articles), rejouable, avec script de nettoyage.',
        'Procédure 2 (base client) : nouvelle section 7.4 décrivant l\'amorçage de démonstration.',
      ],
      en: [
        'New example script (docs/exemples): admin account linking and sample data (depot, categories, 3 items), replayable, with a cleanup script.',
        'Procedure 2 (client base): new section 7.4 describing the demo bootstrap.',
      ],
      nl: [
        'Nieuw voorbeeldscript (docs/exemples): koppeling van het beheerdersaccount en voorbeeldgegevens (depot, categorieën, 3 artikelen), herhaalbaar, met opruimscript.',
        'Procedure 2 (klantdatabase): nieuwe sectie 7.4 met de demo-opstart.',
      ],
    },
  },
  {
    version: '5.23.7',
    schemaVersion: '2.10.0',
    date: '2026-11-26',
    title: {
      fr: 'Correctif : installation SQL (caractère % dans les messages d\'étape)',
      en: 'Fix: SQL installation (% character in step messages)',
      nl: 'Fix: SQL-installatie (%-teken in stapmeldingen)',
    },
    highlights: {
      fr: [
        'Le générateur d\'install.sql échappe désormais le caractère % dans les messages RAISE NOTICE ; l\'étape 24 provoquait « too few parameters specified for RAISE ».',
        'Nouveau test de garde sur dist/install.sql ; installation validée sur PostgreSQL 16 (avec et sans Vault, puis rejeu sans erreur).',
      ],
      en: [
        'The install.sql generator now escapes the % character in RAISE NOTICE messages; step 24 raised "too few parameters specified for RAISE".',
        'New guard test on dist/install.sql; installation validated on PostgreSQL 16 (with and without Vault, then replayed without errors).',
      ],
      nl: [
        'De install.sql-generator escapet nu het %-teken in RAISE NOTICE-meldingen; stap 24 gaf "too few parameters specified for RAISE".',
        'Nieuwe controletest op dist/install.sql; installatie gevalideerd op PostgreSQL 16 (met en zonder Vault, daarna zonder fouten herhaald).',
      ],
    },
  },
  {
    version: '5.23.6',
    schemaVersion: '2.10.0',
    date: '2026-11-26',
    title: {
      fr: 'Correctif : envoi de rapports par e-mail sur la base active',
      en: 'Fix: report emails use the active database connection',
      nl: 'Fix: rapport-e-mails gebruiken de actieve databaseverbinding',
    },
    highlights: {
      fr: [
        'L\'envoi de rapports par e-mail utilise la connexion Supabase active de l\'application (même cause que le panneau e-mail corrigé en 5.23.5).',
        'Aucun changement de schéma SQL.',
      ],
      en: [
        'Report emailing uses the application\'s active Supabase connection (same cause as the email panel fixed in 5.23.5).',
        'No SQL schema change.',
      ],
      nl: [
        'Het versturen van rapporten per e-mail gebruikt de actieve Supabase-verbinding (zelfde oorzaak als het e-mailpaneel uit 5.23.5).',
        'Geen wijziging van het SQL-schema.',
      ],
    },
  },
  {
    version: '5.23.5',
    schemaVersion: '2.10.0',
    date: '2026-11-26',
    title: {
      fr: 'Correctif : panneau e-mail connecté à la base active',
      en: 'Fix: email panel uses the active database connection',
      nl: 'Fix: e-mailpaneel gebruikt de actieve databaseverbinding',
    },
    highlights: {
      fr: [
        'Le panneau « E-mails Multi-Fournisseurs » utilise désormais la connexion Supabase active de l\'application ; il affichait à tort « Connexion Supabase requise » alors que la base était connectée.',
        'Aucun changement de schéma SQL.',
      ],
      en: [
        'The "Multi-provider emails" panel now uses the application\'s active Supabase connection; it wrongly showed "Supabase connection required" while the database was connected.',
        'No SQL schema change.',
      ],
      nl: [
        'Het paneel "E-mails multi-providers" gebruikt nu de actieve Supabase-verbinding van de applicatie; het toonde ten onrechte "Supabase-verbinding vereist" terwijl de database verbonden was.',
        'Geen wijziging van het SQL-schema.',
      ],
    },
  },
  {
    version: '5.23.4',
    schemaVersion: '2.10.0',
    date: '2026-11-25',
    title: {
      fr: 'Correctif : suite de tests (valeurs numériques restaurées)',
      en: 'Fix: test suite (numeric values restored)',
      nl: 'Fix: testsuite (numerieke waarden hersteld)',
    },
    highlights: {
      fr: [
        'Tests v32, v50 et v56 restaurés : trois valeurs sans lien avec la version (hauteur d\'étiquette, limite d\'e-mails/heure, minutes d\'inactivité) avaient été modifiées par erreur.',
        'Aucun changement fonctionnel dans l\'application.',
      ],
      en: [
        'Tests v32, v50 and v56 restored: three version-unrelated values (label height, emails/hour limit, idle minutes) had been changed by mistake.',
        'No functional change in the application.',
      ],
      nl: [
        'Tests v32, v50 en v56 hersteld: drie waarden zonder verband met de versie (labelhoogte, e-maillimiet per uur, inactiviteitsminuten) waren per vergissing gewijzigd.',
        'Geen functionele wijziging in de applicatie.',
      ],
    },
  },
  {
    version: '5.23.3',
    schemaVersion: '2.10.0',
    date: '2026-11-25',
    title: {
      fr: 'Correctif : erreur de syntaxe SQL à l\'installation (étape 24)',
      en: 'Fix: SQL syntax error during installation (step 24)',
      nl: 'Fix: SQL-syntaxfout tijdens installatie (stap 24)',
    },
    highlights: {
      fr: [
        'Étape 24 : ALTER DEFAULT PRIVILEGES séparé par type d\'objet (tables, séquences, fonctions) ; la syntaxe groupée provoquait l\'erreur 42601 et bloquait install.sql.',
        'Procédure 2 (base client) alignée sur le même bloc SQL corrigé.',
      ],
      en: [
        'Step 24: ALTER DEFAULT PRIVILEGES split per object type (tables, sequences, functions); the grouped syntax raised error 42601 and blocked install.sql.',
        'Procedure 2 (client base) aligned with the same corrected SQL block.',
      ],
      nl: [
        'Stap 24: ALTER DEFAULT PRIVILEGES gesplitst per objecttype (tabellen, sequenties, functies); de gegroepeerde syntaxis gaf fout 42601 en blokkeerde install.sql.',
        'Procedure 2 (klantdatabase) afgestemd op hetzelfde gecorrigeerde SQL-blok.',
      ],
    },
  },
  {
    version: '5.23.2',
    schemaVersion: '2.10.0',
    date: '2026-11-25',
    title: {
      fr: 'Correctif : tests e-mail et scanner alignés sur les permissions',
      en: 'Fix: email and scanner tests aligned with permissions',
      nl: 'Fix: e-mail- en scannertests afgestemd op permissies',
    },
    highlights: {
      fr: [
        'Tests e-mail/SMTP et verrouillage de commande alignés : le rôle 1 n\'a plus de bypass, seules les permissions (perm_mail_admin, perm_admin_level) comptent.',
        'Aucun changement fonctionnel : correctif de la suite de tests uniquement.',
      ],
      en: [
        'Email/SMTP and order-lock tests aligned: role 1 no longer bypasses, only permissions (perm_mail_admin, perm_admin_level) count.',
        'No functional change: test suite fix only.',
      ],
      nl: [
        'E-mail/SMTP- en ordervergrendelingstests afgestemd: rol 1 heeft geen bypass meer, alleen permissies (perm_mail_admin, perm_admin_level) tellen.',
        'Geen functionele wijziging: enkel een fix van de testsuite.',
      ],
    },
  },
  {
    version: '5.23.1',
    schemaVersion: '2.10.0',
    date: '2026-11-25',
    title: {
      fr: 'Correctif : imports manquants et tests alignés sur le modèle 100 % permissions',
      en: 'Fix: missing imports and tests aligned with the permissions-only model',
      nl: 'Fix: ontbrekende imports en tests afgestemd op het 100 % permissiesmodel',
    },
    highlights: {
      fr: [
        'Correction d\'imports manquants (isAdminLevel) dans AppContext et orderPickingLogic qui provoquaient une ReferenceError au runtime (mode scanner, préparation de commandes).',
        'Traductions néerlandaises ajoutées pour les nouvelles permissions (niveau administration, diagnostic, tous les dépôts, administration e-mail, préparation tous départements) ; tests v50, v59 et v60 alignés sur le modèle par permissions.',
      ],
      en: [
        'Fixed missing isAdminLevel imports in AppContext and orderPickingLogic that caused a runtime ReferenceError (scanner mode, order preparation).',
        'Dutch translations added for the new permissions (administration level, diagnostic, all depots, email administration, prepare all departments); v50, v59 and v60 tests aligned with the permissions model.',
      ],
      nl: [
        'Ontbrekende isAdminLevel-imports hersteld in AppContext en orderPickingLogic die een ReferenceError tijdens runtime veroorzaakten (scannermodus, orderbereiding).',
        'Nederlandse vertalingen toegevoegd voor de nieuwe permissies (beheerdersniveau, diagnose, alle depots, e-mailbeheer, alle afdelingen voorbereiden); tests v50, v59 en v60 afgestemd op het permissiesmodel.',
      ],
    },
  },
  {
    version: '5.23.0',
    schemaVersion: '2.10.0',
    date: '2026-11-25',
    title: {
      fr: 'Autorisations 100 % par permissions : plus aucun role_id codé en dur',
      en: 'Permissions-only authorization: no more hardcoded role_id checks',
      nl: 'Autorisatie 100 % op permissies: geen hardcoded role_id meer',
    },
    highlights: {
      fr: [
        'Pivot complet « 100 % permissions » : plus aucune comparaison role_id === 0/1 (ou IN (0,1,5,8)) dans le code applicatif. Seul le super admin (rôle 0) est bypassé, à un unique endroit dans userHasPermission().',
        'Nouveau script SQL d\'étape 24 : GRANT standards étendus (service_role + authenticated + anon), ALTER DEFAULT PRIVILEGES et seeding automatique de perm_admin_level + perm_diagnostic + perm_mail_admin + perm_depot_view_all aux rôles concernés (0, 1, 2, 5, 6, 8).',
        'Nouvelles permissions perm_admin_level, perm_diagnostic, perm_depot_view_all, perm_mail_admin, perm_orders_prepare_any_dept déclarées dans la matrice ; attribuables depuis l\'UI « Gestion des rôles ».',
        'Policies RLS stk_depots et core_app_settings réécrites 100 % permissions, policy d\'INSERT core_user_preferences ajoutée pour que l\'admin puisse seeder les préférences d\'un nouvel utilisateur.',
      ],
      en: [
        'Complete "permissions-only" pivot: no more role_id === 0/1 (or IN (0,1,5,8)) comparisons in application code. Only the super admin (role 0) is bypassed, in a single place in userHasPermission().',
        'New SQL step 24: extended standard GRANTs (service_role + authenticated + anon), ALTER DEFAULT PRIVILEGES and automatic seeding of perm_admin_level + perm_diagnostic + perm_mail_admin + perm_depot_view_all on the relevant roles (0, 1, 2, 5, 6, 8).',
        'New permissions perm_admin_level, perm_diagnostic, perm_depot_view_all, perm_mail_admin, perm_orders_prepare_any_dept declared in the matrix; assignable from the Roles management UI.',
        'stk_depots and core_app_settings RLS policies rewritten 100 % permissions; INSERT policy on core_user_preferences added so the admin can seed a new user\'s preferences.',
      ],
      nl: [
        'Volledige "100 % permissies" overgang: geen role_id === 0/1 (of IN (0,1,5,8)) vergelijkingen meer in de applicatiecode. Alleen de super admin (rol 0) wordt omzeild, op één enkele plaats in userHasPermission().',
        'Nieuw SQL-stap 24 script: uitgebreide standaard GRANTs (service_role + authenticated + anon), ALTER DEFAULT PRIVILEGES en automatische seeding van perm_admin_level + perm_diagnostic + perm_mail_admin + perm_depot_view_all op de betrokken rollen (0, 1, 2, 5, 6, 8).',
        'Nieuwe permissies perm_admin_level, perm_diagnostic, perm_depot_view_all, perm_mail_admin, perm_orders_prepare_any_dept toegevoegd aan de matrix; toewijsbaar via het Rollenbeheer scherm.',
        'RLS-policies stk_depots en core_app_settings herschreven op 100 % permissies; INSERT-policy op core_user_preferences toegevoegd zodat de admin voorkeuren van een nieuwe gebruiker kan seeden.',
      ],
    },
  },
  {
    version: '5.22.2',
    schemaVersion: '2.10.0',
    date: '2026-11-21',
    title: {
      fr: 'Site vitrine : nouveau slogan de positionnement',
      en: 'Landing page: new positioning slogan',
      nl: 'Landingspagina: nieuwe positioneringsslogan',
    },
    highlights: {
      fr: [
        'Ajout du slogan de positionnement en page d’accueil : « Une action métier doit être plus rapide à réaliser dans TOT qu’avec Excel, WhatsApp et un registre papier réunis. »',
        'Le message est mis en avant dans le bandeau d’accueil, sous l’accroche principale, pour affirmer la promesse de rapidité de l’application.',
      ],
      en: [
        'Added the positioning slogan on the landing page: “A business action must be faster to perform in TOT than with Excel, WhatsApp and a paper logbook combined.”',
        'The message is highlighted in the hero banner, under the main headline, to assert the app’s promise of speed.',
      ],
      nl: [
        'Positioneringsslogan toegevoegd op de landingspagina: “Een zakelijke handeling moet sneller uit te voeren zijn in TOT dan met Excel, WhatsApp en een papieren register samen.”',
        'De boodschap wordt uitgelicht in de herobanner, onder de hoofdtitel, om de snelheidsbelofte van de app te benadrukken.',
      ],
    },
  },
  {
    version: '5.22.1',
    schemaVersion: '2.10.0',
    date: '2026-11-21',
    title: {
      fr: 'Attribution automatique d’une licence Free à chaque nouvelle organisation',
      en: 'Automatic Free license assignment for each new organization',
      nl: 'Automatische toewijzing van een Free-licentie aan elke nieuwe organisatie',
    },
    highlights: {
      fr: [
        'Quand une organisation relie l’app à son projet et n’a pas encore de licence, la base maître lui crée automatiquement une ligne Free (liée à son projet, après preuve d’appartenance) au lieu de refuser.',
        'Chaque organisation possède donc désormais une ligne de licence, Free comprise : suivi et changements de forfait plus simples. La vue de synthèse compte toujours correctement Free et payantes.',
      ],
      en: [
        'When an organization links the app to its project and has no license yet, the master database automatically creates a Free row for it (bound to its project, after ownership proof) instead of refusing.',
        'Every organization now has a license row, including Free: easier tracking and plan changes. The summary view still counts Free and paid correctly.',
      ],
      nl: [
        'Wanneer een organisatie de app aan haar project koppelt en nog geen licentie heeft, maakt de masterdatabase automatisch een Free-rij aan (gekoppeld aan haar project, na eigendomsbewijs) in plaats van te weigeren.',
        'Elke organisatie heeft nu een licentierij, inclusief Free: eenvoudiger opvolgen en wijzigen van formule. De overzichtsweergave telt Free en betalend nog steeds correct.',
      ],
    },
  },
  {
    version: '5.22.0',
    schemaVersion: '2.10.0',
    date: '2026-11-21',
    title: {
      fr: 'Registre des installations : compter les organisations, même en Free',
      en: 'Installations registry: count organizations, even on Free',
      nl: 'Installatieregister: organisaties tellen, zelfs op Free',
    },
    highlights: {
      fr: [
        'La base maître enregistre désormais chaque organisation qui relie l’app à son projet Supabase, Free comprise, lors de la découverte de licence (après preuve d’appartenance). Vous connaissez enfin le nombre d’organisations utilisatrices.',
        'Aucun appel répété ni code ajouté côté application : on réutilise la vérification déjà effectuée à la configuration (limitée à une fois par 24 h). Aucune donnée personnelle n’est stockée (référence de projet et version seulement).',
      ],
      en: [
        'The master database now records each organization that links the app to its Supabase project, including Free, during license discovery (after ownership proof). You finally know how many organizations use the app.',
        'No repeated calls and no added app code: it reuses the check already performed at setup (limited to once per 24h). No personal data is stored (project reference and version only).',
      ],
      nl: [
        'De masterdatabase registreert nu elke organisatie die de app aan haar Supabase-project koppelt, inclusief Free, tijdens de licentieontdekking (na eigendomsbewijs). U weet eindelijk hoeveel organisaties de app gebruiken.',
        'Geen herhaalde oproepen en geen extra app-code: de controle die al bij de configuratie gebeurt, wordt hergebruikt (max. eenmaal per 24 u). Er worden geen persoonsgegevens opgeslagen (enkel projectreferentie en versie).',
      ],
    },
  },
  {
    version: '5.21.1',
    schemaVersion: '2.10.0',
    date: '2026-11-19',
    title: {
      fr: 'Sécurité : suppression des comptes et codes d’accès figés (portes dérobées)',
      en: 'Security: removal of hardcoded accounts and access codes (backdoors)',
      nl: 'Beveiliging: verwijdering van vaste accounts en toegangscodes (achterdeurtjes)',
    },
    highlights: {
      fr: [
        'Le compte d’amorçage (bootstrap) ne dépend plus d’un mot de passe figé dans le code : il utilise la variable VITE_BOOTSTRAP_ADMIN_PASSWORD, et se désactive automatiquement dès qu’un vrai administrateur (relié à un compte Supabase Auth) existe.',
        'Suppression de la porte dérobée qui acceptait deux codes figés lors de la ré-authentification pour remplacer la clé Supabase.',
      ],
      en: [
        'The bootstrap account no longer relies on a password hardcoded in the source: it uses the VITE_BOOTSTRAP_ADMIN_PASSWORD variable and disables itself automatically once a real administrator (linked to a Supabase Auth account) exists.',
        'Removed the backdoor that accepted two hardcoded codes during the re-authentication to replace the Supabase key.',
      ],
      nl: [
        'Het bootstrap-account steunt niet langer op een in de code vastgelegd wachtwoord: het gebruikt de variabele VITE_BOOTSTRAP_ADMIN_PASSWORD en schakelt zichzelf automatisch uit zodra er een echte beheerder (gekoppeld aan een Supabase Auth-account) bestaat.',
        'Het achterdeurtje dat twee vaste codes accepteerde bij de herauthenticatie om de Supabase-sleutel te vervangen, is verwijderd.',
      ],
    },
  },
  {
    version: '5.21.0',
    schemaVersion: '2.10.0',
    date: '2026-11-19',
    title: {
      fr: 'Sécurité : le mot de passe est désormais toujours vérifié à la connexion',
      en: 'Security: the password is now always verified at login',
      nl: 'Beveiliging: het wachtwoord wordt nu altijd gecontroleerd bij het inloggen',
    },
    highlights: {
      fr: [
        'Correction d’une faille majeure : la connexion acceptait n’importe quel mot de passe pour un profil non relié à un compte Supabase Auth. Désormais, un échec d’authentification refuse l’accès, sans exception.',
        'Suppression de l’auto-création de compte au login et du profil « super administrateur » attribué automatiquement.',
        'Conséquence : les comptes doivent être créés par un administrateur (fonction admin-users, qui crée le compte Auth et le profil). Les utilisateurs de test créés sans compte Auth devront être recréés ainsi.',
      ],
      en: [
        'Fixed a major flaw: login accepted any password for a profile not linked to a Supabase Auth account. Now an authentication failure denies access, without exception.',
        'Removed login-time account auto-creation and the automatically granted “super administrator” profile.',
        'Consequence: accounts must be created by an administrator (admin-users function, which creates both the Auth account and the profile). Test users created without an Auth account must be recreated this way.',
      ],
      nl: [
        'Een ernstig lek verholpen: bij het inloggen werd elk wachtwoord geaccepteerd voor een profiel zonder gekoppeld Supabase Auth-account. Een authenticatiefout weigert nu de toegang, zonder uitzondering.',
        'Verwijderd: het automatisch aanmaken van een account bij het inloggen en het automatisch toegekende “superbeheerder”-profiel.',
        'Gevolg: accounts moeten door een beheerder worden aangemaakt (admin-users-functie, die zowel het Auth-account als het profiel aanmaakt). Testgebruikers zonder Auth-account moeten zo opnieuw worden aangemaakt.',
      ],
    },
  },
  {
    version: '5.20.2',
    schemaVersion: '2.10.0',
    date: '2026-11-19',
    title: {
      fr: 'Correctif interne : tests alignés sur le nouveau script SQL 23',
      en: 'Internal fix: tests aligned with the new SQL script 23',
      nl: 'Interne correctie: tests afgestemd op het nieuwe SQL-script 23',
    },
    highlights: {
      fr: [
        'Correction d’un test d’intégration continue qui attendait encore 22 étapes SQL : l’ajout du script 23 (triggers updated_at) est désormais pris en compte.',
        'Aucun changement fonctionnel ni de base de données : si le script 23 a déjà été exécuté avec la 5.20.0, rien à refaire.',
      ],
      en: [
        'Fixed a CI test still expecting 22 SQL steps: the new script 23 (updated_at triggers) is now accounted for.',
        'No functional or database change: if script 23 was already run with 5.20.0, nothing to redo.',
      ],
      nl: [
        'Een CI-test die nog 22 SQL-stappen verwachtte, is gecorrigeerd: het nieuwe script 23 (updated_at-triggers) wordt nu meegeteld.',
        'Geen functionele of databasewijziging: als script 23 al met 5.20.0 is uitgevoerd, hoeft er niets opnieuw.',
      ],
    },
  },
  {
    version: '5.20.1',
    schemaVersion: '2.10.0',
    date: '2026-11-19',
    title: {
      fr: 'Conditions d’utilisation : interdiction explicite de contournement et de désobfuscation',
      en: 'Terms of use: explicit ban on circumvention and de-obfuscation',
      nl: 'Gebruiksvoorwaarden: uitdrukkelijk verbod op omzeiling en de-obfuscatie',
    },
    highlights: {
      fr: [
        'L’article 4 des conditions d’utilisation (et le texte de l’installateur) interdit désormais explicitement de contourner les protections techniques, de désobfusquer ou de reconstituer le code protégé.',
        'Les conditions mises à jour sont présentées à nouveau au premier lancement (acceptation redemandée).',
      ],
      en: [
        'Article 4 of the terms of use (and the installer text) now explicitly prohibits circumventing the technical protections, de-obfuscating or reconstructing the protected code.',
        'The updated terms are shown again at first launch (acceptance requested anew).',
      ],
      nl: [
        'Artikel 4 van de gebruiksvoorwaarden (en de tekst van het installatieprogramma) verbiedt nu uitdrukkelijk het omzeilen van de technische beveiligingen, het de-obfusceren of het reconstrueren van de beschermde code.',
        'De bijgewerkte voorwaarden worden opnieuw getoond bij de eerste start (aanvaarding opnieuw gevraagd).',
      ],
    },
  },
  {
    version: '5.20.0',
    schemaVersion: '2.10.0',
    date: '2026-11-19',
    title: {
      fr: 'Synchronisation incrémentale (delta) : égress Supabase réduit, viable à plusieurs dizaines d’utilisateurs',
      en: 'Incremental (delta) sync: reduced Supabase egress, viable for dozens of users',
      nl: 'Incrementele (delta) synchronisatie: minder Supabase-egress, haalbaar voor tientallen gebruikers',
    },
    highlights: {
      fr: [
        'La synchronisation ne retélécharge plus tout le catalogue et tous les niveaux de stock à chaque fois : elle ne récupère que les lignes modifiées depuis la dernière synchro (filtre updated_at). Une synchro sans changement ne transfère quasiment rien.',
        'Réconciliation complète automatique toutes les 5 minutes et au retour sur l’onglet, pour rattraper les suppressions (que le delta ne voit pas).',
        'IMPORTANT — base de données : exécutez le script SQL mis à jour (dist/install.sql, qui inclut l’étape 23) dans Supabase. Il ajoute les déclencheurs updated_at sur les produits et les niveaux de stock, indispensables au delta. Sans cette étape, l’app bascule automatiquement sur la synchro complète (sûre, mais sans l’économie).',
      ],
      en: [
        'Sync no longer re-downloads the whole catalogue and all stock levels every time: it only fetches rows changed since the last sync (updated_at filter). A sync with no change transfers almost nothing.',
        'Automatic full reconciliation every 5 minutes and when returning to the tab, to catch deletions (which delta cannot see).',
        'IMPORTANT — database: run the updated SQL script (dist/install.sql, which includes step 23) in Supabase. It adds the updated_at triggers on products and stock levels, required by delta. Without this step the app falls back to full sync (safe, but without the saving).',
      ],
      nl: [
        'Synchronisatie downloadt niet langer elke keer de volledige catalogus en alle voorraadniveaus: alleen de rijen die sinds de laatste synchronisatie zijn gewijzigd (updated_at-filter). Een synchronisatie zonder wijziging verstuurt vrijwel niets.',
        'Automatische volledige reconciliatie elke 5 minuten en bij terugkeer naar het tabblad, om verwijderingen op te vangen (die delta niet ziet).',
        'BELANGRIJK — database: voer het bijgewerkte SQL-script (dist/install.sql, met stap 23) uit in Supabase. Het voegt de updated_at-triggers toe op producten en voorraadniveaus, vereist voor delta. Zonder deze stap valt de app terug op volledige synchronisatie (veilig, maar zonder de besparing).',
      ],
    },
  },
  {
    version: '5.19.0',
    schemaVersion: '2.10.0',
    date: '2026-11-18',
    title: {
      fr: 'Synchronisation multi-appareils optimisée : forte baisse du trafic Supabase (egress)',
      en: 'Optimised multi-device sync: large drop in Supabase traffic (egress)',
      nl: 'Geoptimaliseerde multi-apparaatsynchronisatie: sterke daling van Supabase-verkeer (egress)',
    },
    highlights: {
      fr: [
        'Le sondage périodique de synchronisation passe de 6 à 60 secondes : le temps réel assure toujours les mises à jour instantanées entre appareils, le sondage n’est qu’un filet de secours.',
        'Les modifications en rafale (import de produits, panier multi-articles, validations en lot) ne déclenchent plus qu’un seul rechargement regroupé au lieu d’un par ligne.',
        'Objectif : éviter de dépasser les quotas du plan Supabase (egress, journaux) observés lors des tests intensifs, sans changer le fonctionnement visible de l’application.',
      ],
      en: [
        'The periodic sync poll goes from 6 to 60 seconds: realtime still delivers instant cross-device updates, the poll is only a fallback.',
        'Burst changes (product import, multi-item cart, batch approvals) now trigger a single grouped refresh instead of one per row.',
        'Goal: avoid exceeding the Supabase plan quotas (egress, logs) seen during intensive testing, without changing the app’s visible behaviour.',
      ],
      nl: [
        'De periodieke synchronisatiepeiling gaat van 6 naar 60 seconden: realtime levert nog steeds directe updates tussen apparaten, de peiling is enkel een vangnet.',
        'Wijzigingen in bursts (productimport, winkelmand met meerdere artikelen, batchgoedkeuringen) activeren nu één gegroepeerde verversing in plaats van één per rij.',
        'Doel: de Supabase-quota (egress, logs) die tijdens intensief testen werden overschreden vermijden, zonder het zichtbare gedrag van de app te wijzigen.',
      ],
    },
  },
  {
    version: '5.18.0',
    schemaVersion: '2.10.0',
    date: '2026-11-18',
    title: {
      fr: 'Build testeurs : JavaScript obfusqué (protection renforcée, notamment pour l’APK)',
      en: 'Tester build: obfuscated JavaScript (stronger protection, especially for the APK)',
      nl: 'Testersbuild: geobfusceerde JavaScript (sterkere bescherming, vooral voor de APK)',
    },
    highlights: {
      fr: [
        'Le build « testeurs » (VITE_DISTRIBUTION=tester) obfusque désormais tout le JavaScript livré (noms de variables/fonctions et chaînes de caractères rendus illisibles), en plus du retrait des scripts SQL déjà en place.',
        'S’applique automatiquement aux trois cibles construites depuis dist/ : PWA, application de bureau et APK Android — l’APK étant un simple fichier .zip, c’était la cible la plus facile à ouvrir pour un curieux.',
        'Vérification automatique (npm run check:tester-dist) : échoue si l’obfuscation n’a pas tourné ou si javascript-obfuscator n’est pas installé, pour ne jamais livrer un build testeurs non protégé par erreur.',
      ],
      en: [
        'The “tester” build (VITE_DISTRIBUTION=tester) now obfuscates all shipped JavaScript (variable/function names and strings made unreadable), on top of the existing SQL script removal.',
        'Applies automatically to all three targets built from dist/: PWA, desktop app and Android APK — the APK being a plain .zip file, it was the easiest target for a curious person to open.',
        'Automatic check (npm run check:tester-dist): fails if obfuscation did not run or javascript-obfuscator is not installed, so an unprotected tester build is never shipped by mistake.',
      ],
      nl: [
        'De “testers”-build (VITE_DISTRIBUTION=tester) obfusceert nu alle geleverde JavaScript (variabele-/functienamen en tekststrings onleesbaar gemaakt), naast het al bestaande verwijderen van SQL-scripts.',
        'Geldt automatisch voor de drie doelen die uit dist/ worden gebouwd: PWA, desktoptoepassing en Android-APK — de APK is een eenvoudig .zip-bestand en was het makkelijkste doel om te openen voor een nieuwsgierige.',
        'Automatische controle (npm run check:tester-dist): mislukt als de obfuscatie niet is uitgevoerd of javascript-obfuscator niet is geïnstalleerd, zodat er nooit per ongeluk een onbeschermde testersbuild wordt uitgeleverd.',
      ],
    },
  },
  {
    version: '5.17.0',
    schemaVersion: '2.10.0',
    date: '2026-11-18',
    title: {
      fr: 'Version bêta : conditions d’utilisation, protection de l’œuvre et build testeurs sans scripts SQL',
      en: 'Beta version: terms of use, work protection and tester build without SQL scripts',
      nl: 'Bètaversie: gebruiksvoorwaarden, bescherming van het werk en testersbuild zonder SQL-scripts',
    },
    highlights: {
      fr: [
        'Nouvel écran d’acceptation des conditions d’utilisation au premier lancement (propriété intellectuelle, interdiction de distribution, limitation de responsabilité, mention du « Contrat de mise en test – Partenariat TOT Stock »), aussi affiché dans l’installateur Windows et relisible depuis « À propos ».',
        'Pastille « BETA » dans l’en-tête, le menu bureau, l’écran de connexion et « À propos » ; mention © Gontrand NYUNG.',
        'Build « testeurs » (variable VITE_DISTRIBUTION=tester, commande npm run build:tester) : scripts SQL, fonctions Edge et schéma retirés de l’application, de l’installateur et de l’APK ; panneaux « Scripts SQL » et « Fonctions Edge » masqués.',
      ],
      en: [
        'New terms-of-use acceptance screen at first launch (intellectual property, no distribution, limitation of liability, reference to the “Contrat de mise en test – Partenariat TOT Stock”), also shown in the Windows installer and readable from “About”.',
        '“BETA” badge in the header, desktop menu, login screen and “About”; © Gontrand NYUNG notice.',
        '“Tester” build (VITE_DISTRIBUTION=tester, npm run build:tester): SQL scripts, Edge functions and schema removed from the app, installer and APK; “SQL scripts” and “Edge functions” panels hidden.',
      ],
      nl: [
        'Nieuw scherm voor het aanvaarden van de gebruiksvoorwaarden bij de eerste start (intellectuele eigendom, verbod op verspreiding, beperking van aansprakelijkheid, verwijzing naar het “Contrat de mise en test – Partenariat TOT Stock”), ook getoond in het Windows-installatieprogramma en te herlezen onder “Over”.',
        '“BETA”-label in de koptekst, het desktopmenu, het inlogscherm en “Over”; vermelding © Gontrand NYUNG.',
        'Testersbuild (VITE_DISTRIBUTION=tester, npm run build:tester): SQL-scripts, Edge-functies en schema verwijderd uit de app, het installatieprogramma en de APK; panelen “SQL-scripts” en “Edge-functies” verborgen.',
      ],
    },
  },
  {
    version: '5.16.3',
    schemaVersion: '2.10.0',
    date: '2026-11-10',
    title: {
      fr: 'Manuels mis à jour : sorties de stock, commandes, rôles, poste d’impression et application bureau',
      en: 'Updated manuals: stock exits, orders, roles, print station and desktop app',
      nl: 'Bijgewerkte handleidingen: voorraaduitgang, bestellingen, rollen, afdrukstation en desktop-app',
    },
    highlights: {
      fr: [
        'Manuel intégré : nouveaux chapitres sur le magasin de sortie, la règle Logistique, la validation des commandes par seuil et par permission, la duplication de rôle, le poste d’impression et le cadre de fenêtre bureau.',
        'Guide d’exploitation et fiche du poste d’impression mis à jour (scripts 21 et 22, suppression d’un poste, état des postes).',
      ],
      en: [
        'Built-in manual: new chapters on the exit depot, the Logistics rule, order approval by threshold and permission, role duplication, the print station and the desktop window frame.',
        'Operations guide and print station sheet updated (scripts 21 and 22, station deletion, station status).',
      ],
      nl: [
        'Ingebouwde handleiding: nieuwe hoofdstukken over het uitgangsdepot, de Logistiek-regel, bestelgoedkeuring op drempel en recht, rol dupliceren, het afdrukstation en het desktopvenster.',
        'Beheerhandleiding en fiche van het afdrukstation bijgewerkt (scripts 21 en 22, station verwijderen, stationstatus).',
      ],
    },
  },
  {
    version: '5.16.2',
    schemaVersion: '2.10.0',
    date: '2026-11-10',
    title: {
      fr: 'Postes d’impression : état réel, motif d’échec et suppression d’un poste',
      en: 'Print stations: real status, failure reason and station deletion',
      nl: 'Afdrukstations: echte status, foutreden en station verwijderen',
    },
    highlights: {
      fr: [
        'Nouveau panneau « Postes d’impression » : tous les postes avec leur état réel (en ligne / hors ligne), dernière activité et demandes en attente.',
        'Bouton « Supprimer ce poste » (propriétaire ou administrateur) avec la fonction SQL delete_print_station (script 08).',
        'Le motif de l’échec s’affiche sur les demandes en échec et le badge du poste reflète l’état réel du serveur.',
      ],
      en: [
        'New "Print stations" panel: every station with its real status (online / offline), last activity and pending jobs.',
        '"Delete this station" button (owner or administrator) backed by the delete_print_station SQL function (script 08).',
        'The failure reason is shown on failed jobs and the station badge reflects the real server status.',
      ],
      nl: [
        'Nieuw paneel "Afdrukstations": alle stations met echte status (online / offline), laatste activiteit en openstaande opdrachten.',
        'Knop "Dit station verwijderen" (eigenaar of beheerder) met de SQL-functie delete_print_station (script 08).',
        'De foutreden wordt getoond bij mislukte opdrachten en de statusbadge weerspiegelt de echte serverstatus.',
      ],
    },
  },
  {
    version: '5.16.1',
    schemaVersion: '2.10.0',
    date: '2026-11-10',
    title: {
      fr: 'Validation des commandes par permission, duplication de rôle, cadre de fenêtre moderne & poste d’impression permanent',
      en: 'Permission-based order approval, role duplication, modern window frame & always-on print station',
      nl: 'Bestelgoedkeuring op basis van rechten, rol dupliceren, modern venster & permanent afdrukstation',
    },
    highlights: {
      fr: [
        'La validation des commandes ne dépend plus d’un numéro de rôle : seules la permission « Valider ou Refuser une Commande » (et les responsables de département ou de chantier) comptent, avec contrôle du seuil côté serveur.',
        'Bouton « Dupliquer » pour créer un rôle à partir d’un rôle existant sans repartir de zéro.',
        'Cadre de fenêtre desktop moderne (barre de titre intégrée, menu ☰), panneau latéral de l’inventaire sans fiche modale superposée et poste d’impression actif en arrière-plan.',
      ],
      en: [
        'Order approval no longer depends on a role number: only the "Approve or reject an order" permission (and department or project managers) counts, with server-side threshold enforcement.',
        '"Duplicate" button to create a role from an existing one without starting from scratch.',
        'Modern desktop window frame (integrated title bar, ☰ menu), inventory side panel without a stacked modal, and print station running in the background.',
      ],
      nl: [
        'Bestelgoedkeuring hangt niet meer af van een rolnummer: alleen het recht "Bestelling goedkeuren of weigeren" (en afdelings- of projectverantwoordelijken) telt, met drempelcontrole aan serverzijde.',
        'Knop "Dupliceren" om een rol te maken op basis van een bestaande rol.',
        'Modern desktopvenster (geïntegreerde titelbalk, ☰-menu), zijpaneel van de voorraad zonder gestapelde modal en afdrukstation dat op de achtergrond actief blijft.',
      ],
    },
  },
  {
    version: '5.16.0',
    schemaVersion: '2.10.0',
    date: '2026-11-14',
    title: {
      fr: 'Notifications lues par utilisateur, cartes commandes annulées/refusées & préparateurs limités à leurs dépôts',
      en: 'Per-user read notifications, cancelled/rejected order cards & preparers restricted to their depots',
      nl: 'Gelezen meldingen per gebruiker, kaarten voor geannuleerde/geweigerde bestellingen & orderpickers beperkt tot hun depots',
    },
    highlights: {
      fr: [
        'Notifications « lues » synchronisées par utilisateur (table core_notification_dismissals, RPC dismiss_notifications et clear_my_dismissals) avec repli hors-ligne local par compte et réapparition automatique si le statut de la commande évolue.',
        'Bouton « ✕ Marquer comme lue » sur chaque carte, « Tout marquer comme lu » dans l’en-tête et « Réinitialiser ma cloche » en pied de panneau.',
        'Cartes distinctes par type de notification (icône XCircle rose/ambre, numéro, motif et auteur pour les commandes annulées ou refusées, avec expiration automatique au-delà de 7 jours).',
        'Règle stricte des dépôts d’un préparateur (union allowed_depots ∪ stk_depot_holders, aucun dépôt si vide hors rôles 0/1) et alerte orange « Aucun dépôt attribué » sur la fiche utilisateur.',
      ],
      en: [
        'Per-user synchronized read notifications (core_notification_dismissals table, dismiss_notifications and clear_my_dismissals RPCs) with per-user offline fallback and automatic reappearance when order status changes.',
        '"✕ Mark as read" button on every card, "Mark all as read" in the header, and "Reset my bell" in the footer.',
        'Distinct cards per notification type (rose/amber XCircle icon, order number, reason, and author for cancelled or rejected orders, with automatic 7-day expiry).',
        'Strict preparer depot rule (union allowed_depots ∪ stk_depot_holders, no depots when empty for non-admin roles) and orange "No depot assigned" warning on user profiles.',
      ],
      nl: [
        'Per gebruiker gesynchroniseerde gelezen meldingen (tabel core_notification_dismissals, RPC’s dismiss_notifications en clear_my_dismissals) met lokale offline terugval per account en automatische terugkeer bij statuswijziging.',
        'Knop "✕ Markeren als gelezen" op elke kaart, "Alles markeren als gelezen" in de koptekst en "Mijn bel herstellen" in de voettekst.',
        'Onderscheidende kaarten per meldingstype (roze/amber XCircle-icoon, bestelnummer, reden en auteur voor geannuleerde of geweigerde bestellingen, met automatische vervaldatum na 7 dagen).',
        'Strikte depotregel voor orderpickers (vereniging allowed_depots ∪ stk_depot_holders, geen depots indien leeg voor niet-beheerders) en oranje waarschuwing "Geen depot toegewezen" op het gebruikersprofiel.',
      ],
    },
  },
  {
    version: '5.15.0',
    schemaVersion: '2.9.0',
    date: '2026-11-13',
    title: {
      fr: 'Sécurité clé Supabase, déconnexion automatique garantie, notifications ciblées & traçabilité des commandes',
      en: 'Supabase key security, guaranteed auto-logout, targeted notifications & order traceability',
      nl: 'Supabase-sleutelbeveiliging, gegarandeerde auto-uitlog, gerichte meldingen & besteltraceerbaarheid',
    },
    highlights: {
      fr: [
        'Lien « Mot de passe oublié ? » repositionné sous le champ mot de passe (zone tactile ≥ 44 px) et masquage définitif de la clé anon/publishable une fois la base connectée (remplacement protégé par PIN/mot de passe, rôle 0/1 et QR auto-masqué après 60 s).',
        'Déconnexion automatique obligatoire par horodatage (plafond société security_max_idle_minutes, immunisée contre la mise en veille, la caméra QR et le WakeLock, avec arrêt automatique des flux caméra).',
        'Notifications ciblées par identifiant utilisateur (préparateurs du dépôt, demandeur, enleveur désigné, destinataires de transfert) et préférences individuelles par type.',
        'Traçabilité complète du cycle de vie des commandes (création, prise en charge, lignes préparées, retrait, délégation/transfert d’enlèvement, annulation) dans les fiches commandes, le journal d’audit et les rapports.',
      ],
      en: [
        '"Forgot password?" link moved below the password field (≥ 44 px touch target) and permanent masking of the anon/publishable key once connected (replacement gated by PIN/password, role 0/1, and 60s auto-hidden config QR).',
        'Mandatory timestamp-based inactivity auto-logout (company ceiling security_max_idle_minutes, immune to sleep/background tabs, QR camera, and WakeLock, with automatic camera stream shutdown).',
        'Targeted notifications by user ID (depot preparers, requester, designated collector, transfer recipients) and per-type user preferences.',
        'Full order lifecycle traceability (creation, claim, prepared lines, pickup, pickup delegation/transfer, cancellation) across order details, audit log, and reports.',
      ],
      nl: [
        'Link "Wachtwoord vergeten?" verplaatst onder het wachtwoordveld (aanraakzone ≥ 44 px) en permanente maskering van de anon/publishable-sleutel na verbinding (vervanging beveiligd met PIN/wachtwoord, rol 0/1 en QR automatisch verborgen na 60 s).',
        'Verplichte automatische uitlog op basis van tijdstempel (bedrijfsplafond security_max_idle_minutes, ongevoelig voor slaapstand, QR-camera en WakeLock, met automatische uitschakeling van camerastreams).',
        'Gerichte meldingen op gebruikers-ID (depotvoorbereiders, aanvrager, aangewezen afhaler, overdrachtontvangers) en individuele voorkeuren per type.',
        'Volledige traceerbaarheid van de bestelcyclus (aanmaak, toewijzing, gepickte regels, afhaling, overdracht van afhaling, annulering) in bestelfiches, auditlogboek en rapporten.',
      ],
    },
  },
  {
    version: '5.14.0',
    schemaVersion: '2.8.0',
    date: '2026-11-12',
    title: {
      fr: 'Réinitialisation du mot de passe par code à 6 chiffres & correctifs Desktop / Licence',
      en: '6-digit code password reset & Desktop / License fixes',
      nl: 'Wachtwoordherstel via 6-cijferige code & Desktop / Licentie-correcties',
    },
    highlights: {
      fr: [
        'Fonction Edge dédiée APP_TOT-Stock_password-reset avec code à usage unique à 6 chiffres (valable 15 min, anti-bruteforce, révocation des sessions actives et journal d’audit immuable).',
        'Envoi d’un code de réinitialisation par e-mail depuis l’écran Utilisateurs & Rôles (rôles 0/1 ou perm_manage_users).',
        'Pont IPC presse-papiers Desktop (clipboard-sanitized-write) et utilitaire unifié copyToClipboard avec repli automatique.',
        'Validation stricte de la saisie de clé de licence et préservation des quotas signés en cas d’indisponibilité réseau du serveur de synchronisation.',
      ],
      en: [
        'Dedicated APP_TOT-Stock_password-reset Edge Function with 6-digit one-time code (15-min validity, anti-bruteforce, active session revocation, and immutable audit trail).',
        'Admin-initiated password reset code email from Users & Roles (roles 0/1 or perm_manage_users).',
        'Desktop clipboard IPC bridge (clipboard-sanitized-write) and unified copyToClipboard helper with automatic fallback.',
        'Strict license key input validation and preservation of signed license quotas when synchronization is temporarily unreachable.',
      ],
      nl: [
        'Speciale APP_TOT-Stock_password-reset Edge-functie met 6-cijferige eenmalige code (15 min geldig, anti-bruteforce, intrekken van actieve sessies en onveranderlijk auditlogboek).',
        'Verzenden van een herstelcode per e-mail door beheerders vanuit Gebruikers & Rollen (rollen 0/1 of perm_manage_users).',
        'Desktop klembord IPC-brug (clipboard-sanitized-write) en uniforme copyToClipboard-hulpfunctie met automatische terugval.',
        'Strikte validatie van licentiesleutelinvoer en behoud van ondertekende licentiequota bij tijdelijke onbereikbaarheid van de synchronisatieserver.',
      ],
    },
  },
  {
    version: '5.13.0',
    schemaVersion: '2.7.0',
    date: '2026-11-11',
    title: {
      fr: 'Listes déroulantes avec recherche instantanée (SearchableSelect) & correctifs v54b',
      en: 'Searchable Dropdowns (SearchableSelect) & v54b Fixes',
      nl: 'Keuzelijsten met directe zoekfunctie (SearchableSelect) & v54b-correcties',
    },
    highlights: {
      fr: [
        'Composant unique SearchableSelect remplaçant toutes les listes déroulantes de l’application (Desktop & Mobile) avec filtrage instantané insensible à la casse et aux accents, multi-mots, navigation clavier (↑/↓, Entrée, Échap) et mémorisation des 3 derniers dépôts.',
        'Correction de l’affichage de la licence dans « À propos » via getSavedLicense() et enforceSignedLicenseQuotasSync() (suppression de tot_stock_license_status_v1).',
        'Message explicite « Script SQL non à jour — exécutez install_v54.sql » lorsque search_login_logs est absent du cache de schéma.',
        'Normalisation systématique String(depot.id) entre stk_depots.id (bigint) et stk_depot_holders / stk_transfers.',
      ],
      en: [
        'Unified SearchableSelect component replacing all dropdowns across Desktop & Mobile with instant case- and accent-insensitive multi-word filtering, keyboard navigation (↑/↓, Enter, Escape), and 3-recent-depots memory.',
        'Fixed license display in the "About" panel using getSavedLicense() and enforceSignedLicenseQuotasSync() (removed tot_stock_license_status_v1).',
        'Clear message "SQL script outdated — run install_v54.sql" when search_login_logs is missing from schema cache.',
        'Consistent String(depot.id) normalization between stk_depots.id (bigint) and stk_depot_holders / stk_transfers.',
      ],
      nl: [
        'Uniform SearchableSelect-component dat alle keuzelijsten op Desktop & Mobiel vervangt met directe hoofdletter- en accentongevoelige zoekfunctie, toetsenbordnavigatie en onthouden van de 3 laatst gebruikte depots.',
        'Correcte weergave van de licentie in "Over" via getSavedLicense() en enforceSignedLicenseQuotasSync() (tot_stock_license_status_v1 verwijderd).',
        'Duidelijke melding "SQL-script verouderd — voer install_v54.sql uit" wanneer search_login_logs ontbreekt in de schemacache.',
        'Consistente String(depot.id)-normalisatie tussen stk_depots.id (bigint) en stk_depot_holders / stk_transfers.',
      ],
    },
  },
  {
    version: '5.12.0',
    schemaVersion: '2.7.0',
    date: '2026-11-10',
    title: {
      fr: 'Transferts validés à la réception, responsables de dépôt & droits fins',
      en: 'Validated Stock Transfers on Receipt, Depot Holders & Granular Permissions',
      nl: 'Gevalideerde overdrachten bij ontvangst, depotverantwoordelijken & fijne rechten',
    },
    highlights: {
      fr: [
        'Responsables multiples par dépôt (stk_depot_holders : envoi can_send et réception can_receive séparés) configurables dans la fiche dépôt.',
        'Workflow de transfert en 2 étapes avec séparation des tâches : send_stock_transfer (IN_TRANSIT), receive_stock_transfer ligne par ligne (RECEIVED, PARTIALLY_RECEIVED, REJECTED, AWAITING_SENDER), confirmation/contestation expéditeur et arbitrage des litiges (DISPUTED).',
        'Suivi « En transit : N » sur la fiche article, alerte visuelle > 48 h (list_overdue_transfers) et badge temps réel.',
        '3 nouvelles permissions fines (perm_stock_transfer_store, perm_stock_receive_all, perm_report_stock_levels) et RPC get_stock_levels_report.',
      ],
      en: [
        'Multiple holders per depot (stk_depot_holders: separate can_send and can_receive rights) configurable in the depot form.',
        'Two-step transfer workflow with segregation of duties: send_stock_transfer (IN_TRANSIT), line-by-line receive_stock_transfer (RECEIVED, PARTIALLY_RECEIVED, REJECTED, AWAITING_SENDER), sender confirmation/dispute, and dispute resolution (DISPUTED).',
        '"In transit: N" indicator on product details, > 48h overdue highlight (list_overdue_transfers), and real-time badge.',
        '3 new granular permissions (perm_stock_transfer_store, perm_stock_receive_all, perm_report_stock_levels) and get_stock_levels_report RPC.',
      ],
      nl: [
        'Meerdere verantwoordelijken per depot (stk_depot_holders: gescheiden verzend- en ontvangstrechten) instelbaar in het depotformulier.',
        'Overdrachtsworkflow in 2 stappen met functiescheiding: send_stock_transfer (IN_TRANSIT), regel-voor-regel receive_stock_transfer (RECEIVED, PARTIALLY_RECEIVED, REJECTED, AWAITING_SENDER), bevestiging/betwisting door verzender en geschillenbeslechting (DISPUTED).',
        '"In transit: N"-indicator op de productfiche, > 48u vertragingsmarkering (list_overdue_transfers) en realtime badge.',
        '3 nieuwe fijne machtigingen (perm_stock_transfer_store, perm_stock_receive_all, perm_report_stock_levels) en get_stock_levels_report RPC.',
      ],
    },
  },
  {
    version: '5.11.0',
    schemaVersion: '2.6.0',
    date: '2026-11-09',
    title: {
      fr: 'Journal d’audit serveur complet, immuabilité & suivi des connexions',
      en: 'Complete Server Audit Trail, Immutability & Login Monitoring',
      nl: 'Volledig Serverauditlogboek, Onveranderlijkheid & Aanmeldingsbewaking',
    },
    highlights: {
      fr: [
        'Triggers PostgreSQL automatiques sur 13 tables sensibles (diff ancienne -> nouvelle valeur dans meta.changes et masquage systématique des secrets en ***).',
        'Immuabilité stricte côté serveur (UPDATE et DELETE directs bloqués sur core_audit_logs et core_login_logs ; purge >= 90 jours réservée au Super Administrateur rôle 0).',
        'Suivi complet des connexions (LOGIN_SUCCESS, LOGOUT, SESSION_RESTORED limité à 1/h par appareil, LOGIN_FAILED sans secret) et alerte sur échecs répétés (>= 5).',
        'Nouvel écran « Journal d’audit » (Desktop + Mobile) avec filtres, panneau de différences avant/après, export CSV journalisé et double confirmation de purge.',
      ],
      en: [
        'Automatic PostgreSQL triggers on 13 sensitive tables (old -> new value diff in meta.changes and automatic secret masking as ***).',
        'Strict server-side immutability (direct UPDATE and DELETE blocked on core_audit_logs and core_login_logs; >= 90-day purge restricted to Super Admin role 0).',
        'Comprehensive login tracking (LOGIN_SUCCESS, LOGOUT, SESSION_RESTORED throttled to 1/hr per device, secret-free LOGIN_FAILED) and repeated failure alerts (>= 5).',
        'New "Audit Log" screen (Desktop + Mobile) with filters, before/after diff panel, audited CSV export, and double-confirmation purge.',
      ],
      nl: [
        'Automatische PostgreSQL-triggers op 13 gevoelige tabellen (oud -> nieuw verschil in meta.changes en automatische geheimmaskering als ***).',
        'Strikte server-side onveranderlijkheid (directe UPDATE en DELETE geblokkeerd op core_audit_logs en core_login_logs; >= 90 dagen wissen alleen voor Super Admin rol 0).',
        'Volledige aanmeldingsregistratie (LOGIN_SUCCESS, LOGOUT, SESSION_RESTORED max 1/uur per apparaat, LOGIN_FAILED zonder geheim) en melding bij herhaalde fouten (>= 5).',
        'Nieuw scherm "Auditlogboek" (Desktop + Mobiel) met filters, voor/na-verschilpaneel, gelogde CSV-export en dubbele bevestiging voor wissen.',
      ],
    },
  },
  {
    version: '5.10.0',
    schemaVersion: '2.5.0',
    date: '2026-11-08',
    title: {
      fr: 'Rapports Desktop (CSV / PDF / E-mail) & Recherche serveur Commandes / Mouvements',
      en: 'Desktop Reports (CSV / PDF / Email) & Server Search for Orders / Movements',
      nl: 'Desktop Rapporten (CSV / PDF / E-mail) & Serverzoekopdracht Bestellingen / Bewegingen',
    },
    highlights: {
      fr: [
        'Fenêtre locale par défaut de 7 jours (+ commandes actives) et recherche serveur paginée sur toute la base (search_material_orders & search_stock_movements).',
        'Nouvelle page Desktop « Rapports » avec générateurs partagés, Rapport Commandes et Rapport Mouvements.',
        'Exports CSV (UTF-8 avec BOM, séparateur ;) et PDF client (jsPDF + autoTable) avec en-tête société, filtres et totaux.',
        'Envoi de rapports par e-mail avec pièces jointes CSV/PDF en base64 (application rpt, validation serveur stricte et limite 3 Mo).',
      ],
      en: [
        'Default 7-day local window (+ active orders) and paginated full-database server search (search_material_orders & search_stock_movements).',
        'New Desktop "Reports" page with shared generators, Orders Report, and Movements Report.',
        'CSV (UTF-8 with BOM, ; separator) and client-side PDF (jsPDF + autoTable) exports with company header, filters, and totals.',
        'Email report dispatch with base64 CSV/PDF attachments (app rpt, strict server validation, and 3 MB limit).',
      ],
      nl: [
        'Standaard lokaal venster van 7 dagen (+ actieve bestellingen) en gepagineerde serverzoekopdracht (search_material_orders & search_stock_movements).',
        'Nieuwe Desktop-pagina "Rapporten" met gedeelde generatoren, Bestellingenrapport en Bewegingenrapport.',
        'CSV- (UTF-8 met BOM, ;-scheidingsteken) en client-side PDF-exports (jsPDF + autoTable) met bedrijfsnaam, filters en totalen.',
        'Rapportverzending per e-mail met base64 CSV/PDF-bijlagen (app rpt, strikte servervalidatie en 3 MB limiet).',
      ],
    },
  },
  {
    version: '5.9.1',
    schemaVersion: '2.4.1',
    date: '2026-11-07',
    title: {
      fr: 'Fournisseur Microsoft 365 (Graph OAuth2), mailing multi-fournisseurs & À propos complet',
      en: 'Microsoft 365 (Graph OAuth2) provider, multi-provider mailing & complete About page',
      nl: 'Microsoft 365 (Graph OAuth2) provider, multi-provider e-mail & volledige Over-pagina',
    },
    highlights: {
      fr: [
        'Nouveau fournisseur « Microsoft 365 (Graph) — recommandé pour Outlook » (OAuth2 client_credentials, Mail.Send, alerte d’expiration du secret 30 j avant).',
        'Comptes d’envoi multi-fournisseurs (Brevo, Resend, SendGrid, Mailgun, Postmark, Mailjet, Microsoft 365 Graph et SMTP) et expéditeur dédié par application (stk, hab, rpt, tools).',
        'Journal des envois (core_mail_log) fiabilisé (sender_email, user_id, limite 30/h), Vault obligatoire sans table en clair et erreurs Edge détaillées avec code HTTP.',
        'Page « À propos » complète (versions app/schéma attendu/réel, licence, fonctions Edge, chiffrement local, diagnostic copiable sans secret).',
      ],
      en: [
        'New "Microsoft 365 (Graph) — recommended for Outlook" provider (OAuth2 client_credentials, Mail.Send, 30-day secret expiration warning).',
        'Multi-provider mail accounts (Brevo, Resend, SendGrid, Mailgun, Postmark, Mailjet, Microsoft 365 Graph, and SMTP) and per-app sender (stk, hab, rpt, tools).',
        'Reliable mail dispatch log (core_mail_log: sender_email, user_id, 30/hr rate limit), mandatory Vault encryption, and detailed Edge errors with HTTP status.',
        'Complete "About" page (app/expected/actual schema versions, license, Edge functions, local encryption, secret-free diagnostic copy).',
      ],
      nl: [
        'Nieuwe provider "Microsoft 365 (Graph) — aanbevolen voor Outlook" (OAuth2 client_credentials, Mail.Send, waarschuwing 30 dagen vóór vervaldatum geheim).',
        'Multi-provider verzendaccounts (Brevo, Resend, SendGrid, Mailgun, Postmark, Mailjet, Microsoft 365 Graph en SMTP) en afzender per applicatie (stk, hab, rpt, tools).',
        'Betrouwbaar verzendlogboek (core_mail_log: sender_email, user_id, 30/uur limiet), verplichte Vault-versleuteling en gedetailleerde Edge-foutmeldingen met HTTP-code.',
        'Volledige pagina "Over" (app-/verwachte/werkelijke schemaversies, licentie, Edge-functies, lokale versleuteling, diagnostiek zonder geheimen).',
      ],
    },
  },
  {
    version: '5.8.0',
    schemaVersion: '2.3.0',
    date: '2026-11-06',
    title: {
      fr: 'Transfert de matériel entre dépôts par lot (multi-articles)',
      en: 'Multi-item batch stock transfer between depots',
      nl: 'Batch-materiaaloverdracht tussen depots (meerdere artikelen)',
    },
    highlights: {
      fr: [
        'RPC transactionnelle tout-ou-rien transfer_stock_batch (1 à 200 lignes, idempotente sur batch_id).',
        'Fenêtre de transfert multi-articles avec échange rapide ⇄, scan code-barres et import depuis le panier.',
        'File d’attente hors-ligne RPC_STOCK_TRANSFER_BATCH et regroupement visuel des lots dans les mouvements.',
      ],
      en: [
        'All-or-nothing transactional RPC transfer_stock_batch (1 to 200 lines, idempotent on batch_id).',
        'Multi-item transfer modal with quick depot swap ⇄, barcode scan, and cart import.',
        'Offline queue RPC_STOCK_TRANSFER_BATCH and visual batch grouping in movement history.',
      ],
      nl: [
        'Transactionele alles-of-niets RPC transfer_stock_batch (1 tot 200 regels, idempotent op batch_id).',
        'Overdrachtsvenster voor meerdere artikelen met snelle depotwissel ⇄, barcodescan en winkelwagenimport.',
        'Offline wachtrij RPC_STOCK_TRANSFER_BATCH en visuele groepering van batches in bewegingen.',
      ],
    },
  },
  {
    version: '5.7.0',
    schemaVersion: '2.2.0',
    date: '2026-11-06',
    title: {
      fr: 'Préférences utilisateur en base & sécurité des données locales',
      en: 'Database user preferences & local data security',
      nl: 'Gebruikersvoorkeuren in database & lokale gegevensbeveiliging',
    },
    highlights: {
      fr: [
        'Synchronisation des préférences d’interface entre appareils via core_user_preferences.',
        'Chiffrement local AES-GCM 256 (WebCrypto PBKDF2 / coffre natif) des données hors-ligne sensibles.',
        'Rejet strict des clés secrètes service_role côté navigateur et durcissement CSP.',
      ],
      en: [
        'Cross-device UI preferences synchronization via core_user_preferences.',
        'AES-GCM 256 local encryption (WebCrypto PBKDF2 / native vault) for sensitive offline data.',
        'Strict browser-side rejection of service_role secret keys and CSP hardening.',
      ],
      nl: [
        'Synchronisatie van UI-voorkeuren tussen apparaten via core_user_preferences.',
        'Lokale AES-GCM 256-versleuteling (WebCrypto PBKDF2 / native kluis) voor gevoelige offline gegevens.',
        'Strikte weigering van service_role-geheime sleutels in de browser en CSP-versterking.',
      ],
    },
  },
] as const;

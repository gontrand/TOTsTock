import React from 'react';
import { Boxes, ScanLine, Warehouse, WifiOff, BarChart3 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { tr } from '../i18n/dutchTranslator';
import { Header } from './Header';
import { LoginWelcomeScreen } from './LoginWelcomeScreen';
import { LoginConveyorAnimation } from './LoginConveyorAnimation';

/**
 * Écran de connexion pour l'interface bureau (fenêtre large) :
 * panneau de présentation à gauche, carte de connexion centrée à droite, en-tête pleine largeur.
 * Remplace le cadre « téléphone » de 480 px qui laissait l'écran presque vide.
 */
export const DesktopLoginScreen: React.FC = () => {
  const { appLogoUrl, t, language } = useApp();

  const features = [
    {
      icon: ScanLine,
      title: tr(language, 'Scan rapide', 'Fast scanning', 'Snel scannen'),
      text: tr(
        language,
        'Codes-barres et QR codes lus par la caméra, avec saisie manuelle en secours.',
        'Barcodes and QR codes read by the camera, with manual entry as a fallback.',
        'Barcodes en QR-codes gelezen met de camera, met handmatige invoer als back-up.'
      ),
    },
    {
      icon: Warehouse,
      title: tr(language, 'Multi-dépôts', 'Multiple depots', 'Meerdere depots'),
      text: tr(
        language,
        'Stock, transferts et inventaires par dépôt, avec droits par utilisateur.',
        'Stock, transfers and inventories per depot, with per-user permissions.',
        'Voorraad, overboekingen en inventarissen per depot, met rechten per gebruiker.'
      ),
    },
    {
      icon: WifiOff,
      title: tr(language, 'Hors ligne', 'Offline', 'Offline'),
      text: tr(
        language,
        'Travaillez sans réseau : la synchronisation reprend automatiquement.',
        'Work without a network: synchronisation resumes automatically.',
        'Werk zonder netwerk: de synchronisatie hervat automatisch.'
      ),
    },
    {
      icon: BarChart3,
      title: tr(language, 'Rapports', 'Reports', 'Rapporten'),
      text: tr(
        language,
        'Mouvements, historique et exports pour piloter votre stock.',
        'Movements, history and exports to steer your stock.',
        'Bewegingen, historiek en exports om uw voorraad te sturen.'
      ),
    },
  ];

  return (
    <div
      data-testid="desktop-login-screen"
      className="min-h-screen w-full flex flex-col bg-[#f8fafc] dark:bg-[#0b1120] text-slate-900 dark:text-slate-100 transition-colors duration-200"
    >
      <Header />
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1.1fr_1fr]">
        <aside className="hidden lg:flex flex-col justify-center gap-8 px-12 xl:px-20 py-12 bg-gradient-to-br from-orange-500 via-orange-500 to-amber-600 text-white">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-2xl bg-white p-2 shadow-lg flex items-center justify-center">
              <img src={appLogoUrl} alt="TOT Logo" className="w-full h-full object-contain" />
            </div>
            <div>
              <div className="text-3xl font-black tracking-tight">TOT Stock</div>
              <div className="text-sm font-extrabold uppercase tracking-wider text-white/85">
                {t('login_edition')}
              </div>
            </div>
          </div>
          <p className="text-lg font-semibold leading-snug max-w-xl text-white/95">
            {tr(
              language,
              'Suivez votre stock, vos dépôts et vos mouvements, au bureau comme sur le terrain.',
              'Track your stock, depots and movements, at the desk or in the field.',
              'Volg uw voorraad, depots en bewegingen, op kantoor en in het veld.'
            )}
          </p>
          <LoginConveyorAnimation />
          <ul className="grid grid-cols-1 xl:grid-cols-2 gap-4 max-w-3xl">
            {features.map(({ icon: Icon, title, text }) => (
              <li key={title} className="rounded-2xl bg-white/12 backdrop-blur-sm border border-white/25 p-4">
                <div className="flex items-center gap-2 font-extrabold text-sm">
                  <Icon className="w-4 h-4" />
                  {title}
                </div>
                <p className="mt-1 text-xs leading-snug text-white/90">{text}</p>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-2 text-xs font-bold text-white/80">
            <Boxes className="w-4 h-4" />
            Track Our sTock
          </div>
        </aside>

        <main className="flex items-center justify-center p-6 sm:p-10">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 shadow-xl">
            <LoginWelcomeScreen embedded />
          </div>
        </main>
      </div>
    </div>
  );
};

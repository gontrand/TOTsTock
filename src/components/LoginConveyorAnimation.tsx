import React from 'react';
import { useApp } from '../context/AppContext';
import { tr } from '../i18n/dutchTranslator';

/**
 * Animation décorative de l'écran de connexion bureau : un tapis roulant sur lequel défilent des cartons
 * (entrée, transfert, commande, retrait). CSS pur, aucune donnée réelle, ne garde que son défilement lent si l'utilisateur
 * demande de réduire les animations (le rebond est coupé).
 */
const CSS = `
.tot-cv{position:relative;width:100%;max-width:560px;height:210px;border-radius:20px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.25);overflow:hidden}
.tot-cv-st{position:absolute;top:18px;width:20%;text-align:center;font-size:11px;font-weight:800;letter-spacing:.05em;text-transform:uppercase}
.tot-cv-st span{display:block;font-size:20px;margin-bottom:2px}
.tot-cv-st:after{content:"";display:block;margin:6px auto 0;width:2px;height:34px;background:rgba(255,255,255,.55)}
.tot-cv-belt{position:absolute;left:0;right:0;top:148px;height:16px;border-radius:3px;background:repeating-linear-gradient(90deg,rgba(255,255,255,.75) 0 14px,rgba(255,255,255,.35) 14px 28px);animation:tot-cv-belt 1s linear infinite}
.tot-cv-rail{position:absolute;left:0;right:0;top:164px;height:6px;background:rgba(0,0,0,.18)}
.tot-cv-pk{position:absolute;top:92px;width:96px;margin-left:-48px;left:-20%;text-align:center;animation:tot-cv-run 10s linear infinite}
.tot-cv-tag{display:inline-block;font-size:11px;font-weight:900;color:#9a3412;background:#fff;border-radius:8px;padding:4px 8px;box-shadow:0 4px 10px rgba(0,0,0,.2);margin-bottom:5px;white-space:nowrap}
.tot-cv-box{margin:0 auto;width:54px;height:48px;filter:drop-shadow(0 5px 6px rgba(0,0,0,.3));animation:tot-cv-bob .5s ease-in-out infinite alternate}
.tot-cv-box svg{width:100%;height:100%}
.tot-cv-p2{animation-delay:-2.5s}.tot-cv-p3{animation-delay:-5s}.tot-cv-p4{animation-delay:-7.5s}
.tot-cv-cap{position:absolute;left:0;right:0;bottom:12px;text-align:center;font-size:12px;font-weight:800;letter-spacing:.05em;opacity:.9;padding:0 8px}
@keyframes tot-cv-belt{to{background-position:28px 0}}
@keyframes tot-cv-run{from{left:-10%}to{left:110%}}
@keyframes tot-cv-bob{to{transform:translateY(-2px)}}
/* v5.28.1 : animation décorative lente — seul le petit rebond des cartons est coupé si l'OS demande moins d'animations (Windows « Afficher les animations » désactivé figeait tout) */
@media (prefers-reduced-motion:reduce){.tot-cv-box{animation:none}}
`;

const CardboardBox: React.FC = () => (
  <svg viewBox="0 0 40 36" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect x="3" y="14" width="34" height="20" rx="2" fill="#c98a4b" />
    <rect x="0" y="6" width="40" height="9" rx="2" fill="#deaa6e" />
    <rect x="16" y="6" width="8" height="15" fill="#f3d9a4" />
    <rect x="6" y="24" width="10" height="6" rx="1" fill="#fff" opacity=".9" />
    <path d="M3 14h34" stroke="#a96f36" strokeWidth="1" />
  </svg>
);

export const LoginConveyorAnimation: React.FC = () => {
  const { language } = useApp();
  const stations = [
    { icon: '↓', label: tr(language, 'Réception', 'Receiving', 'Ontvangst'), left: '2%' },
    { icon: '⇄', label: tr(language, 'Transfert', 'Transfer', 'Overdracht'), left: '27%' },
    { icon: '▤', label: tr(language, 'Préparation', 'Picking', 'Orderpicken'), left: '52%' },
    { icon: '↑', label: tr(language, 'Expédition', 'Shipping', 'Verzending'), left: '77%' },
  ];
  const tags = [
    tr(language, '+24 Entrée', '+24 In', '+24 In'),
    'A → B',
    tr(language, 'Cmd #1042', 'Order #1042', 'Order #1042'),
    tr(language, '−3 Retrait', '−3 Out', '−3 Uit'),
  ];

  return (
    <div className="tot-cv" data-testid="login-conveyor-animation" aria-hidden="true">
      <style>{CSS}</style>
      {stations.map((s) => (
        <div key={s.label} className="tot-cv-st" style={{ left: s.left }}>
          <span>{s.icon}</span>
          {s.label}
        </div>
      ))}
      <div className="tot-cv-belt" />
      <div className="tot-cv-rail" />
      {tags.map((tag, i) => (
        <div key={tag} className={`tot-cv-pk tot-cv-p${i + 1}`}>
          <span className="tot-cv-tag">{tag}</span>
          <div className="tot-cv-box">
            <CardboardBox />
          </div>
        </div>
      ))}
      <div className="tot-cv-cap">
        {tr(
          language,
          "Chaque mouvement est tracé, de l'entrée à la sortie",
          'Every movement is tracked, from entry to exit',
          'Elke beweging wordt gevolgd, van ingang tot uitgang'
        )}
      </div>
    </div>
  );
};

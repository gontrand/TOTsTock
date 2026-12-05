import React, { useEffect, useMemo, useState } from 'react';
import { X, Download, AlertTriangle, Loader2 } from 'lucide-react';
import { tr } from '../i18n/dutchTranslator';
import { useApp } from '../context/AppContext';
import { formatCurrency } from '../utils/crypto';
import {
  computeProjectCosts,
  buildProjectCostCsv,
  type CostLine,
} from '../services/projectCostAnalysis';
import type { Project, StockMovement } from '../types';

/**
 * v5.28.10 — Analyse des coûts d'un chantier (sorties − retours), depuis « Départements & chantiers ».
 * Accès : permission `perm_project_cost_analysis` ET `perm_prod_view_price` (vérifiées par l'appelant).
 */
export const ProjectCostAnalysisPanel: React.FC<{ project: Project; onClose: () => void }> = ({ project, onClose }) => {
  const { language, products, subCategories, fetchProjectCostMovements } = useApp();
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<StockMovement[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  useEffect(() => {
    let alive = true;
    setLoading(true);
    fetchProjectCostMovements(project.project_number).then((res) => {
      if (!alive) return;
      setRows(res.rows);
      setNotice(
        res.error ||
          (res.truncated
            ? tr(language, 'Plus de 20 000 mouvements : résultat tronqué.', 'More than 20,000 movements: result truncated.', 'Meer dan 20.000 bewegingen: resultaat afgekapt.')
            : null)
      );
      setLoading(false);
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.project_number]);

  const result = useMemo(
    () =>
      computeProjectCosts({
        projectNumber: project.project_number,
        movements: rows,
        products,
        subCategories,
        filter: { from, to },
      }),
    [rows, products, subCategories, project.project_number, from, to]
  );

  const exportCsv = () => {
    const blob = new Blob([buildProjectCostCsv(result)], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `couts-chantier-${String(project.project_number).replace(/[^\w-]+/g, '_')}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const Block: React.FC<{ title: string; lines: CostLine[]; limit?: number }> = ({ title, lines, limit = 8 }) => (
    <div className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
      <div className="text-[11px] font-extrabold uppercase tracking-wide text-slate-500 mb-2">{title}</div>
      {lines.length === 0 ? (
        <div className="text-xs text-slate-400">—</div>
      ) : (
        <ul className="space-y-1">
          {lines.slice(0, limit).map((l) => (
            <li key={l.key} className="flex justify-between gap-2 text-xs">
              <span className="truncate text-slate-700 dark:text-slate-200">{l.label}</span>
              <strong className="shrink-0 tabular-nums">{formatCurrency(l.amount)}</strong>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  return (
    <div className="fixed inset-0 z-[120] bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true">
      <div className="w-full sm:max-w-3xl max-h-[92vh] overflow-y-auto bg-slate-50 dark:bg-slate-950 rounded-t-3xl sm:rounded-3xl p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="font-extrabold text-slate-900 dark:text-white">
              {tr(language, 'Analyse des coûts', 'Cost analysis', 'Kostenanalyse')} — [{project.project_number}] {project.project_name}
            </div>
            <div className="text-[11px] text-slate-500">
              {tr(language, 'Sorties de stock moins retours rattachés au chantier.', 'Stock issues minus returns linked to the project.', 'Voorraaduitgiften min retouren gekoppeld aan het project.')}
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg bg-slate-200 dark:bg-slate-800" aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-end gap-2 text-xs">
          <label className="flex flex-col gap-0.5">
            <span className="text-slate-500">{tr(language, 'Du', 'From', 'Van')}</span>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" />
          </label>
          <label className="flex flex-col gap-0.5">
            <span className="text-slate-500">{tr(language, 'Au', 'To', 'Tot')}</span>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" />
          </label>
          <button
            type="button"
            onClick={exportCsv}
            disabled={loading || result.movementCount === 0}
            className="ml-auto px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold flex items-center gap-1 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            {tr(language, 'Exporter CSV', 'Export CSV', 'CSV exporteren')}
          </button>
        </div>

        {notice && (
          <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-xs flex gap-1.5">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {loading ? (
          <div className="py-10 flex justify-center text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                [tr(language, 'Coût net', 'Net cost', 'Netto kosten'), formatCurrency(result.total)],
                [tr(language, 'Sorties', 'Issues', 'Uitgiften'), formatCurrency(result.spent)],
                [tr(language, 'Retours', 'Returns', 'Retouren'), formatCurrency(result.returned)],
                [tr(language, 'Mouvements / articles', 'Movements / items', 'Bewegingen / artikelen'), `${result.movementCount} / ${result.distinctItems}`],
              ].map(([k, v]) => (
                <div key={k} className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <div className="text-[10px] uppercase font-bold text-slate-500">{k}</div>
                  <div className="text-base font-extrabold tabular-nums">{v}</div>
                </div>
              ))}
            </div>

            {result.missingPrice.length > 0 && (
              <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs flex gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  {tr(
                    language,
                    `Prix inconnu (compté 0) pour ${result.missingPrice.length} article(s) : `,
                    `Unknown price (counted as 0) for ${result.missingPrice.length} item(s): `,
                    `Onbekende prijs (als 0 geteld) voor ${result.missingPrice.length} artikel(en): `
                  )}
                  {result.missingPrice.slice(0, 10).join(', ')}
                  {result.missingPrice.length > 10 ? '…' : ''}
                </span>
              </div>
            )}

            {result.movementCount === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 border border-dashed rounded-2xl">
                {tr(language, 'Aucun mouvement rattaché à ce chantier sur la période.', 'No movement linked to this project in the period.', 'Geen beweging gekoppeld aan dit project in de periode.')}
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-2">
                <Block title={tr(language, 'Par article', 'By item', 'Per artikel')} lines={result.byArticle} />
                <Block title={tr(language, 'Par catégorie', 'By category', 'Per categorie')} lines={result.byCategory} />
                <Block title={tr(language, 'Par mois', 'By month', 'Per maand')} lines={result.byMonth} limit={24} />
                <Block title={tr(language, 'Par utilisateur', 'By user', 'Per gebruiker')} lines={result.byUser} />
                <Block title={tr(language, 'Par dépôt', 'By depot', 'Per depot')} lines={result.byDepot} />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ProjectCostAnalysisPanel;

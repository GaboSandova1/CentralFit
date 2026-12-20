import { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';
import { isPlanDurationUnit, PLAN_DURATION_UNITS, type PlanDurationUnit } from '../lib/planDuration';

interface EditPlanModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
  plan?: {
    id: string;
    name: string;
    durationValue: number;
    durationUnit: PlanDurationUnit;
    priceUsd: string;
    priceUsdBs?: string | null;
    description: string | null;
  };
}

export default function EditPlanModal({ isOpen, onClose, onSaved, plan }: EditPlanModalProps) {
  const [name, setName] = useState('');
  const [durationValue, setDurationValue] = useState('');
  const [durationUnit, setDurationUnit] = useState<PlanDurationUnit>('days');
  const [priceUsd, setPriceUsd] = useState('');
  const [priceUsdBs, setPriceUsdBs] = useState('');
  const [description, setDescription] = useState('');
  const [rate, setRate] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (plan) {
      setName(plan.name);
      setDurationValue(String(plan.durationValue));
      setDurationUnit(plan.durationUnit);
      setPriceUsd(plan.priceUsd);
      setPriceUsdBs(plan.priceUsdBs ? String(plan.priceUsdBs) : '');
      setDescription(plan.description ?? '');
      setError(null);
    }
  }, [plan]);

  useEffect(() => {
    if (!isOpen) return;
    apiFetch('/exchange-rate')
      .then((res) => res.json())
      .then((data) => setRate(Number(data.usdToBs)))
      .catch(() => setRate(null));
  }, [isOpen]);

  if (!isOpen) return null;

  const bsEstimate = priceUsd && rate ? (Number(priceUsd) * rate).toLocaleString('es-VE', { maximumFractionDigits: 2 }) : null;
  const bsAltEstimate = priceUsdBs && rate ? (Number(priceUsdBs) * rate).toLocaleString('es-VE', { maximumFractionDigits: 2 }) : null;

  const handleSave = async () => {
    if (!plan) return;
    const parsedDurationValue = Number(durationValue);
    if (!name.trim() || !priceUsd) {
      setError('Nombre y precio principal son requeridos');
      return;
    }
    if (!Number.isInteger(parsedDurationValue) || parsedDurationValue < 1) {
      setError('La duración debe ser un número entero mayor a cero');
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      const response = await apiFetch(`/plans/${plan.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name,
          durationValue: parsedDurationValue,
          durationUnit,
          priceUsd: Number(priceUsd),
          priceUsdBs: priceUsdBs ? Number(priceUsdBs) : null,
          description: description || undefined,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'No se pudo guardar el plan');
      }

      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el plan');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-[8px] p-4">
      <div className="bg-surface-container w-full max-w-lg rounded-xl border border-outline-variant shadow-2xl overflow-hidden animate-[fadeIn_0.3s_ease-out] flex flex-col max-h-[90vh]">
        <div className="px-5 py-4 border-b bg-surface-container-high flex justify-between items-center border-outline-variant shrink-0">
          <h3 className="text-lg font-headline-md text-on-surface">Editar Plan</h3>
          <button onClick={onClose} className="text-on-surface-variant hover:text-white transition-colors cursor-pointer" type="button">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
        <div className="p-4 flex flex-col gap-4 overflow-y-auto flex-1">
          <div className="flex flex-col gap-1">
            <p className="text-body-sm font-body-sm text-on-surface-variant">Modifica los parámetros de este plan. Puedes fijar un precio especial para pagos en Bolívares.</p>
          </div>

          {error && (
            <div className="bg-error/10 border border-error/30 rounded-lg px-4 py-2.5 flex items-center gap-2">
              <span className="material-symbols-outlined text-error text-[18px]">error</span>
              <p className="text-body-sm text-error">{error}</p>
            </div>
          )}

          <form className="space-y-3" onSubmit={(e) => e.preventDefault()}>
            <div className="flex flex-col gap-2">
              <label className="text-label-md font-label-md text-on-surface">Nombre del Plan</label>
              <input
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-4 py-3 text-on-surface focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all font-body-md"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-label-md font-label-md text-on-surface">Duración</label>
              <div className="grid grid-cols-[1fr_auto] gap-2">
                <input
                  className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-4 py-3 text-on-surface focus:border-primary focus:ring-1 focus:ring-primary outline-none font-body-md"
                  type="number"
                  min="1"
                  step="1"
                  value={durationValue}
                  onChange={(e) => setDurationValue(e.target.value)}
                />
                <select
                  className="bg-surface-container-low border border-outline-variant rounded-lg px-3 py-3 text-on-surface focus:border-primary focus:ring-1 focus:ring-primary outline-none font-body-md [color-scheme:dark]"
                  value={durationUnit}
                  onChange={(e) => {
                    if (isPlanDurationUnit(e.target.value)) setDurationUnit(e.target.value);
                  }}
                >
                  {PLAN_DURATION_UNITS.map((unit) => (
                    <option key={unit.value} value={unit.value}>{unit.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-2">
                <label className="text-label-md font-label-md text-on-surface">Precio Efectivo/Zelle (USD)</label>
                <div className="flex items-center bg-surface-container-low border border-outline-variant rounded-lg px-3">
                  <span className="text-on-surface-variant mr-1">$</span>
                  <input
                    className="w-full bg-transparent border-none py-3 text-on-surface focus:ring-0 outline-none font-body-md text-body-md"
                    type="text"
                    value={priceUsd}
                    onChange={(e) => setPriceUsd(e.target.value)}
                  />
                </div>
                <p className="text-[11px] text-on-surface-variant">
                  {bsEstimate ? `≈ Bs ${bsEstimate}` : 'Tasa no disponible'}
                </p>
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-label-md font-label-md text-on-surface">Precio Pago Móvil (USD)</label>
                <div className="flex items-center bg-surface-container-low border border-outline-variant rounded-lg px-3">
                  <span className="text-on-surface-variant mr-1">$</span>
                  <input
                    className="w-full bg-transparent border-none py-3 text-on-surface focus:ring-0 outline-none font-body-md text-body-md"
                    placeholder="Opcional"
                    type="text"
                    value={priceUsdBs}
                    onChange={(e) => setPriceUsdBs(e.target.value)}
                  />
                </div>
                <p className="text-[11px] text-on-surface-variant">
                  {bsAltEstimate ? `≈ Bs ${bsAltEstimate}` : 'Se usará el base si está vacío'}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-label-md font-label-md text-on-surface">Descripción / Subtítulo</label>
              <textarea
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-4 py-3 text-on-surface focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all min-h-[100px] font-body-md text-body-md"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              ></textarea>
            </div>
          </form>
        </div>
        <div className="px-5 py-4 bg-surface-container-high border-t border-outline-variant flex justify-end gap-3 shrink-0">
          <button onClick={onClose} disabled={isSaving} className="px-4 py-2 rounded-lg text-label-md font-label-md text-on-surface hover:bg-surface-variant transition-colors border border-outline-variant cursor-pointer disabled:opacity-60" type="button">
            Cancelar
          </button>
          <button onClick={handleSave} disabled={isSaving} className="px-4 py-2 rounded-lg text-label-md font-label-md bg-primary text-on-primary font-bold hover:brightness-110 active:scale-95 transition-all shadow-lg shadow-primary/20 cursor-pointer disabled:opacity-60 flex items-center gap-2" type="button">
            {isSaving ? (
              <>
                <span className="material-symbols-outlined animate-spin text-[18px]">sync</span>
                Guardando...
              </>
            ) : (
              'Guardar Cambios'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
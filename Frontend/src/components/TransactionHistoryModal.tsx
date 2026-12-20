import { useEffect, useRef, useState } from 'react';
import { apiFetch } from '../lib/api';

interface TransactionHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialRange?: string;
  initialCustomStart?: string;
  initialCustomEnd?: string;
}

interface Transaction {
  id: string;
  memberName: string;
  memberCedula: string;
  plan: string;
  planId: string;
  method: string;
  amountUsd: string | null;
  amountBs: string | null;
  exchangeRateUsed: string | null;
  reference: string | null;
  createdAt: string;
  startDate: string;
  endDate: string;
}

interface Plan {
  id: string;
  name: string;
}

function formatDateTime(dateStr: string): string {
  const date = new Date(dateStr);
  const isToday = date.toDateString() === new Date().toDateString();
  const time = date.toLocaleTimeString('es-VE', { hour: 'numeric', minute: '2-digit' });
  return `${isToday ? 'Hoy' : date.toLocaleDateString('es-VE', { day: 'numeric', month: 'short' })}, ${time}`;
}

function downloadCsv(transactions: Transaction[]) {
  const header = ['Miembro', 'Cédula', 'Plan', 'Método', 'Fecha', 'Monto USD', 'Monto Bs', 'Referencia'];
  const rows = transactions.map((t) => [
    t.memberName,
    `\t${t.memberCedula}`, // El \t evita que Excel borre los ceros o ponga la E
    t.plan,
    t.method,
    new Date(t.createdAt).toLocaleString('es-VE'),
    t.amountUsd ? Number(t.amountUsd).toFixed(2) : '',
    t.amountBs ? Number(t.amountBs).toFixed(2) : '',
    t.reference ? `\t${t.reference}` : '',
  ]);

  // Usamos punto y coma (;) que es el separador de Excel en español
  const csvContent = [header, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(';'))
    .join('\r\n'); // Salto de línea de Windows para que Excel lo lea bien

  // Agregamos el BOM (\uFEFF) al principio para que Excel entienda los acentos y la ñ
  const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `transacciones_${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function TransactionHistoryModal({ isOpen, onClose, initialRange, initialCustomStart, initialCustomEnd }: TransactionHistoryModalProps) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [method, setMethod] = useState('');
  const [planId, setPlanId] = useState('');
  const [range, setRange] = useState(initialRange ?? 'month');
  const [customStart, setCustomStart] = useState(initialCustomStart ?? '');
  const [customEnd, setCustomEnd] = useState(initialCustomEnd ?? '');

  const gymDataRef = useRef<{ name: string; address: string | null; phone: string | null; rif: string | null } | null>(null);

  const getGymData = async () => {
    if (gymDataRef.current) return gymDataRef.current;
    const res = await apiFetch('/auth/me');
    if (!res.ok) throw new Error('No se pudieron cargar los datos del gimnasio');
    const data = await res.json();
    gymDataRef.current = data?.gym ?? null;
    return gymDataRef.current;
  };

  // Heredar filtros al abrir
  useEffect(() => {
    if (isOpen) {
      setRange((initialRange as any) ?? 'month');
      setCustomStart(initialCustomStart ?? '');
      setCustomEnd(initialCustomEnd ?? '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialRange, initialCustomStart, initialCustomEnd]);

  useEffect(() => {
    if (!isOpen) return;
    apiFetch('/plans')
      .then((res) => res.json())
      .then(setPlans)
      .catch(() => setPlans([]));
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const loadTransactions = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (search) params.set('search', search);
        if (method) params.set('method', method);
        if (planId) params.set('planId', planId);

        if (range === 'custom' && customStart && customEnd) {
          params.set('startDate', customStart);
          params.set('endDate', customEnd);
        } else if (range !== 'custom') {
          params.set('range', range);
        } else {
          // Es custom pero faltan fechas
          setTransactions([]);
          setIsLoading(false);
          return;
        }

        params.set('limit', '1000');

        const response = await apiFetch(`/reports/transactions?${params.toString()}`);
        if (!response.ok) throw new Error();
        setTransactions(await response.json());
      } catch {
        setError('No se pudieron cargar las transacciones.');
      } finally {
        setIsLoading(false);
      }
    };

    const timeout = setTimeout(loadTransactions, 300);
    return () => clearTimeout(timeout);
  }, [isOpen, search, method, planId, range, customStart, customEnd]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-surface-container w-full max-w-7xl rounded-xl border border-outline-variant shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-outline-variant flex justify-between items-center bg-surface-container-high shrink-0">
          <h3 className="text-lg font-headline-md text-on-surface">Historial de Transacciones</h3>
          <button onClick={onClose} className="text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer" type="button">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* Filter Bar */}
        <div className="px-5 py-3 border-b border-outline-variant bg-surface-container-low flex flex-wrap gap-3 items-center shrink-0">
          <div className="relative flex-1 min-w-[200px]">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[20px]">search</span>
            <input
              type="text"
              placeholder="Buscar por nombre o cédula..."
              className="w-full bg-surface border border-outline-variant rounded-md pl-10 pr-4 py-1.5 text-body-sm text-on-surface focus:outline-none focus:border-primary"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="bg-surface border border-outline-variant rounded-md px-3 py-1.5 text-body-sm text-on-surface focus:outline-none focus:border-primary [color-scheme:dark]"
            value={range}
            onChange={(e) => setRange(e.target.value as any)}
          >
            <option value="month">Este mes</option>
            <option value="today">Hoy</option>
            <option value="week">Últimos 7 días</option>
            <option value="year">Este Año</option>
            <option value="custom">Rango Personalizado</option>
          </select>

          {range === 'custom' && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="bg-surface border border-outline-variant rounded-md px-3 py-1.5 text-body-sm text-on-surface focus:outline-none focus:border-primary [color-scheme:dark]"
              />
              <span className="text-on-surface-variant">-</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="bg-surface border border-outline-variant rounded-md px-3 py-1.5 text-body-sm text-on-surface focus:outline-none focus:border-primary [color-scheme:dark]"
              />
            </div>
          )}

          <select
            className="bg-surface border border-outline-variant rounded-md px-3 py-1.5 text-body-sm text-on-surface focus:outline-none focus:border-primary [color-scheme:dark]"
            value={method}
            onChange={(e) => setMethod(e.target.value)}
          >
            <option value="">Todos los métodos</option>
            <option value="Efectivo">Efectivo</option>
            <option value="Zelle">Zelle</option>
            <option value="Pago Móvil">Pago Móvil</option>
            <option value="Binance">Binance</option>
          </select>

          <select
            className="bg-surface border border-outline-variant rounded-md px-3 py-1.5 text-body-sm text-on-surface focus:outline-none focus:border-primary [color-scheme:dark]"
            value={planId}
            onChange={(e) => setPlanId(e.target.value)}
          >
            <option value="">Todos los planes</option>
            {plans.map((plan) => (
              <option key={plan.id} value={plan.id}>{plan.name}</option>
            ))}
          </select>

          <button
            onClick={() => downloadCsv(transactions)}
            disabled={transactions.length === 0}
            type="button"
            className="flex items-center gap-2 px-4 py-1.5 bg-primary/20 border border-primary/30 text-primary rounded-md font-label-sm hover:bg-primary/30 transition-colors cursor-pointer disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[18px]">download</span>
            Exportar CSV
          </button>
        </div>

        {/* Table */}
        <div className="overflow-y-auto flex-1">
          {error && (
            <div className="p-4">
              <div className="bg-error/10 border border-error/30 rounded-lg px-4 py-2.5 flex items-center gap-2">
                <span className="material-symbols-outlined text-error text-[18px]">error</span>
                <p className="text-body-sm text-error">{error}</p>
              </div>
            </div>
          )}
          {isLoading ? (
            <div className="flex items-center justify-center h-40 gap-2 text-on-surface-variant">
              <span className="material-symbols-outlined animate-spin">sync</span>
              Cargando transacciones...
            </div>
          ) : transactions.length === 0 ? (
            <div className="flex items-center justify-center h-40 text-on-surface-variant text-body-sm">
              No se encontraron transacciones con esos filtros.
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-surface-container z-10">
                <tr className="border-b border-outline-variant">
                  <th className="p-3 font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Miembro</th>
                  <th className="p-3 font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Plan</th>
                  <th className="p-3 font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Método</th>
                  <th className="p-3 font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Fecha</th>
                  <th className="p-3 font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Referencia</th>
                  <th className="p-3 font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider text-right">Monto (USD)</th>
                  <th className="p-3 font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider text-right">Monto (Bs)</th>
                  {/* NUEVO: Título de Factura en el encabezado */}
                  <th className="p-3 font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider text-right">Factura</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/50">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-surface-container-high/30 transition-colors">
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-surface-container-highest border border-outline-variant flex items-center justify-center text-on-surface-variant font-label-sm font-semibold shrink-0">
                          {tx.memberName.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()}
                        </div>
                        <div>
                          <p className="font-body-sm text-on-surface font-medium">{tx.memberName}</p>
                          <p className="text-[11px] text-on-surface-variant">C.I: {tx.memberCedula}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3 font-body-sm text-on-surface-variant">{tx.plan}</td>
                    <td className="p-3 font-body-sm text-on-surface-variant">{tx.method}</td>
                    <td className="p-3 font-body-sm text-on-surface-variant">{formatDateTime(tx.createdAt)}</td>
                    <td className="p-3 font-body-sm text-on-surface-variant">{tx.reference ?? '—'}</td>
                    <td className="p-3 font-body-sm text-on-surface font-medium text-right">{tx.amountUsd !== null ? `$${Number(tx.amountUsd).toFixed(2)}` : '—'}</td>
                    <td className="p-3 font-body-sm text-on-surface-variant text-right">{tx.amountBs !== null ? `Bs ${Number(tx.amountBs).toLocaleString('es-VE')}` : '—'}</td>
                    {/* NUEVO: Botón de Descargar PDF */}
                    <td className="p-3 text-right">
                      <button
                        onClick={async () => {
                          try {
                            const [{ generateInvoicePDF }, gym] = await Promise.all([
                              import('../lib/invoice'),
                              getGymData(),
                            ]);
                            if (!gym) throw new Error('No se encontraron los datos del gimnasio');

                            generateInvoicePDF({
                              invoiceNumber: `CF-${tx.id.substring(0, 8).toUpperCase()}`,
                              date: new Date(tx.createdAt).toLocaleString('es-VE', { timeZone: 'America/Caracas' }),
                              gymName: gym.name,
                              gymRif: gym.rif,
                              gymAddress: gym.address,
                              gymPhone: gym.phone,
                              memberName: tx.memberName,
                              memberCedula: tx.memberCedula,
                              planName: tx.plan,
                              startDate: new Date(tx.startDate).toLocaleDateString('es-VE', { timeZone: 'America/Caracas' }),
                              endDate: new Date(tx.endDate).toLocaleDateString('es-VE', { timeZone: 'America/Caracas' }),
                              method: tx.method,
                              reference: tx.reference || '',
                              amountUsd: tx.amountUsd ? Number(tx.amountUsd) : null,
                              amountBs: tx.amountBs ? Number(tx.amountBs) : null,
                              exchangeRate: tx.exchangeRateUsed ? Number(tx.exchangeRateUsed) : null,
                            });
                          } catch (err) {
                            setError(err instanceof Error ? err.message : 'No se pudo generar la factura.');
                          }
                        }}
                        className="text-primary hover:text-primary-fixed transition-colors cursor-pointer inline-flex items-center gap-1"
                        type="button"
                      >
                        <span className="material-symbols-outlined text-[18px]">picture_as_pdf</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
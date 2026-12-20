import { useEffect, useState } from 'react';
import RenovationModal from '../components/RenovationModal';
import { apiFetch, uploadProfilePicture } from '../lib/api';
import { Link } from 'react-router-dom';
import AccessSetupModal from '../components/AccessSetupModal';
import { getCaracasDateInputValue, type PlanDurationUnit } from '../lib/planDuration';

interface Member {
  id: string;
  fullName: string;
  cedula: string;
  phone: string | null;
  photoUrl: string | null;
  plan: string | null;
  planId?: string | null;
  endDate: string | null;
  status: 'sin_plan' | 'activo' | 'por_vencer' | 'en_gracia' | 'vencido';
}

interface Plan {
  id: string;
  name: string;
  durationValue: number;
  durationUnit: PlanDurationUnit;
  priceUsd: string;
  priceUsdBs?: string | null;
}

function daysUntil(dateStr: string | null): string {
  if (!dateStr) return '';
  const diff = Math.ceil((new Date(dateStr).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (diff < 0) return 'Vencido';
  if (diff === 0) return 'Vence hoy';
  if (diff === 1) return 'Vence en 1 día';
  return `Vence en ${diff} días`;
}

export default function Dashboard() {
  const [renovationModalOpen, setRenovationModalOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [gymName, setGymName] = useState('CentralFit');
  const [activeRate, setActiveRate] = useState<number | null>(null); // NUEVO
  const [accessModalOpen, setAccessModalOpen] = useState(false);
  const [newMember, setNewMember] = useState<any>(null);

  const [form, setForm] = useState({
    fullName: '',
    cedula: '',
    phone: '',
    planId: '',
    startDate: getCaracasDateInputValue(),
    method: 'Efectivo',
    reference: '',
    photoUrl: '',
  });

  const loadData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [membersRes, plansRes, meRes, settingsRes, rateRes] = await Promise.all([
        apiFetch('/members'),
        apiFetch('/plans'),
        apiFetch('/auth/me'),
        apiFetch('/settings'),
        apiFetch('/exchange-rate')
      ]);
      if (!membersRes.ok || !plansRes.ok) throw new Error();
      setMembers(await membersRes.json());
      setPlans(await plansRes.json());

      if (meRes.ok) {
        const meData = await meRes.json();
        if (meData.gym?.name) setGymName(meData.gym.name);
      }

      // NUEVO: Calcular tasa activa (BCV o Euro)
      if (settingsRes.ok && rateRes.ok) {
        const s = await settingsRes.json();
        const r = await rateRes.json();
        const isEuro = s.rateType === 'Euro' && r.eurToBs;
        setActiveRate(isEuro ? Number(r.eurToBs) : Number(r.usdToBs));
      }
    } catch {
      setError('No se pudieron cargar los datos del dashboard.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const totalMembers = members.length;
  const activeMembers = members.filter((m) => m.status === 'activo').length;
  const dueSoonMembers = members.filter((m) => m.status === 'por_vencer').length;
  const overdueMembers = members.filter((m) => m.status === 'vencido' || m.status === 'en_gracia').length;

  const attentionList = members.filter((m) =>
    ['por_vencer', 'vencido', 'en_gracia'].includes(m.status)
  );

  const updateDigitsOnly = (field: 'cedula' | 'phone', value: string, maxLength: number) => {
    const digitsOnly = value.replace(/\D/g, '').slice(0, maxLength);
    setForm((prev) => ({ ...prev, [field]: digitsOnly }));
  };

  const handleFormChange = (field: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    setError(null);
    try {
      const url = await uploadProfilePicture(file);
      setForm((prev) => ({ ...prev, photoUrl: url }));
    } catch {
      setError('No se pudo subir la foto. Intenta de nuevo.');
    } finally {
      setIsUploading(false);
    }
  };

  const validateForm = (): Record<string, string> => {
    const errors: Record<string, string> = {};
    if (!form.fullName.trim()) errors.fullName = 'El nombre es requerido';
    if (!/^\d{7,8}$/.test(form.cedula)) errors.cedula = 'Cédula inválida (7-8 números)';
    if (!form.phone.trim()) errors.phone = 'El teléfono es requerido';
    else if (!/^\d{11}$/.test(form.phone)) errors.phone = 'Debe tener 11 números';
    if (form.planId && !form.method) errors.method = 'Selecciona un método';
    if (form.planId && form.method !== 'Efectivo' && !form.reference.trim()) {
      errors.reference = 'La referencia es requerida';
    }
    return errors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    setFormErrors({});

    setIsSubmitting(true);
    setError(null);
    setFormSuccess(null);

    try {
      const response = await apiFetch('/members', {
        method: 'POST',
        body: JSON.stringify({
          fullName: form.fullName,
          cedula: form.cedula,
          phone: form.phone || undefined,
          photoUrl: form.photoUrl || undefined,
          planId: form.planId || undefined,
          startDate: form.startDate,
          method: form.planId ? form.method : undefined,
          reference: form.planId && form.method !== 'Efectivo' ? form.reference : undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'No se pudo registrar el miembro');
        setIsSubmitting(false);
        return;
      }

      // NUEVO: Guardamos el miembro nuevo y abrimos el modal de acceso
      setNewMember(data.member);
      setAccessModalOpen(true);

      setFormSuccess(`${form.fullName} fue registrado correctamente.`);
      setForm({
        fullName: '',
        cedula: '',
        phone: '',
        planId: '',
        startDate: getCaracasDateInputValue(),
        method: 'Efectivo',
        reference: '',
        photoUrl: '',
      });
      loadData();
    } catch {
      setError('No se pudo conectar con el servidor.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendWhatsApp = (member: Member) => {
    if (!member.phone) return;
    const formattedPhone = member.phone.startsWith('0') ? `58${member.phone.substring(1)}` : `58${member.phone}`;

    const endDate = member.endDate
      ? new Date(member.endDate).toLocaleDateString('es-VE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
      : 'pronto';

    const text = `Buen día, estimad@ ${member.fullName}, les escribe el equipo de ${gymName}. Queremos comunicarle por este medio que se aproxima su fecha de pago, el día ${endDate}. Le esperamos en nuestra recepción para mantenerle al día y seguir con sus entrenamientos, y así seguir disfrutando de nuestras instalaciones. \n\nLe deseamos un excelente día`;

    window.open(`https://wa.me/${formattedPhone}?text=${encodeURIComponent(text)}`, '_blank');
  };

  // NUEVO: Calcular si el método seleccionado es en Bs
  const isBsMethod = (method: string) => method !== 'Efectivo' && method !== 'Zelle' && method !== 'Binance';

  const selectedPlanData = plans.find(p => p.id === form.planId);

  // NUEVO: Precio a mostrar dependiendo del método
  const planPriceUsd = selectedPlanData
    ? (isBsMethod(form.method) && selectedPlanData.priceUsdBs ? Number(selectedPlanData.priceUsdBs) : Number(selectedPlanData.priceUsd))
    : 0;
  const planPriceBs = activeRate ? planPriceUsd * activeRate : 0;

  return (
    <>
      {/* Page Header */}
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h2 className="font-headline-md text-headline-md text-on-surface">Resumen del Tablero</h2>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
            Bienvenido de nuevo. Esto es lo que está pasando hoy.
          </p>
        </div>
        <button
          onClick={loadData}
          disabled={isLoading}
          type="button"
          className="flex items-center gap-2 px-3 py-2 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high rounded-lg transition-colors cursor-pointer text-[13px] disabled:opacity-60 shrink-0"
        >
          <span className={`material-symbols-outlined text-[18px] ${isLoading ? 'animate-spin' : ''}`}>refresh</span>
          Actualizar
        </button>
      </div>

      {error && (
        <div className="bg-error/10 border border-error/30 rounded-lg px-4 py-2.5 mb-4 flex items-center gap-2">
          <span className="material-symbols-outlined text-error text-[18px]">error</span>
          <p className="text-body-sm text-error">{error}</p>
        </div>
      )}

      {/* Top Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Link to="/members" className="bg-surface-container rounded-xl border border-outline-variant p-4 flex flex-col justify-between hover:border-primary/50 transition-colors">
          <div className="flex justify-between items-start mb-2">
            <h3 className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Total de Miembros</h3>
            <span className="material-symbols-outlined text-primary">group</span>
          </div>
          <span className="font-headline-md text-headline-md text-on-surface">{isLoading ? '—' : totalMembers}</span>
        </Link>

        <Link to="/members?status=activo" className="bg-surface-container rounded-xl border border-outline-variant p-4 flex flex-col justify-between hover:border-primary/50 transition-colors">
          <div className="flex justify-between items-start mb-2">
            <h3 className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Activos</h3>
            <span className="material-symbols-outlined text-primary">check_circle</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-headline-md text-headline-md text-on-surface">{isLoading ? '—' : activeMembers}</span>
            <span className="text-on-surface-variant text-label-sm font-label-sm">actualmente</span>
          </div>
        </Link>

        <Link to="/members?status=por_vencer" className="bg-surface-container rounded-xl border border-tertiary/50 p-4 flex flex-col justify-between hover:border-tertiary transition-colors shadow-[0_0_10px_rgba(255,184,110,0.05)] cursor-pointer">
          <div className="flex justify-between items-start mb-2">
            <h3 className="font-label-sm text-label-sm text-tertiary uppercase tracking-wider">Por Vencer</h3>
            <span className="material-symbols-outlined text-tertiary">warning</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-headline-md text-headline-md text-on-surface">{isLoading ? '—' : dueSoonMembers}</span>
            <span className="text-on-surface-variant text-label-sm font-label-sm leading-tight">En 7 días</span>
          </div>
        </Link>

        <Link to="/members?status=vencido" className="bg-surface-container rounded-xl border border-error/50 p-4 flex flex-col justify-between hover:border-error transition-colors shadow-[0_0_10px_rgba(255,180,171,0.05)] cursor-pointer">
          <div className="flex justify-between items-start mb-2">
            <h3 className="font-label-sm text-label-sm text-error uppercase tracking-wider">Vencidos</h3>
            <span className="material-symbols-outlined text-error">error</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-headline-md text-headline-md text-on-surface">{isLoading ? '—' : overdueMembers}</span>
            <span className="text-on-surface-variant text-label-sm font-label-sm">Requiere acción</span>
          </div>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Quick Registration Form */}
        <div className="lg:col-span-1 bg-surface-container rounded-xl border border-outline-variant p-4 h-fit">
          <div className="flex items-center gap-2 mb-3">
            <span className="material-symbols-outlined text-primary">person_add</span>
            <h3 className="font-headline-md text-body-lg font-semibold text-on-surface">Registro Rápido</h3>
          </div>

          {formSuccess && (
            <div className="bg-primary/10 border border-primary/30 rounded-lg px-3 py-2 mb-3 flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[16px]">check_circle</span>
              <p className="text-[12px] text-primary">{formSuccess}</p>
            </div>
          )}

          <form className="flex flex-col gap-3" onSubmit={handleSubmit}>
            <div className="flex flex-col gap-1">
              <label className="font-label-sm text-label-sm text-on-surface-variant uppercase">Nombre Completo</label>
              <input
                type="text"
                placeholder="John Doe"
                className={`bg-surface border rounded-md px-3 py-1.5 text-body-sm text-on-surface focus:outline-none focus:border-primary ${formErrors.fullName ? 'border-error' : 'border-outline-variant'}`}
                value={form.fullName}
                onChange={(e) => handleFormChange('fullName', e.target.value)}
              />
              {formErrors.fullName && <p className="text-error text-[11px] mt-1">{formErrors.fullName}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="font-label-sm text-label-sm text-on-surface-variant uppercase">Cédula</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={8}
                  placeholder="12345678"
                  className={`bg-surface border rounded-md px-3 py-1.5 text-body-sm text-on-surface focus:outline-none focus:border-primary ${formErrors.cedula ? 'border-error' : 'border-outline-variant'}`}
                  value={form.cedula}
                  onChange={(e) => updateDigitsOnly('cedula', e.target.value, 8)}
                />
                {formErrors.cedula && <p className="text-error text-[11px] mt-1">{formErrors.cedula}</p>}
              </div>
              <div className="flex flex-col gap-1">
                <label className="font-label-sm text-label-sm text-on-surface-variant uppercase">Teléfono</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={11}
                  placeholder="04121234567"
                  className={`bg-surface border rounded-md px-3 py-1.5 text-body-sm text-on-surface focus:outline-none focus:border-primary ${formErrors.phone ? 'border-error' : 'border-outline-variant'}`}
                  value={form.phone}
                  onChange={(e) => updateDigitsOnly('phone', e.target.value, 11)}
                />
                {formErrors.phone && <p className="text-error text-[11px] mt-1">{formErrors.phone}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="font-label-sm text-label-sm text-on-surface-variant uppercase">Tipo de Plan</label>
                <select
                  className="bg-surface border border-outline-variant rounded-md px-3 py-1.5 text-body-sm text-on-surface focus:outline-none focus:border-primary appearance-none"
                  value={form.planId}
                  onChange={(e) => handleFormChange('planId', e.target.value)}
                >
                  <option value="">Sin plan por ahora</option>
                  {plans.map((plan) => (
                    <option key={plan.id} value={plan.id}>{plan.name}</option>
                  ))}
                </select>
                {/* NUEVO: Precio dinámico dependiendo del método */}
                {selectedPlanData && (
                  <p className="text-[11px] text-on-surface-variant mt-1 whitespace-nowrap">
                    Precio: <span className="text-primary font-semibold">${planPriceUsd.toFixed(2)} USD</span>
                    {isBsMethod(form.method) && activeRate && <span> (≈ Bs. {planPriceBs.toFixed(2)})</span>}
                  </p>
                )}
              </div>
              <div className="flex flex-col gap-1">
                <label className="font-label-sm text-label-sm text-on-surface-variant uppercase">Fecha de Inicio</label>
                <input
                  type="date"
                  className="bg-surface border border-outline-variant rounded-md px-3 py-1.5 text-body-sm text-on-surface focus:outline-none focus:border-primary [color-scheme:dark]"
                  value={form.startDate}
                  onChange={(e) => handleFormChange('startDate', e.target.value)}
                />
              </div>
            </div>

            {form.planId && (
              <div className={`grid grid-cols-1 gap-3 ${form.method !== 'Efectivo' ? 'sm:grid-cols-2' : ''}`}>
                <div className="flex flex-col gap-1">
                  <label className="font-label-sm text-label-sm text-on-surface-variant uppercase">Método de Pago</label>
                  <select
                    className={`bg-surface border rounded-md px-3 py-1.5 text-body-sm text-on-surface focus:outline-none focus:border-primary appearance-none ${formErrors.method ? 'border-error' : 'border-outline-variant'}`}
                    value={form.method}
                    onChange={(e) => handleFormChange('method', e.target.value)}
                  >
                    <option>Efectivo</option>
                    <option>Zelle</option>
                    <option>Pago Móvil</option>
                    <option>Binance</option>
                  </select>
                  {formErrors.method && <p className="text-error text-[11px] mt-1">{formErrors.method}</p>}
                </div>
                {form.method !== 'Efectivo' && (
                  <div className="flex flex-col gap-1">
                    <label className="font-label-sm text-label-sm text-on-surface-variant uppercase"># Referencia</label>
                    <input
                      type="text"
                      placeholder="0000"
                      className={`bg-surface border rounded-md px-3 py-1.5 text-body-sm text-on-surface focus:outline-none focus:border-primary ${formErrors.reference ? 'border-error' : 'border-outline-variant'}`}
                      value={form.reference}
                      onChange={(e) => handleFormChange('reference', e.target.value)}
                    />
                    {formErrors.reference && <p className="text-error text-[11px] mt-1">{formErrors.reference}</p>}
                  </div>
                )}
              </div>
            )}

            {/* Input de Foto Funcional y Estilizado */}
            <div className="flex flex-col gap-1.5 mb-2">
              <label className="font-label-sm text-label-sm text-on-surface-variant uppercase">Fotografía del Afiliado (Opcional)</label>
              <div className="flex items-center gap-3">
                <div className="relative w-14 h-14 shrink-0 rounded-full bg-surface-container-high border border-outline-variant overflow-hidden flex items-center justify-center">
                  {form.photoUrl ? (
                    <img src={form.photoUrl} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <span className="material-symbols-outlined text-on-surface-variant text-[24px]">person</span>
                  )}
                  {isUploading && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                      <span className="material-symbols-outlined animate-spin text-primary text-[18px]">sync</span>
                    </div>
                  )}
                </div>
                <label className={`flex items-center gap-2 px-3 py-2 border border-outline-variant rounded-lg text-on-surface-variant hover:bg-surface-container-high transition-colors cursor-pointer text-sm ${isUploading ? 'opacity-60 pointer-events-none' : ''}`}>
                  <span className="material-symbols-outlined text-[18px]">upload</span>
                  {form.photoUrl ? 'Cambiar foto' : 'Subir foto'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handlePhotoChange}
                    disabled={isUploading}
                  />
                </label>
              </div>
            </div>

            {/* <div className="flex flex-col gap-1.5 mb-2">
              <label className="font-label-sm text-label-sm text-on-surface-variant uppercase">Identificación Biométrica / QR (Próximamente)</label>
              <button
                type="button"
                disabled
                className="flex items-center justify-center gap-2 w-full bg-surface border border-dashed border-outline-variant rounded-md px-3 py-3 text-body-sm text-on-surface-variant/50 cursor-not-allowed hover:border-primary transition-colors"
              >
                <span className="material-symbols-outlined">fingerprint</span>
                Escanear huella o QR
              </button>
            </div> */}

            <button
              type="submit"
              disabled={isSubmitting || isUploading}
              className="w-full bg-primary hover:bg-primary-fixed text-on-primary font-label-md text-label-md py-2 rounded-lg transition-colors flex items-center justify-center gap-2 mt-1 cursor-pointer shadow-[0_4px_12px_rgba(81,224,132,0.15)] disabled:opacity-60"
            >
              {isSubmitting ? 'Registrando...' : 'Registrar Miembro'}
              <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            </button>
          </form>
        </div>

        {/* Attention Required Table */}
        <div className="lg:col-span-2 bg-surface-container rounded-xl border border-outline-variant overflow-hidden">
          <div className="p-3 border-b border-outline-variant flex justify-between items-center bg-surface-container-high/50">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-tertiary">notification_important</span>
              <h3 className="font-headline-md text-body-lg font-semibold text-on-surface">Requiere Atención</h3>
            </div>
          </div>

          <div className="overflow-x-auto overflow-y-auto max-h-[320px]">
            {isLoading ? (
              <div className="flex items-center justify-center h-40 gap-2 text-on-surface-variant">
                <span className="material-symbols-outlined animate-spin">sync</span>
                Cargando...
              </div>
            ) : attentionList.length === 0 ? (
              <div className="flex items-center justify-center h-40 text-on-surface-variant text-body-sm">
                No hay miembros que requieran atención por ahora.
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-surface-container z-10">
                  <tr className="border-b border-outline-variant bg-surface-container/50">
                    <th className="p-3 font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Miembro</th>
                    <th className="p-3 font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Plan</th>
                    <th className="p-3 font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Estado</th>
                    <th className="p-3 font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/50">
                  {attentionList.map((member) => {
                    const isOverdue = member.status === 'vencido' || member.status === 'en_gracia';
                    return (
                      <tr key={member.id} className="hover:bg-surface-container-high/30 transition-colors">
                        <td className="p-3">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-surface-container-highest border border-outline-variant flex items-center justify-center text-on-surface-variant font-label-md font-semibold overflow-hidden">
                              {member.photoUrl ? (
                                <img src={member.photoUrl} alt={member.fullName} className="w-full h-full object-cover" />
                              ) : (
                                member.fullName.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()
                              )}
                            </div>
                            <div>
                              <p className="font-body-sm text-on-surface font-medium">{member.fullName}</p>
                              <p className="font-label-sm text-on-surface-variant text-[12px]">{member.phone ?? 'Sin teléfono'}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-3 font-body-sm text-on-surface-variant text-[14px]">{member.plan ?? 'Sin plan'}</td>
                        <td className="p-3">
                          <span className={`inline-flex items-center px-2 py-1 rounded text-[12px] font-semibold border ${
                            member.status === 'vencido' ? 'bg-error/10 text-error border-error/20' : 'bg-tertiary/10 text-tertiary border-tertiary/20'
                          }`}>
                            {member.status === 'vencido' ? 'Vencido' : member.status === 'en_gracia' ? 'En Gracia' : daysUntil(member.endDate)}
                          </span>
                        </td>
                        <td className="p-3">
                          <button
                            onClick={() => {
                              if (isOverdue) {
                                setSelectedMember(member);
                                setRenovationModalOpen(true);
                              } else {
                                handleSendWhatsApp(member);
                              }
                            }}
                            className={`flex items-center gap-1 font-label-sm transition-colors text-[14px] ${
                              isOverdue ? 'text-on-surface-variant hover:text-on-surface cursor-pointer' : 'text-primary hover:text-primary-fixed cursor-pointer'
                            }`}
                            type="button"
                          >
                            <span className="material-symbols-outlined">{isOverdue ? 'autorenew' : 'chat'}</span>
                            {isOverdue ? 'Renovar' : 'Recordar'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
      <RenovationModal
        isOpen={renovationModalOpen}
        onClose={() => setRenovationModalOpen(false)}
        onRenewed={loadData}
        member={selectedMember ? {
          id: selectedMember.id,
          fullName: selectedMember.fullName,
          cedula: selectedMember.cedula,
          plan: selectedMember.plan,
          planId: selectedMember.planId,
          endDate: selectedMember.endDate
        } : undefined}
      />
      <AccessSetupModal
        isOpen={accessModalOpen}
        onClose={() => setAccessModalOpen(false)}
        member={newMember}
      />
    </>
  );
}
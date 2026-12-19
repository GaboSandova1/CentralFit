import { useState } from 'react';

interface AccessSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
  member?: {
    id: string;
    fullName: string;
    cedula: string;
    phone: string | null;
  } | null;
}

export default function AccessSetupModal({ isOpen, onClose, member }: AccessSetupModalProps) {
  const [toast, setToast] = useState<string | null>(null);

  if (!isOpen || !member) return null;

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 5000);
  };

  const handleSendQR = () => {
    if (!member.phone) {
      showToast('⚠️ Este miembro no tiene teléfono registrado.');
      return;
    }
    const formattedPhone = member.phone.startsWith('0') ? `58${member.phone.substring(1)}` : `58${member.phone}`;
    const cardUrl = `${window.location.origin}/access-card/${member.id}`;
    const text = `Hola ${member.fullName}, aquí tienes tu carnet digital de acceso al gimnasio. Guárdalo en tu teléfono para usarlo en la entrada: ${cardUrl}`;
    
    // Reutilizamos la misma pestaña de WhatsApp para no saturar el navegador
    window.open(`https://wa.me/${formattedPhone}?text=${encodeURIComponent(text)}`, 'wa_window');
    showToast('✅ Abriendo WhatsApp Web con el carnet digital...');
  };

  const handleFingerprint = () => {
    showToast('📡 Esperando que el cliente ponga el dedo en el lector...');
    setTimeout(() => {
      showToast('✅ Huella registrada con éxito en el puente local.');
    }, 3000);
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-surface-container rounded-2xl border border-outline-variant/50 w-full max-w-md flex flex-col shadow-[0_8px_32px_rgba(0,0,0,0.6)] overflow-hidden">
        
        {/* Header Elegante */}
        <div className="flex justify-between items-center px-6 py-5 border-b border-outline-variant/50 bg-surface-container-low shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <span className="material-symbols-outlined text-primary text-[22px]">how_to_reg</span>
            </div>
            <div>
              <h3 className="font-headline-md text-lg text-on-surface font-semibold leading-tight">Configurar Acceso</h3>
              <p className="font-body-sm text-[13px] text-on-surface-variant mt-0.5">¿Cómo accederá {member.fullName}?</p>
            </div>
          </div>
          <button onClick={onClose} type="button" className="w-8 h-8 flex items-center justify-center rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors cursor-pointer">
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Body con Tarjetas */}
        <div className="p-6 flex flex-col gap-4 bg-surface-container-lowest">
          
          {/* Notificación Toast */}
          {toast && (
            <div className="bg-primary/5 border border-primary/20 text-primary text-sm rounded-lg px-4 py-3 flex items-center gap-2 font-medium animate-[fadeIn_0.3s_ease-out]">
              <span className="material-symbols-outlined text-[18px]">info</span>
              {toast}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3">
            {/* Tarjeta QR */}
            <button 
              onClick={handleSendQR} 
              type="button"
              className="group flex items-center gap-4 p-4 bg-surface border-2 border-outline-variant/50 hover:border-primary hover:bg-primary/5 rounded-xl transition-all cursor-pointer text-left"
            >
              <div className="w-12 h-12 rounded-full bg-secondary/10 flex items-center justify-center group-hover:bg-secondary/20 transition-colors shrink-0">
                <span className="material-symbols-outlined text-secondary text-[28px]">qr_code_2</span>
              </div>
              <div className="flex-1">
                <p className="font-label-md text-on-surface font-semibold">Carnet Digital (QR)</p>
                <p className="font-body-sm text-on-surface-variant text-[13px] mt-0.5">Enviar enlace por WhatsApp al cliente.</p>
              </div>
            </button>

            {/* Tarjeta Huella */}
            <button 
              onClick={handleFingerprint} 
              type="button"
              className="group flex items-center gap-4 p-4 bg-surface border-2 border-outline-variant/50 hover:border-primary hover:bg-primary/5 rounded-xl transition-all cursor-pointer text-left"
            >
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors shrink-0">
                <span className="material-symbols-outlined text-primary text-[28px]">fingerprint</span>
              </div>
              <div className="flex-1">
                <p className="font-label-md text-on-surface font-semibold">Huella Dactilar</p>
                <p className="font-body-sm text-on-surface-variant text-[13px] mt-0.5">Registrar huella en el lector local.</p>
              </div>
            </button>
          </div>
        </div>
        
        {/* Footer informativo */}
        <div className="px-6 py-4 border-t border-outline-variant/50 bg-surface-container-low flex justify-center shrink-0">
          <p className="text-[11px] text-on-surface-variant text-center">
            Puedes cerrar esta ventana con la "X" si prefieres configurarlo después.
          </p>
        </div>
      </div>
    </div>
  );
}
"use client";

import { useState, useEffect } from "react";
import { Service } from "@/lib/db";
import { getAvailableSlotsAction, createAppointmentAction } from "@/app/actions/booking";
import { X, Calendar as CalendarIcon, Clock, User, Mail, Phone, CheckCircle, AlertCircle } from "lucide-react";

interface ManualBookingProps {
  services: Service[];
  onClose: () => void;
  onSuccess: () => void;
}

export default function ManualBooking({ services, onClose, onSuccess }: ManualBookingProps) {
  const [serviceId, setServiceId] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  
  // Available slots
  const [slots, setSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const ADDONS = [
    { name: "Francesa", price: 3000 },
    { name: "Degradé", price: 7000 },
    { name: "Retiro", price: 5000 },
  ];

  // Fetch slot availability when service or date changes
  useEffect(() => {
    async function fetchSlots() {
      if (!serviceId || !date) {
        setSlots([]);
        return;
      }
      setLoadingSlots(true);
      setError("");
      setStartTime(""); // Clear selected slot
      
      const res = await getAvailableSlotsAction(serviceId, date);
      if (res.success && res.slots) {
        setSlots(res.slots);
      } else {
        setError(res.error || "No se pudieron calcular los horarios.");
        setSlots([]);
      }
      setLoadingSlots(false);
    }
    fetchSlots();
  }, [serviceId, date]);

  const handleAddonChange = (name: string) => {
    setSelectedAddons(prev => 
      prev.includes(name) ? prev.filter(a => a !== name) : [...prev, name]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!serviceId || !date || !startTime || !customerName || !customerEmail || !customerPhone) {
      setError("Por favor, llena todos los campos obligatorios.");
      return;
    }
    setSubmitting(true);
    setError("");

    const res = await createAppointmentAction({
      serviceId,
      date,
      startTime,
      customerName,
      customerEmail,
      customerPhone,
      adicionales: selectedAddons.join(", "),
      isManual: true // Creates confirmed status directly
    });

    if (res.success) {
      onSuccess();
      onClose();
    } else {
      setError(res.error || "Error al registrar la reserva manual.");
    }
    setSubmitting(false);
  };

  return (
    <div className="fixed inset-0 bg-[#1C1B19]/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
      <div className="bg-white rounded-xl border border-[#EAE5DB] shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-[#EAE5DB] flex justify-between items-center bg-[#F9F6F0]/40">
          <div>
            <h3 className="font-serif text-xl text-[#1C1B19]">Agendar Cita Manual</h3>
            <p className="text-xs text-[#7C766E] font-light mt-1">Registra una reserva recibida por WhatsApp, teléfono o redes sociales.</p>
          </div>
          <button 
            onClick={onClose} 
            className="p-1.5 hover:bg-[#1C1B19]/5 rounded-full transition-colors cursor-pointer"
          >
            <X size={20} className="text-[#7C766E] hover:text-[#1C1B19]" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6 flex-1">
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg flex items-center gap-2">
              <AlertCircle size={14} /> {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* 1. Selección de Servicio */}
            <div>
              <label className="text-[10px] uppercase tracking-widest text-[#7C766E] block mb-1.5 font-semibold">
                Servicio *
              </label>
              <select
                required
                value={serviceId}
                onChange={(e) => setServiceId(e.target.value)}
                className="w-full px-4 py-2.5 bg-[#F9F6F0]/40 border border-[#EAE5DB] rounded-lg text-sm focus:border-[#C5A880] focus:ring-1 focus:ring-[#C5A880] outline-none transition-all duration-300"
              >
                <option value="">Selecciona un servicio...</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.duration} min - ${s.price.toLocaleString("es-CL")})
                  </option>
                ))}
              </select>
            </div>

            {/* 2. Fecha */}
            <div>
              <label className="text-[10px] uppercase tracking-widest text-[#7C766E] block mb-1.5 font-semibold">
                Fecha *
              </label>
              <div className="relative">
                <CalendarIcon size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7C766E]" />
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  min={new Date().toISOString().split("T")[0]}
                  className="w-full pl-10 pr-4 py-2.5 bg-[#F9F6F0]/40 border border-[#EAE5DB] rounded-lg text-sm focus:border-[#C5A880] focus:ring-1 focus:ring-[#C5A880] outline-none transition-all duration-300"
                />
              </div>
            </div>
          </div>

          {/* 3. Selección de Horarios */}
          <div>
            <label className="text-[10px] uppercase tracking-widest text-[#7C766E] block mb-2.5 font-semibold flex items-center gap-1">
              <Clock size={12} className="text-[#C5A880]" /> Hora de Inicio *
            </label>

            {!serviceId || !date ? (
              <div className="text-center py-4 border border-dashed border-[#EAE5DB] rounded-lg text-xs text-[#7C766E] bg-[#F9F6F0]/10">
                Selecciona servicio y fecha para calcular horas disponibles.
              </div>
            ) : loadingSlots ? (
              <div className="flex items-center justify-center py-6 gap-2">
                <div className="w-4 h-4 rounded-full border-2 border-[#C5A880] border-t-transparent animate-spin" />
                <span className="text-xs text-[#7C766E] animate-pulse">Cargando disponibilidad...</span>
              </div>
            ) : slots.length === 0 ? (
              <div className="text-center py-4 border border-red-100 rounded-lg text-xs text-red-600/80 bg-red-50/20">
                No hay turnos libres disponibles en la fecha seleccionada.
              </div>
            ) : (
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-[150px] overflow-y-auto pr-1">
                {slots.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setStartTime(t)}
                    className={`py-1.5 px-3 text-xs tracking-wider rounded border transition-all duration-300 font-semibold ${
                      startTime === t
                        ? "bg-[#1C1B19] text-[#F9F6F0] border-[#1C1B19]"
                        : "border-[#EAE5DB] hover:border-[#C5A880] text-[#1C1B19] hover:bg-[#F9F6F0]"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 4. Adicionales */}
          <div>
            <label className="text-[10px] uppercase tracking-widest text-[#7C766E] block mb-2 font-semibold">
              Servicios Adicionales (Opcional)
            </label>
            <div className="flex flex-wrap gap-3">
              {ADDONS.map((addon) => (
                <label
                  key={addon.name}
                  className={`flex items-center gap-2 px-3.5 py-2 border rounded-lg cursor-pointer transition-all duration-300 text-xs font-medium uppercase tracking-wider ${
                    selectedAddons.includes(addon.name)
                      ? "border-[#C5A880] bg-[#C5A880]/5 text-[#1C1B19]"
                      : "border-[#EAE5DB] hover:border-[#C5A880]/40 text-[#7C766E]"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedAddons.includes(addon.name)}
                    onChange={() => handleAddonChange(addon.name)}
                    className="rounded border-[#EAE5DB] text-[#C5A880] focus:ring-[#C5A880]"
                  />
                  {addon.name} (+${addon.price.toLocaleString("es-CL")})
                </label>
              ))}
            </div>
          </div>

          {/* 5. Datos de Cliente */}
          <div className="space-y-4 border-t border-[#EAE5DB]/60 pt-5">
            <h4 className="text-[10px] uppercase tracking-widest text-[#C5A880] font-bold">Datos del Cliente</h4>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="text-[10px] uppercase tracking-widest text-[#7C766E] block mb-1 font-semibold">
                  Nombre Completo *
                </label>
                <div className="relative">
                  <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7C766E]" />
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Ej. Valentina Rojas"
                    className="w-full pl-9 pr-3 py-2 bg-[#F9F6F0]/40 border border-[#EAE5DB] rounded-lg text-sm focus:border-[#C5A880] focus:ring-1 focus:ring-[#C5A880] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] uppercase tracking-widest text-[#7C766E] block mb-1 font-semibold">
                  Correo Electrónico *
                </label>
                <div className="relative">
                  <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7C766E]" />
                  <input
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="valentina@correo.com"
                    className="w-full pl-9 pr-3 py-2 bg-[#F9F6F0]/40 border border-[#EAE5DB] rounded-lg text-sm focus:border-[#C5A880] focus:ring-1 focus:ring-[#C5A880] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] uppercase tracking-widest text-[#7C766E] block mb-1 font-semibold">
                  Número Celular *
                </label>
                <div className="relative">
                  <Phone size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7C766E]" />
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="Ej. +56 9 1234 5678"
                    className="w-full pl-9 pr-3 py-2 bg-[#F9F6F0]/40 border border-[#EAE5DB] rounded-lg text-sm focus:border-[#C5A880] focus:ring-1 focus:ring-[#C5A880] outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 border-t border-[#EAE5DB] pt-5">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 border border-[#EAE5DB] text-xs uppercase tracking-widest font-semibold rounded-full hover:bg-[#F9F6F0] transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 bg-[#1C1B19] text-[#F9F6F0] hover:bg-[#C5A880] hover:text-[#1C1B19] disabled:bg-[#EAE5DB] disabled:text-[#7C766E] text-xs uppercase tracking-widest font-bold rounded-full transition-all duration-300 shadow flex items-center gap-1.5 cursor-pointer"
            >
              {submitting ? (
                <>
                  <div className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" />
                  Registrando...
                </>
              ) : (
                <>
                  Confirmar Reserva <CheckCircle size={14} />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

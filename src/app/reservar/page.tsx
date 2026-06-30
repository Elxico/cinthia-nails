"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Calendar, Clock, User, Mail, Phone, ChevronRight, ChevronLeft, Check, Sparkles } from "lucide-react";
import { getServicesAction, getAvailableSlotsAction, createAppointmentAction, getAddonsAction } from "../actions/booking";
import { Service, Addon } from "@/lib/db";

// Helper para formatear fechas en YYYY-MM-DD
function formatDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function ReservarPage() {
  const [step, setStep] = useState(1);
  const [services, setServices] = useState<Service[]>([]);
  const [loadingServices, setLoadingServices] = useState(true);

  // Selecciones del cliente
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedTime, setSelectedTime] = useState<string>("");
  
  // Adicionales
  const [addons, setAddons] = useState<Addon[]>([]);
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);

  // Disponibilidad de horas
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  // Formulario del cliente
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Estado del calendario (mes actual)
  const [currentMonth, setCurrentMonth] = useState(new Date());

  // Cargar servicios y adicionales en mount
  useEffect(() => {
    async function loadData() {
      const [resServices, resAddons] = await Promise.all([
        getServicesAction(),
        getAddonsAction()
      ]);
      
      if (resServices.success && resServices.services) {
        setServices(resServices.services);
      } else {
        setError("No se pudieron cargar los servicios. Por favor, recarga la página.");
      }
      setLoadingServices(false);

      if (resAddons.success && resAddons.addons) {
        setAddons(resAddons.addons);
      }
    }
    loadData();
  }, []);

  // Recalcular horas disponibles cuando cambie el servicio o la fecha seleccionada
  useEffect(() => {
    async function loadSlots() {
      if (!selectedService || !selectedDate) return;
      setLoadingSlots(true);
      setSelectedTime(""); // Resetear hora anterior
      const res = await getAvailableSlotsAction(selectedService.id, selectedDate);
      if (res.success && res.slots) {
        setAvailableSlots(res.slots);
      } else {
        setAvailableSlots([]);
      }
      setLoadingSlots(false);
    }
    loadSlots();
  }, [selectedService, selectedDate]);

  // Generar días del mes actual para el calendario
  const getDaysInMonth = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    const days = [];
    
    // Rellenar días en blanco al inicio (según el día de la semana del día 1, ajustado a lunes inicio)
    let startDayOfWeek = firstDay.getDay() - 1;
    if (startDayOfWeek === -1) startDayOfWeek = 6; // Domingo al final

    for (let i = 0; i < startDayOfWeek; i++) {
      days.push(null);
    }

    // Días del mes
    for (let d = 1; d <= lastDay.getDate(); d++) {
      days.push(new Date(year, month, d));
    }

    return days;
  };

  const changeMonth = (offset: number) => {
    const newMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + offset, 1);
    const today = new Date();
    today.setDate(1);
    today.setHours(0,0,0,0);
    if (newMonth >= today || offset > 0) {
      setCurrentMonth(newMonth);
    }
  };

  const handleDateSelect = (date: Date) => {
    // Bloquear domingos
    if (date.getDay() === 0) return;
    
    // Bloquear días pasados
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (date < today) return;

    setSelectedDate(formatDateString(date));
  };

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleAddonChange = (addonName: string) => {
    setSelectedAddons((prev) =>
      prev.includes(addonName)
        ? prev.filter((a) => a !== addonName)
        : [...prev, addonName]
    );
  };

  // Precios formateados
  const getPrices = () => {
    if (!selectedService) return { base: 0, addons: 0, total: 0 };
    const base = Number(selectedService.price) || 0;
    const addonsPrice = selectedAddons.reduce((sum, name) => {
      const addon = addons.find((a) => a.name === name);
      return sum + (addon ? addon.price : 0);
    }, 0);
    return {
      base,
      addons: addonsPrice,
      total: base + addonsPrice,
    };
  };

  const formatCLP = (val: any) => {
    if (val === undefined || val === null) return "$0";
    const num = typeof val === "number" ? val : Number(String(val).replace(/[^0-9.-]+/g, ""));
    if (isNaN(num)) return "$0";
    return "$" + num.toLocaleString("es-CL");
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedService || !selectedDate || !selectedTime) return;

    setSubmitting(true);
    setError("");

    const result = await createAppointmentAction({
      serviceId: selectedService.id,
      date: selectedDate,
      startTime: selectedTime,
      customerName: formData.name,
      customerEmail: formData.email,
      customerPhone: formData.phone,
      adicionales: selectedAddons.join(", "),
    });

    if (result.success) {
      setStep(4); // Cita completada
    } else {
      setError(result.error || "Hubo un error al procesar tu reserva. Inténtalo de nuevo.");
    }
    setSubmitting(false);
  };

  const formatDateLabel = (dateStr: string) => {
    if (!dateStr) return "";
    const [year, month, day] = dateStr.split("-").map(Number);
    const d = new Date(year, month - 1, day);
    return d.toLocaleDateString("es-ES", {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
  };

  return (
    <div className="min-h-screen bg-[#F9F6F0] text-[#1C1B19] font-sans antialiased pb-20 relative">
      {/* Header minimalista */}
      <header className="border-b border-[#EAE5DB]/60 bg-[#F9F6F0]/85 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between">
          <Link href="/" className="flex flex-col">
            <span className="font-serif text-lg tracking-[0.15em] text-[#1C1B19] uppercase font-semibold">
              Manicura & Mirada
            </span>
            <span className="text-[8px] tracking-[0.2em] text-[#7C766E] uppercase font-semibold leading-none mt-1">
              Manicura & Pedicura Profesional
            </span>
          </Link>
          
          <div className="flex items-center gap-2 text-xs text-[#7C766E] tracking-[0.1em] uppercase">
            <span className={step >= 1 ? "text-[#C5A880] font-semibold" : ""}>Servicio</span>
            <ChevronRight size={12} className="text-[#EAE5DB]" />
            <span className={step >= 2 ? "text-[#C5A880] font-semibold" : ""}>Fecha & Hora</span>
            <ChevronRight size={12} className="text-[#EAE5DB]" />
            <span className={step >= 3 ? "text-[#C5A880] font-semibold" : ""}>Tus Datos</span>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 mt-12">
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg">
            {error}
          </div>
        )}

        {/* PASO 1: SELECCIÓN DE SERVICIO */}
        {step === 1 && (
          <div>
            <div className="text-center mb-10">
              <span className="text-xs uppercase tracking-[0.25em] text-[#C5A880] font-semibold block mb-2">
                PASO 1 DE 3
              </span>
              <h2 className="text-3xl md:text-4xl font-serif font-light">¿Qué tratamiento deseas reservar?</h2>
              <p className="text-[#7C766E] font-light mt-2 text-sm md:text-base">
                Selecciona uno de nuestros servicios premium diseñados meticulosamente.
              </p>
            </div>

            {loadingServices ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-pulse mt-8">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div key={n} className="h-44 bg-[#EAE5DB]/40 rounded-xl border border-[#EAE5DB]" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
                {services.map((service) => (
                  <div
                    key={service.id}
                    onClick={() => {
                      setSelectedService(service);
                      setSelectedAddons([]); // Limpiar addons previos
                      setStep(2);
                    }}
                    className={`p-6 rounded-xl border transition-all duration-300 cursor-pointer flex flex-col justify-between h-52 group bg-white ${
                      selectedService?.id === service.id
                        ? "border-[#C5A880] shadow-md shadow-[#C5A880]/5"
                        : "border-[#EAE5DB] hover:border-[#C5A880]/50 hover:shadow-sm"
                    }`}
                  >
                    <div>
                      <div className="flex justify-between items-start mb-3">
                        <h3 className="font-serif text-xl font-light text-[#1C1B19] group-hover:text-[#C5A880] transition-colors duration-300">
                          {service.name}
                        </h3>
                        <span className="font-serif text-base text-[#1C1B19] shrink-0 ml-2">
                          {formatCLP(service.price)}
                        </span>
                      </div>
                      <p className="text-xs text-[#7C766E] font-light line-clamp-3 leading-relaxed">
                        {service.desc || "Un tratamiento exclusivo para tus uñas."}
                      </p>
                    </div>
                    
                    <div className="flex items-center justify-between pt-4 border-t border-[#F5EFE4] text-xs uppercase tracking-widest text-[#7C766E]">
                      <span className="flex items-center gap-1.5 font-medium">
                        <Clock size={14} className="text-[#C5A880]" />
                        {service.duration} MIN
                      </span>
                      <span className="text-[#C5A880] flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                        Seleccionar <ChevronRight size={14} />
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* PASO 2: SELECCIÓN DE FECHA Y HORA */}
        {step === 2 && selectedService && (
          <div>
            <button
              onClick={() => setStep(1)}
              className="text-xs uppercase tracking-wider text-[#7C766E] hover:text-[#1C1B19] flex items-center gap-1 mb-6 transition-colors"
            >
              <ChevronLeft size={14} /> Volver a servicios
            </button>

            <div className="text-center mb-10">
              <span className="text-xs uppercase tracking-[0.25em] text-[#C5A880] font-semibold block mb-2">
                PASO 2 DE 3
              </span>
              <h2 className="text-3xl font-serif font-light">Elige Fecha y Hora</h2>
              <p className="text-[#7C766E] font-light text-sm mt-2">
                Servicio seleccionado: <strong className="font-medium text-[#1C1B19]">{selectedService.name}</strong> ({selectedService.duration} min)
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-8">
              {/* Calendario */}
              <div className="lg:col-span-7 bg-white p-6 rounded-xl border border-[#EAE5DB] shadow-sm">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="font-serif text-lg text-[#1C1B19] capitalize">
                    {currentMonth.toLocaleDateString("es-ES", { month: "long", year: "numeric" })}
                  </h3>
                  <div className="flex gap-2">
                    <button
                      onClick={() => changeMonth(-1)}
                      className="p-2 border border-[#EAE5DB] rounded-full hover:bg-[#F9F6F0] transition-colors"
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <button
                      onClick={() => changeMonth(1)}
                      className="p-2 border border-[#EAE5DB] rounded-full hover:bg-[#F9F6F0] transition-colors"
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-y-3 gap-x-1 text-center text-xs uppercase tracking-wider font-semibold text-[#7C766E] mb-2">
                  <span>LU</span>
                  <span>MA</span>
                  <span>MI</span>
                  <span>JU</span>
                  <span>VI</span>
                  <span>SÁ</span>
                  <span className="text-red-400">DO</span>
                </div>

                <div className="grid grid-cols-7 gap-y-2 gap-x-1 text-center">
                  {getDaysInMonth().map((date, idx) => {
                    if (!date) return <div key={`empty-${idx}`} />;
                    
                    const dateStr = formatDateString(date);
                    const isSelected = selectedDate === dateStr;
                    const isSunday = date.getDay() === 0;
                    
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    const isPast = date < today;

                    let btnClass = "h-10 w-10 flex items-center justify-center mx-auto rounded-full text-sm transition-all duration-300 ";
                    
                    if (isPast || isSunday) {
                      btnClass += "text-[#EAE5DB] cursor-not-allowed pointer-events-none";
                    } else if (isSelected) {
                      btnClass += "bg-[#1C1B19] text-[#F9F6F0] font-medium shadow-sm scale-105";
                    } else {
                      btnClass += "hover:bg-[#C5A880]/15 hover:text-[#1C1B19] text-[#1C1B19] cursor-pointer";
                    }

                    return (
                      <button
                        key={dateStr}
                        onClick={() => handleDateSelect(date)}
                        className={btnClass}
                        disabled={isPast || isSunday}
                        type="button"
                      >
                        {date.getDate()}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-6 flex justify-between items-center text-[10px] text-[#7C766E] tracking-wider uppercase border-t border-[#F5EFE4] pt-4 px-1">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full border border-[#EAE5DB] bg-white inline-block" />
                    Disponible
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#1C1B19] inline-block" />
                    Seleccionado
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#EAE5DB]/50 inline-block" />
                    No Disponible / Cerrado
                  </div>
                </div>
              </div>

              {/* Horas disponibles */}
              <div className="lg:col-span-5 flex flex-col justify-between">
                <div className="bg-white p-6 rounded-xl border border-[#EAE5DB] shadow-sm flex-1 min-h-[300px] flex flex-col">
                  <h3 className="font-serif text-lg text-[#1C1B19] mb-4 flex items-center gap-2">
                    <Clock size={18} className="text-[#C5A880]" />
                    Horas Disponibles
                  </h3>

                  {!selectedDate ? (
                    <div className="flex-1 flex items-center justify-center text-center text-sm text-[#7C766E] font-light p-6">
                      Selecciona una fecha en el calendario para ver los horarios libres.
                    </div>
                  ) : loadingSlots ? (
                    <div className="flex-1 flex flex-col items-center justify-center p-6 gap-3">
                      <div className="w-8 h-8 rounded-full border-2 border-[#C5A880] border-t-transparent animate-spin" />
                      <span className="text-xs uppercase tracking-widest text-[#7C766E] animate-pulse">Calculando disponibilidad...</span>
                    </div>
                  ) : availableSlots.length === 0 ? (
                    <div className="flex-1 flex items-center justify-center text-center text-sm text-red-600/70 font-light p-6">
                      No quedan turnos libres para esta fecha. Intenta con otro día.
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-2 overflow-y-auto max-h-[250px] pr-1">
                      {availableSlots.map((time) => (
                        <button
                          key={time}
                          onClick={() => setSelectedTime(time)}
                          className={`py-2 px-3 text-xs tracking-wider rounded-lg border transition-all duration-300 font-medium ${
                            selectedTime === time
                              ? "bg-[#C5A880] text-[#1C1B19] border-[#C5A880]"
                              : "border-[#EAE5DB] hover:border-[#C5A880] text-[#1C1B19] hover:bg-[#F9F6F0]"
                          }`}
                          type="button"
                        >
                          {time}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Botón continuar */}
                <button
                  disabled={!selectedDate || !selectedTime}
                  onClick={() => setStep(3)}
                  className={`mt-4 w-full py-4 rounded-full text-xs uppercase tracking-widest font-semibold flex items-center justify-center gap-2 transition-all duration-500 shadow-md ${
                    selectedDate && selectedTime
                      ? "bg-[#1C1B19] text-[#F9F6F0] hover:bg-[#C5A880] hover:text-[#1C1B19] cursor-pointer"
                      : "bg-[#EAE5DB] text-[#7C766E] cursor-not-allowed"
                  }`}
                >
                  Continuar <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* PASO 3: CONFIRMACIÓN, ADICIONALES Y DATOS DE CONTACTO */}
        {step === 3 && selectedService && selectedDate && selectedTime && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
            
            {/* Columna Izquierda: Adicionales y Resumen de Precios */}
            <div className="bg-white p-6 rounded-xl border border-[#EAE5DB] shadow-sm space-y-6">
              <h3 className="font-serif text-lg text-[#1C1B19] border-b border-[#F5EFE4] pb-3">
                ¿Deseas agregar algún adicional?
              </h3>
              
              <div className="space-y-3">
                {addons.map((addon) => (
                  <label
                    key={addon.id}
                    className={`flex items-center justify-between p-3.5 rounded-lg border cursor-pointer transition-all duration-300 ${
                      selectedAddons.includes(addon.name)
                        ? "border-[#C5A880] bg-[#C5A880]/5"
                        : "border-[#EAE5DB] hover:border-[#C5A880]/40 bg-[#F9F6F0]/20"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={selectedAddons.includes(addon.name)}
                        onChange={() => handleAddonChange(addon.name)}
                        className="rounded border-[#EAE5DB] text-[#C5A880] focus:ring-[#C5A880] w-4 h-4 cursor-pointer"
                      />
                      <span className="text-xs uppercase tracking-wider font-semibold text-[#1C1B19]">
                        {addon.name}
                      </span>
                    </div>
                    <span className="text-xs text-[#7C766E] font-medium">
                      +{formatCLP(addon.price)}
                    </span>
                  </label>
                ))}
              </div>

              {/* Resumen Detallado */}
              <div className="bg-[#F9F6F0] p-5 rounded-lg border border-[#EAE5DB] text-xs space-y-2.5">
                <h4 className="font-semibold uppercase tracking-wider text-[10px] text-[#7C766E] mb-2 border-b border-[#EAE5DB] pb-1.5">
                  Resumen de Reserva
                </h4>
                <div className="flex justify-between">
                  <span className="text-[#7C766E]">Servicio Base:</span>
                  <span className="font-semibold text-[#1C1B19]">{selectedService.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#7C766E]">Valor Base:</span>
                  <span className="font-semibold text-[#1C1B19]">{formatCLP(selectedService.price)}</span>
                </div>
                {selectedAddons.length > 0 && (
                  <div className="flex justify-between text-amber-800 bg-amber-50/50 p-1.5 rounded border border-amber-100/50">
                    <span>Adicionales ({selectedAddons.join(", ")}):</span>
                    <span className="font-bold">+{formatCLP(getPrices().addons)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[#7C766E]">Fecha:</span>
                  <span className="font-semibold capitalize text-[#1C1B19]">{formatDateLabel(selectedDate)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#7C766E]">Hora:</span>
                  <span className="font-semibold text-[#1C1B19]">{selectedTime} hs</span>
                </div>
                <div className="flex justify-between border-t border-[#EAE5DB] pt-3 mt-3 text-sm text-[#1C1B19]">
                  <span className="font-medium text-[#7C766E]">Total Estimado:</span>
                  <span className="font-serif font-bold text-[#C5A880] text-base">
                    {formatCLP(getPrices().total)}
                  </span>
                </div>
              </div>
            </div>

            {/* Columna Derecha: Formulario de Contacto */}
            <div className="bg-white p-6 rounded-xl border border-[#EAE5DB] shadow-sm">
              <button
                onClick={() => setStep(2)}
                className="text-xs uppercase tracking-wider text-[#7C766E] hover:text-[#1C1B19] flex items-center gap-1 mb-6 transition-colors"
                type="button"
              >
                <ChevronLeft size={14} /> Volver a fecha y hora
              </button>

              <div className="mb-6">
                <h3 className="font-serif text-2xl font-light text-[#1C1B19] mb-1">Tus Datos de Contacto</h3>
                <p className="text-xs text-[#7C766E] font-light">
                  Ingresa tu información para confirmar tu cita.
                </p>
              </div>

              <form onSubmit={handleBookingSubmit} className="space-y-4">
                <div>
                  <label className="text-[10px] uppercase tracking-widest text-[#7C766E] block mb-1 font-semibold">
                    Nombre Completo
                  </label>
                  <div className="relative">
                    <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7C766E]" />
                    <input
                      type="text"
                      name="name"
                      required
                      value={formData.name}
                      onChange={handleFormChange}
                      placeholder="Ej. Valentina Gómez"
                      className="w-full pl-10 pr-4 py-3 bg-[#F9F6F0]/50 border border-[#EAE5DB] rounded-lg text-sm focus:border-[#C5A880] focus:ring-1 focus:ring-[#C5A880] outline-none transition-all duration-300"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] uppercase tracking-widest text-[#7C766E] block mb-1 font-semibold">
                    Correo Electrónico
                  </label>
                  <div className="relative">
                    <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7C766E]" />
                    <input
                      type="email"
                      name="email"
                      required
                      value={formData.email}
                      onChange={handleFormChange}
                      placeholder="ejemplo@correo.com"
                      className="w-full pl-10 pr-4 py-3 bg-[#F9F6F0]/50 border border-[#EAE5DB] rounded-lg text-sm focus:border-[#C5A880] focus:ring-1 focus:ring-[#C5A880] outline-none transition-all duration-300"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] uppercase tracking-widest text-[#7C766E] block mb-1 font-semibold">
                    Número de Celular
                  </label>
                  <div className="relative">
                    <Phone size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7C766E]" />
                    <input
                      type="tel"
                      name="phone"
                      required
                      value={formData.phone}
                      onChange={handleFormChange}
                      placeholder="Ej. +56 9 1234 5678"
                      className="w-full pl-10 pr-4 py-3 bg-[#F9F6F0]/50 border border-[#EAE5DB] rounded-lg text-sm focus:border-[#C5A880] focus:ring-1 focus:ring-[#C5A880] outline-none transition-all duration-300"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full mt-6 py-4 bg-[#1C1B19] text-[#F9F6F0] hover:bg-[#C5A880] hover:text-[#1C1B19] disabled:bg-[#EAE5DB] disabled:text-[#7C766E] rounded-full text-xs uppercase tracking-widest font-semibold flex items-center justify-center gap-2 transition-all duration-500 shadow-md cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <div className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
                      Procesando reserva...
                    </>
                  ) : (
                    <>
                      Confirmar Reserva <Check size={16} />
                    </>
                  )}
                </button>
              </form>
            </div>

          </div>
        )}

        {/* PASO 4: EXITO */}
        {step === 4 && selectedService && selectedDate && selectedTime && (
          <div className="max-w-md mx-auto bg-white p-8 rounded-xl border border-[#EAE5DB] shadow-md text-center py-12">
            <div className="w-16 h-16 bg-[#C5A880]/15 text-[#C5A880] rounded-full flex items-center justify-center mx-auto mb-6 scale-110">
              <Sparkles size={32} />
            </div>

            <h2 className="text-3xl font-serif font-light text-[#1C1B19] mb-3">¡Reserva Completada!</h2>
            <p className="text-sm text-[#7C766E] font-light leading-relaxed mb-6">
              Muchas gracias <strong>{formData.name}</strong>. Tu cita ha sido confirmada y hemos enviado un correo de comprobante a <span className="text-[#1C1B19] font-medium">{formData.email}</span>.
            </p>

            {/* Ficha Resumen Final */}
            <div className="bg-[#F9F6F0] p-5 rounded-lg border border-[#EAE5DB]/60 text-left text-xs mb-8 space-y-2">
              <div className="flex justify-between">
                <span className="text-[#7C766E] font-medium">Tratamiento:</span>
                <span className="font-semibold text-[#1C1B19] text-right">{selectedService.name}</span>
              </div>
              {selectedAddons.length > 0 && (
                <div className="flex justify-between text-amber-800">
                  <span className="font-medium">Adicionales:</span>
                  <span className="font-semibold text-right">+ {selectedAddons.join(", ")}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#7C766E] font-medium">Fecha:</span>
                <span className="font-semibold text-right capitalize">{formatDateLabel(selectedDate)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#7C766E] font-medium">Hora de inicio:</span>
                <span className="font-semibold text-right">{selectedTime} hs</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#7C766E] font-medium">Valor Total:</span>
                <span className="font-serif font-semibold text-right text-[#C5A880] text-sm">{formatCLP(getPrices().total)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#7C766E] font-medium">Ubicación:</span>
                <span className="font-semibold text-right text-[#1C1B19]">Ramón Freire 2412, Quilpué, Valparaíso (Local Palumbo)</span>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <Link
                href="/"
                className="w-full py-3.5 border border-[#1C1B19] text-[#1C1B19] hover:bg-[#1C1B19] hover:text-[#F9F6F0] rounded-full text-xs uppercase tracking-widest font-semibold transition-all duration-500 inline-block text-center"
              >
                Volver al Inicio
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

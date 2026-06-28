"use client";

import { useState } from "react";
import { BusinessHour } from "@/lib/db";
import { updateBusinessHoursAction } from "@/app/actions/booking";
import { Save, AlertCircle, CheckCircle, Clock } from "lucide-react";

interface HoursConfigProps {
  businessHours: BusinessHour[];
  onRefresh: () => void;
}

export default function HoursConfig({ businessHours, onRefresh }: HoursConfigProps) {
  const [hours, setHours] = useState<BusinessHour[]>(
    [...businessHours].sort((a, b) => {
      // Ordenar Lunes a Domingo (1, 2, 3, 4, 5, 6, 0)
      const valA = a.day_of_week === 0 ? 7 : a.day_of_week;
      const valB = b.day_of_week === 0 ? 7 : b.day_of_week;
      return valA - valB;
    })
  );

  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const DAYS_NAME = [
    "Domingo",
    "Lunes",
    "Martes",
    "Miércoles",
    "Jueves",
    "Viernes",
    "Sábado",
  ];

  const handleToggleOpen = (idx: number) => {
    setHours((prev) =>
      prev.map((h, i) => (i === idx ? { ...h, is_open: !h.is_open } : h))
    );
  };

  const handleTimeChange = (idx: number, field: "open_time" | "close_time", value: string) => {
    setHours((prev) =>
      prev.map((h, i) => (i === idx ? { ...h, [field]: value } : h))
    );
  };

  const handleIntervalChange = (idx: number, value: number) => {
    setHours((prev) =>
      prev.map((h, i) => (i === idx ? { ...h, slot_interval: value } : h))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSuccess("");
    setError("");

    // Validate times
    for (const h of hours) {
      if (h.is_open) {
        const openMin = timeToMinutes(h.open_time);
        const closeMin = timeToMinutes(h.close_time);
        if (openMin >= closeMin) {
          setError(`La hora de cierre debe ser mayor a la hora de apertura para el día ${DAYS_NAME[h.day_of_week]}.`);
          setSubmitting(false);
          return;
        }
      }
    }

    const res = await updateBusinessHoursAction(hours);
    if (res.success) {
      setSuccess("Configuración de horarios y disponibilidad guardada con éxito.");
      onRefresh();
    } else {
      setError(res.error || "No se pudieron actualizar los horarios.");
    }
    setSubmitting(false);
  };

  function timeToMinutes(timeStr: string): number {
    const [hrs, mins] = timeStr.split(":").map(Number);
    return hrs * 60 + mins;
  }

  // Formatting helper for times in input values (ensure "HH:MM")
  const formatTimeInput = (timeStr: string) => {
    if (!timeStr) return "00:00";
    return timeStr.substring(0, 5);
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      <div>
        <h2 className="text-2xl font-serif font-light text-[#1C1B19]">Horarios y Disponibilidad</h2>
        <p className="text-xs text-[#7C766E] font-light mt-1">
          Establece los días de atención, el horario comercial y el intervalo de tiempo entre citas.
        </p>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg flex items-center gap-2">
          <AlertCircle size={14} /> {error}
        </div>
      )}

      {success && (
        <div className="p-4 bg-green-50 border border-green-200 text-green-700 text-xs rounded-lg flex items-center gap-2">
          <CheckCircle size={14} /> {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-[#EAE5DB] shadow-sm overflow-hidden">
        <div className="p-6 divide-y divide-[#EAE5DB]/60 space-y-5">
          {hours.map((h, idx) => {
            const dayName = DAYS_NAME[h.day_of_week];
            return (
              <div key={h.day_of_week} className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-5 first:pt-0">
                {/* Checkbox de Día */}
                <div className="flex items-center gap-4 w-40">
                  <input
                    type="checkbox"
                    id={`open-${h.day_of_week}`}
                    checked={h.is_open}
                    onChange={() => handleToggleOpen(idx)}
                    className="rounded border-[#EAE5DB] text-[#C5A880] focus:ring-[#C5A880] w-4.5 h-4.5 cursor-pointer"
                  />
                  <label htmlFor={`open-${h.day_of_week}`} className="font-medium text-[#1C1B19] select-none cursor-pointer">
                    {dayName}
                  </label>
                </div>

                {/* Selección de Horas si está abierto */}
                {h.is_open ? (
                  <div className="flex flex-wrap items-center gap-4 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-[#7C766E]">Apertura</span>
                      <input
                        type="time"
                        required
                        value={formatTimeInput(h.open_time)}
                        onChange={(e) => handleTimeChange(idx, "open_time", e.target.value)}
                        className="px-3 py-1.5 bg-[#F9F6F0]/40 border border-[#EAE5DB] rounded-lg text-xs font-mono focus:border-[#C5A880] outline-none"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-[#7C766E]">Cierre</span>
                      <input
                        type="time"
                        required
                        value={formatTimeInput(h.close_time)}
                        onChange={(e) => handleTimeChange(idx, "close_time", e.target.value)}
                        className="px-3 py-1.5 bg-[#F9F6F0]/40 border border-[#EAE5DB] rounded-lg text-xs font-mono focus:border-[#C5A880] outline-none"
                      />
                    </div>

                    <div className="flex items-center gap-2 md:ml-auto">
                      <span className="text-xs text-[#7C766E]">Intervalo</span>
                      <select
                        value={h.slot_interval}
                        onChange={(e) => handleIntervalChange(idx, Number(e.target.value))}
                        className="px-3 py-1.5 bg-[#F9F6F0]/40 border border-[#EAE5DB] rounded-lg text-xs focus:border-[#C5A880] outline-none"
                      >
                        <option value={15}>Cada 15 min</option>
                        <option value={30}>Cada 30 min</option>
                        <option value={45}>Cada 45 min</option>
                        <option value={60}>Cada 60 min</option>
                      </select>
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 flex items-center text-xs text-[#7C766E] italic bg-[#F9F6F0]/30 rounded-lg py-2 px-4 border border-[#EAE5DB]/40 border-dashed">
                    Cerrado - No disponible para reservas online
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="bg-[#F9F6F0]/40 p-4 border-t border-[#EAE5DB] flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="flex items-center gap-1.5 px-6 py-2.5 bg-[#1C1B19] text-[#F9F6F0] hover:bg-[#C5A880] hover:text-[#1C1B19] disabled:bg-[#EAE5DB] disabled:text-[#7C766E] text-xs uppercase tracking-widest font-bold rounded-full transition-all duration-300 shadow cursor-pointer"
          >
            {submitting ? (
              <div className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" />
            ) : (
              <Save size={14} />
            )}
            Guardar Configuración
          </button>
        </div>
      </form>
    </div>
  );
}

"use client";

import { Appointment, Service, Addon } from "@/lib/db";
import { DollarSign, Calendar, TrendingUp, Users, Percent, Sparkles, Clock } from "lucide-react";

interface DashboardProps {
  appointments: Appointment[];
  addons: Addon[];
}

export default function Dashboard({ appointments, addons }: DashboardProps) {
  const formatCLP = (val: any) => {
    if (val === undefined || val === null) return "$0";
    const num = typeof val === "number" ? val : Number(String(val).replace(/[^0-9.-]+/g, ""));
    if (isNaN(num)) return "$0";
    return "$" + num.toLocaleString("es-CL");
  };

  // Date parsing helpers
  const getTodayStr = () => {
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, "0");
    const d = String(today.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };

  const getStartOfWeek = (d: Date) => {
    const date = new Date(d);
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1); // lunes es primer día
    return new Date(date.setDate(diff));
  };

  const todayStr = getTodayStr();
  const startOfWeek = getStartOfWeek(new Date());
  startOfWeek.setHours(0,0,0,0);

  // Helper to calculate total revenue of an appointment
  const getAppTotal = (app: Appointment) => {
    const base = app.service?.price || 0;
    let extra = 0;
    if (app.adicionales) {
      const selectedNames = app.adicionales.split(", ").map(s => s.trim().toLowerCase());
      selectedNames.forEach(name => {
        const addon = addons.find(a => a.name.toLowerCase() === name);
        if (addon) extra += addon.price;
      });
    }
    return base + extra;
  };

  // Filter lists
  const todayApps = appointments.filter(a => a.date === todayStr && a.status !== "cancelled" && a.status !== "no_show");
  
  const thisWeekApps = appointments.filter(a => {
    const appDate = new Date(a.date + "T00:00:00");
    return appDate >= startOfWeek && a.status !== "cancelled";
  });

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  const thisMonthCompletedApps = appointments.filter(a => {
    const appDate = new Date(a.date + "T00:00:00");
    return appDate.getFullYear() === currentYear && 
           appDate.getMonth() === currentMonth && 
           a.status === "completed";
  });

  // KPI calculations
  const totalRevenueMonth = thisMonthCompletedApps.reduce((sum, a) => sum + getAppTotal(a), 0);
  const ticketMedio = thisMonthCompletedApps.length > 0 
    ? Math.round(totalRevenueMonth / thisMonthCompletedApps.length) 
    : 0;

  // Occupancy rate calculation (based on total booked duration vs total capacity of 10 hours/day for Monday-Saturday)
  // Let's analyze this week
  const weekTotalBookedMin = thisWeekApps
    .filter(a => a.status === "confirmed" || a.status === "completed")
    .reduce((sum, a) => sum + (a.service?.duration || 45), 0);
  
  const weeklyCapacityMin = 6 * 10 * 60; // 6 dias, 10 horas/dia (10:00 - 20:00) = 3600 min
  const occupancyRate = Math.min(100, Math.round((weekTotalBookedMin / weeklyCapacityMin) * 100));

  // Service popularity
  const serviceCounts: { [key: string]: { count: number; name: string } } = {};
  appointments.forEach(a => {
    if (a.service) {
      if (!serviceCounts[a.service.id]) {
        serviceCounts[a.service.id] = { count: 0, name: a.service.name };
      }
      if (a.status !== "cancelled") {
        serviceCounts[a.service.id].count++;
      }
    }
  });

  let popularService = "N/A";
  let maxCount = 0;
  Object.values(serviceCounts).forEach(s => {
    if (s.count > maxCount) {
      maxCount = s.count;
      popularService = s.name;
    }
  });

  // Chart Data 1: Completed Revenue for the last 7 days
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    const dateStr = `${y}-${m}-${day}`;
    
    const dayCompleted = appointments.filter(a => a.date === dateStr && a.status === "completed");
    const total = dayCompleted.reduce((sum, a) => sum + getAppTotal(a), 0);
    
    return {
      label: d.toLocaleDateString("es-CL", { weekday: "short", day: "numeric" }),
      value: total
    };
  });

  const maxDailyRevenue = Math.max(...last7Days.map(d => d.value), 50000);

  // Chart Data 2: Appointments Count by Service
  const serviceChartData = Object.values(serviceCounts)
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);

  const maxServiceCount = Math.max(...serviceChartData.map(s => s.count), 1);

  // Chart Data 3: Density by time slot (10:00, 11:00, 12:00, etc.)
  const timeSlots = ["10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00"];
  const timeSlotData = timeSlots.map(slot => {
    const slotHour = slot.substring(0, 2);
    const count = appointments.filter(a => a.start_time.startsWith(slotHour) && a.status !== "cancelled").length;
    return {
      label: slot,
      count
    };
  });

  const maxTimeCount = Math.max(...timeSlotData.map(t => t.count), 1);

  return (
    <div className="space-y-10 animate-fade-in">
      {/* Saludo */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-serif font-light text-[#1C1B19]">Resumen del Negocio</h2>
          <p className="text-sm text-[#7C766E] font-light mt-1">
            Visualiza el estado de tus citas, facturación y clientes en tiempo real.
          </p>
        </div>
        <div className="bg-[#C5A880]/10 border border-[#C5A880]/30 rounded-xl px-4 py-2 flex items-center gap-2 text-xs uppercase tracking-wider text-[#C5A880] font-semibold">
          <Sparkles size={14} /> Modo Administrador Activo
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {/* KPI 1 */}
        <div className="bg-white p-5 rounded-xl border border-[#EAE5DB] shadow-sm flex flex-col justify-between min-h-[110px]">
          <div className="flex justify-between items-start">
            <span className="text-[10px] uppercase tracking-widest text-[#7C766E] font-semibold">Citas Hoy</span>
            <Calendar size={16} className="text-[#C5A880]" />
          </div>
          <div className="mt-4">
            <span className="text-3xl font-serif font-light text-[#1C1B19]">{todayApps.length}</span>
            <span className="text-[10px] text-[#7C766E] block mt-1">programadas para hoy</span>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-white p-5 rounded-xl border border-[#EAE5DB] shadow-sm flex flex-col justify-between min-h-[110px]">
          <div className="flex justify-between items-start">
            <span className="text-[10px] uppercase tracking-widest text-[#7C766E] font-semibold">Esta Semana</span>
            <Clock size={16} className="text-[#C5A880]" />
          </div>
          <div className="mt-4">
            <span className="text-3xl font-serif font-light text-[#1C1B19]">{thisWeekApps.length}</span>
            <span className="text-[10px] text-[#7C766E] block mt-1">citas registradas</span>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-white p-5 rounded-xl border border-[#EAE5DB] shadow-sm flex flex-col justify-between min-h-[110px]">
          <div className="flex justify-between items-start">
            <span className="text-[10px] uppercase tracking-widest text-[#7C766E] font-semibold">Facturación Mes</span>
            <DollarSign size={16} className="text-[#C5A880]" />
          </div>
          <div className="mt-4">
            <span className="text-2xl font-serif font-light text-emerald-800">{formatCLP(totalRevenueMonth)}</span>
            <span className="text-[10px] text-emerald-700 font-medium block mt-1">solo citas completadas</span>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-white p-5 rounded-xl border border-[#EAE5DB] shadow-sm flex flex-col justify-between min-h-[110px]">
          <div className="flex justify-between items-start">
            <span className="text-[10px] uppercase tracking-widest text-[#7C766E] font-semibold">Ticket Medio</span>
            <TrendingUp size={16} className="text-[#C5A880]" />
          </div>
          <div className="mt-4">
            <span className="text-2xl font-serif font-light text-[#1C1B19]">{formatCLP(ticketMedio)}</span>
            <span className="text-[10px] text-[#7C766E] block mt-1">promedio por servicio</span>
          </div>
        </div>

        {/* KPI 5 */}
        <div className="bg-white p-5 rounded-xl border border-[#EAE5DB] shadow-sm flex flex-col justify-between min-h-[110px]">
          <div className="flex justify-between items-start">
            <span className="text-[10px] uppercase tracking-widest text-[#7C766E] font-semibold">Ocupación Semanal</span>
            <Percent size={16} className="text-[#C5A880]" />
          </div>
          <div className="mt-4">
            <span className="text-3xl font-serif font-light text-[#1C1B19]">{occupancyRate}%</span>
            <span className="text-[10px] text-[#7C766E] block mt-1">del horario disponible</span>
          </div>
        </div>

        {/* KPI 6 */}
        <div className="bg-white p-5 rounded-xl border border-[#EAE5DB] shadow-sm flex flex-col justify-between min-h-[110px]">
          <div className="flex justify-between items-start">
            <span className="text-[10px] uppercase tracking-widest text-[#7C766E] font-semibold">Más Popular</span>
            <Users size={16} className="text-[#C5A880]" />
          </div>
          <div className="mt-4">
            <span className="text-base font-serif font-medium text-[#1C1B19] line-clamp-1 leading-snug">{popularService}</span>
            <span className="text-[10px] text-[#7C766E] block mt-1">servicio con más citas</span>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Chart 1: Bar Chart de Facturación 7 Días */}
        <div className="lg:col-span-8 bg-white p-6 rounded-xl border border-[#EAE5DB] shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-serif text-lg text-[#1C1B19] mb-1">Ingresos por Día</h3>
            <p className="text-xs text-[#7C766E] font-light">Evolución de la facturación en los últimos 7 días.</p>
          </div>
          
          <div className="mt-8 h-64 flex items-end justify-between gap-2 px-2 border-b border-[#EAE5DB] pb-2">
            {last7Days.map((day, idx) => {
              const heightPct = Math.max(8, (day.value / maxDailyRevenue) * 100);
              return (
                <div key={idx} className="flex-1 flex flex-col items-center gap-2 group relative">
                  {/* Tooltip de valor */}
                  <div className="absolute -top-12 bg-[#1C1B19] text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none whitespace-nowrap shadow z-10 font-mono">
                    {formatCLP(day.value)}
                  </div>
                  
                  {/* Barra */}
                  <div 
                    style={{ height: `${heightPct}%` }}
                    className="w-full max-w-[45px] bg-[#C5A880]/30 hover:bg-[#C5A880] rounded-t-md transition-all duration-500 cursor-pointer"
                  />
                  
                  {/* Label */}
                  <span className="text-[9px] uppercase tracking-wider text-[#7C766E] whitespace-nowrap">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Chart 2: Servicios Populares */}
        <div className="lg:col-span-4 bg-white p-6 rounded-xl border border-[#EAE5DB] shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-serif text-lg text-[#1C1B19] mb-1">Servicios Destacados</h3>
            <p className="text-xs text-[#7C766E] font-light">Distribución de citas por tratamiento.</p>
          </div>

          <div className="mt-6 space-y-5">
            {serviceChartData.length === 0 ? (
              <div className="text-center py-10 text-xs text-[#7C766E]">No hay datos registrados.</div>
            ) : (
              serviceChartData.map((s, idx) => {
                const widthPct = Math.max(5, (s.count / maxServiceCount) * 100);
                return (
                  <div key={idx} className="space-y-1.5">
                    <div className="flex justify-between text-xs font-medium text-[#1C1B19]">
                      <span className="truncate pr-4">{s.name}</span>
                      <span className="font-mono text-[#7C766E]">{s.count} citas</span>
                    </div>
                    <div className="w-full h-2 bg-[#F9F6F0] rounded-full overflow-hidden">
                      <div 
                        style={{ width: `${widthPct}%` }}
                        className="h-full bg-[#C5A880] rounded-full transition-all duration-1000"
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Chart 3: Ocupación por franja horaria */}
        <div className="lg:col-span-12 bg-white p-6 rounded-xl border border-[#EAE5DB] shadow-sm">
          <div className="mb-6">
            <h3 className="font-serif text-lg text-[#1C1B19] mb-1">Ocupación por Horarios</h3>
            <p className="text-xs text-[#7C766E] font-light">Concentración de citas registradas según la hora de inicio.</p>
          </div>

          <div className="h-44 flex items-end justify-between gap-1.5 px-4 border-b border-[#EAE5DB] pb-2 overflow-x-auto">
            {timeSlotData.map((t, idx) => {
              const heightPct = Math.max(8, (t.count / maxTimeCount) * 100);
              return (
                <div key={idx} className="flex-1 min-w-[40px] flex flex-col items-center gap-2 group relative">
                  {/* Tooltip */}
                  <div className="absolute -top-10 bg-[#1C1B19] text-white text-[9px] px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">
                    {t.count} citas
                  </div>
                  
                  {/* Barra */}
                  <div 
                    style={{ height: `${heightPct}%` }}
                    className="w-full max-w-[25px] bg-[#1C1B19]/10 hover:bg-[#C5A880]/70 rounded-t transition-all duration-500 cursor-pointer"
                  />
                  
                  {/* Label */}
                  <span className="text-[9px] tracking-wider text-[#7C766E] font-mono">
                    {t.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
}

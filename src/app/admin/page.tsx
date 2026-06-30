"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Calendar as CalendarIcon,
  Sparkles,
  Clock,
  User,
  Mail,
  Phone,
  LogOut,
  RefreshCw,
  Database,
  Plus,
  Search,
  Filter,
  Users,
  Settings,
  ChevronDown
} from "lucide-react";
import { 
  getAllAppointmentsAdminAction, 
  updateAppointmentStatusAction, 
  getServicesAction,
  getBusinessHoursAction,
  getAddonsAction
} from "../actions/booking";
import { logoutAction } from "../actions/auth";
import { Appointment, Service, BusinessHour, Addon } from "@/lib/db";
import { isSupabaseConfigured } from "@/lib/supabase";

// Sub-componentes
import Dashboard from "@/components/admin/dashboard";
import ManualBooking from "@/components/admin/manual-booking";
import ServicesCrud from "@/components/admin/services-crud";
import HoursConfig from "@/components/admin/hours-config";
import CrmClients from "@/components/admin/crm-clients";

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<"dashboard" | "appointments" | "services" | "hours" | "clients">("dashboard");
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [addons, setAddons] = useState<Addon[]>([]);
  const [businessHours, setBusinessHours] = useState<BusinessHour[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  
  // Modales
  const [isManualBookingOpen, setIsManualBookingOpen] = useState(false);

  // Filtros de Citas
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterService, setFilterService] = useState<string>("all");
  const [filterDate, setFilterDate] = useState<string>(""); // YYYY-MM-DD

  const router = useRouter();

  // Cargar todos los datos de administración
  const loadAllData = async () => {
    setLoading(true);
    setError("");
    
    // Ejecutar llamadas en paralelo
    const [resApps, resServices, resHours, resAddons] = await Promise.all([
      getAllAppointmentsAdminAction(),
      getServicesAction(),
      getBusinessHoursAction(),
      getAddonsAction()
    ]);

    if (resApps.success && resApps.appointments) {
      setAppointments(resApps.appointments);
    } else {
      setError(resApps.error || "No se pudieron cargar las citas.");
    }

    if (resServices.success && resServices.services) {
      setServices(resServices.services);
    }

    if (resHours.success && resHours.businessHours) {
      setBusinessHours(resHours.businessHours);
    }

    if (resAddons.success && resAddons.addons) {
      setAddons(resAddons.addons);
    }

    setLoading(false);
  };

  useEffect(() => {
    loadAllData();
  }, []);

  // Cambiar el estado de la cita desde el select
  const handleStatusUpdate = async (id: string, newStatus: Appointment["status"]) => {
    setUpdatingId(id);
    setError("");
    setSuccess("");

    const res = await updateAppointmentStatusAction(id, newStatus);
    if (res.success) {
      setSuccess("Cita actualizada con éxito.");
      setAppointments((prev) =>
        prev.map((app) => (app.id === id ? { ...app, status: newStatus } : app))
      );
    } else {
      setError(res.error || "No se pudo actualizar el estado de la cita.");
    }
    setUpdatingId(null);
  };

  // Cerrar sesión
  const handleLogout = async () => {
    const res = await logoutAction();
    if (res.success) {
      router.push("/login");
      router.refresh();
    }
  };

  // Filtrado de citas
  const filteredAppointments = appointments.filter((app) => {
    const matchesSearch =
      app.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.customer_email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.customer_phone.includes(searchTerm);
    
    const matchesStatus = filterStatus === "all" || app.status === filterStatus;
    const matchesService = filterService === "all" || app.service_id === filterService;
    const matchesDate = !filterDate || app.date === filterDate;

    return matchesSearch && matchesStatus && matchesService && matchesDate;
  });

  const getStatusBg = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-50 text-green-700 border-green-200";
      case "confirmed":
        return "bg-blue-50 text-blue-700 border-blue-200";
      case "cancelled":
        return "bg-gray-100 text-gray-500 border-gray-200";
      case "no_show":
        return "bg-red-50 text-red-700 border-red-200";
      default:
        return "bg-amber-50 text-amber-700 border-amber-200";
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case "completed": return "Completada";
      case "confirmed": return "Confirmada";
      case "cancelled": return "Cancelada";
      case "no_show": return "No Show";
      default: return "Pendiente";
    }
  };

  const formatDateLabel = (dateStr: string) => {
    const [year, month, day] = dateStr.split("-").map(Number);
    const d = new Date(year, month - 1, day);
    return d.toLocaleDateString("es-ES", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
  };

  const formatCLP = (val: any) => {
    if (val === undefined || val === null) return "$0";
    const num = typeof val === "number" ? val : Number(String(val).replace(/[^0-9.-]+/g, ""));
    if (isNaN(num)) return "$0";
    return "$" + num.toLocaleString("es-CL");
  };

  return (
    <div className="min-h-screen bg-[#F9F6F0] text-[#1C1B19] font-sans antialiased flex flex-col md:flex-row">
      
      {/* 1. NAVEGACIÓN LATERAL (SIDEBAR) */}
      <aside className="w-full md:w-64 bg-[#1C1B19] text-[#F9F6F0] flex flex-col justify-between p-6 shrink-0 md:sticky md:top-0 md:h-screen z-20">
        <div className="space-y-10">
          {/* Logo */}
          <div className="flex flex-col border-b border-[#F9F6F0]/10 pb-6">
            <span className="font-serif text-xl tracking-[0.15em] uppercase font-bold text-[#F9F6F0]">
              Manicura & Mirada
            </span>
            <span className="text-[8px] tracking-[0.2em] text-[#C5A880] uppercase font-semibold leading-none mt-1.5">
              Gestión de Negocio
            </span>
          </div>

          {/* Menú */}
          <nav className="space-y-1">
            <button
              onClick={() => setActiveTab("dashboard")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-xs uppercase tracking-wider font-semibold transition-all duration-300 cursor-pointer ${
                activeTab === "dashboard"
                  ? "bg-[#C5A880] text-[#1C1B19]"
                  : "text-[#F9F6F0]/70 hover:text-[#F9F6F0] hover:bg-[#F9F6F0]/5"
              }`}
            >
              <LayoutDashboard size={16} /> Dashboard
            </button>

            <button
              onClick={() => setActiveTab("appointments")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-xs uppercase tracking-wider font-semibold transition-all duration-300 cursor-pointer ${
                activeTab === "appointments"
                  ? "bg-[#C5A880] text-[#1C1B19]"
                  : "text-[#F9F6F0]/70 hover:text-[#F9F6F0] hover:bg-[#F9F6F0]/5"
              }`}
            >
              <CalendarIcon size={16} /> Citas / Agenda
            </button>

            <button
              onClick={() => setActiveTab("services")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-xs uppercase tracking-wider font-semibold transition-all duration-300 cursor-pointer ${
                activeTab === "services"
                  ? "bg-[#C5A880] text-[#1C1B19]"
                  : "text-[#F9F6F0]/70 hover:text-[#F9F6F0] hover:bg-[#F9F6F0]/5"
              }`}
            >
              <Sparkles size={16} /> Servicios
            </button>

            <button
              onClick={() => setActiveTab("hours")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-xs uppercase tracking-wider font-semibold transition-all duration-300 cursor-pointer ${
                activeTab === "hours"
                  ? "bg-[#C5A880] text-[#1C1B19]"
                  : "text-[#F9F6F0]/70 hover:text-[#F9F6F0] hover:bg-[#F9F6F0]/5"
              }`}
            >
              <Settings size={16} /> Horarios
            </button>

            <button
              onClick={() => setActiveTab("clients")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-xs uppercase tracking-wider font-semibold transition-all duration-300 cursor-pointer ${
                activeTab === "clients"
                  ? "bg-[#C5A880] text-[#1C1B19]"
                  : "text-[#F9F6F0]/70 hover:text-[#F9F6F0] hover:bg-[#F9F6F0]/5"
              }`}
            >
              <Users size={16} /> Clientes
            </button>
          </nav>
        </div>

        {/* Botón de Logout */}
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-3 text-red-400 hover:text-red-300 hover:bg-red-500/5 rounded-lg text-xs uppercase tracking-wider font-semibold transition-all duration-300 border border-red-500/10 mt-10 cursor-pointer"
        >
          <LogOut size={16} /> Cerrar Sesión
        </button>
      </aside>

      {/* 2. ÁREA DE CONTENIDO */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Banner de Estado Híbrido del Sistema */}
        <div className={`py-2 px-6 text-center text-[10px] tracking-widest uppercase font-semibold flex items-center justify-center gap-2 ${
          isSupabaseConfigured 
            ? "bg-emerald-50 text-emerald-800 border-b border-emerald-200/60" 
            : "bg-amber-50 text-amber-800 border-b border-amber-200/60"
        }`}>
          <Database size={12} />
          {isSupabaseConfigured 
            ? "Producción: Conectado a base de datos de Supabase" 
            : "Demostración: Guardando localmente en mock-db.json"
          }
        </div>

        {/* Botón Refrescar en Cabecera */}
        <header className="bg-white/70 backdrop-blur-md sticky top-0 z-10 border-b border-[#EAE5DB]/60 px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase tracking-widest text-[#7C766E] font-medium">Módulo</span>
            <span className="text-xs text-[#EAE5DB] font-light">/</span>
            <span className="text-xs font-semibold uppercase tracking-widest text-[#1C1B19]">{activeTab}</span>
          </div>

          <button
            onClick={loadAllData}
            disabled={loading}
            className="p-2 border border-[#EAE5DB] hover:border-[#1C1B19] rounded-lg bg-white transition-all hover:bg-[#F9F6F0] shrink-0 cursor-pointer"
            title="Refrescar datos"
          >
            <RefreshCw size={14} className={loading ? "animate-spin text-[#C5A880]" : "text-[#7C766E]"} />
          </button>
        </header>

        {/* Contenido Principal */}
        <main className="p-6 md:p-8 flex-1">
          {error && activeTab !== "services" && activeTab !== "hours" && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-red-600 inline-block" /> {error}
            </div>
          )}
          {success && activeTab !== "services" && activeTab !== "hours" && (
            <div className="mb-6 p-4 bg-green-50 border border-green-200 text-green-700 text-sm rounded-lg flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-green-600 inline-block" /> {success}
            </div>
          )}

          {loading && appointments.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-40 gap-3">
              <div className="w-8 h-8 rounded-full border-2 border-[#C5A880] border-t-transparent animate-spin" />
              <span className="text-xs uppercase tracking-widest text-[#7C766E] animate-pulse">Cargando panel de administración...</span>
            </div>
          ) : (
            <>
              {/* TAB 1: DASHBOARD */}
              {activeTab === "dashboard" && (
                <Dashboard appointments={appointments} addons={addons} />
              )}

              {/* TAB 2: CITAS (Gestiòn y listado ampliado) */}
              {activeTab === "appointments" && (
                <div className="space-y-6">
                  {/* Header de Citas */}
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                      <h2 className="text-2xl font-serif font-light text-[#1C1B19]">Gestión de Citas</h2>
                      <p className="text-xs text-[#7C766E] font-light mt-1">Busca, filtra y actualiza los estados de las reservas.</p>
                    </div>
                    <button
                      onClick={() => setIsManualBookingOpen(true)}
                      className="flex items-center gap-1.5 px-5 py-2.5 bg-[#1C1B19] text-[#F9F6F0] hover:bg-[#C5A880] hover:text-[#1C1B19] text-xs uppercase tracking-widest font-semibold rounded-full transition-all duration-300 shadow cursor-pointer"
                    >
                      <Plus size={14} /> Reserva Manual
                    </button>
                  </div>

                  {/* Filtros de Citas */}
                  <div className="bg-white p-5 rounded-xl border border-[#EAE5DB] shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                    {/* Búsqueda */}
                    <div>
                      <label className="text-[9px] uppercase tracking-widest text-[#7C766E] font-semibold block mb-1.5">Buscar Cliente</label>
                      <div className="relative">
                        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7C766E]" />
                        <input
                          type="text"
                          placeholder="Nombre, email o teléfono..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="w-full pl-9 pr-3 py-2 bg-[#F9F6F0]/40 border border-[#EAE5DB] rounded-lg text-xs focus:border-[#C5A880] outline-none"
                        />
                      </div>
                    </div>

                    {/* Estado */}
                    <div>
                      <label className="text-[9px] uppercase tracking-widest text-[#7C766E] font-semibold block mb-1.5">Estado</label>
                      <select
                        value={filterStatus}
                        onChange={(e) => setFilterStatus(e.target.value)}
                        className="w-full px-3 py-2 bg-[#F9F6F0]/40 border border-[#EAE5DB] rounded-lg text-xs focus:border-[#C5A880] outline-none"
                      >
                        <option value="all">Todos los estados</option>
                        <option value="pending">Pendiente</option>
                        <option value="confirmed">Confirmada</option>
                        <option value="completed">Completada</option>
                        <option value="cancelled">Cancelada</option>
                        <option value="no_show">No Show</option>
                      </select>
                    </div>

                    {/* Servicio */}
                    <div>
                      <label className="text-[9px] uppercase tracking-widest text-[#7C766E] font-semibold block mb-1.5">Servicio</label>
                      <select
                        value={filterService}
                        onChange={(e) => setFilterService(e.target.value)}
                        className="w-full px-3 py-2 bg-[#F9F6F0]/40 border border-[#EAE5DB] rounded-lg text-xs focus:border-[#C5A880] outline-none"
                      >
                        <option value="all">Todos los servicios</option>
                        {services.map((s) => (
                          <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                      </select>
                    </div>

                    {/* Fecha */}
                    <div>
                      <label className="text-[9px] uppercase tracking-widest text-[#7C766E] font-semibold block mb-1.5">Fecha específica</label>
                      <input
                        type="date"
                        value={filterDate}
                        onChange={(e) => setFilterDate(e.target.value)}
                        className="w-full px-3 py-2 bg-[#F9F6F0]/40 border border-[#EAE5DB] rounded-lg text-xs focus:border-[#C5A880] outline-none font-mono"
                      />
                    </div>
                  </div>

                  {/* Tabla de Reservas */}
                  <div className="bg-white rounded-xl border border-[#EAE5DB] shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-[#EAE5DB] bg-[#F9F6F0]/40 text-[10px] uppercase tracking-widest text-[#7C766E] font-semibold">
                            <th className="py-4 px-6">Cliente</th>
                            <th className="py-4 px-6">Servicio & Extras</th>
                            <th className="py-4 px-6">Fecha & Hora</th>
                            <th className="py-4 px-6">Estado</th>
                            <th className="py-4 px-6 text-right">Monto total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EAE5DB]/40 text-sm">
                          {filteredAppointments.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="py-16 text-center text-[#7C766E] font-light">
                                No se encontraron citas con los filtros seleccionados.
                              </td>
                            </tr>
                          ) : (
                            filteredAppointments.map((app) => {
                              // Calcular total estimado de la cita
                              const basePrice = app.service?.price || 0;
                              let extra = 0;
                              if (app.adicionales) {
                                const selectedNames = app.adicionales.split(", ").map(s => s.trim().toLowerCase());
                                selectedNames.forEach(name => {
                                  const addon = addons.find(a => a.name.toLowerCase() === name);
                                  if (addon) extra += addon.price;
                                });
                              }
                              const appTotal = basePrice + extra;

                              return (
                                <tr key={app.id} className="hover:bg-[#F9F6F0]/20 transition-colors">
                                  {/* Cliente */}
                                  <td className="py-4 px-6">
                                    <div className="font-semibold text-[#1C1B19]">{app.customer_name}</div>
                                    <div className="text-xs text-[#7C766E] flex items-center gap-1 mt-1 font-light">
                                      <Mail size={12} className="text-[#C5A880]" /> {app.customer_email}
                                    </div>
                                    <div className="text-xs text-[#7C766E] flex items-center gap-1 mt-0.5 font-light">
                                      <Phone size={12} className="text-[#C5A880]" /> {app.customer_phone}
                                    </div>
                                  </td>

                                  {/* Servicio */}
                                  <td className="py-4 px-6">
                                    <div className="font-medium text-[#1C1B19]">{app.service?.name || "Servicio Especial"}</div>
                                    <div className="text-xs text-[#7C766E] flex items-center gap-1 mt-1 font-light">
                                      <Clock size={12} className="text-[#C5A880]" /> {app.service?.duration || 45} min
                                    </div>
                                    {app.adicionales && (
                                      <div className="text-[9px] text-amber-800 bg-amber-50 border border-amber-200/50 rounded px-1.5 py-0.5 mt-1.5 w-fit font-bold tracking-wider uppercase">
                                        + {app.adicionales}
                                      </div>
                                    )}
                                  </td>

                                  {/* Fecha & Hora */}
                                  <td className="py-4 px-6">
                                    <div className="flex items-center gap-1 font-semibold text-[#1C1B19]">
                                      <CalendarIcon size={14} className="text-[#C5A880]" />
                                      <span className="capitalize">{formatDateLabel(app.date)}</span>
                                    </div>
                                    <div className="text-xs text-[#7C766E] flex items-center gap-1 mt-1 font-light">
                                      <Clock size={12} className="text-[#C5A880]" /> {app.start_time.substring(0, 5)} hs
                                    </div>
                                  </td>

                                  {/* Estado select dropdown */}
                                  <td className="py-4 px-6">
                                    <div className="relative inline-block w-36">
                                      <select
                                        disabled={updatingId === app.id}
                                        value={app.status}
                                        onChange={(e) => handleStatusUpdate(app.id, e.target.value as Appointment["status"])}
                                        className={`w-full appearance-none px-3 py-1.5 border rounded-lg text-xs font-semibold tracking-wide outline-none cursor-pointer pr-8 ${getStatusBg(app.status)}`}
                                      >
                                        <option value="pending">Pendiente</option>
                                        <option value="confirmed">Confirmada</option>
                                        <option value="completed">Completada</option>
                                        <option value="cancelled">Cancelada</option>
                                        <option value="no_show">No Show</option>
                                      </select>
                                      <ChevronDown size={12} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none opacity-60" />
                                    </div>
                                  </td>

                                  {/* Monto Total */}
                                  <td className="py-4 px-6 text-right">
                                    <div className={`font-serif font-bold text-sm ${app.status === "completed" ? "text-emerald-800" : "text-[#7C766E]"}`}>
                                      {formatCLP(appTotal)}
                                    </div>
                                    {app.status !== "completed" && (
                                      <span className="text-[9px] text-[#7C766E] italic block mt-0.5 font-light">no completada</span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: CRUD DE SERVICIOS */}
              {activeTab === "services" && (
                <ServicesCrud services={services} addons={addons} onRefresh={loadAllData} />
              )}

              {/* TAB 4: CONFIGURACIÓN DE HORARIOS */}
              {activeTab === "hours" && (
                <HoursConfig businessHours={businessHours} onRefresh={loadAllData} />
              )}

              {/* TAB 5: CRM DE CLIENTES */}
              {activeTab === "clients" && (
                <CrmClients appointments={appointments} addons={addons} />
              )}
            </>
          )}
        </main>
      </div>

      {/* Modal de Reserva Manual */}
      {isManualBookingOpen && (
        <ManualBooking
          services={services}
          addons={addons}
          onClose={() => setIsManualBookingOpen(false)}
          onSuccess={() => {
            loadAllData();
            setSuccess("Reserva manual creada con éxito.");
            setTimeout(() => setSuccess(""), 4000);
          }}
        />
      )}

    </div>
  );
}

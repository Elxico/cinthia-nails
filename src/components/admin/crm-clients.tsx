"use client";

import { useState } from "react";
import { Appointment, Addon } from "@/lib/db";
import { ChevronDown, ChevronUp, Mail, Phone, Calendar, DollarSign, Sparkles } from "lucide-react";

interface CrmClientsProps {
  appointments: Appointment[];
  addons: Addon[];
}

interface ClientGroup {
  name: string;
  email: string;
  phone: string;
  totalSpent: number;
  totalCount: number;
  history: Appointment[];
}

export default function CrmClients({ appointments, addons }: CrmClientsProps) {
  const [expandedEmail, setExpandedEmail] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  const formatCLP = (val: any) => {
    if (val === undefined || val === null) return "$0";
    const num = typeof val === "number" ? val : Number(String(val).replace(/[^0-9.-]+/g, ""));
    if (isNaN(num)) return "$0";
    return "$" + num.toLocaleString("es-CL");
  };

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

  // Group appointments by email
  const clientsMap: { [key: string]: ClientGroup } = {};

  appointments.forEach((app) => {
    const email = app.customer_email.toLowerCase().trim();
    if (!email) return;

    if (!clientsMap[email]) {
      clientsMap[email] = {
        name: app.customer_name,
        email: app.customer_email,
        phone: app.customer_phone,
        totalSpent: 0,
        totalCount: 0,
        history: [],
      };
    }

    // Update details if they are more complete
    if (app.customer_name && app.customer_name.length > clientsMap[email].name.length) {
      clientsMap[email].name = app.customer_name;
    }
    if (app.customer_phone && app.customer_phone.length > clientsMap[email].phone.length) {
      clientsMap[email].phone = app.customer_phone;
    }

    clientsMap[email].totalCount++;
    clientsMap[email].history.push(app);

    if (app.status === "completed") {
      clientsMap[email].totalSpent += getAppTotal(app);
    }
  });

  // Convert to array and filter/sort
  const clients = Object.values(clientsMap)
    .filter((client) => {
      const matchName = client.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchEmail = client.email.toLowerCase().includes(searchTerm.toLowerCase());
      const matchPhone = client.phone.includes(searchTerm);
      return matchName || matchEmail || matchPhone;
    })
    .sort((a, b) => b.totalSpent - a.totalSpent); // Sort by highest spenders first

  const toggleExpand = (email: string) => {
    setExpandedEmail((prev) => (prev === email ? null : email));
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "completed":
        return <span className="px-2 py-0.5 rounded-full text-[10px] bg-green-50 text-green-700 border border-green-200">Completada</span>;
      case "confirmed":
        return <span className="px-2 py-0.5 rounded-full text-[10px] bg-blue-50 text-blue-700 border border-blue-200">Confirmada</span>;
      case "cancelled":
        return <span className="px-2 py-0.5 rounded-full text-[10px] bg-gray-100 text-gray-500 border border-gray-200">Cancelada</span>;
      case "no_show":
        return <span className="px-2 py-0.5 rounded-full text-[10px] bg-red-50 text-red-700 border border-red-200">No Show</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-50 text-amber-700 border border-amber-200 font-medium">Pendiente</span>;
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-serif font-light text-[#1C1B19]">Registro de Clientes (CRM)</h2>
          <p className="text-xs text-[#7C766E] font-light mt-1">
            Listado ordenado por nivel de facturación (clientes VIP al inicio) con historial detallado de citas.
          </p>
        </div>
        
        <input
          type="text"
          placeholder="Buscar por nombre, email o teléfono..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full sm:w-80 px-4 py-2 bg-white border border-[#EAE5DB] rounded-lg text-xs focus:border-[#C5A880] focus:ring-1 focus:ring-[#C5A880] outline-none"
        />
      </div>

      <div className="bg-white rounded-xl border border-[#EAE5DB] shadow-sm overflow-hidden divide-y divide-[#EAE5DB]/60">
        {clients.length === 0 ? (
          <div className="p-10 text-center text-[#7C766E] font-light">
            No se encontraron clientes en el registro.
          </div>
        ) : (
          clients.map((client) => {
            const isExpanded = expandedEmail === client.email;
            return (
              <div key={client.email} className="transition-all duration-300">
                
                {/* Fila Principal */}
                <div 
                  onClick={() => toggleExpand(client.email)}
                  className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#F9F6F0]/20 cursor-pointer transition-colors"
                >
                  <div className="flex-1 min-w-[200px]">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-base text-[#1C1B19]">{client.name}</span>
                      {client.totalSpent >= 80000 && (
                        <span className="bg-[#C5A880]/15 text-[#C5A880] border border-[#C5A880]/30 text-[9px] uppercase tracking-widest px-1.5 py-0.5 rounded font-bold flex items-center gap-1">
                          <Sparkles size={8} /> VIP
                        </span>
                      )}
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 mt-1.5 text-xs text-[#7C766E] font-light">
                      <span className="flex items-center gap-1">
                        <Mail size={12} className="text-[#C5A880]" /> {client.email}
                      </span>
                      <span className="flex items-center gap-1">
                        <Phone size={12} className="text-[#C5A880]" /> {client.phone}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between md:justify-end gap-10">
                    <div className="text-left md:text-right">
                      <span className="text-[10px] uppercase tracking-widest text-[#7C766E] block mb-0.5 font-semibold">Total Citas</span>
                      <span className="font-mono font-medium text-[#1C1B19]">{client.totalCount}</span>
                    </div>

                    <div className="text-left md:text-right">
                      <span className="text-[10px] uppercase tracking-widest text-[#7C766E] block mb-0.5 font-semibold">Total Gastado</span>
                      <span className="font-serif font-bold text-emerald-800 text-base">{formatCLP(client.totalSpent)}</span>
                    </div>

                    <button className="text-[#7C766E] hover:text-[#1C1B19] transition-colors p-1 md:ml-4">
                      {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </button>
                  </div>
                </div>

                {/* Detalle Expandido: Historial de Citas */}
                {isExpanded && (
                  <div className="bg-[#F9F6F0]/30 px-6 pb-6 pt-2 border-t border-[#EAE5DB]/40 animate-fade-in">
                    <h4 className="text-[10px] uppercase tracking-widest text-[#C5A880] font-bold mb-3">Historial del Cliente</h4>
                    <div className="border border-[#EAE5DB] rounded-lg overflow-hidden bg-white">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#F9F6F0]/40 border-b border-[#EAE5DB] font-semibold text-[#7C766E] uppercase tracking-wider">
                            <th className="py-2.5 px-4">Fecha & Hora</th>
                            <th className="py-2.5 px-4">Servicio</th>
                            <th className="py-2.5 px-4">Adicionales</th>
                            <th className="py-2.5 px-4">Estado</th>
                            <th className="py-2.5 px-4 text-right">Total Pagado</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EAE5DB]/40 font-light">
                          {client.history.map((h) => (
                            <tr key={h.id} className="hover:bg-[#F9F6F0]/10">
                              <td className="py-2.5 px-4 flex items-center gap-1 font-medium">
                                <Calendar size={12} className="text-[#C5A880]" />
                                {h.date} • {h.start_time.substring(0, 5)} hs
                              </td>
                              <td className="py-2.5 px-4 font-semibold text-[#1C1B19]">
                                {h.service?.name || "Servicio Especial"}
                              </td>
                              <td className="py-2.5 px-4 text-[#7C766E]">
                                {h.adicionales ? `+ ${h.adicionales}` : "Ninguno"}
                              </td>
                              <td className="py-2.5 px-4">{getStatusLabel(h.status)}</td>
                              <td className="py-2.5 px-4 text-right font-serif text-[#1C1B19]">
                                {h.status === "completed" ? formatCLP(getAppTotal(h)) : "$0"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

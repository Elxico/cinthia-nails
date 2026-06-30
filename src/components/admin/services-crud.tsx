"use client";

import { useState } from "react";
import { Service, Addon } from "@/lib/db";
import { 
  createServiceAction, 
  updateServiceAction, 
  deleteServiceAction,
  createAddonAction,
  updateAddonAction,
  deleteAddonAction 
} from "@/app/actions/booking";
import { Edit, Trash2, Plus, Clock, DollarSign, X, Check, AlertCircle } from "lucide-react";

interface ServicesCrudProps {
  services: Service[];
  addons: Addon[];
  onRefresh: () => void;
}

export default function ServicesCrud({ services, addons, onRefresh }: ServicesCrudProps) {
  const [activeSubTab, setActiveSubTab] = useState<"services" | "addons">("services");

  // Service states
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  // Addon states
  const [editingAddon, setEditingAddon] = useState<Addon | null>(null);
  const [isAddingAddon, setIsAddingAddon] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Form states (Service)
  const [name, setName] = useState("");
  const [duration, setDuration] = useState(45);
  const [price, setPrice] = useState(20000);
  const [desc, setDesc] = useState("");

  // Form states (Addon)
  const [addonName, setAddonName] = useState("");
  const [addonPrice, setAddonPrice] = useState(5000);

  const formatCLP = (val: any) => {
    if (val === undefined || val === null) return "$0";
    const num = typeof val === "number" ? val : Number(String(val).replace(/[^0-9.-]+/g, ""));
    if (isNaN(num)) return "$0";
    return "$" + num.toLocaleString("es-CL");
  };

  const handleOpenAdd = () => {
    setName("");
    setDuration(45);
    setPrice(20000);
    setDesc("");
    setError("");
    setIsAdding(true);
  };

  const handleOpenEdit = (s: Service) => {
    setEditingService(s);
    setName(s.name);
    setDuration(s.duration);
    setPrice(s.price);
    setDesc(s.desc || "");
    setError("");
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !duration || !price) {
      setError("Todos los campos obligatorios deben ser completados.");
      return;
    }
    setSubmitting(true);
    setError("");

    const res = await createServiceAction({
      name,
      duration: Number(duration),
      price: Number(price),
      desc
    });

    if (res.success) {
      onRefresh();
      setIsAdding(false);
    } else {
      setError(res.error || "No se pudo crear el servicio.");
    }
    setSubmitting(false);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingService) return;
    if (!name || !duration || !price) {
      setError("Todos los campos obligatorios deben ser completados.");
      return;
    }
    setSubmitting(true);
    setError("");

    const res = await updateServiceAction(editingService.id, {
      name,
      duration: Number(duration),
      price: Number(price),
      desc
    });

    if (res.success) {
      onRefresh();
      setEditingService(null);
    } else {
      setError(res.error || "No se pudo actualizar el servicio.");
    }
    setSubmitting(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("¿Estás seguro de que deseas eliminar este servicio? Se eliminarán todas las citas asociadas de forma permanente.")) {
      return;
    }
    setError("");
    const res = await deleteServiceAction(id);
    if (res.success) {
      onRefresh();
    } else {
      setError(res.error || "No se pudo eliminar el servicio.");
    }
  };

  const handleOpenAddAddon = () => {
    setAddonName("");
    setAddonPrice(5000);
    setError("");
    setIsAddingAddon(true);
  };

  const handleOpenEditAddon = (a: Addon) => {
    setEditingAddon(a);
    setAddonName(a.name);
    setAddonPrice(a.price);
    setError("");
  };

  const handleAddAddonSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addonName || addonPrice === undefined) {
      setError("Todos los campos obligatorios deben ser completados.");
      return;
    }
    setSubmitting(true);
    setError("");

    const res = await createAddonAction({
      name: addonName,
      price: Number(addonPrice),
    });

    if (res.success) {
      onRefresh();
      setIsAddingAddon(false);
    } else {
      setError(res.error || "No se pudo crear el adicional.");
    }
    setSubmitting(false);
  };

  const handleEditAddonSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAddon) return;
    if (!addonName || addonPrice === undefined) {
      setError("Todos los campos obligatorios deben ser completados.");
      return;
    }
    setSubmitting(true);
    setError("");

    const res = await updateAddonAction(editingAddon.id, {
      name: addonName,
      price: Number(addonPrice),
    });

    if (res.success) {
      onRefresh();
      setEditingAddon(null);
    } else {
      setError(res.error || "No se pudo actualizar el adicional.");
    }
    setSubmitting(false);
  };

  const handleDeleteAddon = async (id: string) => {
    if (!confirm("¿Estás seguro de que deseas eliminar este servicio adicional?")) {
      return;
    }
    setError("");
    const res = await deleteAddonAction(id);
    if (res.success) {
      onRefresh();
    } else {
      setError(res.error || "No se pudo eliminar el adicional.");
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-serif font-light text-[#1C1B19]">
            {activeSubTab === "services" ? "Catálogo de Servicios" : "Servicios Adicionales"}
          </h2>
          <p className="text-xs text-[#7C766E] font-light mt-1">
            Los cambios se reflejarán inmediatamente en la Landing y en la página pública de reservas.
          </p>
        </div>
        {activeSubTab === "services" ? (
          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-1.5 px-5 py-2.5 bg-[#1C1B19] text-[#F9F6F0] hover:bg-[#C5A880] hover:text-[#1C1B19] text-xs uppercase tracking-widest font-semibold rounded-full transition-all duration-300 shadow cursor-pointer"
          >
            <Plus size={14} /> Agregar Servicio
          </button>
        ) : (
          <button
            onClick={handleOpenAddAddon}
            className="flex items-center gap-1.5 px-5 py-2.5 bg-[#1C1B19] text-[#F9F6F0] hover:bg-[#C5A880] hover:text-[#1C1B19] text-xs uppercase tracking-widest font-semibold rounded-full transition-all duration-300 shadow cursor-pointer"
          >
            <Plus size={14} /> Agregar Adicional
          </button>
        )}
      </div>

      {/* Selector de Pestañas Secundario */}
      <div className="flex border-b border-[#EAE5DB]/60 gap-6">
        <button
          onClick={() => setActiveSubTab("services")}
          className={`pb-3 text-xs uppercase tracking-wider font-semibold border-b-2 transition-all cursor-pointer ${
            activeSubTab === "services"
              ? "border-[#C5A880] text-[#1C1B19]"
              : "border-transparent text-[#7C766E] hover:text-[#1C1B19]"
          }`}
        >
          Servicios Principales
        </button>
        <button
          onClick={() => setActiveSubTab("addons")}
          className={`pb-3 text-xs uppercase tracking-wider font-semibold border-b-2 transition-all cursor-pointer ${
            activeSubTab === "addons"
              ? "border-[#C5A880] text-[#1C1B19]"
              : "border-transparent text-[#7C766E] hover:text-[#1C1B19]"
          }`}
        >
          Servicios Adicionales
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg flex items-center gap-2">
          <AlertCircle size={14} /> {error}
        </div>
      )}

      {/* Services List Table */}
      {activeSubTab === "services" && (
        <div className="bg-white rounded-xl border border-[#EAE5DB] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#EAE5DB] bg-[#F9F6F0]/40 text-[10px] uppercase tracking-widest text-[#7C766E] font-semibold">
                <th className="py-4 px-6">Servicio</th>
                <th className="py-4 px-6">Duración</th>
                <th className="py-4 px-6">Precio base</th>
                <th className="py-4 px-6 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE5DB]/40 text-sm">
              {services.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-[#7C766E] font-light">
                    No hay servicios registrados en la base de datos.
                  </td>
                </tr>
              ) : (
                services.map((s) => (
                  <tr key={s.id} className="hover:bg-[#F9F6F0]/20 transition-colors">
                    <td className="py-4 px-6">
                      <div className="font-semibold text-[#1C1B19]">{s.name}</div>
                      <div className="text-xs text-[#7C766E] mt-1 font-light max-w-md">{s.desc}</div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-1 text-xs text-[#7C766E] font-mono">
                        <Clock size={12} className="text-[#C5A880]" /> {s.duration} min
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="font-semibold text-[#1C1B19] font-serif text-sm">
                        {formatCLP(s.price)}
                      </div>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleOpenEdit(s)}
                          className="p-1.5 border border-[#EAE5DB] text-[#7C766E] hover:text-[#1C1B19] hover:bg-[#F9F6F0] rounded-lg transition-colors cursor-pointer"
                          title="Editar servicio"
                        >
                          <Edit size={14} />
                        </button>
                        <button
                          onClick={() => handleDelete(s.id)}
                          className="p-1.5 border border-[#EAE5DB] text-red-600 hover:text-white hover:bg-red-600 rounded-lg transition-colors cursor-pointer"
                          title="Eliminar servicio"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* Addons List Table */}
      {activeSubTab === "addons" && (
        <div className="bg-white rounded-xl border border-[#EAE5DB] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EAE5DB] bg-[#F9F6F0]/40 text-[10px] uppercase tracking-widest text-[#7C766E] font-semibold">
                  <th className="py-4 px-6">Adicional</th>
                  <th className="py-4 px-6">Precio base</th>
                  <th className="py-4 px-6 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE5DB]/40 text-sm">
                {addons.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-10 text-center text-[#7C766E] font-light">
                      No hay servicios adicionales registrados.
                    </td>
                  </tr>
                ) : (
                  addons.map((addon) => (
                    <tr key={addon.id} className="hover:bg-[#F9F6F0]/20 transition-colors">
                      <td className="py-4 px-6">
                        <div className="font-semibold text-[#1C1B19]">{addon.name}</div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="font-semibold text-[#1C1B19] font-serif text-sm">
                          {formatCLP(addon.price)}
                        </div>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleOpenEditAddon(addon)}
                            className="p-1.5 border border-[#EAE5DB] text-[#7C766E] hover:text-[#1C1B19] hover:bg-[#F9F6F0] rounded-lg transition-colors cursor-pointer"
                            title="Editar adicional"
                          >
                            <Edit size={14} />
                          </button>
                          <button
                            onClick={() => handleDeleteAddon(addon.id)}
                            className="p-1.5 border border-[#EAE5DB] text-red-600 hover:text-white hover:bg-red-600 rounded-lg transition-colors cursor-pointer"
                            title="Eliminar adicional"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {(isAdding || editingService) && (
        <div className="fixed inset-0 bg-[#1C1B19]/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white rounded-xl border border-[#EAE5DB] shadow-2xl w-full max-w-md flex flex-col">
            <div className="p-6 border-b border-[#EAE5DB] flex justify-between items-center bg-[#F9F6F0]/40">
              <h3 className="font-serif text-lg text-[#1C1B19]">
                {isAdding ? "Agregar Nuevo Servicio" : "Editar Servicio"}
              </h3>
              <button
                onClick={() => {
                  setIsAdding(false);
                  setEditingService(null);
                }}
                className="p-1 hover:bg-[#1C1B19]/5 rounded-full transition-colors cursor-pointer"
              >
                <X size={18} className="text-[#7C766E]" />
              </button>
            </div>

            <form onSubmit={isAdding ? handleAddSubmit : handleEditSubmit} className="p-6 space-y-4">
              <div>
                <label className="text-[10px] uppercase tracking-widest text-[#7C766E] block mb-1 font-semibold">
                  Nombre del Servicio *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. Esmaltado Premium"
                  className="w-full px-3 py-2 bg-[#F9F6F0]/40 border border-[#EAE5DB] rounded-lg text-sm focus:border-[#C5A880] focus:ring-1 focus:ring-[#C5A880] outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] uppercase tracking-widest text-[#7C766E] block mb-1 font-semibold">
                    Duración (min) *
                  </label>
                  <input
                    type="number"
                    required
                    min={10}
                    max={240}
                    value={duration}
                    onChange={(e) => setDuration(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#F9F6F0]/40 border border-[#EAE5DB] rounded-lg text-sm focus:border-[#C5A880] focus:ring-1 focus:ring-[#C5A880] outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase tracking-widest text-[#7C766E] block mb-1 font-semibold">
                    Precio (CLP $) *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={price}
                    onChange={(e) => setPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#F9F6F0]/40 border border-[#EAE5DB] rounded-lg text-sm focus:border-[#C5A880] focus:ring-1 focus:ring-[#C5A880] outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] uppercase tracking-widest text-[#7C766E] block mb-1 font-semibold">
                  Descripción (Opcional)
                </label>
                <textarea
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  placeholder="Escribe una breve descripción del tratamiento..."
                  rows={3}
                  className="w-full px-3 py-2 bg-[#F9F6F0]/40 border border-[#EAE5DB] rounded-lg text-sm focus:border-[#C5A880] focus:ring-1 focus:ring-[#C5A880] outline-none resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-[#EAE5DB] pt-4 mt-5">
                <button
                  type="button"
                  onClick={() => {
                    setIsAdding(false);
                    setEditingService(null);
                  }}
                  className="px-4 py-2 border border-[#EAE5DB] text-xs uppercase tracking-widest font-semibold rounded-full hover:bg-[#F9F6F0] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-[#1C1B19] text-[#F9F6F0] hover:bg-[#C5A880] hover:text-[#1C1B19] disabled:bg-[#EAE5DB] disabled:text-[#7C766E] text-xs uppercase tracking-widest font-bold rounded-full transition-all duration-300 shadow flex items-center gap-1 cursor-pointer"
                >
                  {submitting ? (
                    <div className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" />
                  ) : (
                    <Check size={14} />
                  )}
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Addon Modal */}
      {(isAddingAddon || editingAddon) && (
        <div className="fixed inset-0 bg-[#1C1B19]/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white rounded-xl border border-[#EAE5DB] shadow-2xl w-full max-w-md flex flex-col">
            <div className="p-6 border-b border-[#EAE5DB] flex justify-between items-center bg-[#F9F6F0]/40">
              <h3 className="font-serif text-lg text-[#1C1B19]">
                {isAddingAddon ? "Agregar Nuevo Adicional" : "Editar Adicional"}
              </h3>
              <button
                onClick={() => {
                  setIsAddingAddon(false);
                  setEditingAddon(null);
                }}
                className="p-1 hover:bg-[#1C1B19]/5 rounded-full transition-colors cursor-pointer"
              >
                <X size={18} className="text-[#7C766E]" />
              </button>
            </div>

            <form onSubmit={isAddingAddon ? handleAddAddonSubmit : handleEditAddonSubmit} className="p-6 space-y-4">
              <div>
                <label className="text-[10px] uppercase tracking-widest text-[#7C766E] block mb-1 font-semibold">
                  Nombre del Adicional *
                </label>
                <input
                  type="text"
                  required
                  value={addonName}
                  onChange={(e) => setAddonName(e.target.value)}
                  placeholder="Ej. Diseño Francesa"
                  className="w-full px-3 py-2 bg-[#F9F6F0]/40 border border-[#EAE5DB] rounded-lg text-sm focus:border-[#C5A880] focus:ring-1 focus:ring-[#C5A880] outline-none"
                />
              </div>

              <div>
                <label className="text-[10px] uppercase tracking-widest text-[#7C766E] block mb-1 font-semibold">
                  Precio (CLP $) *
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  value={addonPrice}
                  onChange={(e) => setAddonPrice(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[#F9F6F0]/40 border border-[#EAE5DB] rounded-lg text-sm focus:border-[#C5A880] focus:ring-1 focus:ring-[#C5A880] outline-none font-mono"
                />
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-[#EAE5DB] pt-4 mt-5">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingAddon(false);
                    setEditingAddon(null);
                  }}
                  className="px-4 py-2 border border-[#EAE5DB] text-xs uppercase tracking-widest font-semibold rounded-full hover:bg-[#F9F6F0] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-[#1C1B19] text-[#F9F6F0] hover:bg-[#C5A880] hover:text-[#1C1B19] disabled:bg-[#EAE5DB] disabled:text-[#7C766E] text-xs uppercase tracking-widest font-bold rounded-full transition-all duration-300 shadow flex items-center gap-1 cursor-pointer"
                >
                  {submitting ? (
                    <div className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" />
                  ) : (
                    <Check size={14} />
                  )}
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

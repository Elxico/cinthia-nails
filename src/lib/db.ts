import fs from "fs/promises";
import path from "path";
import { supabase, supabaseAdmin, isSupabaseConfigured } from "./supabase";

export interface Service {
  id: string;
  name: string;
  duration: number; // en minutos
  price: number; // en CLP (ahora es numérico entero)
  desc?: string;
}

export interface BusinessHour {
  id?: string;
  day_of_week: number; // 0 = Domingo, 1 = Lunes, ..., 6 = Sábado
  is_open: boolean;
  open_time: string; // "HH:MM:SS" o "HH:MM"
  close_time: string; // "HH:MM:SS" o "HH:MM"
  slot_interval: number; // en minutos
}

export interface Appointment {
  id: string;
  service_id: string;
  date: string; // "YYYY-MM-DD"
  start_time: string; // "HH:MM"
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  status: "pending" | "confirmed" | "completed" | "cancelled" | "no_show";
  created_at: string;
  adicionales?: string; // Opciones adicionales seleccionadas
  service?: Service; // Relación con servicio
}

const mockDbPath = path.join(process.cwd(), "src/data/mock-db.json");

// Helper para leer base de datos mock local
async function readMockDb() {
  try {
    const data = await fs.readFile(mockDbPath, "utf-8");
    return JSON.parse(data);
  } catch (error) {
    console.error("Error leyendo mock-db.json, usando valores por defecto:", error);
    return { services: [], business_hours: [], appointments: [], users: [] };
  }
}

// Helper para guardar en base de datos mock local
async function writeMockDb(data: any) {
  await fs.writeFile(mockDbPath, JSON.stringify(data, null, 2), "utf-8");
}

// --- MÉTODOS DE LA CAPA DE DATOS ---

// 1. Obtener todos los servicios
export async function getServices(): Promise<Service[]> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from("services")
        .select("*")
        .order("name");
      if (!error && data) return data as Service[];
      console.warn("Error en Supabase getServices, cayendo a Mock:", error);
    } catch (e) {
      console.warn("Fallo de conexión a Supabase, cayendo a Mock:", e);
    }
  }

  // Fallback a Mock DB
  const db = await readMockDb();
  return db.services;
}

// 2. Obtener horarios de apertura
export async function getBusinessHours(): Promise<BusinessHour[]> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from("business_hours")
        .select("*")
        .order("day_of_week");
      if (!error && data) return data as BusinessHour[];
      console.warn("Error en Supabase getBusinessHours, cayendo a Mock:", error);
    } catch (e) {
      console.warn("Fallo de conexión a Supabase, cayendo a Mock:", e);
    }
  }

  // Fallback a Mock DB
  const db = await readMockDb();
  return db.business_hours;
}

// 3. Obtener citas de una fecha para el cálculo de disponibilidad (sin datos personales)
// Filtra las canceladas y no_show para liberar disponibilidad
export async function getAppointmentsForDate(date: string): Promise<Partial<Appointment>[]> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from("appointments")
        .select("id, service_id, date, start_time, status")
        .eq("date", date)
        .neq("status", "cancelled")
        .neq("status", "no_show");
      if (!error && data) return data as Partial<Appointment>[];
      console.warn("Error en Supabase getAppointmentsForDate, cayendo a Mock:", error);
    } catch (e) {
      console.warn("Fallo de conexión a Supabase, cayendo a Mock:", e);
    }
  }

  // Fallback a Mock DB
  const db = await readMockDb();
  return db.appointments
    .filter((app: Appointment) => app.date === date && app.status !== "cancelled" && app.status !== "no_show")
    .map((app: Appointment) => ({
      id: app.id,
      service_id: app.service_id,
      date: app.date,
      start_time: app.start_time,
      status: app.status,
    }));
}

// 4. Crear una nueva cita (cliente público o admin manual)
export async function createAppointment(appointment: Omit<Appointment, "id" | "created_at" | "status"> & { status?: Appointment["status"] }): Promise<Appointment> {
  const initialStatus = appointment.status || "pending";
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from("appointments")
        .insert([
          {
            service_id: appointment.service_id,
            date: appointment.date,
            start_time: appointment.start_time,
            customer_name: appointment.customer_name,
            customer_email: appointment.customer_email,
            customer_phone: appointment.customer_phone,
            status: initialStatus,
            adicionales: appointment.adicionales || "",
          },
        ])
        .select()
        .single();
      
      if (!error && data) return data as Appointment;
      console.warn("Error en Supabase createAppointment, cayendo a Mock:", error);
    } catch (e) {
      console.warn("Fallo de conexión a Supabase, cayendo a Mock:", e);
    }
  }

  // Fallback a Mock DB
  const db = await readMockDb();
  const newApp: Appointment = {
    ...appointment,
    id: `app_${Math.random().toString(36).substr(2, 9)}`,
    status: initialStatus,
    created_at: new Date().toISOString(),
  };

  db.appointments.push(newApp);
  await writeMockDb(db);
  return newApp;
}

// 5. Obtener todas las citas para administración (con detalles del cliente y del servicio)
export async function getAllAppointmentsAdmin(): Promise<Appointment[]> {
  if (isSupabaseConfigured && supabaseAdmin) {
    try {
      const { data, error } = await supabaseAdmin
        .from("appointments")
        .select("*, service:services(*)")
        .order("date", { ascending: false }) // Citas más recientes primero
        .order("start_time", { ascending: true });
      
      if (!error && data) return data as Appointment[];
      console.warn("Error en Supabase getAllAppointmentsAdmin, cayendo a Mock:", error);
    } catch (e) {
      console.warn("Fallo de conexión a Supabase, cayendo a Mock:", e);
    }
  }

  // Fallback a Mock DB
  const db = await readMockDb();
  return db.appointments.map((app: Appointment) => ({
    ...app,
    service: db.services.find((s: Service) => s.id === app.service_id),
  })).sort((a: Appointment, b: Appointment) => b.date.localeCompare(a.date) || a.start_time.localeCompare(b.start_time));
}

// 6. Actualizar el estado de una cita (cualquiera de los 5 estados)
export async function updateAppointmentStatus(
  id: string,
  status: "pending" | "confirmed" | "completed" | "cancelled" | "no_show"
): Promise<Appointment | null> {
  if (isSupabaseConfigured && supabaseAdmin) {
    try {
      const { data, error } = await supabaseAdmin
        .from("appointments")
        .update({ status })
        .eq("id", id)
        .select()
        .single();
      
      if (!error && data) return data as Appointment;
      console.warn("Error en Supabase updateAppointmentStatus, cayendo a Mock:", error);
    } catch (e) {
      console.warn("Fallo de conexión a Supabase, cayendo a Mock:", e);
    }
  }

  // Fallback a Mock DB
  const db = await readMockDb();
  const appIndex = db.appointments.findIndex((app: Appointment) => app.id === id);
  if (appIndex === -1) return null;

  db.appointments[appIndex].status = status;
  await writeMockDb(db);
  return db.appointments[appIndex];
}

// 7. Validar credenciales de inicio de sesión de forma local (solo para Modo Demo)
export async function validateMockLogin(email: string, password: string): Promise<boolean> {
  const db = await readMockDb();
  return db.users.some((u: any) => u.email === email && u.password === password);
}

// 8. Crear un nuevo servicio
export async function createService(service: Omit<Service, "id">): Promise<Service> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from("services")
        .insert([service])
        .select()
        .single();
      if (!error && data) return data as Service;
      console.warn("Error en Supabase createService, cayendo a Mock:", error);
    } catch (e) {
      console.warn("Fallo de conexión a Supabase, cayendo a Mock:", e);
    }
  }

  const db = await readMockDb();
  const newService: Service = {
    ...service,
    id: `s_${Math.random().toString(36).substr(2, 9)}`,
  };
  db.services.push(newService);
  await writeMockDb(db);
  return newService;
}

// 9. Actualizar un servicio existente
export async function updateService(id: string, service: Omit<Service, "id">): Promise<Service | null> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from("services")
        .update(service)
        .eq("id", id)
        .select()
        .single();
      if (!error && data) return data as Service;
      console.warn("Error en Supabase updateService, cayendo a Mock:", error);
    } catch (e) {
      console.warn("Fallo de conexión a Supabase, cayendo a Mock:", e);
    }
  }

  const db = await readMockDb();
  const serviceIndex = db.services.findIndex((s: Service) => s.id === id);
  if (serviceIndex === -1) return null;
  db.services[serviceIndex] = { ...service, id };
  await writeMockDb(db);
  return db.services[serviceIndex];
}

// 10. Eliminar un servicio
export async function deleteService(id: string): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { error } = await supabase
        .from("services")
        .delete()
        .eq("id", id);
      if (!error) return true;
      console.warn("Error en Supabase deleteService, cayendo a Mock:", error);
    } catch (e) {
      console.warn("Fallo de conexión a Supabase, cayendo a Mock:", e);
    }
  }

  const db = await readMockDb();
  const initialLength = db.services.length;
  db.services = db.services.filter((s: Service) => s.id !== id);
  db.appointments = db.appointments.filter((app: Appointment) => app.service_id !== id);
  await writeMockDb(db);
  return db.services.length < initialLength;
}

// 11. Actualizar horarios comerciales
export async function updateBusinessHours(hours: BusinessHour[]): Promise<BusinessHour[]> {
  if (isSupabaseConfigured && supabase) {
    try {
      // Quitar ids internos si existen para evitar conflictos en el upsert
      const formattedHours = hours.map(h => ({
        day_of_week: h.day_of_week,
        is_open: h.is_open,
        open_time: h.open_time.length === 5 ? `${h.open_time}:00` : h.open_time,
        close_time: h.close_time.length === 5 ? `${h.close_time}:00` : h.close_time,
        slot_interval: h.slot_interval
      }));
      
      const { data, error } = await supabase
        .from("business_hours")
        .upsert(formattedHours, { onConflict: "day_of_week" })
        .select();
      if (!error && data) return data as BusinessHour[];
      console.warn("Error en Supabase updateBusinessHours, cayendo a Mock:", error);
    } catch (e) {
      console.warn("Fallo de conexión a Supabase, cayendo a Mock:", e);
    }
  }

  const db = await readMockDb();
  db.business_hours = hours.map(h => ({
    day_of_week: h.day_of_week,
    is_open: h.is_open,
    open_time: h.open_time.substring(0, 5),
    close_time: h.close_time.substring(0, 5),
    slot_interval: Number(h.slot_interval)
  }));
  await writeMockDb(db);
  return db.business_hours;
}

"use server";

import { cookies } from "next/headers";
import { 
  getServices, 
  getBusinessHours, 
  getAppointmentsForDate, 
  createAppointment, 
  getAllAppointmentsAdmin, 
  updateAppointmentStatus, 
  updateAppointmentGoogleEventId,
  createService,
  updateService,
  deleteService,
  updateBusinessHours,
  getAddons,
  createAddon,
  updateAddon,
  deleteAddon,
  Service,
  BusinessHour,
  Addon
} from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { insertGoogleEvent, updateGoogleEvent, deleteGoogleEvent } from "@/lib/google-calendar";

// Helper: verificar si el usuario es administrador autenticado
async function verifyAdminAuth() {
  const cookieStore = await cookies();
  const session = cookieStore.get("admin-session");
  if (!session) {
    throw new Error("No autorizado. Se requiere sesión de administrador.");
  }
  return true;
}

// Helper: Convertir hora "HH:MM" a minutos desde el inicio del día
function timeToMinutes(timeStr: string): number {
  const [hrs, mins] = timeStr.split(":").map(Number);
  return hrs * 60 + mins;
}

// Helper: Convertir minutos desde el inicio del día a hora "HH:MM"
function minutesToTime(mins: number): string {
  const hrs = Math.floor(mins / 60);
  const m = mins % 60;
  return `${hrs.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}`;
}

/**
 * Server Action: Calcula los huecos de hora disponibles para un servicio y fecha específicos.
 */
export async function getAvailableSlotsAction(serviceId: string, dateString: string) {
  try {
    if (!serviceId || !dateString) {
      return { success: false, error: "Servicio o fecha no especificados", slots: [] };
    }

    // 1. Obtener detalles del servicio seleccionado para saber su duración
    const services = await getServices();
    const selectedService = services.find((s) => s.id === serviceId);
    if (!selectedService) {
      return { success: false, error: "Servicio no encontrado", slots: [] };
    }

    // 2. Determinar el día de la semana para la fecha solicitada (0=Domingo, 1=Lunes, etc.)
    const [year, month, day] = dateString.split("-").map(Number);
    const dateObj = new Date(year, month - 1, day);
    const dayOfWeek = dateObj.getDay();

    // 3. Obtener configuración de horarios de apertura
    const hoursConfig = await getBusinessHours();
    const dayConfig = hoursConfig.find((h) => h.day_of_week === dayOfWeek);

    // Si el local está cerrado ese día, retornar ningún hueco
    if (!dayConfig || !dayConfig.is_open) {
      return { success: true, slots: [] };
    }

    // 4. Obtener las citas existentes para esa fecha (excluye canceladas y no_show)
    const existingApps = await getAppointmentsForDate(dateString);
    const serviceDurations = new Map(services.map((s) => [s.id, s.duration]));

    // Convertir citas a rangos de minutos ocupados [inicio, fin]
    const busyRanges = existingApps.map((app) => {
      const appStart = timeToMinutes(app.start_time || "00:00");
      const appDuration = serviceDurations.get(app.service_id || "") || 45;
      return {
        start: appStart,
        end: appStart + appDuration,
      };
    });

    // 5. Generar y filtrar huecos libres
    const openMin = timeToMinutes(dayConfig.open_time);
    const closeMin = timeToMinutes(dayConfig.close_time);
    const interval = dayConfig.slot_interval; // ej: 30 o 60 minutos
    const serviceDuration = selectedService.duration;

    const availableSlots: string[] = [];

    // Validar si la fecha consultada es hoy para no sugerir horas del pasado
    const now = new Date();
    // Ajustar a zona horaria local de Chile (GMT-4 / GMT-3)
    const isToday =
      now.getFullYear() === year &&
      now.getMonth() === month - 1 &&
      now.getDate() === day;
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    for (let slotStart = openMin; slotStart + serviceDuration <= closeMin; slotStart += interval) {
      const slotEnd = slotStart + serviceDuration;

      // Si es hoy, el hueco debe estar por lo menos 30 minutos en el futuro
      if (isToday && slotStart < currentMinutes + 30) {
        continue;
      }

      // Comprobar colisión con citas existentes
      let hasCollision = false;
      for (const busy of busyRanges) {
        if (slotStart < busy.end && slotEnd > busy.start) {
          hasCollision = true;
          break;
        }
      }

      if (!hasCollision) {
        availableSlots.push(minutesToTime(slotStart));
      }
    }

    return { success: true, slots: availableSlots };
  } catch (error: any) {
    console.error("Error en getAvailableSlotsAction:", error);
    return { success: false, error: error.message || "Error al calcular horarios", slots: [] };
  }
}

/**
 * Server Action: Crea la cita en la base de datos y envía el correo de confirmación.
 * Soporta creación manual (admin) y pública (cliente).
 */
export async function createAppointmentAction(data: {
  serviceId: string;
  date: string;
  startTime: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  adicionales?: string;
  isManual?: boolean;
}) {
  try {
    const { serviceId, date, startTime, customerName, customerEmail, customerPhone, adicionales, isManual } = data;

    if (!serviceId || !date || !startTime || !customerName || !customerEmail || !customerPhone) {
      return { success: false, error: "Todos los campos de reserva son obligatorios" };
    }

    // Si es una cita manual (creada desde el admin), se requiere autenticación
    if (isManual) {
      await verifyAdminAuth();
    }

    // 1. Obtener detalles del servicio
    const services = await getServices();
    const service = services.find((s) => s.id === serviceId);
    if (!service) {
      return { success: false, error: "Servicio no encontrado" };
    }

    // 2. Guardar en la base de datos (con status 'confirmed' si es manual, sino 'pending')
    const newAppointment = await createAppointment({
      service_id: serviceId,
      date,
      start_time: startTime,
      customer_name: customerName,
      customer_email: customerEmail,
      customer_phone: customerPhone,
      adicionales: adicionales || "",
      status: isManual ? "confirmed" : "pending"
    });

    // Intentar insertar evento en Google Calendar de manera resiliente
    try {
      const googleEventId = await insertGoogleEvent({
        customerName,
        customerPhone,
        customerEmail,
        date,
        startTime,
        duration: service.duration,
        serviceName: service.name,
        adicionales: adicionales || "",
      });

      if (googleEventId) {
        newAppointment.google_event_id = googleEventId;
        await updateAppointmentGoogleEventId(newAppointment.id, googleEventId);
      }
    } catch (gcalError) {
      console.error("⚠️ Error intentando sincronizar con Google Calendar:", gcalError);
    }

    // 3. Formatear la fecha para el correo
    const [year, month, day] = date.split("-").map(Number);
    const dateObj = new Date(year, month - 1, day);
    const formattedDate = dateObj.toLocaleDateString("es-ES", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    const formattedPrice = "$" + (typeof service.price === "number" ? service.price : Number(String(service.price).replace(/[^0-9.-]+/g, ""))).toLocaleString("es-CL");

    // 4. Enviar correo de confirmación al cliente
    const emailHtml = `
      <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #F9F6F0; color: #1C1B19; padding: 40px 20px; border-radius: 12px; max-width: 600px; margin: 0 auto; border: 1px solid #EAE5DB;">
        <div style="text-align: center; margin-bottom: 30px;">
          <h2 style="font-family: 'Playfair Display', Georgia, serif; font-size: 26px; font-weight: 300; tracking: 0.15em; margin: 0; color: #1C1B19; text-transform: uppercase;">Manicura & Mirada</h2>
          <p style="font-size: 10px; tracking: 0.2em; text-transform: uppercase; color: #7C766E; margin-top: 5px;">Manicura & Pedicura de Lujo</p>
          <div style="width: 40px; h-height: 1px; background-color: #C5A880; margin: 15px auto 0 auto;"></div>
        </div>
        
        <div style="background-color: #ffffff; padding: 30px; border-radius: 8px; border: 1px solid #EAE5DB; box-shadow: 0 4px 6px rgba(0,0,0,0.01);">
          <h3 style="font-size: 18px; font-weight: 400; color: #1C1B19; margin-top: 0; margin-bottom: 20px;">Confirmación de Reserva</h3>
          <p style="font-size: 15px; line-height: 1.6; color: #7C766E; margin-bottom: 25px;">Hola <strong>${customerName}</strong>,</p>
          <p style="font-size: 15px; line-height: 1.6; color: #7C766E; margin-bottom: 25px;">Tu cita ha sido registrada con éxito. A continuación te presentamos el detalle de tu reserva:</p>
          
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 25px;">
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #F5EFE4; color: #7C766E; font-size: 14px;"><strong>Servicio:</strong></td>
              <td style="padding: 10px 0; border-bottom: 1px solid #F5EFE4; color: #1C1B19; font-size: 14px; text-align: right;">${service.name}</td>
            </tr>
            ${adicionales ? `
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #F5EFE4; color: #7C766E; font-size: 14px;"><strong>Adicionales:</strong></td>
              <td style="padding: 10px 0; border-bottom: 1px solid #F5EFE4; color: #1C1B19; font-size: 14px; text-align: right;">+ ${adicionales}</td>
            </tr>
            ` : ""}
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #F5EFE4; color: #7C766E; font-size: 14px;"><strong>Fecha:</strong></td>
              <td style="padding: 10px 0; border-bottom: 1px solid #F5EFE4; color: #1C1B19; font-size: 14px; text-align: right; text-transform: capitalize;">${formattedDate}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #F5EFE4; color: #7C766E; font-size: 14px;"><strong>Hora de inicio:</strong></td>
              <td style="padding: 10px 0; border-bottom: 1px solid #F5EFE4; color: #1C1B19; font-size: 14px; text-align: right;">${startTime} hs</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #F5EFE4; color: #7C766E; font-size: 14px;"><strong>Duración:</strong></td>
              <td style="padding: 10px 0; border-bottom: 1px solid #F5EFE4; color: #1C1B19; font-size: 14px; text-align: right;">${service.duration} minutos</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #F5EFE4; color: #7C766E; font-size: 14px;"><strong>Valor base:</strong></td>
              <td style="padding: 10px 0; border-bottom: 1px solid #F5EFE4; color: #C5A880; font-size: 14px; text-align: right; font-weight: bold;">${formattedPrice}</td>
            </tr>
          </table>

          <div style="background-color: #F9F6F0; padding: 15px; border-radius: 6px; border: 1px solid #EAE5DB; font-size: 13px; color: #7C766E; line-height: 1.5;">
            <strong>Ubicación:</strong> Ramón Freire 2412, Quilpué, Valparaíso (Local Palumbo), Chile.<br/>
            <strong>Nota:</strong> Si necesitas cancelar o modificar tu cita, por favor contáctanos al menos con 24 horas de anticipación llamando al <a href="tel:+56912345678" style="color: #C5A880; text-decoration: none;">+56 9 1234 5678</a>.
          </div>
        </div>

        <div style="text-align: center; margin-top: 30px; font-size: 12px; color: #7C766E;">
          <p>&copy; ${new Date().getFullYear()} Manicura & Mirada. Todos los derechos reservados.</p>
        </div>
      </div>
    `;

    // Enviar el correo de forma asíncrona
    await sendEmail({
      to: customerEmail,
      subject: `Reserva Confirmada - ${service.name} en Manicura & Mirada`,
      html: emailHtml,
    });

    return { success: true, appointment: newAppointment };
  } catch (error: any) {
    console.error("Error en createAppointmentAction:", error);
    return { success: false, error: error.message || "Error al procesar la reserva" };
  }
}

/**
 * Server Action: Obtiene todos los servicios.
 */
export async function getServicesAction() {
  try {
    const services = await getServices();
    return { success: true, services };
  } catch (error: any) {
    console.error("Error en getServicesAction:", error);
    return { success: false, error: error.message || "Error al obtener servicios", services: [] };
  }
}

/**
 * Server Action: Obtiene todas las citas (para administradores).
 */
export async function getAllAppointmentsAdminAction() {
  try {
    await verifyAdminAuth();
    const appointments = await getAllAppointmentsAdmin();
    return { success: true, appointments };
  } catch (error: any) {
    console.error("Error en getAllAppointmentsAdminAction:", error);
    return { success: false, error: error.message || "Error al obtener citas", appointments: [] };
  }
}

/**
 * Server Action: Actualiza el estado de una cita (cualquiera de los 5 estados).
 */
export async function updateAppointmentStatusAction(
  id: string, 
  status: "pending" | "confirmed" | "completed" | "cancelled" | "no_show"
) {
  try {
    await verifyAdminAuth();
    
    // Obtener detalles completos de la cita para la duración y nombre del servicio
    const allApps = await getAllAppointmentsAdmin();
    const appWithDetails = allApps.find(a => a.id === id);
    
    const updated = await updateAppointmentStatus(id, status);
    
    if (updated) {
      // Sincronizar cambios en Google Calendar si la cita tiene un ID de evento
      if (updated.google_event_id) {
        if (status === "cancelled") {
          try {
            await deleteGoogleEvent(updated.google_event_id);
          } catch (e) {
            console.error("⚠️ Error al eliminar evento en Google Calendar:", e);
          }
        } else if (appWithDetails && appWithDetails.service) {
          try {
            await updateGoogleEvent(updated.google_event_id, {
              customerName: updated.customer_name,
              customerPhone: updated.customer_phone,
              customerEmail: updated.customer_email,
              date: updated.date,
              startTime: updated.start_time,
              duration: appWithDetails.service.duration,
              serviceName: appWithDetails.service.name,
              adicionales: updated.adicionales || "",
            });
          } catch (e) {
            console.error("⚠️ Error al actualizar evento en Google Calendar:", e);
          }
        }
      }
      
      return { success: true, appointment: updated };
    }
    return { success: false, error: "Cita no encontrada" };
  } catch (error: any) {
    console.error("Error en updateAppointmentStatusAction:", error);
    return { success: false, error: error.message || "Error al actualizar el estado" };
  }
}

/**
 * Server Action: Crear un nuevo servicio (Admin).
 */
export async function createServiceAction(data: Omit<Service, "id">) {
  try {
    await verifyAdminAuth();
    const newService = await createService(data);
    return { success: true, service: newService };
  } catch (error: any) {
    console.error("Error en createServiceAction:", error);
    return { success: false, error: error.message || "Error al crear el servicio" };
  }
}

/**
 * Server Action: Actualizar un servicio existente (Admin).
 */
export async function updateServiceAction(id: string, data: Omit<Service, "id">) {
  try {
    await verifyAdminAuth();
    const updated = await updateService(id, data);
    if (updated) {
      return { success: true, service: updated };
    }
    return { success: false, error: "Servicio no encontrado" };
  } catch (error: any) {
    console.error("Error en updateServiceAction:", error);
    return { success: false, error: error.message || "Error al actualizar el servicio" };
  }
}

/**
 * Server Action: Eliminar un servicio (Admin).
 */
export async function deleteServiceAction(id: string) {
  try {
    await verifyAdminAuth();
    const success = await deleteService(id);
    if (success) {
      return { success: true };
    }
    return { success: false, error: "Servicio no encontrado o no se pudo eliminar" };
  } catch (error: any) {
    console.error("Error en deleteServiceAction:", error);
    return { success: false, error: error.message || "Error al eliminar el servicio" };
  }
}

/**
 * Server Action: Actualizar horarios comerciales (Admin).
 */
export async function updateBusinessHoursAction(hours: BusinessHour[]) {
  try {
    await verifyAdminAuth();
    const updatedHours = await updateBusinessHours(hours);
    return { success: true, businessHours: updatedHours };
  } catch (error: any) {
    console.error("Error en updateBusinessHoursAction:", error);
    return { success: false, error: error.message || "Error al actualizar horarios comerciales" };
  }
}

/**
 * Server Action: Obtiene la configuración de horarios comerciales.
 */
export async function getBusinessHoursAction() {
  try {
    const hours = await getBusinessHours();
    return { success: true, businessHours: hours };
  } catch (error: any) {
    console.error("Error en getBusinessHoursAction:", error);
    return { success: false, error: error.message || "Error al obtener horarios comerciales" };
  }
}

/**
 * Server Action: Obtiene todos los adicionales.
 */
export async function getAddonsAction() {
  try {
    const addons = await getAddons();
    return { success: true, addons };
  } catch (error: any) {
    console.error("Error en getAddonsAction:", error);
    return { success: false, error: error.message || "Error al obtener adicionales", addons: [] };
  }
}

/**
 * Server Action: Crear un nuevo adicional (Admin).
 */
export async function createAddonAction(data: Omit<Addon, "id">) {
  try {
    await verifyAdminAuth();
    const newAddon = await createAddon(data);
    return { success: true, addon: newAddon };
  } catch (error: any) {
    console.error("Error en createAddonAction:", error);
    return { success: false, error: error.message || "Error al crear el adicional" };
  }
}

/**
 * Server Action: Actualizar un adicional existente (Admin).
 */
export async function updateAddonAction(id: string, data: Omit<Addon, "id">) {
  try {
    await verifyAdminAuth();
    const updated = await updateAddon(id, data);
    if (updated) {
      return { success: true, addon: updated };
    }
    return { success: false, error: "Adicional no encontrado" };
  } catch (error: any) {
    console.error("Error en updateAddonAction:", error);
    return { success: false, error: error.message || "Error al actualizar el adicional" };
  }
}

/**
 * Server Action: Eliminar un adicional (Admin).
 */
export async function deleteAddonAction(id: string) {
  try {
    await verifyAdminAuth();
    const success = await deleteAddon(id);
    if (success) {
      return { success: true };
    }
    return { success: false, error: "Adicional no encontrado o no se pudo eliminar" };
  } catch (error: any) {
    console.error("Error en deleteAddonAction:", error);
    return { success: false, error: error.message || "Error al eliminar el adicional" };
  }
}

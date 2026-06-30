import crypto from "crypto";

export const isGoogleCalendarConfigured = !!(
  process.env.GOOGLE_CLIENT_EMAIL &&
  process.env.GOOGLE_PRIVATE_KEY &&
  process.env.GOOGLE_CALENDAR_ID
);

// Sign JWT using RS256 with Node's native crypto module
function signJWT(payload: any, privateKey: string): string {
  const header = { alg: "RS256", typ: "JWT" };
  const base64Header = Buffer.from(JSON.stringify(header)).toString("base64url");
  const base64Payload = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signatureInput = `${base64Header}.${base64Payload}`;
  
  const sign = crypto.createSign("RSA-SHA256");
  sign.update(signatureInput);
  const signature = sign.sign(privateKey, "base64url");
  
  return `${signatureInput}.${signature}`;
}

interface GoogleAccessToken {
  access_token: string;
  expires_in: number;
  token_type: string;
}

let cachedToken: { token: string; expiresAt: number } | null = null;

// Get Google OAuth Access Token
async function getAccessToken(): Promise<string> {
  const clientEmail = process.env.GOOGLE_CLIENT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY;
  const calendarId = process.env.GOOGLE_CALENDAR_ID;

  if (!clientEmail || !privateKey || !calendarId) {
    throw new Error("Missing Google Service Account credentials or Calendar ID");
  }

  // Check cache (allow 1 minute buffer)
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60000) {
    return cachedToken.token;
  }

  const iat = Math.floor(Date.now() / 1000);
  const exp = iat + 3600;

  const payload = {
    iss: clientEmail,
    scope: "https://www.googleapis.com/auth/calendar",
    aud: "https://oauth2.googleapis.com/token",
    exp,
    iat,
  };

  // Replace escaped newlines
  const formattedKey = privateKey.replace(/\\n/g, "\n");
  const jwt = signJWT(payload, formattedKey);

  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }).toString(),
    next: { revalidate: 0 },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to get Google Access Token: ${errorText}`);
  }

  const data = (await response.json()) as GoogleAccessToken;
  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  };

  return data.access_token;
}

// Convert date and time to JavaScript Date object
function parseDateTime(dateStr: string, timeStr: string): Date {
  const [year, month, day] = dateStr.split("-").map(Number);
  const [hours, minutes] = timeStr.split(":").map(Number);
  return new Date(year, month - 1, day, hours, minutes, 0, 0);
}

// Format Date object to a timezone-agnostic local ISO string (e.g., YYYY-MM-DDTHH:MM:SS)
function formatLocalISO(dateObj: Date): string {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  const hh = String(dateObj.getHours()).padStart(2, "0");
  const mm = String(dateObj.getMinutes()).padStart(2, "0");
  const ss = String(dateObj.getSeconds()).padStart(2, "0");
  return `${y}-${m}-${d}T${hh}:${mm}:${ss}`;
}

interface EventDetails {
  summary: string;
  description: string;
  start: { dateTime: string; timeZone: string };
  end: { dateTime: string; timeZone: string };
  colorId: string;
}

// Prepare event body fields based on appointment data
function prepareEventDetails(appointment: {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  date: string;
  startTime: string;
  duration: number;
  serviceName: string;
  adicionales?: string;
}): EventDetails {
  const start = parseDateTime(appointment.date, appointment.startTime);
  const end = new Date(start.getTime() + appointment.duration * 60 * 1000);

  const summary = `Manicura & Mirada - ${appointment.serviceName}`;
  const description = `
✨ Cita Reservada desde la Web ✨
-----------------------------------------
👤 Cliente: ${appointment.customerName}
📞 Teléfono: ${appointment.customerPhone}
✉️ Correo: ${appointment.customerEmail}
💅 Servicio: ${appointment.serviceName}
➕ Adicionales: ${appointment.adicionales || "Ninguno"}
⏰ Horario: ${appointment.startTime} (${appointment.duration} min)
📅 Fecha: ${appointment.date}
📍 Ubicación: Ramón Freire 2412, Quilpué, Valparaíso (Local Palumbo)
`.trim();

  return {
    summary,
    description,
    start: {
      dateTime: formatLocalISO(start),
      timeZone: "America/Santiago",
    },
    end: {
      dateTime: formatLocalISO(end),
      timeZone: "America/Santiago",
    },
    colorId: "5", // Banana / Gold (matches Manicura & Mirada brand)
  };
}

/**
 * Inserta un evento de cita en Google Calendar.
 */
export async function insertGoogleEvent(appointment: {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  date: string;
  startTime: string;
  duration: number;
  serviceName: string;
  adicionales?: string;
}): Promise<string | undefined> {
  try {
    if (!isGoogleCalendarConfigured) {
      console.warn("⚠️ Google Calendar no está configurado. Insert de evento simulado.");
      return `mock_event_${Math.random().toString(36).substring(2, 11)}`;
    }

    const token = await getAccessToken();
    const calendarId = process.env.GOOGLE_CALENDAR_ID;
    const eventBody = prepareEventDetails(appointment);

    const response = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(eventBody),
        next: { revalidate: 0 },
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Error de la API de Google Calendar al insertar:", errorText);
      return undefined;
    }

    const data = await response.json();
    console.log("✅ Evento insertado con éxito en Google Calendar:", data.id);
    return data.id as string;
  } catch (error) {
    console.error("❌ Fallo en insertGoogleEvent:", error);
    return undefined;
  }
}

/**
 * Actualiza un evento existente en Google Calendar.
 */
export async function updateGoogleEvent(
  googleEventId: string,
  appointment: {
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    date: string;
    startTime: string;
    duration: number;
    serviceName: string;
    adicionales?: string;
  }
): Promise<boolean> {
  try {
    if (!googleEventId) return false;
    if (googleEventId.startsWith("mock_event_")) {
      console.log("⚠️ Evento mock actualizado localmente (simulado).");
      return true;
    }

    if (!isGoogleCalendarConfigured) {
      console.warn("⚠️ Google Calendar no está configurado. Update de evento simulado.");
      return true;
    }

    const token = await getAccessToken();
    const calendarId = process.env.GOOGLE_CALENDAR_ID;
    const eventBody = prepareEventDetails(appointment);

    const response = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events/${googleEventId}`,
      {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(eventBody),
        next: { revalidate: 0 },
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Error de la API de Google Calendar al actualizar:", errorText);
      return false;
    }

    console.log("✅ Evento actualizado con éxito en Google Calendar:", googleEventId);
    return true;
  } catch (error) {
    console.error("❌ Fallo en updateGoogleEvent:", error);
    return false;
  }
}

/**
 * Elimina un evento de Google Calendar.
 */
export async function deleteGoogleEvent(googleEventId: string): Promise<boolean> {
  try {
    if (!googleEventId) return false;
    if (googleEventId.startsWith("mock_event_")) {
      console.log("⚠️ Evento mock eliminado localmente (simulado).");
      return true;
    }

    if (!isGoogleCalendarConfigured) {
      console.warn("⚠️ Google Calendar no está configurado. Delete de evento simulado.");
      return true;
    }

    const token = await getAccessToken();
    const calendarId = process.env.GOOGLE_CALENDAR_ID;

    const response = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events/${googleEventId}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        next: { revalidate: 0 },
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      // Si el evento ya fue borrado directamente en Google Calendar (410 Gone / 404 Not Found), lo consideramos un éxito
      if (response.status === 410 || response.status === 404) {
        console.warn("⚠️ El evento de Google Calendar ya no existe, limpiando ID local.");
        return true;
      }
      console.error("Error de la API de Google Calendar al eliminar:", errorText);
      return false;
    }

    console.log("✅ Evento eliminado con éxito de Google Calendar:", googleEventId);
    return true;
  } catch (error) {
    console.error("❌ Fallo en deleteGoogleEvent:", error);
    return false;
  }
}

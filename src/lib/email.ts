import { Resend } from "resend";
import fs from "fs/promises";
import path from "path";
import os from "os";

const resendApiKey = process.env.RESEND_API_KEY;

export const isResendConfigured = !!resendApiKey;

const resend = isResendConfigured ? new Resend(resendApiKey) : null;

interface EmailPayload {
  to: string;
  subject: string;
  html: string;
}

export async function sendEmail({ to, subject, html }: EmailPayload): Promise<{ success: boolean; id?: string; error?: any }> {
  if (isResendConfigured && resend) {
    try {
      // Usar onboarding@resend.dev ya que no hay un dominio personalizado verificado por defecto.
      // Resend permite enviar a cualquier dirección desde onboarding@resend.dev en sandbox,
      // aunque a veces restringe el destinatario al email de registro.
      const response = await resend.emails.send({
        from: "Belleza Ilimitada <onboarding@resend.dev>",
        to: [to],
        subject: subject,
        html: html,
      });

      if (response.error) {
        console.error("Error devuelto por Resend:", response.error);
        return { success: false, error: response.error };
      }

      return { success: true, id: response.data?.id };
    } catch (e) {
      console.error("Fallo al enviar correo con Resend:", e);
      return { success: false, error: e };
    }
  }

  // Fallback: Modo de desarrollo / Demo. Escribir email a un archivo de registro
  try {
    const isVercel = !!(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
    const logsDir = isVercel ? os.tmpdir() : path.join(process.cwd(), "src/data");
    
    // Solo creamos el directorio si no estamos en Vercel (en Vercel /tmp siempre existe)
    if (!isVercel) {
      await fs.mkdir(logsDir, { recursive: true });
    }
    
    const emailLogPath = path.join(logsDir, "email-logs.txt");
    const timestamp = new Date().toISOString();
    const logContent = `
=========================================
FECHA: ${timestamp}
PARA: ${to}
ASUNTO: ${subject}
-----------------------------------------
${html.replace(/<[^>]*>/g, " ")} // Versión texto plano simplificada
=========================================\n\n`;

    await fs.appendFile(emailLogPath, logContent, "utf-8");
    console.log(`[EMAIL SIMULADO] Correo enviado a ${to}. Registrado en: ${emailLogPath}`);
    return { success: true, id: `mock_email_${Math.random().toString(36).substr(2, 9)}` };
  } catch (error) {
    console.error("Error escribiendo log de correo simulado:", error);
    return { success: false, error };
  }
}

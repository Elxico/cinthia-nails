import fs from "fs";
import path from "path";
import { Client } from "pg";
import { createClient } from "@supabase/supabase-js";

// 1. Cargar archivo .env de forma manual
function loadEnv() {
  const envPath = path.join(process.cwd(), ".env");
  if (fs.existsSync(envPath)) {
    const envConfig = fs.readFileSync(envPath, "utf-8");
    envConfig.split("\n").forEach((line) => {
      // Ignorar comentarios y líneas vacías
      if (line.trim().startsWith("#") || line.trim() === "") return;
      const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
      if (match) {
        const key = match[1];
        let val = match[2] || "";
        // Quitar comillas si existen
        if (val.length > 0 && val.charAt(0) === '"' && val.charAt(val.length - 1) === '"') {
          val = val.substring(1, val.length - 1);
        }
        if (val.length > 0 && val.charAt(0) === "'" && val.charAt(val.length - 1) === "'") {
          val = val.substring(1, val.length - 1);
        }
        process.env[key] = val;
      }
    });
    console.log("Archivo .env cargado con éxito.");
  } else {
    console.warn("No se encontró el archivo .env. Asegúrate de copiar .env.example a .env.");
  }
}

async function main() {
  loadEnv();

  const dbUrl = process.env.DATABASE_URL;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!dbUrl || !supabaseUrl || !serviceRoleKey) {
    console.error("\n❌ ERROR: Falta configurar variables de entorno en el archivo .env.");
    console.error("Por favor, asegúrate de llenar DATABASE_URL, NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY.");
    process.exit(1);
  }

  console.log("\n🚀 Iniciando configuración de base de datos en Supabase...");

  // --- PASO 1: CONECTAR A POSTGRES Y CREAR TABLAS ---
  const pgClient = new Client({
    connectionString: dbUrl,
  });

  try {
    await pgClient.connect();
    console.log("🔌 Conectado directamente a la base de datos PostgreSQL.");

    // SQL para esquema
    const sqlSchema = `
      -- Crear tabla de servicios si no existe
      CREATE TABLE IF NOT EXISTS public.services (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          name TEXT NOT NULL UNIQUE,
          duration INTEGER NOT NULL,
          price INTEGER NOT NULL DEFAULT 0,
          "desc" TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
      );

      -- Si la columna ya existe y es de tipo TEXT, la convertimos a INTEGER
      DO $$
      BEGIN
          IF EXISTS (
              SELECT 1 
              FROM information_schema.columns 
              WHERE table_schema = 'public' 
                AND table_name = 'services' 
                AND column_name = 'price' 
                AND data_type = 'text'
          ) THEN
              ALTER TABLE public.services ALTER COLUMN price TYPE INTEGER USING (replace(replace(price, '$', ''), '.', '')::integer);
          END IF;
      END $$;

      -- Crear tabla de horarios comerciales
      CREATE TABLE IF NOT EXISTS public.business_hours (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          day_of_week INTEGER NOT NULL UNIQUE, -- 0 = Domingo, 1 = Lunes, ..., 6 = Sábado
          is_open BOOLEAN NOT NULL DEFAULT true,
          open_time TIME NOT NULL,
          close_time TIME NOT NULL,
          slot_interval INTEGER NOT NULL DEFAULT 30,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
      );

      -- Crear tabla de citas
      CREATE TABLE IF NOT EXISTS public.appointments (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          service_id UUID REFERENCES public.services(id) ON DELETE CASCADE NOT NULL,
          date DATE NOT NULL,
          start_time TIME NOT NULL,
          customer_name TEXT NOT NULL,
          customer_email TEXT NOT NULL,
          customer_phone TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'pending',
          adicionales TEXT DEFAULT '',
          google_event_id TEXT DEFAULT '',
          created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
      );

      -- Si la tabla ya existe, nos aseguramos de agregar las columnas
      ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS adicionales TEXT DEFAULT '';
      ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS google_event_id TEXT DEFAULT '';

      -- Habilitar Row Level Security (RLS)
      ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
      ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
      ALTER TABLE public.business_hours ENABLE ROW LEVEL SECURITY;

      -- Crear Políticas de RLS
      -- Services RLS
      DROP POLICY IF EXISTS "Permitir lectura publica de servicios" ON public.services;
      CREATE POLICY "Permitir lectura publica de servicios" ON public.services
          FOR SELECT USING (true);

      DROP POLICY IF EXISTS "Permitir gestion de servicios a admin" ON public.services;
      CREATE POLICY "Permitir gestion de servicios a admin" ON public.services
          FOR ALL TO authenticated USING (true) WITH CHECK (true);

      -- Business Hours RLS
      DROP POLICY IF EXISTS "Permitir lectura publica de horarios" ON public.business_hours;
      CREATE POLICY "Permitir lectura publica de horarios" ON public.business_hours
          FOR SELECT USING (true);

      DROP POLICY IF EXISTS "Permitir gestion de horarios a admin" ON public.business_hours;
      CREATE POLICY "Permitir gestion de horarios a admin" ON public.business_hours
          FOR ALL TO authenticated USING (true) WITH CHECK (true);

      -- Appointments RLS
      DROP POLICY IF EXISTS "Permitir insercion publica de citas" ON public.appointments;
      CREATE POLICY "Permitir insercion publica de citas" ON public.appointments
          FOR INSERT WITH CHECK (true);

      DROP POLICY IF EXISTS "Permitir gestion total de citas a admin" ON public.appointments;
      CREATE POLICY "Permitir gestion total de citas a admin" ON public.appointments
          FOR ALL TO authenticated USING (true) WITH CHECK (true);

      -- Crear tabla de adicionales (addons) si no existe
      CREATE TABLE IF NOT EXISTS public.addons (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          name TEXT NOT NULL UNIQUE,
          price INTEGER NOT NULL DEFAULT 0,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
      );

      -- Habilitar Row Level Security (RLS)
      ALTER TABLE public.addons ENABLE ROW LEVEL SECURITY;

      -- Addons RLS
      DROP POLICY IF EXISTS "Permitir lectura publica de adicionales" ON public.addons;
      CREATE POLICY "Permitir lectura publica de adicionales" ON public.addons
          FOR SELECT USING (true);

      DROP POLICY IF EXISTS "Permitir gestion de adicionales a admin" ON public.addons;
      CREATE POLICY "Permitir gestion de adicionales a admin" ON public.addons
          FOR ALL TO authenticated USING (true) WITH CHECK (true);
    `;

    console.log("📝 Ejecutando script de esquema (tablas y políticas de seguridad RLS)...");
    await pgClient.query(sqlSchema);
    console.log("✅ Esquema y políticas RLS creados con éxito.");

    // --- PASO 2: SEMBRAR DATOS ---
    console.log("🌱 Sembrando datos iniciales...");

    // Sembrar servicios con precios numéricos enteros
    const seedServices = `
      INSERT INTO public.services (name, duration, price, "desc") VALUES
      ('Esmaltado Full', 60, 23990, 'Retiro, limpieza, esmaltado, francesa, exfoliación y crema.'),
      ('Esmaltado de Nivelación', 75, 29990, 'Retiro, limpieza, esmaltado, francesa, exfoliación y crema.'),
      ('Esmaltado Simple', 40, 15990, 'Limpieza, esmaltado y crema.'),
      ('Esmaltado Tradicional', 35, 13990, 'Limpieza, esmaltado y crema.'),
      ('Pies Permanente', 60, 27990, 'Retiro, limpieza, esmaltado, limpiador de planta de los pies, exfoliación y crema.'),
      ('Pies Tradicional', 50, 18990, 'Limpieza, esmaltado, limpiador de planta de los pies, exfoliación y crema.')
      ON CONFLICT (name) DO UPDATE SET 
        duration = EXCLUDED.duration,
        price = EXCLUDED.price,
        "desc" = EXCLUDED."desc";
    `;
    await pgClient.query(seedServices);
    console.log("✅ Servicios sembrados.");

    // Sembrar horarios
    const seedHours = `
      INSERT INTO public.business_hours (day_of_week, is_open, open_time, close_time, slot_interval) VALUES
      (1, true, '10:00', '20:00', 30),
      (2, true, '10:00', '20:00', 30),
      (3, true, '10:00', '20:00', 30),
      (4, true, '10:00', '20:00', 30),
      (5, true, '10:00', '20:00', 30),
      (6, true, '10:00', '20:00', 30),
      (0, false, '00:00', '00:00', 30)
      ON CONFLICT (day_of_week) DO UPDATE SET
        is_open = EXCLUDED.is_open,
        open_time = EXCLUDED.open_time,
        close_time = EXCLUDED.close_time,
        slot_interval = EXCLUDED.slot_interval;
    `;
    await pgClient.query(seedHours);
    console.log("✅ Horarios comerciales sembrados.");

    // Sembrar adicionales (addons)
    const seedAddons = `
      INSERT INTO public.addons (name, price) VALUES
      ('Francesa', 3000),
      ('Degradé', 7000),
      ('Retiro', 5000)
      ON CONFLICT (name) DO UPDATE SET
        price = EXCLUDED.price;
    `;
    await pgClient.query(seedAddons);
    console.log("✅ Adicionales sembrados.");

    // Sembrar citas de ejemplo para mostrar huecos ocupados y estadísticas reales
    const { rows: dbServices } = await pgClient.query("SELECT id, name FROM public.services");
    const fullId = dbServices.find((s) => s.name === "Esmaltado Full")?.id;
    const nivelacionId = dbServices.find((s) => s.name === "Esmaltado de Nivelación")?.id;
    const simpleId = dbServices.find((s) => s.name === "Esmaltado Simple")?.id;
    const tradId = dbServices.find((s) => s.name === "Esmaltado Tradicional")?.id;
    const feetPermId = dbServices.find((s) => s.name === "Pies Permanente")?.id;
    const feetTradId = dbServices.find((s) => s.name === "Pies Tradicional")?.id;

    if (fullId && nivelacionId && simpleId && tradId && feetPermId && feetTradId) {
      // Borrar citas previas de prueba
      await pgClient.query("DELETE FROM public.appointments WHERE customer_email LIKE '%@example.com'");

      const seedAppointments = `
        INSERT INTO public.appointments (service_id, date, start_time, customer_name, customer_email, customer_phone, adicionales, status, created_at) VALUES
        -- Citas completadas (historial de facturación de las últimas semanas)
        ('${fullId}', CURRENT_DATE - INTERVAL '15 days', '10:00:00', 'Valentina Gómez', 'valentina@example.com', '+56 9 8765 4321', 'Francesa', 'completed', NOW() - INTERVAL '16 days'),
        ('${nivelacionId}', CURRENT_DATE - INTERVAL '14 days', '11:30:00', 'Sofía Martínez', 'sofia@example.com', '+56 9 1234 5678', 'Retiro', 'completed', NOW() - INTERVAL '15 days'),
        ('${simpleId}', CURRENT_DATE - INTERVAL '13 days', '09:30:00', 'Camila Silva', 'camila@example.com', '+56 9 9999 8888', '', 'completed', NOW() - INTERVAL '14 days'),
        ('${feetPermId}', CURRENT_DATE - INTERVAL '12 days', '15:00:00', 'Gabriela Ruiz', 'gabriela@example.com', '+56 9 7777 6666', 'Degradé', 'completed', NOW() - INTERVAL '13 days'),
        ('${tradId}', CURRENT_DATE - INTERVAL '11 days', '11:00:00', 'Maria Jose Pinto', 'mariajose@example.com', '+56 9 6666 5555', '', 'completed', NOW() - INTERVAL '12 days'),
        ('${feetTradId}', CURRENT_DATE - INTERVAL '10 days', '16:30:00', 'Javiera Paz', 'javiera@example.com', '+56 9 5555 4444', 'Retiro', 'completed', NOW() - INTERVAL '11 days'),
        
        ('${fullId}', CURRENT_DATE - INTERVAL '9 days', '12:00:00', 'Andrea Castro', 'andrea@example.com', '+56 9 4444 3333', '', 'completed', NOW() - INTERVAL '10 days'),
        ('${nivelacionId}', CURRENT_DATE - INTERVAL '8 days', '14:30:00', 'Fernanda Rojas', 'fernanda@example.com', '+56 9 3333 2222', 'Francesa', 'completed', NOW() - INTERVAL '9 days'),
        ('${simpleId}', CURRENT_DATE - INTERVAL '7 days', '10:00:00', 'Constanza Valenzuela', 'constanza@example.com', '+56 9 2222 1111', '', 'completed', NOW() - INTERVAL '8 days'),
        ('${feetPermId}', CURRENT_DATE - INTERVAL '6 days', '17:00:00', 'Paula Muñoz', 'paula@example.com', '+56 9 1111 0000', 'Retiro, Francesa', 'completed', NOW() - INTERVAL '7 days'),
        
        ('${tradId}', CURRENT_DATE - INTERVAL '5 days', '10:30:00', 'Carolina Herrera', 'carolina@example.com', '+56 9 9876 5432', '', 'completed', NOW() - INTERVAL '6 days'),
        ('${feetTradId}', CURRENT_DATE - INTERVAL '4 days', '15:00:00', 'Valentina Gómez', 'valentina@example.com', '+56 9 8765 4321', '', 'completed', NOW() - INTERVAL '5 days'),
        ('${fullId}', CURRENT_DATE - INTERVAL '3 days', '11:00:00', 'Sofía Martínez', 'sofia@example.com', '+56 9 1234 5678', 'Degradé', 'completed', NOW() - INTERVAL '4 days'),
        ('${nivelacionId}', CURRENT_DATE - INTERVAL '2 days', '16:00:00', 'Camila Silva', 'camila@example.com', '+56 9 9999 8888', 'Retiro', 'completed', NOW() - INTERVAL '3 days'),
        ('${simpleId}', CURRENT_DATE - INTERVAL '1 day', '09:00:00', 'Gabriela Ruiz', 'gabriela@example.com', '+56 9 7777 6666', '', 'completed', NOW() - INTERVAL '2 days'),
        
        -- Citas no_show y canceladas (historial)
        ('${tradId}', CURRENT_DATE - INTERVAL '12 days', '13:00:00', 'Fernanda Rojas', 'fernanda@example.com', '+56 9 3333 2222', '', 'cancelled', NOW() - INTERVAL '13 days'),
        ('${simpleId}', CURRENT_DATE - INTERVAL '10 days', '10:00:00', 'Constanza Valenzuela', 'constanza@example.com', '+56 9 2222 1111', '', 'no_show', NOW() - INTERVAL '11 days'),
        ('${fullId}', CURRENT_DATE - INTERVAL '8 days', '11:00:00', 'Maria Jose Pinto', 'mariajose@example.com', '+56 9 6666 5555', '', 'cancelled', NOW() - INTERVAL '9 days'),
        ('${feetPermId}', CURRENT_DATE - INTERVAL '5 days', '12:00:00', 'Paula Muñoz', 'paula@example.com', '+56 9 1111 0000', '', 'no_show', NOW() - INTERVAL '6 days'),
        ('${tradId}', CURRENT_DATE - INTERVAL '2 days', '14:00:00', 'Carolina Herrera', 'carolina@example.com', '+56 9 9876 5432', '', 'cancelled', NOW() - INTERVAL '3 days'),

        -- Citas hoy (hoy es CURRENT_DATE)
        ('${fullId}', CURRENT_DATE, '10:00:00', 'Valentina Gómez', 'valentina@example.com', '+56 9 8765 4321', 'Francesa', 'confirmed', NOW() - INTERVAL '1 day'),
        ('${nivelacionId}', CURRENT_DATE, '12:00:00', 'Sofía Martínez', 'sofia@example.com', '+56 9 1234 5678', 'Retiro', 'confirmed', NOW() - INTERVAL '1 day'),
        ('${simpleId}', CURRENT_DATE, '15:30:00', 'Camila Silva', 'camila@example.com', '+56 9 9999 8888', '', 'pending', NOW() - INTERVAL '2 hours'),
        ('${feetPermId}', CURRENT_DATE, '17:00:00', 'Gabriela Ruiz', 'gabriela@example.com', '+56 9 7777 6666', 'Degradé', 'confirmed', NOW() - INTERVAL '12 hours'),
        
        -- Citas esta semana (futuras)
        ('${tradId}', CURRENT_DATE + INTERVAL '1 day', '10:00:00', 'Andrea Castro', 'andrea@example.com', '+56 9 4444 3333', '', 'confirmed', NOW() - INTERVAL '10 hours'),
        ('${feetTradId}', CURRENT_DATE + INTERVAL '1 day', '11:30:00', 'Fernanda Rojas', 'fernanda@example.com', '+56 9 3333 2222', 'Retiro', 'confirmed', NOW() - INTERVAL '8 hours'),
        ('${fullId}', CURRENT_DATE + INTERVAL '2 days', '14:00:00', 'Constanza Valenzuela', 'constanza@example.com', '+56 9 2222 1111', 'Francesa', 'pending', NOW() - INTERVAL '5 hours'),
        ('${nivelacionId}', CURRENT_DATE + INTERVAL '2 days', '16:00:00', 'Paula Muñoz', 'paula@example.com', '+56 9 1111 0000', '', 'confirmed', NOW() - INTERVAL '4 hours'),
        ('${simpleId}', CURRENT_DATE + INTERVAL '3 days', '10:30:00', 'Carolina Herrera', 'carolina@example.com', '+56 9 9876 5432', '', 'pending', NOW() - INTERVAL '1 hour'),
        ('${feetPermId}', CURRENT_DATE + INTERVAL '3 days', '15:00:00', 'Valentina Gómez', 'valentina@example.com', '+56 9 8765 4321', 'Retiro', 'confirmed', NOW() - INTERVAL '12 hours'),
        ('${fullId}', CURRENT_DATE + INTERVAL '4 days', '11:00:00', 'Sofía Martínez', 'sofia@example.com', '+56 9 1234 5678', '', 'confirmed', NOW() - INTERVAL '1 day'),
        ('${nivelacionId}', CURRENT_DATE + INTERVAL '5 days', '16:00:00', 'Camila Silva', 'camila@example.com', '+56 9 9999 8888', 'Retiro', 'confirmed', NOW() - INTERVAL '2 days')
      `;
      await pgClient.query(seedAppointments);
      console.log("✅ Citas de prueba sembradas.");
    }

  } catch (err) {
    console.error("❌ Error ejecutando queries en Postgres:", err);
    process.exit(1);
  } finally {
    await pgClient.end();
  }

  // --- PASO 3: CREAR USUARIO EN SUPABASE AUTH ---
  console.log("\n🔐 Conectando a Supabase Auth para crear el Administrador...");
  const supabase = createClient(supabaseUrl, serviceRoleKey);

  const adminEmail = "admin@auratemplo.com";
  const adminPassword = "AuraTemplo2026Admin!";

  try {
    const { data: user, error } = await supabase.auth.admin.createUser({
      email: adminEmail,
      password: adminPassword,
      email_confirm: true,
    });

    if (error) {
      if (error.message.includes("already exists") || error.status === 422) {
        console.log("ℹ️ El usuario administrador 'admin@auratemplo.com' ya existe en Supabase Auth.");
      } else {
        console.error("❌ Error creando usuario administrador:", error);
      }
    } else {
      console.log(`✅ Usuario administrador creado con éxito.`);
      console.log(`   📧 Email: ${adminEmail}`);
      console.log(`   🔑 Contraseña: ${adminPassword}`);
    }
  } catch (err) {
    console.error("❌ Error en la API de autenticación de Supabase:", err);
  }

  console.log("\n🎉 ¡Configuración de Supabase finalizada con éxito!");
}

main().catch((err) => {
  console.error("❌ Ocurrió un error inesperado:", err);
  process.exit(1);
});

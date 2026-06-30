import { createClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";

function loadEnv() {
  const envPath = path.join(process.cwd(), ".env");
  if (fs.existsSync(envPath)) {
    const envConfig = fs.readFileSync(envPath, "utf-8");
    envConfig.split("\n").forEach((line) => {
      if (line.trim().startsWith("#") || line.trim() === "") return;
      const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
      if (match) {
        let val = match[2] || "";
        if (val.length > 0 && val.charAt(0) === '"' && val.charAt(val.length - 1) === '"') {
          val = val.substring(1, val.length - 1);
        }
        if (val.length > 0 && val.charAt(0) === "'" && val.charAt(val.length - 1) === "'") {
          val = val.substring(1, val.length - 1);
        }
        process.env[match[1]] = val.trim();
      }
    });
  }
}

async function main() {
  loadEnv();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (supabaseUrl && serviceRoleKey) {
    const supabase = createClient(supabaseUrl, serviceRoleKey);
    console.log("Limpiando citas en Supabase...");
    // Eliminamos todas las filas de la tabla appointments
    const { error } = await supabase
      .from("appointments")
      .delete()
      .neq("customer_name", "---NON_EXISTENT_NAME---");

    if (error) {
      console.error("Error al limpiar Supabase:", error.message);
    } else {
      console.log("¡Citas de Supabase eliminadas con éxito!");
    }
  } else {
    console.log("Supabase no configurado en .env local.");
  }

  // Limpiar base de datos mock local
  const dbPath = path.join(process.cwd(), "src/data/mock-db.json");
  if (fs.existsSync(dbPath)) {
    console.log("Limpiando citas en mock-db.json local...");
    const fileData = fs.readFileSync(dbPath, "utf-8");
    const db = JSON.parse(fileData);
    db.appointments = [];
    fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), "utf-8");
    console.log("¡Citas locales en mock-db.json eliminadas con éxito!");
  }
}

main().catch((err) => {
  console.error("Error inesperado:", err);
});

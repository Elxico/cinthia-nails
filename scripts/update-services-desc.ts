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

const DESCRIPTIONS: Record<string, string> = {
  "Esmaltado Full": "Tratamiento integral de manicura. Incluye el retiro cuidadoso del producto anterior, limpieza profunda y detallada de cutículas, limado de precisión, esmaltado permanente premium (liso o diseño francesa), exfoliación suavizante y un masaje hidratante con crema.",
  "Esmaltado de Nivelación": "Ideal para fortalecer uñas débiles, planas o con estrías. Incluye retiro anterior, limpieza profunda de cutículas, aplicación de base correctora (capping) para nivelar y estructurar la arquitectura de la uña natural, esmaltado permanente (liso o francesa), exfoliación y masaje de crema.",
  "Esmaltado Simple": "Manicura express permanente de un solo tono. Incluye limpieza rápida de cutículas, limado y perfilado de uñas, esmaltado permanente liso de larga duración y crema hidratante final.",
  "Esmaltado Tradicional": "Manicura clásica de secado al aire. Incluye limpieza estética de cutículas, limado de precisión, aplicación de base protectora, esmaltado tradicional premium de color a elección y crema hidratante.",
  "Pies Permanente": "Pedicura permanente profunda. Incluye retiro anterior, limpieza estética de uñas y cutículas, tratamiento de asperezas en la planta del pie y talones, exfoliación renovadora, esmaltado permanente de larga duración y masaje hidratante.",
  "Pies Tradicional": "Pedicura clásica de secado al aire. Incluye limpieza y perfilado de uñas y cutículas, pulido de asperezas en la planta del pie, exfoliación suavizante, esmaltado tradicional premium y crema hidratante."
};

async function main() {
  loadEnv();

  // 1. Actualizar Supabase
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (supabaseUrl && serviceRoleKey) {
    const supabase = createClient(supabaseUrl, serviceRoleKey);
    console.log("Actualizando descripciones en Supabase...");
    
    for (const [name, desc] of Object.entries(DESCRIPTIONS)) {
      const { error } = await supabase
        .from("services")
        .update({ desc: desc })
        .eq("name", name);
      
      if (error) {
        console.error(`Error al actualizar servicio "${name}" en Supabase:`, error.message);
      } else {
        console.log(`✅ Supabase: "${name}" actualizado.`);
      }
    }
  } else {
    console.log("Supabase no configurado en .env local.");
  }

  // 2. Actualizar mock-db.json local
  const dbPath = path.join(process.cwd(), "src/data/mock-db.json");
  if (fs.existsSync(dbPath)) {
    console.log("Actualizando descripciones en mock-db.json local...");
    const db = JSON.parse(fs.readFileSync(dbPath, "utf-8"));
    
    db.services = db.services.map((service: any) => {
      if (DESCRIPTIONS[service.name]) {
        return {
          ...service,
          desc: DESCRIPTIONS[service.name]
        };
      }
      return service;
    });

    fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), "utf-8");
    console.log("✅ Local: mock-db.json actualizado con éxito.");
  }
}

main().catch(console.error);

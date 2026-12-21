import { team } from "../data/team.js";

const people = team.map((p, i) => ({ id: i + 1, nombre: p.name, email: "" }));
const services = [
  ["Corte y peinado", "peluqueria", 22000, ["jazmin"]],
  ["Color y nutrición", "peluqueria", 45000, ["jazmin"]],
  ["Lifting de pestañas", "cejas_pestanas", 20000, ["mayra", "daiana", "valentina"]],
  ["Perfilado de cejas", "cejas_pestanas", 12000, ["mayra", "daiana"]],
  ["Semipermanente", "manos_unas", 16000, ["julieta", "elizabeth"]],
  ["Pedicura", "podoestetica", 18000, ["elizabeth"]],
].map(([nombre, seccion, precio_min, staff], i) => ({
  id: i + 1, nombre, seccion, precio_min, precio_tipo: "fijo", staff,
}));

async function profiles() {
  const cache = await caches.open("moon-demo");
  return Promise.all(people.map(async person => {
    const card = team[person.id - 1];
    const stored = await cache.match("/demo-profile/" + person.id);
    return stored ? { bio: card.bio, ...await stored.json() } : { id: person.id, nombre: person.nombre, ficha: card.id, bio: card.bio,
      image: card.image, workImages: card.workImages, version: 0 };
  }));
}

export async function simulate(path, options) {
  const data = options.body ? JSON.parse(options.body) : {};
  const url = new URL(path, location.origin);
  const parts = url.pathname.split("/");
  if (path === "/auth/login") return { token: "demo" };
  if (path === "/perfiles/") return profiles();
  if (parts[1] === "perfiles" && options.method === "PUT") {
    const cache = await caches.open("moon-demo");
    const result = { ...data, bio: data.bio.trim(), version: data.version + 1 };
    await cache.put("/demo-profile/" + data.id, Response.json(result));
    return result;
  }
  if (path === "/servicios" && !options.method) return services;
  if ((path === "/profesionales" || path === "/profesionales/admin") && !options.method) return people;
  if (parts[1] === "profesionales" && parts[3] === "servicios" && !options.method)
    return services.filter(s => s.staff.includes(team[Number(parts[2]) - 1]?.id));
  if (parts[1] === "bloqueos" && !options.method) return [];
  const month = url.searchParams.get("mes");
  if (month) {
    const [year, number] = month.split("-").map(Number);
    return Array.from({ length: new Date(year, number, 0).getDate() }, (_, i) => ({
      fecha: month + "-" + String(i + 1).padStart(2, "0"),
      disponible: new Date(year, number - 1, i + 1).getDay() !== 0 && (i + 1) % 5 !== 0,
    }));
  }
  if (parts[4] === "horarios") return ["10:00", "11:30", "14:00", "16:30", "18:00", "19:30"];
  if (path === "/turnos" && !options.method) return [];
  if (path === "/turnos" && options.method === "POST") {
    return { hora: data.hora, profesional_nombre: people[data.idProfesional - 1].nombre,
      servicio_nombre: services[data.idServicio - 1].nombre };
  }
  throw new Error("Esta acción no está disponible en la demo.");
}

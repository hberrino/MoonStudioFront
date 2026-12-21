import express from "express";
import sharp from "sharp";
import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { pool } from "../config/db.js";
import { requireAdmin } from "../middlewares/auth.middleware.js";
import { team } from "../../../frontend/src/data/team.js";

const router = express.Router();
const directory = path.resolve(process.env.PROFILE_UPLOAD_DIR || path.join(homedir(), "moonstudio-photos"));
const prefix = "/api/perfiles/fotos/";
const normalize = name => name.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
router.use("/fotos", express.static(directory, { index: false, immutable: true, maxAge: "1y" }));

async function profiles(db) {
  const [rows] = await db.query(`SELECT p.id, p.nombre, g.ficha, g.fotos, g.version
    FROM profesionales p LEFT JOIN galerias g ON p.id = g.id_profesional ORDER BY p.id`);
  const used = new Set(rows.map(row => row.ficha).filter(Boolean));
  return rows.map(row => {
    let card = team.find(item => item.id === row.ficha);
    if (!row.version) {
      const name = normalize(row.nombre);
      card = team.find(item => !used.has(item.id) && normalize(item.name) === name);
      const first = name.split(/\s+/)[0];
      if (!card && rows.filter(r => normalize(r.nombre).split(/\s+/)[0] === first).length === 1) {
        card = team.find(item => !used.has(item.id) && item.id === first);
      }
      if (card) used.add(card.id);
    }
    const photos = typeof row.fotos === "string" ? JSON.parse(row.fotos) : row.fotos;
    return { id: row.id, nombre: row.nombre, ficha: card?.id || null, version: row.version || 0,
      bio: photos?.bio ?? card?.bio ?? "",
      image: photos?.image ?? card?.image ?? "", workImages: photos?.workImages ?? card?.workImages ?? [] };
  });
}

router.get("/", async (_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  try { res.json(await profiles(pool)); } catch (error) { next(error); }
});

const invalid = message => Object.assign(new Error(message), { status: 400 });
async function removeFiles(files) {
  for (const url of files) {
    if (url.startsWith(prefix) && /^[a-f0-9-]{36}\.webp$/.test(url.slice(prefix.length))) {
      await unlink(path.join(directory, path.basename(url))).catch(error => console.error(error.code));
    }
  }
}

router.put("/:id", requireAdmin, express.json({ limit: "12mb" }), async (req, res, next) => {
  const created = [];
  let db;
  try {
    const { image, workImages, version, ficha } = req.body;
    if (typeof image !== "string" || !Array.isArray(workImages) || workImages.length > 12)
      throw invalid("Podés guardar hasta 12 trabajos.");
    const current = (await profiles(pool)).find(p => String(p.id) === req.params.id);
    if (!current) return res.status(404).json({ message: "Profesional inexistente." });
    if (current.version !== version || current.ficha !== ficha)
      return res.status(409).json({ message: "El perfil cambió. Volvé a seleccionarlo." });
    const bio = req.body.bio === undefined ? current.bio : req.body.bio;
    if (typeof bio !== "string" || bio.length > 350)
      throw invalid("La descripción admite hasta 350 caracteres.");
    const previous = [current.image, ...current.workImages];
    async function save(src) {
      if (typeof src !== "string" || !src) throw invalid("Foto inválida.");
      if (previous.includes(src)) return src;
      if (!src.startsWith("data:image/jpeg;base64,")) throw invalid("Formato inválido.");
      const bytes = Buffer.from(src.slice(23), "base64");
      if (bytes[0] !== 255 || bytes[1] !== 216) throw invalid("Imagen inválida.");
      const output = await sharp(bytes, { limitInputPixels: 5000000 }).rotate()
        .resize(1600, 1600, { fit: "inside", withoutEnlargement: true }).webp({ quality: 84 })
        .toBuffer().catch(() => { throw invalid("No se pudo leer la foto."); });
      const file = randomUUID() + ".webp";
      await mkdir(directory, { recursive: true });
      await writeFile(path.join(directory, file), output, { flag: "wx" });
      created.push(prefix + file);
      return prefix + file;
    }
    const photos = { bio: bio.trim(), image: image ? await save(image) : "", workImages: [] };
    for (const src of workImages) photos.workImages.push(await save(src));
    db = await pool.getConnection();
    await db.beginTransaction();
    await db.query("SELECT id FROM profesionales WHERE id = ? FOR UPDATE", [current.id]);
    const [existing] = await db.query("SELECT version FROM galerias WHERE id_profesional = ?", [current.id]);
    if ((existing[0]?.version || 0) !== version) throw Object.assign(new Error("Volvé a cargar el perfil."), { status: 409 });
    if (version) {
      await db.query("UPDATE galerias SET fotos = ?, version = version + 1 WHERE id_profesional = ?", [JSON.stringify(photos), current.id]);
    } else {
      await db.query("INSERT INTO galerias (id_profesional, ficha, fotos) VALUES (?, ?, ?)", [current.id, ficha, JSON.stringify(photos)]);
    }
    await db.commit();
    created.length = 0;
    await removeFiles(previous.filter(url => url !== photos.image && !photos.workImages.includes(url)));
    res.json({ ...current, ...photos, version: version + 1 });
  } catch (error) {
    if (db) await db.rollback();
    await removeFiles(created);
    next(error);
  } finally { db?.release(); }
});

export default router;

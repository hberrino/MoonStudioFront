import { useEffect, useState } from "react";
import { api } from "../lib/api.js";
import { team } from "../data/team.js";

async function prepare(file) {
  if (file.size > 20 * 1024 * 1024) throw new Error("Elegí fotos de hasta 20 MB.");
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("No se pudo abrir la foto. Probá con JPG, PNG o WebP.");
  });
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.87);
}

export default function ProfilePhotos({ id }) {
  const [saved, setSaved] = useState(null);
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    let active = true;
    api.getProfiles().then(items => {
      if (!active) return;
      const profile = items.find(item => String(item.id) === id);
      if (!profile) throw new Error("No se encontró el perfil.");
      setSaved(profile);
      setDraft(profile);
    }).catch(error => { if (active) setNotice(error.message); });
    return () => { active = false; };
  }, [id]);

  if (!draft) return <p role="status">{notice || "Cargando fotos…"}</p>;
  const card = team.find(item => item.id === draft.ficha);
  function edit(fields) {
    setNotice("");
    setDraft({ ...draft, ...fields });
  }
  async function add(event, portrait) {
    const files = Array.from(event.target.files);
    event.target.value = "";
    if (!files.length) return;
    if (!portrait && files.length + draft.workImages.length > 12) {
      setNotice("Podés guardar hasta 12 trabajos.");
      return;
    }
    setBusy(true);
    try {
      const images = [];
      for (const file of files) images.push(await prepare(file));
      if (portrait) edit({ image: images[0] });
      else edit({ workImages: [...draft.workImages, ...images] });
    } catch (error) { setNotice(error.message); }
    finally { setBusy(false); }
  }
  async function save() {
    if (new Blob([JSON.stringify(draft)]).size > 12 * 1024 * 1024) {
      setNotice("Guardá menos fotos por vez. El envío supera los 12 MB.");
      return;
    }
    setBusy(true);
    try {
      const updated = await api.saveProfile(draft);
      setSaved(updated);
      setDraft(updated);
      setNotice("Perfil guardado.");
      localStorage.setItem("moon_photos_updated", String(Date.now()));
    } catch (error) { setNotice(error.message); }
    finally { setBusy(false); }
  }
  return (
    <fieldset className="admin-subsection min-w-0 space-y-4" disabled={busy}>
      <h3 className="admin-subtitle">Perfil de {card?.name || draft.nombre}</h3>
      <label className="block">
        <span className="form-label">Descripción pública</span>
        <textarea className="form-input form-input-boxed" rows={4} maxLength={350}
          style={{ height: "auto", resize: "vertical", lineHeight: 1.5 }}
          value={draft.bio ?? ""} onChange={event => edit({ bio: event.target.value })}
          placeholder="Contá en qué te especializás." />
        <small className="block text-right">{draft.bio?.length ?? 0}/350 caracteres</small>
      </label>
      {!card && <p>Este perfil aparecerá en el equipo cuando tenga una foto de perfil.</p>}
      <div className="flex flex-wrap items-center gap-4">
        {draft.image && <img className="size-24 rounded-full object-cover" src={draft.image} alt="Perfil" />}
        <label className="button-secondary relative cursor-pointer">
          {draft.image ? "Cambiar foto de perfil" : "Agregar foto de perfil"}
          <input className="absolute inset-0 w-full cursor-pointer opacity-0" type="file"
            accept="image/jpeg,image/png,image/webp" onChange={event => add(event, true)} />
        </label>
      </div>
      <h4>Trabajos ({draft.workImages.length}/12)</h4>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {draft.workImages.map((src, index) => (
          <div key={index} className="grid gap-2">
            <img className="aspect-square w-full rounded-lg object-cover" src={src} alt={`Trabajo ${index + 1}`} />
            <button type="button" className="admin-compact-button admin-compact-danger"
              onClick={() => edit({ workImages: draft.workImages.filter((_, i) => i !== index) })}>Quitar</button>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        <label className="button-secondary relative cursor-pointer">
          Agregar fotos
          <input className="absolute inset-0 w-full cursor-pointer opacity-0" multiple type="file"
            accept="image/jpeg,image/png,image/webp" onChange={event => add(event, false)} />
        </label>
        <button className="button-primary" type="button" disabled={saved === draft} onClick={save}>Guardar perfil</button>
        {saved !== draft && <button type="button" onClick={() => { setDraft(saved); setNotice(""); }}>Descartar cambios</button>}
      </div>
      <p role="status">{busy ? "Procesando…" : notice || "Guardá el perfil antes de cambiar de profesional."}</p>
    </fieldset>
  );
}

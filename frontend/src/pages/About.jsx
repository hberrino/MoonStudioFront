import MoonMark from "../components/MoonMark.jsx";
import LunarAction from "../components/LunarAction.jsx";
import TeamFan from "../components/TeamFan.jsx";
import { Swiper, SwiperSlide } from "swiper/react";
import { A11y, EffectCoverflow, Pagination } from "swiper/modules";
import "swiper/css";
import "swiper/css/effect-coverflow";
import "swiper/css/pagination";
import SpaceGallery from "../components/SpaceGallery.jsx";
import { useEffect, useRef, useState } from "react";
import ProgressiveImage from "../components/ProgressiveImage.jsx";
import { team as originalTeam } from "../data/team.js";
import { api } from "../lib/api.js";



const spaceImages = [
  "/images/espacio/espacio1.webp",
  "/images/espacio/espacio2.jpg",
  "/images/espacio/espacio3.jpg",
  "/images/espacio/espacio4.jpg",
  "/images/espacio/espacio5.jpg",
  "/images/espacio/espacio6.jpg",
  "/images/espacio/espacio7.jpg",
  "/images/espacio/espacio8.jpg",
  "/images/espacio/espacio9.jpg",
  "/images/espacio/espacio10.jpg",
];

function preloadImage(src) {
  return new Promise((resolve) => {
    if (!src) {
      resolve();
      return;
    }

    const image = new Image();
    image.onload = () => resolve(image.decode?.().catch(() => undefined));
    image.onerror = () => resolve();
    image.src = src;
  });
}

export default function About() {
  const [team, setTeam] = useState(originalTeam);
  useEffect(() => {
    let active = true;
    let request = 0;
    function refresh() {
      if (document.hidden) return;
      const ticket = ++request;
      api.getProfiles().then(profiles => {
      if (!active || ticket !== request) return;
      const cards = originalTeam.map(person => {
        const photos = profiles.find(profile => profile.ficha === person.id);
        return photos ? { ...person, bio: photos.bio ?? person.bio, image: photos.image || person.image, workImages: photos.workImages } : person;
      });
      for (const profile of profiles.filter(item => !item.ficha && item.image)) {
        cards.push({
          id: `professional-${profile.id}`, name: profile.nombre, role: "Profesional",
          profession: "Moon Studio", bio: profile.bio, image: profile.image, workImages: profile.workImages,
        });
      }
      setTeam(previous => JSON.stringify(previous) === JSON.stringify(cards) ? previous : cards);
      }).catch(() => { /* Conservar la última galería disponible hasta reintentar. */ });
    }
    refresh();
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    function onStorage(event) {
      if (event.key === "moon_photos_updated") refresh();
    }
    window.addEventListener("storage", onStorage);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("storage", onStorage);
    };
  }, []);
  const [selectedId, setSelectedId] = useState(null);
  const selectedPerson = team.find(person => person.id === selectedId);
  const [isSpaceModalOpen, setIsSpaceModalOpen] = useState(false);
  const [spaceModalView, setSpaceModalView] = useState("studio");
  const [pendingModal, setPendingModal] = useState("");
  const modalRequestRef = useRef(0);

  const closeProfile = () => {
    modalRequestRef.current += 1;
    setPendingModal("");
    setSelectedId(null);
  };

  const closeSpaceModal = () => {
    modalRequestRef.current += 1;
    setPendingModal("");
    setIsSpaceModalOpen(false);
  };

  const openProfile = (person) => {
    const requestId = modalRequestRef.current + 1;
    modalRequestRef.current = requestId;
    setPendingModal("profile");

    Promise.all([person.image, ...person.workImages].map(preloadImage)).then(() => {
      if (modalRequestRef.current !== requestId) return;
      setSelectedId(person.id);
      setPendingModal("");
    });
  };

  const openSpaceModal = (view) => {
    const requestId = modalRequestRef.current + 1;
    const images = view === "map" ? ["/images/espacio/map.jpg"] : spaceImages;
    modalRequestRef.current = requestId;
    setPendingModal("space");

    Promise.all(images.map(preloadImage)).then(() => {
      if (modalRequestRef.current !== requestId) return;
      setSpaceModalView(view);
      setIsSpaceModalOpen(true);
      setPendingModal("");
    });
  };


  useEffect(() => {
    if (!selectedPerson && !isSpaceModalOpen && !pendingModal) return undefined;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        closeProfile();
        closeSpaceModal();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedPerson, isSpaceModalOpen, pendingModal]);

  return (
    <section className="section-shell" id="nosotros">
      <div className="section-heading" data-reveal>
        <h2>Equipo Moon</h2>
        <p>Conocé a quienes forman parte de Moon.</p>
      </div>

      <TeamFan team={team} onOpen={openProfile} />
      {pendingModal ? (
        <div className="profile-modal-backdrop moon-wait">
          <ModalClose label="Cancelar carga" immediate
            onClose={pendingModal === "profile" ? closeProfile : closeSpaceModal} />
          <div role="status">
            <span className="sr-only">Cargando…</span>
            <MoonMark />
          </div>
        </div>
      ) : null}

      {selectedPerson ? (
        <div
          className="profile-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeProfile();
            }
          }}
        >
          <article
            aria-labelledby="profile-modal-title"
            aria-modal="true"
            className="profile-modal"
            role="dialog"
          >
            <ModalClose label="Cerrar perfil" onClose={closeProfile} />

            <div className="profile-modal-grid">
              <div className="profile-modal-copy">
                <img className="portfolio-portrait" src={selectedPerson.image} alt="" />
                <h3 id="profile-modal-title">{selectedPerson.name}</h3>
                <span>{selectedPerson.role}</span>
                {selectedPerson.bio && <p className="profile-bio">{selectedPerson.bio}</p>}
              </div>

              <div className="profile-work-stage">
                {selectedPerson.workImages.length ? (
                  <>
                    <p className="profile-work-title">Mis últimos trabajos</p>
                    <Swiper
                      key={selectedPerson.workImages.join("|")}
                      modules={[A11y, EffectCoverflow, Pagination]}
                      className="portfolio"
                      effect="coverflow"
                      coverflowEffect={{ rotate: 15, depth: 110, stretch: 0, scale: .95, slideShadows: false }}
                      centeredSlides
                      slidesPerView="auto"
                      loop={selectedPerson.workImages.length > 2}
                      grabCursor
                      slideToClickedSlide
                      speed={window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 450}
                      pagination={{ clickable: true }}
                      a11y={{ paginationBulletMessage: "Ver trabajo {{index}}", slideLabelMessage: "{{index}} de {{slidesLength}}" }}
                    >
                      {selectedPerson.workImages.map((image, index) => (
                        <SwiperSlide key={image}>
                          <img src={image} alt={`Trabajo ${index + 1} de ${selectedPerson.name}`}
                            loading="eager" />
                        </SwiperSlide>
                      ))}
                    </Swiper>
                  </>
                ) : <p>Todavía no hay trabajos publicados.</p>}
                <div className="profile-modal-actions">
                  {selectedPerson.instagram && (
                    <LunarAction icon="camera" className="lunar-light" href={selectedPerson.instagram}
                      rel="noreferrer" target="_blank">Instagram</LunarAction>
                  )}
                  <LunarAction icon="calendar" href="#reservar" onClick={closeProfile}>Reservar</LunarAction>
                </div>
              </div>
            </div>
          </article>
        </div>
      ) : null}

      <div
        className="mt-20 grid items-center gap-10 border-t border-outline-variant/50 pt-16 md:grid-cols-2"
        data-reveal
        id="espacio"
      >
        <div>
          <div className="space-preview-copy">
            <div className="space-preview-mark">
              <span>Moon</span>
              <strong>Studio</strong>
            </div>
            <h3>Conoce nuestro espacio</h3>
          </div>
          <p className="mt-5 text-lg leading-relaxed text-on-surface-variant">
            Creamos un espacio tranquilo, cuidado y calido, donde cada visita se
            vive con calma. Porque la tecnica importa, pero tambien importa como
            te sentis durante el proceso.
          </p>
          <div className="space-preview-actions mt-7">
            <LunarAction
              onFocus={() => preloadImage(spaceImages[0])}
              onMouseEnter={() => preloadImage(spaceImages[0])}
              onClick={() => openSpaceModal("studio")}
              type="button"
            >
              Ver estudio
            </LunarAction>
            <LunarAction directions
              className="space-mobile-directions"
              onFocus={() => preloadImage("/images/espacio/map.jpg")}
              onMouseEnter={() => preloadImage("/images/espacio/map.jpg")}
              onClick={() => openSpaceModal("map")}
              type="button"
            >
              Cómo llegar
            </LunarAction>
          </div>
        </div>
        <div className="h-80 overflow-hidden rounded-lg border border-outline-variant/40 bg-surface-container shadow-halo md:h-96">
          <ProgressiveImage
            alt="Detalle del estudio"
            className="h-full w-full object-cover opacity-85"
            src="/images/espacio/estudioprincipal.jpg"
          />
        </div>
      </div>

      {isSpaceModalOpen ? (
        <div
          className="profile-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeSpaceModal();
            }
          }}
        >
          <article
            aria-labelledby="space-modal-title"
            aria-modal="true"
            className="space-modal"
            data-space-view={spaceModalView}
            role="dialog"
          >
            <ModalClose label="Cerrar estudio" onClose={closeSpaceModal} />
            <div className="space-modal-copy">
              <p className="text-label uppercase text-tertiary" id="space-modal-title">
                Moon Studio
              </p>
            </div>
            <div className="space-modal-content">
              <SpaceGallery images={spaceImages} />
              <div className="space-map-panel">
                <a
                  aria-label="Abrir ubicación de Moon Studio en Google Maps"
                  className="space-map-preview"
                  href="https://maps.app.goo.gl/AZtYP6Tehpoy4RqC7"
                  rel="noreferrer"
                  target="_blank"
                >
                  <ProgressiveImage
                    alt="Mapa de ubicación de Moon Studio"
                    eager
                    instant
                    src="/images/espacio/map.jpg"
                  />
                </a>
                <LunarAction directions
                  href="https://maps.app.goo.gl/AZtYP6Tehpoy4RqC7"
                  rel="noreferrer"
                  target="_blank"
                >
                  Ver en Google Maps
                </LunarAction>
              </div>
            </div>
          </article>
        </div>
      ) : null}
    </section>
  );
}





function ModalClose({ label, onClose, immediate = false }) {
  function dismiss(event) {
    const button = event.currentTarget;
    const backdrop = button.closest(".profile-modal-backdrop");
    if (immediate || !backdrop || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onClose();
      return;
    }
    button.disabled = true;
    const animation = backdrop.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 190, easing: "ease-in", fill: "forwards",
    });
    animation.onfinish = () => { if (button.isConnected) onClose(); };
  }

  return (
    <button type="button" aria-label={label} className="profile-modal-close" onClick={dismiss}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeLinecap="round" strokeWidth="1.55" aria-hidden="true">
        <path d="M5 5 19 19M19 5 5 19" />
      </svg>
    </button>
  );
}

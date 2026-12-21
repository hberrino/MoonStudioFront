import { useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";

export default function SpaceGallery({ images }) {
  return (
    <MoonCarousel label="Fotos del estudio" count={images.length}
      previous="Foto anterior del estudio" next="Foto siguiente del estudio">
      {current => images.map((src, index) => (
        <figure className="space-gallery-slide" key={src} aria-hidden={index !== current}>
          <img src={src} draggable={false} alt={`Moon Studio, vista ${index + 1}`}
            loading={index < 2 ? "eager" : "lazy"} />
        </figure>
      ))}
    </MoonCarousel>
  );
}

export function MoonCarousel({ label, count, previous, next, children }) {
  const [viewport, carousel] = useEmblaCarousel({
    loop: true, align: "start", duration: 26,
    breakpoints: { "(prefers-reduced-motion: reduce)": { duration: 0 } },
  });
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (!carousel) return;
    const update = () => setCurrent(carousel.selectedScrollSnap());
    carousel.on("select", update).on("reInit", update);
    return () => { carousel.off("select", update).off("reInit", update); };
  }, [carousel]);

  return (
    <section className="space-gallery-stage" aria-label={label}
      aria-roledescription="carrusel" onKeyDown={event => {
        if (event.key === "ArrowLeft") carousel?.scrollPrev();
        if (event.key === "ArrowRight") carousel?.scrollNext();
      }}>
      <div className="space-viewport" ref={viewport}>
        <div className="space-track">
          {children(current)}
        </div>
      </div>
      <div className="space-controls">
        <span aria-live="polite" aria-atomic="true">
          <strong>{String(current + 1).padStart(2, "0")}</strong> / {String(count).padStart(2, "0")}
        </span>
        <div className="space-progress" aria-hidden="true">
          <div style={{ transform: `scaleX(${(current + 1) / count})` }} />
        </div>
        {[-1, 1].map(direction => (
          <button type="button" key={direction}
            aria-label={direction < 0 ? previous : next}
            onClick={() => direction < 0 ? carousel?.scrollPrev() : carousel?.scrollNext()}>
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path transform={direction < 0 ? "rotate(180 12 12)" : undefined} d="M3 12h17m-7-7 7 7-7 7" />
            </svg>
          </button>
        ))}
      </div>
    </section>
  );
}

import LunarAction from "../components/LunarAction.jsx";
import { Swiper, SwiperSlide } from "swiper/react";
import { A11y, EffectCoverflow, Keyboard, Pagination } from "swiper/modules";
import "swiper/css";
import "swiper/css/effect-coverflow";
import "swiper/css/pagination";
import ProgressiveImage from "../components/ProgressiveImage.jsx";
import { services } from "../data/services.js";

export default function Services() {
  return (
    <section className="section-shell" id="servicios">
      <div className="section-heading" data-reveal>
        <p className="text-label uppercase text-tertiary">Servicios</p>
        <h2>Nuestros Servicios</h2>
        <p>
          Una selección personalizada de experiencias para cabello, mirada y
          manos.
        </p>
      </div>

      <div className="services-stage services-carousel" data-reveal data-reveal-delay="1">
        <Swiper
          modules={[EffectCoverflow, Keyboard, Pagination, A11y]}
          effect="coverflow"
          coverflowEffect={{ rotate: 16, stretch: 0, depth: 130, scale: 0.94, slideShadows: false }}
          slidesPerView="auto"
          centeredSlides
          loop
          grabCursor
          slideToClickedSlide
          speed={window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 500}
          keyboard={{ enabled: true, onlyInViewport: true }}
          pagination={{ clickable: true }}
          a11y={{ paginationBulletMessage: "Ver servicio {{index}}", slideLabelMessage: "{{index}} de {{slidesLength}}" }}
        >
          {services.map(service => (
            <SwiperSlide key={service.id}>
              {({ isActive }) => <ServiceCard active={isActive} service={service} />}
            </SwiperSlide>
          ))}
        </Swiper>
      </div>
    </section>
  );
}

function ServiceCard({ active, service }) {
  return (
    <article
      className="service-slide"
      inert={!active}
    >
      <div className="service-slide-media overflow-hidden rounded-lg">
        <ProgressiveImage
          alt={service.title}
          className="service-slide-image"
          src={service.image}
        />
      </div>
      <div className="service-slide-content">
        <span className="service-category">{service.category}</span>
        <h3 className="mt-4 font-display text-primary">
          {service.title}
        </h3>
        <p className="mt-4 text-base leading-relaxed text-on-surface-variant md:text-lg">
          {service.description}
        </p>
        <div className="lunar-services">
          <LunarAction icon="calendar" href="#reservar">Reservar cita</LunarAction>
          <LunarAction icon="team" href="#nosotros" className="lunar-light">Ver profesionales</LunarAction>
        </div>
      </div>
    </article>
  );
}

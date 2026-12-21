import { useEffect, useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import "./team-fan.css";
import LunarAction from "./LunarAction.jsx";

export default function TeamFan({ team, onOpen }) {
  const [index, setIndex] = useState(Math.floor((team.length - 1) / 2));
  const [compact, setCompact] = useState(() => window.innerWidth < 800);
  const [slider, setSlider] = useState(null);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 799px)");
    const resize = () => setCompact(media.matches);
    media.addEventListener("change", resize);
    return () => media.removeEventListener("change", resize);
  }, []);
  const current = Math.min(index, team.length - 1);
  const person = team[current];
  const mobile = compact || team.length > 7;
  function step(direction) {
    if (mobile && slider && !slider.destroyed) {
      if (direction > 0) slider.slideNext();
      else slider.slidePrev();
    } else setIndex((current + direction + team.length) % team.length);
  }
  return (
    <div className="moon-fan" data-reveal onKeyDown={event => {
      if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
      event.preventDefault();
      const direction = event.key === "ArrowLeft" ? -1 : 1;
      const cards = event.currentTarget.querySelectorAll(".fan-slot");
      if (cards.length && event.target.matches(".fan-slot")) {
        cards[(current + direction + team.length) % team.length].focus();
      } else step(direction);
    }}>
      {mobile ? (
        <Swiper className="fan-mobile" centeredSlides slidesPerView="auto" loop
          initialSlide={current} onSwiper={setSlider} slideToClickedSlide
          loopPreventsSliding={false}
          onRealIndexChange={swiper => setIndex(swiper.realIndex)}
          speed={window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 300}>
          {team.map((member, i) => (
            <SwiperSlide key={member.id}>
              <button type="button" tabIndex={i === current ? 0 : -1}
                aria-label={member.name} onClick={() => { if (i === current) onOpen(member); }}>
                <img src={member.image} alt="" draggable={false} />
              </button>
            </SwiperSlide>
          ))}
        </Swiper>
      ) : (
        <div className="fan-row">
          {team.map((member, i) => {
            const offset = i - (team.length - 1) / 2;
            return (
              <button type="button" key={member.id} className="fan-slot"
                aria-label={`Ver perfil de ${member.name}`} aria-pressed={i === current}
                style={{ "--angle": `${offset * 4}deg`, "--drop": `${offset ** 2 * 5}px`,
                  "--shift": `${Math.sign(i - current) * 11}%`, zIndex: i === current ? 10 : team.length - Math.abs(current - i) }}
                onMouseEnter={() => setIndex(i)} onFocus={() => setIndex(i)}
                onClick={() => onOpen(member)}>
                <img src={member.image} alt="" draggable={false} />
              </button>
            );
          })}
        </div>
      )}
      <div className="fan-caption">
        <div className="fan-position" aria-hidden="true">
          {team.map((member, i) => (
            <span key={member.id} className={i === current ? "is-current" : ""} />
          ))}
        </div>
        <div aria-live="polite">
          <h3 className="font-display">{person.name}</h3>
          <p>{person.role}</p>
        </div>
      </div>
      <LunarAction type="button" icon="profile" className="lunar-profile" onClick={() => onOpen(person)}>Ver perfil</LunarAction>
    </div>
  );
}

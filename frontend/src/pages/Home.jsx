
import LunarAction from "../components/LunarAction.jsx";
import { useState } from "react";

const heroVideo = "/videos/nuevaintro.mp4";

export default function Home() {
  const [isVideoReady, setIsVideoReady] = useState(false);

  return (
    <section
      className="hero-section relative flex min-h-[100svh] items-center justify-center overflow-hidden px-5 py-28 text-center"
      id="inicio"
    >
      <video
        aria-label="Video ambiente de Moon Studio"
        autoPlay
        className={`hero-video absolute inset-0 h-full w-full object-cover${isVideoReady ? " is-ready" : ""}`}
        loop
        muted
        onCanPlay={() => setIsVideoReady(true)}
        playsInline
        poster="/images/logo/moon-studio-hero.jpg"
        preload="metadata"
      >
        <source src={heroVideo} type="video/mp4" />
      </video>
      <div className="absolute inset-0 bg-black/48" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.08),transparent_34%),linear-gradient(180deg,rgba(0,0,0,0.2),rgba(0,0,0,0.58))]" />

      <div className="hero-content relative z-10 mx-auto flex w-full max-w-4xl flex-col items-center">
        <h1 className="moon-wordmark" aria-label="Moon Studio">
          <span className="moon-name" aria-hidden="true">
            <span>M</span><span>O</span><span>O</span><span>N</span>
          </span>
          <span className="moon-studio" aria-hidden="true">Studio</span>
        </h1>
        <p className="moon-tagline">Viví la experiencia Moon y viajá hacia tu mejor versión.</p>
        <div className="lunar-hero">
          <LunarAction href="#reservar">Reservar turno</LunarAction>
          <LunarAction icon="spark" href="#servicios" className="lunar-light">Ver servicios</LunarAction>
        </div>
      </div>
    </section>
  );
}

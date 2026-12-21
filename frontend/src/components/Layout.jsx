import { useEffect, useState } from "react";
import "./night.css";
import { flushSync } from "react-dom";
import Footer from "./Footer.jsx";
import Header from "./Header.jsx";
import SiteIntro from "./SiteIntro.jsx";

export default function Layout({ children }) {
  const [night, setNight] = useState(() => {
    try { return localStorage.getItem("moon-theme") === "night"; }
    catch { return false; }
  });
  function toggleTheme(event) {
    const apply = () => {
      setNight(!night);
      try { localStorage.setItem("moon-theme", night ? "day" : "night"); }
      catch { /* El cambio dura hasta que se cierre la página. */ }
    };
    if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      apply();
      return;
    }
    const root = document.documentElement;
    if (root.dataset.eclipse) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.style.setProperty("--eclipse-center", `${x}px ${y}px`);
    root.style.setProperty("--eclipse-radius", `${Math.ceil(radius)}px`);
    root.dataset.eclipse = night ? "dawn" : "dusk";
    const transition = document.startViewTransition(() => flushSync(apply));
    transition.finished.finally(() => {
      delete root.dataset.eclipse;
      root.style.removeProperty("--eclipse-center");
      root.style.removeProperty("--eclipse-radius");
    });
  }
  useEffect(() => {
    const elements = document.querySelectorAll("[data-reveal]");
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      elements.forEach((element) => element.classList.add("is-revealed"));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-revealed");
          observer.unobserve(entry.target);
        });
      },
      {
        rootMargin: "0px 0px -10% 0px",
        threshold: 0.12,
      },
    );

    elements.forEach((element) => observer.observe(element));

    return () => observer.disconnect();
  }, []);

  return (
    <div className="site-background min-h-screen text-on-background" data-theme={night ? "night" : "day"}>
      <SiteIntro />
      <div className="grain-overlay" />
      <Header night={night} toggleTheme={toggleTheme} />
      <main>{children}</main>
      <Footer />
    </div>
  );
}

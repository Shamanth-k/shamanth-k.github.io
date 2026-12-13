"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import {
  startNavbarNavigation,
  endNavbarNavigation,
  isNavbarNavigating,
} from "@/lib/navigation";
import { cancelPageLenisScroll, scrollPageTo } from "@/lib/smoothScroll";

export default function Navbar() {
  const navigationAttemptRef = useRef(0);
  const navigationFrameRef = useRef<number | null>(null);
  const navigationTimeoutRef = useRef<number | null>(null);

  /*
   * CONTACT has a completely different active style.
   */
  const [contactActive, setContactActive] = useState(false);

  /*
   * Navbar click navigation.
   */
  const handleNavbarNavigation = (
    event: React.MouseEvent<HTMLAnchorElement>,
    sectionId: string,
  ) => {
    event.preventDefault();
    const targetId =
      sectionId === "education" ? "education-heading" : sectionId;

    const target = document.getElementById(targetId);

    if (!target) return;

    if (sectionId === "contact") {
      setContactActive(true);
    } else {
      setContactActive(false);
    }

    startNavbarNavigation();
    const navigationAttempt = ++navigationAttemptRef.current;

    if (navigationFrameRef.current !== null) {
      window.cancelAnimationFrame(navigationFrameRef.current);
      navigationFrameRef.current = null;
    }
    if (navigationTimeoutRef.current !== null) {
      window.clearTimeout(navigationTimeoutRef.current);
      navigationTimeoutRef.current = null;
    }

    const finishNavigation = () => {
      if (navigationAttempt !== navigationAttemptRef.current) return;
      if (navigationFrameRef.current !== null) {
        window.cancelAnimationFrame(navigationFrameRef.current);
        navigationFrameRef.current = null;
      }
      if (navigationTimeoutRef.current !== null) {
        window.clearTimeout(navigationTimeoutRef.current);
        navigationTimeoutRef.current = null;
      }
      endNavbarNavigation();
    };

    const navbarOffset =
      sectionId === "playground" ? 150 : sectionId === "education" ? 120 : 56;

    const targetTop =
      window.scrollY + target.getBoundingClientRect().top - navbarOffset;

    scrollPageTo(targetTop);

    let stableFrames = 0;

    const checkArrival = () => {
      if (navigationAttempt !== navigationAttemptRef.current) return;

      const currentTarget = document.getElementById(targetId);

      if (!currentTarget) {
        finishNavigation();
        return;
      }

      const distance = Math.abs(
        currentTarget.getBoundingClientRect().top - navbarOffset,
      );

      if (distance <= 5) {
        stableFrames += 1;
      } else {
        stableFrames = 0;
      }

      if (stableFrames >= 8) {
        if (sectionId === "contact") {
          setContactActive(true);
        } else {
          setContactActive(false);
        }

        finishNavigation();
        return;
      }

      navigationFrameRef.current = window.requestAnimationFrame(checkArrival);
    };

    navigationTimeoutRef.current = window.setTimeout(finishNavigation, 3000);
    navigationFrameRef.current = window.requestAnimationFrame(checkArrival);
  };

  useEffect(() => {
    const interruptNavigation = () => {
      if (!isNavbarNavigating()) return;
      cancelPageLenisScroll();
      navigationAttemptRef.current += 1;
      if (navigationFrameRef.current !== null) {
        window.cancelAnimationFrame(navigationFrameRef.current);
        navigationFrameRef.current = null;
      }
      if (navigationTimeoutRef.current !== null) {
        window.clearTimeout(navigationTimeoutRef.current);
        navigationTimeoutRef.current = null;
      }
      endNavbarNavigation();
    };

    window.addEventListener("wheel", interruptNavigation, true);
    window.addEventListener("touchstart", interruptNavigation, true);
    window.addEventListener("keydown", interruptNavigation, true);

    return () => {
      window.removeEventListener("wheel", interruptNavigation, true);
      window.removeEventListener("touchstart", interruptNavigation, true);
      window.removeEventListener("keydown", interruptNavigation, true);
      navigationAttemptRef.current += 1;
      if (navigationFrameRef.current !== null) {
        window.cancelAnimationFrame(navigationFrameRef.current);
        navigationFrameRef.current = null;
      }
      if (navigationTimeoutRef.current !== null) {
        window.clearTimeout(navigationTimeoutRef.current);
        navigationTimeoutRef.current = null;
      }
      endNavbarNavigation();
    };
  }, []);

  useEffect(() => {
    const updateActiveSection = () => {
      if (isNavbarNavigating()) {
        return;
      }

      const contact = document.getElementById("contact");

      if (contact) {
        const contactRect = contact.getBoundingClientRect();

        const contactIsActive =
          contactRect.top <= window.innerHeight * 0.5 &&
          contactRect.bottom > 56;

        if (contactIsActive) {
          setContactActive(true);
          return;
        }
      }

      setContactActive(false);
    };

    updateActiveSection();

    window.addEventListener("scroll", updateActiveSection, { passive: true });
    window.addEventListener("resize", updateActiveSection, { passive: true });

    return () => {
      window.removeEventListener("scroll", updateActiveSection);
      window.removeEventListener("resize", updateActiveSection);
    };
  }, []);

  return (
    <header className="absolute inset-x-0 top-0 z-[100] h-[56px] w-full bg-white pt-[env(safe-area-inset-top)]">
      <nav aria-label="Main navigation" className="relative flex h-full w-full items-center px-[clamp(14px,2vw,27px)]">
        <Link
          href="#home"
          aria-label="Shamanth home"
          onClick={(event) => handleNavbarNavigation(event, "home")}
          className="absolute left-[clamp(14px,2vw,27px)] top-1/2 flex -translate-y-1/2 items-center gap-2 text-black max-[1023px]:min-h-[44px]"
        >
          <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-[#F4B6D2] text-[12px] leading-none">✦</span>
          <span className="font-[var(--font-ui)] text-[12px] font-extrabold uppercase leading-none tracking-[0.1em]">SHAMANTH</span>
        </Link>

        <Link
          href="#contact"
          onClick={(event) => handleNavbarNavigation(event, "contact")}
          aria-current={contactActive ? "location" : undefined}
          className={`absolute right-[clamp(14px,2vw,27px)] top-1/2 flex h-[28px] max-[1023px]:h-[44px] max-[1023px]:px-3.5 -translate-y-1/2 items-center gap-[4px] rounded-full border border-black px-[9px] font-[var(--font-ui)] text-[10px] font-semibold leading-none tracking-[0.8px] transition-all duration-300 ease-out ${contactActive ? "bg-black text-white" : "bg-white text-black"}`}
        >
          <span className={`text-[16px] leading-none transition-colors duration-300 ${contactActive ? "text-[#FF1F3D]" : "text-black"}`} aria-hidden="true">♥</span>
          CONTACT
        </Link>
      </nav>
    </header>
  );
}

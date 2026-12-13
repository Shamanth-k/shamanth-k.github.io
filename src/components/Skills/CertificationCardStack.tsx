"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";
import { Award, ArrowUpRight } from "lucide-react";
import CardSwap, { Card } from "./CardSwap";
import {
  CERTIFICATES,
  type Certificate,
  type CertificateId,
} from "./certificates";

const MODAL_EASE = [0.22, 1, 0.36, 1] as const;

export default function CertificationCardStack() {
  const [selectedCertificateId, setSelectedCertificateId] =
    useState<CertificateId | null>(null);
  const shouldReduceMotion = useReducedMotion();
  const viewerOpenRef = useRef(false);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  const selectedCertificate = CERTIFICATES.find(
    (certificate) => certificate.id === selectedCertificateId,
  );
  const isViewerOpen = selectedCertificateId !== null;

  const openViewer = useCallback((certificate: Certificate) => {
    viewerOpenRef.current = true;
    setSelectedCertificateId(certificate.id);
  }, []);

  const closeViewer = useCallback(() => {
    if (!viewerOpenRef.current) return;

    viewerOpenRef.current = false;
    setSelectedCertificateId(null);
  }, []);

  useEffect(() => {
    // Skills mounts before Projects, so this capture listener can keep modal
    // scroll input away from the Projects page-scroll gate while open.
    const containViewerScroll = (event: WheelEvent | TouchEvent) => {
      if (!viewerOpenRef.current) return;

      const target = event.target;
      const isInsideDialog =
        target instanceof Node && dialogRef.current?.contains(target);

      if (!isInsideDialog) event.preventDefault();
      event.stopImmediatePropagation();
    };

    window.addEventListener("wheel", containViewerScroll, {
      capture: true,
      passive: false,
    });
    window.addEventListener("touchmove", containViewerScroll, {
      capture: true,
      passive: false,
    });

    return () => {
      window.removeEventListener("wheel", containViewerScroll, true);
      window.removeEventListener("touchmove", containViewerScroll, true);
    };
  }, []);

  useEffect(() => {
    if (!isViewerOpen) return;

    const body = document.body;
    const root = document.documentElement;
    const bodyProperties = [
      "overflow",
      "padding-right",
      "overscroll-behavior",
    ] as const;
    const rootProperties = ["overflow", "overscroll-behavior"] as const;
    const originalBodyStyles = bodyProperties.map((property) => ({
      property,
      value: body.style.getPropertyValue(property),
      priority: body.style.getPropertyPriority(property),
    }));
    const originalRootStyles = rootProperties.map((property) => ({
      property,
      value: root.style.getPropertyValue(property),
      priority: root.style.getPropertyPriority(property),
    }));
    const scrollbarWidth = window.innerWidth - root.clientWidth;
    const bodyPaddingRight =
      Number.parseFloat(window.getComputedStyle(body).paddingRight) || 0;

    root.style.setProperty("overflow", "hidden");
    root.style.setProperty("overscroll-behavior", "none");
    body.style.setProperty("overflow", "hidden");
    body.style.setProperty("overscroll-behavior", "none");

    if (scrollbarWidth > 0) {
      body.style.setProperty(
        "padding-right",
        `${bodyPaddingRight + scrollbarWidth}px`,
      );
    }

    const restoreStyles = (
      element: HTMLElement,
      styles: Array<{ property: string; value: string; priority: string }>,
    ) => {
      styles.forEach(({ property, value, priority }) => {
        if (value) {
          element.style.setProperty(property, value, priority);
        } else {
          element.style.removeProperty(property);
        }
      });
    };

    return () => {
      restoreStyles(body, originalBodyStyles);
      restoreStyles(root, originalRootStyles);
    };
  }, [isViewerOpen]);

  useEffect(() => {
    if (!selectedCertificate) return;

    const focusFrame = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus({ preventScroll: true });
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeViewer();
        return;
      }

      if (event.key !== "Tab") return;

      const focusableElements =
        dialogRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], iframe, [tabindex]:not([tabindex="-1"])',
        );
      if (!focusableElements?.length) return;

      const first = focusableElements[0];
      const last = focusableElements[focusableElements.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus({ preventScroll: true });
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus({ preventScroll: true });
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [closeViewer, selectedCertificate]);

  const modal = selectedCertificate ? (
    <div className="fixed inset-0 z-[999] flex items-center justify-center overflow-y-auto overscroll-contain p-3 sm:p-6">
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close certificate viewer"
        className="absolute inset-0 cursor-default bg-black/70 backdrop-blur-[2px]"
        onClick={closeViewer}
      />

      <motion.div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="certificate-title"
        tabIndex={-1}
        data-lenis-prevent
        className="relative z-10 my-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-5xl overflow-y-auto overscroll-contain rounded-2xl bg-[#FFFDF7] p-4 shadow-2xl sm:max-h-[calc(100dvh-3rem)] sm:p-7"
        initial={
          shouldReduceMotion ? false : { opacity: 0, y: 12, scale: 0.985 }
        }
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{
          duration: shouldReduceMotion ? 0 : 0.2,
          ease: MODAL_EASE,
        }}
      >
        <div className="mb-4 flex items-start justify-between gap-4 sm:mb-6">
          <div className="min-w-0">
            <p className="mb-1 font-sans text-xs font-bold uppercase tracking-[0.16em] text-[#8A3D3D]">
              {selectedCertificate.mediaType === "application/pdf"
                ? "PDF certificate"
                : "Image certificate"}
            </p>
            <h2
              id="certificate-title"
              className="font-sans text-xl font-bold text-[#292525] sm:text-2xl"
            >
              {selectedCertificate.title}
            </h2>
            {selectedCertificate.issuer && (
              <p className="mt-1 font-sans text-sm text-[#5C5555]">
                Issued by {selectedCertificate.issuer}
              </p>
            )}
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            aria-label="Close certificate viewer"
            onClick={closeViewer}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-black/10 text-2xl leading-none text-[#332F2F] transition-colors hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8A3D3D]"
          >
            <svg
              aria-hidden="true"
              className="h-4 w-4"
              viewBox="0 0 16 16"
              fill="none"
            >
              <path
                d="M3.5 3.5 12.5 12.5M12.5 3.5l-9 9"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <div className="mb-4 flex min-h-[45dvh] w-full items-center justify-center overflow-hidden overscroll-contain rounded-xl border border-black/10 bg-white shadow-sm sm:min-h-[60dvh]">
          {selectedCertificate.mediaType === "application/pdf" ? (
            <iframe
              src={selectedCertificate.url}
              title={selectedCertificate.title}
              className="h-[55dvh] min-h-[360px] max-h-[720px] w-full"
            >
              <p className="p-6 font-sans text-sm text-[#494343]">
                This browser cannot display the PDF inline. Use Open Certificate
                to view it in a new tab.
              </p>
            </iframe>
          ) : selectedCertificate.mediaType.startsWith("image/") ? (
            <img
              src={selectedCertificate.url}
              alt={selectedCertificate.title}
              loading="lazy"
              className="max-h-[65dvh] max-w-full object-contain"
            />
          ) : (
            <p className="p-6 font-sans text-sm text-[#494343]">
              This file format cannot be previewed in the browser.
            </p>
          )}
        </div>

        <div className="flex flex-col gap-3 border-t border-black/10 pt-4 sm:flex-row sm:flex-wrap sm:justify-end">
          <button
            type="button"
            onClick={closeViewer}
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-black/15 px-5 font-sans text-sm font-semibold text-[#373232] transition-colors hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8A3D3D]"
          >
            Close
          </button>
          {selectedCertificate.verifyUrl && (
            <a
              href={selectedCertificate.verifyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-[#8A3D3D]/35 px-5 font-sans text-sm font-semibold text-[#703333] transition-colors hover:bg-[#8A3D3D]/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8A3D3D]"
            >
              Verify Certificate
            </a>
          )}
          <a
            href={selectedCertificate.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-black/15 px-5 font-sans text-sm font-semibold text-[#373232] transition-colors hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8A3D3D]"
          >
            Open Certificate
          </a>
          <a
            href={selectedCertificate.url}
            download={selectedCertificate.filename}
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[#F8DB6A] px-5 font-sans text-sm font-bold text-[#262323] shadow-sm transition-colors hover:bg-[#F2CF49] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8A3D3D]"
          >
            Download Certificate
          </a>
        </div>
      </motion.div>
    </div>
  ) : null;

  return (
    <div className="relative mt-[40px] h-[390px] w-full max-w-full overflow-visible max-[1023px]:mx-auto max-[1023px]:mt-6 max-[1023px]:max-w-[520px] max-[1023px]:h-[360px]">
      <CardSwap
        width={400}
        height={270}
        cardDistance={42}
        verticalDistance={48}
        depth={70}
        skewAmount={6}
        visibleCards={4}
        cardRadius={18}
        delay={4000}
        speed={1}
        bounce={0.35}
        parallax={0.5}
        hoverSpread={0.12}
        dim={0.5}
        theme="dark"
        autoplay={!isViewerOpen}
        pauseOnHover
        draggable
        onCardClick={(index) => {
          const certificate = CERTIFICATES[index];
          if (certificate) openViewer(certificate);
        }}
      >
        {CERTIFICATES.map((certificate) => {
          const fileType =
            certificate.mediaType === "application/pdf"
              ? "PDF file"
              : "Image file";

          return (
            <Card key={certificate.id}>
              <div className="card-swap-item">
                <div className="card-swap-head">
                  <span className="card-swap-icon">
                    <Award size={14} strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <span className="card-swap-title">
                    {certificate.issuer ?? "Certificate"}
                  </span>
                </div>
                <div
                  className="card-swap-media flex flex-col justify-between p-5"
                  style={{ background: "#ffffff" }}
                >
                  <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-black/55">
                    Certificate
                  </span>
                  <span className="block font-[family-name:var(--font-jersey-15)] text-[clamp(22px,1.7vw,30px)] leading-[0.98] text-[#18181b]">
                    {certificate.title}
                  </span>
                  <span className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.14em] text-black/60">
                    <span>{fileType}</span>
                    <ArrowUpRight
                      size={15}
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </div>
            </Card>
          );
        })}
      </CardSwap>

      {/* <div className="pointer-events-none absolute right-0 top-[340px] flex items-start gap-3 font-mono text-[12px] uppercase leading-[1.5] tracking-[0.12em] text-black/75 max-[1100px]:top-[230px] max-[767px]:top-[320px]">
        <span>
          CONTINUOUS
          <br />
          LEARNING...
        </span>
      </div> */}

      {modal && typeof document !== "undefined"
        ? createPortal(modal, document.body)
        : null}
    </div>
  );
}

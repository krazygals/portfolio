import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { orianaPortfolioUrl } from "../data/site";

type Props = {
  statement?: string;
  triad?: string;
};

const FINAL_ORBIT = 52;
const START_ORBIT = 118;
const RADIUS = 58;

export default function Awakening({
  statement = "The intelligence between things.",
  triad = "Humanity. Technology. Culture.",
}: Props) {
  const rootRef = useRef<SVGSVGElement>(null);
  const pupilRef = useRef<SVGGElement>(null);
  const [ready, setReady] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const svg = rootRef.current;
    if (!svg) return;

    const cHuman = svg.querySelector<SVGGElement>("#c-human");
    const cTech = svg.querySelector<SVGGElement>("#c-tech");
    const cCulture = svg.querySelector<SVGGElement>("#c-culture");
    const eye = svg.querySelector<SVGGElement>("#eye-group");
    const lid = svg.querySelector<SVGPathElement>("#eyelid");
    const iris = svg.querySelector<SVGCircleElement>("#iris");
    const annotations = svg.querySelectorAll(".anno");
    const construction = svg.querySelectorAll(".construction");

    if (!cHuman || !cTech || !cCulture || !eye || !lid || !iris) return;

    const place = (orbit: number) => {
      const angles = [-90, 30, 150].map((d) => (d * Math.PI) / 180);
      const nodes = [cHuman, cTech, cCulture];
      nodes.forEach((node, i) => {
        const x = Math.cos(angles[i]) * orbit;
        const y = Math.sin(angles[i]) * orbit;
        gsap.set(node, { x, y });
      });
    };

    const jumpToEnd = () => {
      place(FINAL_ORBIT);
      gsap.set(eye, { opacity: 1, scale: 1, transformOrigin: "0 0" });
      gsap.set(lid, { scaleY: 0, transformOrigin: "160px 160px" });
      gsap.set(iris, { opacity: 1 });
      gsap.set(annotations, { opacity: 0.7 });
      gsap.set(construction, { opacity: 0.35 });
      setReady(true);
    };

    if (reduced) {
      jumpToEnd();
      return;
    }

    place(START_ORBIT);
    gsap.set(eye, { opacity: 0, scale: 0.4, transformOrigin: "0 0" });
    gsap.set(lid, { scaleY: 1, transformOrigin: "160px 160px" });
    gsap.set(iris, { opacity: 0 });
    gsap.set(annotations, { opacity: 0 });
    gsap.set(construction, { opacity: 0 });

    const tl = gsap.timeline({
      defaults: { ease: "power2.inOut" },
      onComplete: () => setReady(true),
    });

    tl.to(
      {},
      {
        duration: 1.8,
        onUpdate: function () {
          const t = this.progress();
          place(START_ORBIT + (FINAL_ORBIT - START_ORBIT) * t);
        },
      },
    )
      .to(construction, { opacity: 0.35, duration: 0.8 }, "-=0.6")
      .to(eye, { opacity: 1, scale: 1, duration: 0.7 }, "-=0.2")
      .to(lid, { scaleY: 0, duration: 0.9, ease: "power3.out" })
      .to(iris, { opacity: 1, duration: 0.4 }, "-=0.45")
      .to(annotations, { opacity: 0.75, duration: 0.6 }, "-=0.2");

    const skip = () => {
      tl.progress(1);
      jumpToEnd();
    };

    const skipBtn = document.getElementById("skip-intro");
    skipBtn?.addEventListener("click", skip);

    return () => {
      tl.kill();
      skipBtn?.removeEventListener("click", skip);
    };
  }, [reduced]);

  useEffect(() => {
    if (!ready || reduced) return;
    const pupil = pupilRef.current;
    if (!pupil) return;

    const onMove = (e: PointerEvent) => {
      const svg = rootRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = (e.clientX - cx) / rect.width;
      const dy = (e.clientY - cy) / rect.height;
      const max = 6;
      gsap.to(pupil, {
        x: Math.max(-max, Math.min(max, dx * 14)),
        y: Math.max(-max, Math.min(max, dy * 14)),
        duration: 0.35,
        ease: "power2.out",
        overwrite: true,
      });
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [ready, reduced]);

  return (
    <div className="awakening relative w-full min-h-[calc(100vh-4.5rem)] flex flex-col items-center justify-center px-4 py-10">
      <button
        id="skip-intro"
        type="button"
        className="btn absolute top-4 right-4 z-20"
        hidden={ready || reduced}
      >
        Skip intro
      </button>

      <p className="mono mb-6 text-center">φ · 1.618 · triad construction</p>

      <div className="relative w-full max-w-[560px] aspect-square">
        <svg
          ref={rootRef}
          viewBox="0 0 320 320"
          role="img"
          aria-label="Pronoia awakening mark: three intersecting circles for Human, Technology, and Culture with a central eye"
          className="w-full h-full overflow-visible"
        >
          <defs>
            <clipPath id="eye-clip">
              <path d="M110 160 C130 130, 190 130, 210 160 C190 190, 130 190, 110 160 Z" />
            </clipPath>
          </defs>

          {/* Fibonacci / construction guides */}
          <g className="construction" opacity="0" aria-hidden="true">
            <circle cx="160" cy="160" r="34" fill="none" stroke="#8A8680" strokeWidth="0.4" />
            <circle cx="160" cy="160" r="55" fill="none" stroke="#8A8680" strokeWidth="0.35" />
            <circle cx="160" cy="160" r="89" fill="none" stroke="#8A8680" strokeWidth="0.3" />
            <circle cx="160" cy="160" r="144" fill="none" stroke="#8A8680" strokeWidth="0.25" />
            <line x1="160" y1="16" x2="160" y2="304" stroke="#8A8680" strokeWidth="0.3" />
            <line x1="16" y1="160" x2="304" y2="160" stroke="#8A8680" strokeWidth="0.3" />
            <text x="168" y="48" fill="#8A8680" fontSize="6" fontFamily="IBM Plex Mono, monospace">
              Rφ
            </text>
            <text x="168" y="72" fill="#8A8680" fontSize="6" fontFamily="IBM Plex Mono, monospace">
              Rφ²
            </text>
          </g>

          <g transform="translate(160 160)">
            <g id="c-human">
              <a
                href={orianaPortfolioUrl}
                aria-label="Human — Oriana Olmstead portfolio"
                className="circle-hotspot"
              >
                <circle
                  r={RADIUS}
                  fill="none"
                  stroke="#E5E0D4"
                  strokeWidth="1.15"
                  className="hot-circle"
                />
                <text
                  y={RADIUS + 14}
                  textAnchor="middle"
                  fill="#8A8680"
                  fontSize="6.5"
                  fontFamily="IBM Plex Mono, monospace"
                  letterSpacing="1.6"
                >
                  HUMAN
                </text>
              </a>
            </g>

            <g id="c-tech">
              <a href="/ecosystem#technology" aria-label="Technology — engineering projects" className="circle-hotspot">
                <circle
                  r={RADIUS}
                  fill="none"
                  stroke="#E5E0D4"
                  strokeWidth="1.15"
                  className="hot-circle"
                />
                <text
                  y={RADIUS + 14}
                  textAnchor="middle"
                  fill="#8A8680"
                  fontSize="6.5"
                  fontFamily="IBM Plex Mono, monospace"
                  letterSpacing="1.6"
                >
                  TECHNOLOGY
                </text>
              </a>
            </g>

            <g id="c-culture">
              <a href="/ecosystem#creative" aria-label="Culture — creative projects" className="circle-hotspot">
                <circle
                  r={RADIUS}
                  fill="none"
                  stroke="#E5E0D4"
                  strokeWidth="1.15"
                  className="hot-circle"
                />
                <text
                  y={RADIUS + 14}
                  textAnchor="middle"
                  fill="#8A8680"
                  fontSize="6.5"
                  fontFamily="IBM Plex Mono, monospace"
                  letterSpacing="1.6"
                >
                  CULTURE
                </text>
              </a>
            </g>
          </g>

          {/* Central eye — final logo heart */}
          <g id="eye-group" transform="translate(0 0)">
            <a href="/ecosystem" aria-label="Open Pronoia ecosystem" className="circle-hotspot">
              <path
                d="M110 160 C130 130, 190 130, 210 160 C190 190, 130 190, 110 160 Z"
                fill="#101010"
                stroke="#E5E0D4"
                strokeWidth="1.1"
              />
              <g clipPath="url(#eye-clip)">
                <circle id="iris" cx="160" cy="160" r="18" fill="none" stroke="#3A5F8A" strokeWidth="1.2" />
                <g ref={pupilRef} id="pupil">
                  <circle cx="160" cy="160" r="7" fill="#E5E0D4" />
                  <circle cx="157" cy="157" r="1.6" fill="#101010" opacity="0.55" />
                </g>
              </g>
              <path
                id="eyelid"
                d="M110 160 C130 130, 190 130, 210 160 C190 190, 130 190, 110 160 Z"
                fill="#101010"
                stroke="none"
              />
            </a>
          </g>

          <g className="anno" opacity="0" aria-hidden="true">
            <text x="24" y="28" fill="#8A8680" fontSize="6" fontFamily="IBM Plex Mono, monospace">
              FIG. 01 · AWAKENING
            </text>
            <text x="24" y="300" fill="#8A8680" fontSize="6" fontFamily="IBM Plex Mono, monospace">
              VENN ∩ EYE · PRESERVED MARK
            </text>
            <text x="210" y="300" fill="#8A8680" fontSize="6" fontFamily="IBM Plex Mono, monospace">
              REF. PAIK / IKEDA / FULLER
            </text>
          </g>
        </svg>
      </div>

      <div className="mt-8 md:mt-10 text-center max-w-xl space-y-3">
        <h1 className="text-[clamp(1.6rem,4.5vw,2.75rem)] italic text-[var(--color-fg)]">
          {statement}
        </h1>
        <p className="mono text-[var(--color-muted)]">{triad}</p>
      </div>

      <style>{`
        .hot-circle {
          transition: stroke 160ms ease, stroke-width 160ms ease;
        }
        .circle-hotspot:hover .hot-circle,
        .circle-hotspot:focus-visible .hot-circle {
          stroke: #3a5f8a;
          stroke-width: 1.6;
        }
        .circle-hotspot:focus-visible {
          outline: none;
        }
        .circle-hotspot:focus-visible circle,
        .circle-hotspot:focus-visible path {
          filter: drop-shadow(0 0 0.5px #3a5f8a);
        }
      `}</style>
    </div>
  );
}

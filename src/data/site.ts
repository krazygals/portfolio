/** Pronoia brand + verified external links from project configuration. */
export const brand = {
  name: "PRONOIA",
  tagline: "Human systems. Digital futures.",
  heroStatement: "The intelligence between things.",
  triad: "Humanity. Technology. Culture.",
} as const;

/** Verified Oriana Olmstead portfolio URL (README / Vercel project homepage). */
export const orianaPortfolioUrl = "https://oriana-portfolio.vercel.app";

/** Verified JingTix venture URL. */
export const jingtixUrl = "https://jingtix.com";

export const nav = [
  { href: "/", label: "PRONOIA" },
  { href: "/about", label: "ABOUT" },
  { href: "/connect", label: "CONNECT" },
] as const;

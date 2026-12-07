/**
 * Pronoia ecosystem — only established entities from the repository / brand brief.
 * No invented URLs.
 */

import { jingtixUrl } from "./site";

export type EcosystemItem = {
  name: string;
  note?: string;
  href?: string;
};

export type EcosystemNode = {
  id: "ventures" | "technology" | "creative" | "research" | "consulting";
  label: string;
  annotation: string;
  description: string;
  items: EcosystemItem[];
};

export const ecosystemNodes: EcosystemNode[] = [
  {
    id: "ventures",
    label: "Ventures",
    annotation: "01 · ORBIT",
    description: "Independent ventures under the Pronoia umbrella.",
    items: [
      {
        name: "JingTix",
        note: "Independent venture within the Pronoia ecosystem.",
        href: jingtixUrl,
      },
    ],
  },
  {
    id: "technology",
    label: "Technology",
    annotation: "02 · SIGNAL",
    description: "AI, engineering, and automation.",
    items: [
      {
        name: "Nova — Neural Optical Vector Assistant",
        note: "Multi-LLM retrieval platform for facility-planning archives.",
      },
      {
        name: "Xcellent",
        note: "AI-powered Excel → database mapper.",
        href: "https://xcellentupload.com",
      },
      {
        name: "SQL Utilization & Capacity System",
        note: "District utilization workflows on MariaDB.",
        href: "/assets/SQL-Utilization-and-Capacity-Example.pdf",
      },
    ],
  },
  {
    id: "creative",
    label: "Creative",
    annotation: "03 · FIELD",
    description: "Art, design, music, and digital experiences.",
    items: [
      {
        name: "Generative Merch System",
        note: "Automated merch pipeline using AI prompts and data variants.",
      },
      {
        name: "Realtime Viz Dash",
        note: "Streaming metrics with low-latency charts.",
      },
    ],
  },
  {
    id: "research",
    label: "Research",
    annotation: "04 · NODE",
    description: "Experiments, systems thinking, and innovation.",
    items: [
      {
        name: "Portfolio Engine",
        note: "Astro/Tailwind pipeline with creative automation hooks.",
      },
      {
        name: "Excel Utilization & Capacity Studies",
        note: "District-wide analysis aligned to NMPED and PSFA standards.",
        href: "/assets/FMS-FMP-2022-Portfolio-Version.pdf",
      },
    ],
  },
  {
    id: "consulting",
    label: "Consulting",
    annotation: "05 · LINK",
    description: "Technology, creative, and interdisciplinary strategy.",
    items: [
      {
        name: "Architectural Research Consultants",
        note: "Past client — facility planning systems and automation.",
      },
      {
        name: "Inovatrade",
        note: "Past client.",
      },
    ],
  },
];

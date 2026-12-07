export type NeuralProject = {
  id: string;
  shortLabel: string;
  title: string;
  note: string;
  description: string;
  href: string;
  /** Normalized bust-space position; NOVA stays front-and-center for the intro shot. */
  position: [number, number, number];
};

/** Project neurons mapped onto the bust network. Links open existing work destinations. */
export const neuralProjects: NeuralProject[] = [
  {
    id: "nova",
    shortLabel: "NOVA",
    title: "Nova — Neural Optical Vector Assistant",
    note: "FastAPI + React + PostgreSQL • Multi-LLM Retrieval",
    description:
      "Full-stack AI document intelligence system that turns facility-planning archives into a conversational knowledge base.",
    href: "/work#project-nova",
    position: [0.12, 1.38, 0.62],
  },
  {
    id: "xcellent",
    shortLabel: "XCEL",
    title: "Xcellent — AI Excel → Database Mapper",
    note: "React + Flask + PostgreSQL • AI Column Matching",
    description:
      "AI-driven column matching that maps messy Excel fields onto database schemas for analysts.",
    href: "https://xcellentupload.com",
    position: [-0.55, 0.95, 0.35],
  },
  {
    id: "sql-util",
    shortLabel: "SQL",
    title: "SQL Utilization & Capacity Analysis",
    note: "MariaDB + Automation • Process Innovation",
    description:
      "Standardized district utilization workflows with automated categorization and SQL-backed reporting.",
    href: "/work#project-sql-util",
    position: [0.58, 0.72, 0.28],
  },
  {
    id: "excel-util",
    shortLabel: "CAP",
    title: "Excel Utilization & Capacity Analysis",
    note: "NMPED & PSFA • Facility Master Planning",
    description:
      "District-wide capacity and classroom-need analysis with multi-year projections and visual reports.",
    href: "/work#project-excel-util",
    position: [-0.2, 0.28, 0.48],
  },
];

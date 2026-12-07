type Featured = {
  title?: string;
  specialty: string;
  technologies: string[];
};

type WorkProject = {
  anchor: string;
  number?: string;
  title: string;
  href?: string;
  role?: string;
  note?: string;
  description: string;
  desc?: string;
  pdf?: string;
  viewer?: { label: string; url: string };
  featured?: Featured;
};

export const workProjects: WorkProject[] = [
  {
    number: "#0001",
    anchor: "nova",
    featured: {
      title: "NOVA",
      specialty: "Enterprise AI and RAG",
      technologies: ["FastAPI", "React", "PostgreSQL", "FAISS", "OCR"],
    },
    title: "Nova — Neural Optical Vector Assistant",
    note: "FastAPI + React + PostgreSQL • Multi-LLM Retrieval • Internal Research Platform",
    description:
      "Full-stack AI document intelligence system that transforms facility-planning archives into a searchable, conversational knowledge base using OCR, vector embeddings, and multi-LLM orchestration.",
    desc: `Nova (Neural Optical Vector Assistant) is a full-stack AI research and retrieval platform I designed and built independently for internal use at my firm.
    The system automates OCR extraction, text segmentation, and embedding generation to convert thousands of PDFs and scanned reports into a searchable vector database.
    Its backend—built with FastAPI, PostgreSQL + pgvector, and FAISS—powers high-dimensional semantic retrieval using cosine similarity and context-weighted ranking.
    A React + Tailwind frontend provides secure login, session-based chat, and an admin dashboard for review and feedback.
    Nova’s multi-LLM query engine routes context between OpenAI GPT-4o and Anthropic Claude 3.5, delivering accurate, fluent responses grounded in institutional data.
    Currently deployed on an internal Debian VPS, Nova enables planners, evaluators, and editors to interact conversationally with decades of facility-planning documents—turning static archives into living, queryable knowledge systems.`,
    viewer: {
      label: "Confidential Internal Project",
      url: "#", // no public link for this internal project
    },
  },
  {
    number: "#0002",
    anchor: "xcellent",
    featured: {
      title: "Xcellent",
      specialty: "Semantic Data Matching",
      technologies: ["React", "Flask", "PostgreSQL", "Pandas", "Sentence Transformers"],
    },
    title: "Xcellent — AI-Powered Excel → Database Mapper",
    note: "React + Flask + PostgreSQL • AI Column Matching • Full-Stack Automation",
    description:
      "Full-stack web app that uses AI to match Excel columns to database schemas, automating data cleaning and reformatting for analysts working with inconsistent datasets.",
    desc: `Xcellent is a full-stack web application I designed and built independently for my senior capstone project, inspired by workflow inefficiencies I encountered in my data analyst role.
  The platform automates the process of aligning messy Excel data with database schemas through AI-driven column matching.
  Using an ensemble of Sentence Transformers, FAISS, Levenshtein, and Jaccard similarity, Xcellent intelligently maps semantically similar fields (e.g., 'rm_no' → 'room') and exports results in SQL-ready formats.
  The backend—built with Flask, Pandas, and PostgreSQL—handles data parsing, schema detection, and ETL operations, while the React.js frontend with Material UI and a Hyperspace-inspired dark theme offers intuitive file upload, schema input, and export interfaces.
  Future development includes expanding multi-file merging functionality beyond two datasets and integrating user accounts for saved sessions.
  This project demonstrates advanced AI integration, secure full-stack architecture, and workflow automation designed to streamline data transformation tasks for analysts and organizations.`,
    viewer: {
      label: "Live Demo",
      url: "https://xcellentupload.com",
    },
  },
  {
    number: "#0003",
    anchor: "utilization-capacity",
    featured: {
      title: "Utilization & Capacity",
      specialty: "Data Analytics Automation",
      technologies: ["SQL", "MariaDB", "CSV"],
    },
    title: "SQL-Based Utilization & Capacity Analysis Example",
    note: "MariaDB + Automation • Internal Web App Integration • Process Innovation",
    description:
      "Standardized district utilization and capacity workflows by merging school schedules and room data into a unified SQL-driven system, introducing automated categorization and reducing manual data entry time by over 50%.",
    desc: `Developed an internal system to standardize the utilization and capacity analysis process by consolidating individual school data into a master schedule and room database for each district.
Once all required fields were completed, data was converted to CSV and uploaded into the firm’s MariaDB-backed web app.
To further improve efficiency, I enhanced the facility assessment database—automating space categorization and square footage allocation directly from room contents, eliminating the need for manual entry.
These improvements cut evaluator billing hours for utilization and capacity studies by more than half while strengthening data consistency and analytical accuracy across projects.`,
    pdf: "/assets/SQL-Utilization-and-Capacity-Example.pdf",
  },
  {
    number: "#0004",
    anchor: "excel-utilization-capacity",
    title: "Excel-Based Utilization & Capacity Analysis Example",
    note: "10+ projects • NMPED & PSFA standards • Excel & Adobe Illustrator",
    description:
      "District-wide utilization and capacity analysis aligning with NMPED and PSFA standards, delivering multi-year projections and data-driven visual reports for facility planning.",
    desc: `District-wide capacity, utilization, and classroom need analysis integrating NMPED and PSFA guidelines.
Led client comms, coordinated field data capture, and translated schedules into Maximum, Functional, and Program Capacity with 5–10 year projections.
These projects often exceed 80 pages of visualizations that inform long-term facility master plans and funding decisions.`,
    // make sure this file is in /public/assets/
    pdf: "/assets/FMS-FMP-2022-Portfolio-Version.pdf",
  },
  {
    anchor: "fca-ipad",
    title: "FCA iPad App",
    description: "An iPad app for facility condition assessments.",
    featured: {
      specialty: "SwiftUI Development",
      technologies: ["SwiftUI", "iPad"],
    },
  },
];

export const featuredProjects = workProjects.flatMap((project) => project.featured ? [{
  id: project.anchor,
  number: project.number,
  description: project.desc?.trim().split("\n").slice(0, 2).map((line) => line.trim()).join(" ") ?? project.description,
  ...project.featured,
  title: project.featured.title ?? project.title,
  href: `/work#${project.anchor}`,
}] : []);

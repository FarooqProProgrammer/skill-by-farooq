// Keyword-based classification into categories (domain) and functionality (what the skill does).
export const CATEGORIES = {
  "Software Development": ["code", "coding", "programming", "refactor", "debug", "typescript", "javascript", "python", "react", "next.js", "nextjs", "api", "backend", "frontend", "software", "git ", "pull request", "tdd", "test", "lint", "architecture", "framework", "rust", "golang", "java ", "swift", "kotlin"],
  "DevOps & Cloud": ["deploy", "docker", "kubernetes", "terraform", "aws", "azure", "gcp", "cloudflare", "ci/cd", "pipeline", "infrastructure", "devops", "vercel", "serverless"],
  "Security": ["security", "vulnerab", "pentest", "exploit", "malware", "audit", "threat", "cve", "secure", "crypto"],
  "Data & Analytics": ["data", "sql", "database", "postgres", "analytics", "dashboard", "visualiz", "chart", "pandas", "etl", "bigquery"],
  "AI & Machine Learning": ["machine learning", "llm", "fine-tun", "training", "model", "neural", "embedding", "rag", "prompt", "agent", "pytorch", "huggingface", "transformer", "mcp"],
  "Science & Research": ["scientific", "research", "bioinformatics", "chemistry", "biology", "genom", "protein", "physics", "paper", "literature", "pubmed", "clinical", "astronomy"],
  "Design & Creative": ["design", "ui ", "ux", "figma", "canvas", "art", "image", "video", "animation", "brand", "logo", "css", "style", "theme", "illustration", "slides"],
  "Marketing & SEO": ["marketing", "seo", "ads", "campaign", "copywriting", "social media", "conversion", "growth", "email sequence", "landing page", "content strategy", "pricing"],
  "Business & Finance": ["finance", "stock", "trading", "invoice", "accounting", "tax", "payroll", "sales", "crm", "startup", "business", "contract", "legal", "investment", "psx"],
  "Documents & Office": ["docx", "pdf", "pptx", "xlsx", "word", "powerpoint", "excel", "spreadsheet", "document", "markdown", "notes", "obsidian", "report", "presentation"],
  "Writing & Communication": ["writing", "write", "blog", "article", "translate", "editor", "email", "communication", "newsletter", "summar", "tone"],
  "Productivity & Planning": ["plan", "planning", "workflow", "task", "todo", "project management", "productivity", "memory", "organize", "schedule", "habit"],
  "Web & Browser": ["browser", "web", "scrap", "crawl", "playwright", "puppeteer", "http", "website", "chrome"]
};

export const FUNCTIONALITY = {
  "generate / create": ["create", "generate", "build", "write", "produce", "make", "scaffold", "draft"],
  "analyze / review": ["analy", "review", "audit", "inspect", "evaluate", "assess", "diagnos", "lint", "score"],
  "research / search": ["research", "search", "find", "discover", "lookup", "investigat"],
  "automate / workflow": ["automat", "workflow", "pipeline", "orchestrat", "schedule", "integrat"],
  "convert / transform": ["convert", "transform", "extract", "parse", "translate", "migrate", "refactor", "format"],
  "debug / fix": ["debug", "fix", "troubleshoot", "error", "bug", "repair"],
  "deploy / operate": ["deploy", "release", "monitor", "operate", "provision", "ship"],
  "learn / explain": ["teach", "explain", "tutorial", "guide", "learn", "document"],
  "test / verify": ["test", "verify", "validate", "qa", "check"]
};

function matches(text, table) {
  const scored = Object.entries(table)
    .map(([k, words]) => [k, words.reduce((n, w) => n + (text.includes(w) ? 1 : 0), 0)])
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1]);
  return scored.map(([k]) => k);
}

export function categorize(name, description) {
  const text = ` ${name} ${description} `.toLowerCase().replace(/[-_]/g, " ");
  const cats = matches(text, CATEGORIES);
  const funcs = matches(text, FUNCTIONALITY).slice(0, 3);
  return { category: cats[0] || "General", functionality: funcs.length ? funcs : ["general"] };
}

/**
 * Tool definitions and tool-specific prompt builders.
 * Each tool formats user instructions according to that tool's best practices.
 */
window.PROMPT_TOOLS = [
  // --- General & Writing ---
  {
    id: "chatgpt",
    name: "ChatGPT (GPT)",
    category: "general",
    tag: "Markdown Sections",
    tip: "Uses clear Markdown headers (Role, Task, Context, Constraints, Output Format) for consistent instruction following.",
    extraFields: [
      { id: "role", label: "Persona / Role", placeholder: "e.g., Senior B2B SaaS Copywriter", type: "text" },
      { id: "audience", label: "Target Audience", placeholder: "e.g., Engineering Managers", type: "text" }
    ],
    build(data) {
      const lines = [];
      const role = data.extra.role || "an expert assistant";
      lines.push(`### Role\nAct as ${role}.`);
      lines.push(`### Task\n${data.goal || "[Describe your main goal here]"}`);
      if (data.context) lines.push(`### Context\n${data.context}`);
      if (data.extra.audience) lines.push(`### Target Audience\n${data.extra.audience}`);
      const rules = buildCommonRules(data);
      if (rules.length) lines.push(`### Constraints & Guidelines\n${rules.map(r => `- ${r}`).join("\n")}`);
      lines.push(`### Output Format\nProvide the response in **${data.format}** with a **${data.tone}** tone.`);
      return lines.join("\n\n");
    }
  },
  {
    id: "claude",
    name: "Claude",
    category: "general",
    tag: "XML-Structured",
    tip: "Uses XML tags (<role>, <context>, <instructions>, <constraints>), which Claude parses with high precision.",
    extraFields: [
      { id: "role", label: "Persona / Role", placeholder: "e.g., Staff Technical Editor", type: "text" },
      { id: "examples", label: "Reference / Style Example (Optional)", placeholder: "Paste a short example of desired style...", type: "text" }
    ],
    build(data) {
      const parts = [];
      if (data.extra.role) {
        parts.push(`<role>\nYou are ${data.extra.role}.\n</role>`);
      }
      if (data.context) {
        parts.push(`<context>\n${data.context}\n</context>`);
      }
      parts.push(`<instructions>\n${data.goal || "[Describe your main goal here]"}\n</instructions>`);
      if (data.extra.examples) {
        parts.push(`<example>\n${data.extra.examples}\n</example>`);
      }
      const rules = buildCommonRules(data);
      parts.push(`<constraints>\n${rules.map(r => `- ${r}`).join("\n")}\n</constraints>`);
      parts.push(`<output_format>\nFormat: ${data.format}\nTone: ${data.tone}\n</output_format>`);
      return parts.join("\n\n");
    }
  },
  {
    id: "gemini",
    name: "Gemini",
    category: "general",
    tag: "Direct & Structured",
    tip: "Uses direct imperative framing, clear delimiters, and explicit output expectations tailored for Gemini.",
    extraFields: [
      { id: "role", label: "Persona / Expertise", placeholder: "e.g., Product Strategist", type: "text" },
      { id: "length", label: "Target Length", placeholder: "e.g., ~300 words or 5 bullets", type: "text" }
    ],
    build(data) {
      const lines = [];
      if (data.extra.role) {
        lines.push(`You are ${data.extra.role}.`);
      }
      lines.push(`**Objective:**\n${data.goal || "[Describe your main goal here]"}`);
      if (data.context) {
        lines.push(`**Background & Input:**\n"""\n${data.context}\n"""`);
      }
      const rules = buildCommonRules(data);
      if (data.extra.length) rules.push(`Target length: ${data.extra.length}.`);
      lines.push(`**Requirements:**\n${rules.map(r => `* ${r}`).join("\n")}`);
      lines.push(`**Output Specification:**\nDeliver the final answer as ${data.format}, written in a ${data.tone} tone.`);
      return lines.join("\n\n");
    }
  },

  // --- Coding Assistants ---
  {
    id: "cursor",
    name: "Cursor / Windsurf",
    category: "coding",
    tag: "Repo & Code Spec",
    tip: "Includes tech stack, target files, acceptance criteria, and regression guardrails for AI code editors.",
    extraFields: [
      { id: "stack", label: "Tech Stack / Language", placeholder: "e.g., TypeScript, React 19, Tailwind", type: "text" },
      { id: "files", label: "Target Files / Modules", placeholder: "e.g., src/hooks/useAuth.ts", type: "text" }
    ],
    build(data) {
      const lines = [];
      lines.push(`## Coding Task\n${data.goal || "[Describe the feature, bugfix, or refactor]"}`);
      if (data.extra.stack) lines.push(`## Tech Stack\n${data.extra.stack}`);
      if (data.extra.files) lines.push(`## Relevant Files\n${data.extra.files}`);
      if (data.context) lines.push(`## Current Behavior / Context\n${data.context}`);
      const rules = [
        "Follow existing project conventions, types, and error-handling patterns.",
        "Keep changes minimal, modular, and well-typed.",
        ...buildCommonRules(data)
      ];
      lines.push(`## Constraints & Guardrails\n${rules.map(r => `- ${r}`).join("\n")}`);
      lines.push(`## Expected Output\nProvide ${data.format} with a brief summary of changes and how to verify them.`);
      return lines.join("\n\n");
    }
  },
  {
    id: "copilot",
    name: "GitHub Copilot",
    category: "coding",
    tag: "Focused Dev Prompt",
    tip: "Compact, high-signal specification with language, edge cases, and test expectations.",
    extraFields: [
      { id: "stack", label: "Language / Framework", placeholder: "e.g., Python 3.12, FastAPI", type: "text" },
      { id: "edgeCases", label: "Edge Cases to Handle", placeholder: "e.g., empty input, timeouts, null values", type: "text" }
    ],
    build(data) {
      const lines = [];
      const lang = data.extra.stack ? ` (${data.extra.stack})` : "";
      lines.push(`Task${lang}: ${data.goal || "[Describe what to implement or fix]"}`);
      if (data.context) lines.push(`Context:\n${data.context}`);
      if (data.extra.edgeCases) lines.push(`Edge cases to handle: ${data.extra.edgeCases}`);
      const rules = buildCommonRules(data);
      if (rules.length) lines.push(`Rules:\n${rules.map(r => `- ${r}`).join("\n")}`);
      lines.push(`Output: ${data.format}. Include unit tests if applicable.`);
      return lines.join("\n\n");
    }
  },
  {
    id: "antigravity",
    name: "Antigravity Agent",
    category: "coding",
    tag: "Agentic Workflow",
    tip: "Structures goal, workspace scope, verification commands, and completion criteria for autonomous coding agents.",
    extraFields: [
      { id: "scope", label: "Workspace / Scope", placeholder: "e.g., backend/api/ and tests/", type: "text" },
      { id: "verify", label: "Verification Command", placeholder: "e.g., npm test or pytest", type: "text" }
    ],
    build(data) {
      const lines = [];
      lines.push(`Goal: ${data.goal || "[Describe the end-to-end task]"}`);
      if (data.extra.scope) lines.push(`Scope: Focus on ${data.extra.scope}.`);
      if (data.context) lines.push(`Context:\n${data.context}`);
      const rules = buildCommonRules(data);
      if (rules.length) lines.push(`Constraints:\n${rules.map(r => `- ${r}`).join("\n")}`);
      if (data.extra.verify) {
        lines.push(`Verification: Run \`${data.extra.verify}\` after your edits and confirm all checks pass.`);
      }
      lines.push(`Report back in ${data.format} (${data.tone} tone).`);
      return lines.join("\n\n");
    }
  },

  // --- Image & Video Generators ---
  {
    id: "midjourney",
    name: "Midjourney",
    category: "media",
    tag: "Visual + Flags",
    tip: "Generates a rich comma-separated visual description followed by Midjourney flags (--ar, --stylize, --no).",
    extraFields: [
      { id: "style", label: "Art / Photo Style", placeholder: "e.g., 35mm editorial photography, cinematic", type: "text" },
      { id: "lighting", label: "Lighting & Mood", placeholder: "e.g., golden hour, soft rim light", type: "text" },
      { id: "aspect", label: "Aspect Ratio", placeholder: "e.g., 16:9 or 1:1 or 4:5", type: "text" },
      { id: "negative", label: "Exclude (--no)", placeholder: "e.g., text, watermark, blurry", type: "text" }
    ],
    build(data) {
      const segments = [];
      if (data.goal) segments.push(data.goal.trim());
      if (data.context) segments.push(data.context.trim());
      if (data.extra.style) segments.push(data.extra.style.trim());
      if (data.extra.lighting) segments.push(data.extra.lighting.trim());
      if (data.tone && data.tone !== "clear and professional") segments.push(`${data.tone} aesthetic`);
      segments.push("ultra-detailed, sharp focus");

      const flags = [];
      if (data.extra.aspect) flags.push(`--ar ${data.extra.aspect.trim()}`);
      if (data.extra.negative) flags.push(`--no ${data.extra.negative.trim()}`);
      if (data.constraints) flags.push(`--no ${data.constraints.trim()}`);
      flags.push("--v 6.1");

      return `/imagine prompt: ${segments.join(", ")} ${flags.join(" ")}`.trim();
    }
  },
  {
    id: "nanobanana",
    name: "Nano Banana (Image)",
    category: "media",
    tag: "Natural Scene",
    tip: "Uses clear natural-language scene description: subject, environment, composition, lighting, and style.",
    extraFields: [
      { id: "style", label: "Visual Style", placeholder: "e.g., minimalist flat vector, photorealistic", type: "text" },
      { id: "composition", label: "Composition / Framing", placeholder: "e.g., centered close-up, top-down flatlay", type: "text" }
    ],
    build(data) {
      const parts = [];
      parts.push(`Create an image of: ${data.goal || "[Describe the main subject and action]"}.`);
      if (data.context) parts.push(`Scene details: ${data.context}.`);
      if (data.extra.composition) parts.push(`Composition: ${data.extra.composition}.`);
      if (data.extra.style) parts.push(`Visual style: ${data.extra.style}.`);
      if (data.constraints) parts.push(`Avoid / Constraints: ${data.constraints}.`);
      return parts.join("\n");
    }
  },
  {
    id: "veo",
    name: "Veo (Video)",
    category: "media",
    tag: "Shot & Motion",
    tip: "Structures shot type, camera movement, subject action, lighting, and audio/mood for video generation.",
    extraFields: [
      { id: "camera", label: "Camera Movement & Shot", placeholder: "e.g., slow dolly-in, wide establishing shot", type: "text" },
      { id: "audio", label: "Audio / Soundscape", placeholder: "e.g., ambient rain, soft synth", type: "text" }
    ],
    build(data) {
      const lines = [];
      lines.push(`**Subject & Action:** ${data.goal || "[Describe what happens in the video]"}`);
      if (data.extra.camera) lines.push(`**Camera & Framing:** ${data.extra.camera}`);
      if (data.context) lines.push(`**Setting & Atmosphere:** ${data.context}`);
      if (data.extra.audio) lines.push(`**Audio / Sound:** ${data.extra.audio}`);
      if (data.constraints) lines.push(`**Constraints:** ${data.constraints}`);
      return lines.join("\n");
    }
  },

  // --- Research & Data ---
  {
    id: "perplexity",
    name: "Perplexity / Deep Research",
    category: "research",
    tag: "Cited Synthesis",
    tip: "Enforces primary-source citations, timeframe boundaries, and explicit uncertainty handling.",
    extraFields: [
      { id: "timeframe", label: "Timeframe / Recency", placeholder: "e.g., 2024–2026 only", type: "text" },
      { id: "sources", label: "Preferred Sources", placeholder: "e.g., peer-reviewed papers, official docs", type: "text" }
    ],
    build(data) {
      const lines = [];
      lines.push(`### Research Question\n${data.goal || "[Enter your research topic or question]"}`);
      if (data.context) lines.push(`### Background Scope\n${data.context}`);
      const rules = [
        "Cite verifiable sources inline for every factual claim.",
        "Explicitly state if evidence is inconclusive or conflicting rather than guessing.",
        ...buildCommonRules(data)
      ];
      if (data.extra.timeframe) rules.push(`Focus on information from ${data.extra.timeframe}.`);
      if (data.extra.sources) rules.push(`Prioritize sources such as: ${data.extra.sources}.`);
      lines.push(`### Research Standards\n${rules.map(r => `- ${r}`).join("\n")}`);
      lines.push(`### Deliverable\nPresent findings in **${data.format}** using a **${data.tone}** tone.`);
      return lines.join("\n\n");
    }
  },
  {
    id: "data_analyst",
    name: "Data & SQL/Python Analyst",
    category: "research",
    tag: "Schema & Metrics",
    tip: "Clarifies dataset schema, key metrics, methodology, and reproducible code/chart outputs.",
    extraFields: [
      { id: "schema", label: "Data / Schema / Columns", placeholder: "e.g., orders(id, user_id, amount, created_at)", type: "text" },
      { id: "dialect", label: "Tool / Language", placeholder: "e.g., PostgreSQL, Pandas, DuckDB", type: "text" }
    ],
    build(data) {
      const lines = [];
      lines.push(`### Analysis Objective\n${data.goal || "[Describe the metric, trend, or question to analyze]"}`);
      if (data.extra.schema) lines.push(`### Data Schema / Structure\n\`${data.extra.schema}\``);
      if (data.context) lines.push(`### Business Context\n${data.context}`);
      const rules = buildCommonRules(data);
      if (data.extra.dialect) rules.unshift(`Use ${data.extra.dialect} syntax and idiomatic best practices.`);
      lines.push(`### Analytical Requirements\n${rules.map(r => `- ${r}`).join("\n")}`);
      lines.push(`### Output\nProvide ${data.format} (${data.tone} tone), including assumptions and edge-case checks.`);
      return lines.join("\n\n");
    }
  }
];

function buildCommonRules(data) {
  const rules = [];
  if (data.constraints) {
    data.constraints
      .split(/[;\n]+/)
      .map(s => s.trim())
      .filter(Boolean)
      .forEach(item => rules.push(item));
  }
  if (data.includeReasoning) {
    rules.push("Explain your reasoning step by step before giving the final answer.");
  }
  if (data.includeClarify) {
    rules.push("If any requirement is ambiguous, ask brief clarifying questions before proceeding.");
  }
  return rules;
}

window.PROMPT_EXAMPLES = [
  {
    title: "Cold Outreach Email (ChatGPT)",
    toolId: "chatgpt",
    goal: "Write a 3-sentence cold outreach email introducing our automated cloud cost-monitoring tool.",
    context: "Prospects are Series B CTOs running Kubernetes on AWS who want to cut idle compute spend.",
    constraints: "No buzzwords, no exclamation marks, include a low-friction CTA",
    extra: { role: "B2B SaaS Growth Copywriter", audience: "Series B CTOs" }
  },
  {
    title: "Refactor React Hook (Cursor)",
    toolId: "cursor",
    goal: "Refactor useFetchData to eliminate stale closures and cancel in-flight requests on unmount.",
    context: "Currently uses useEffect with an async function and sets state even after component unmounts.",
    constraints: "Preserve existing return signature { data, loading, error }",
    extra: { stack: "TypeScript, React 18", files: "src/hooks/useFetchData.ts" }
  },
  {
    title: "Product Hero Render (Midjourney)",
    toolId: "midjourney",
    goal: "Matte black minimalist smart coffee grinder on a warm oak kitchen counter",
    context: "Morning sunlight casting soft window shadows, steam rising from a ceramic cup nearby",
    constraints: "text, logo, clutter",
    extra: { style: "35mm editorial product photography", lighting: "golden hour natural light", aspect: "16:9", negative: "watermarks" }
  },
  {
    title: "Market Comparison (Perplexity)",
    toolId: "perplexity",
    goal: "Compare vector database latency, pricing models, and hybrid search support across pgvector, Qdrant, and Pinecone.",
    context: "Evaluating for a production RAG system with ~10M embeddings.",
    constraints: "Include a comparison table, cite official benchmarks",
    extra: { timeframe: "2025–2026", sources: "official docs and reproducible benchmarks" }
  }
];

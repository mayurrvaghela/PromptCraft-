# PromptCraft — Tool-Aware Prompt Builder

A lightweight, zero-dependency web app that turns your rough instructions into structured, optimized prompts tailored to the target AI tool.

## Supported Tools
- **General & Writing**: ChatGPT (GPT), Claude (XML-structured), Gemini
- **Coding Assistants**: Cursor / Windsurf, GitHub Copilot, Antigravity Agent
- **Image & Video**: Midjourney, Nano Banana (Image), Veo (Video)
- **Research & Data**: Perplexity / Deep Research, Data & SQL/Python Analyst

## Features
- Dynamic tool-specific fields and formatting rules
- Saved **Preferences** (theme, default tool, tone, output format, reasoning/clarification toggles)
- Local **History** & one-click **Examples**
- One-click **Copy** and **Export `.md`**

## Running Locally
Open `index.html` directly in any browser, or serve the folder with any static file server:

```bash
python -m http.server 8765
```

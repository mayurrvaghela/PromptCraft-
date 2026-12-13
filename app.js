(() => {
  const PREFS_KEY = "promptcraft_prefs_v1";
  const HISTORY_KEY = "promptcraft_history_v1";

  const DEFAULT_PREFS = {
    theme: "dark",
    defaultTool: "chatgpt",
    defaultTone: "clear and professional",
    defaultFormat: "structured markdown",
    includeReasoning: false,
    includeClarify: false
  };

  const tools = window.PROMPT_TOOLS || [];
  const examples = window.PROMPT_EXAMPLES || [];

  let prefs = loadJSON(PREFS_KEY, DEFAULT_PREFS);
  let history = loadJSON(HISTORY_KEY, []);
  let activeCategory = "general";
  let activeToolId = prefs.defaultTool || "chatgpt";
  let extraValues = {};

  // DOM References
  const el = {
    categoryTabs: document.getElementById("category-tabs"),
    toolGrid: document.getElementById("tool-grid"),
    toolTipTitle: document.getElementById("tool-tip-title"),
    toolTipDesc: document.getElementById("tool-tip-desc"),
    dynamicFields: document.getElementById("dynamic-fields"),
    goal: document.getElementById("input-goal"),
    context: document.getElementById("input-context"),
    tone: document.getElementById("input-tone"),
    format: document.getElementById("input-format"),
    constraints: document.getElementById("input-constraints"),
    toggleReasoning: document.getElementById("toggle-reasoning"),
    toggleClarify: document.getElementById("toggle-clarify"),
    output: document.getElementById("prompt-output"),
    outputMeta: document.getElementById("output-meta"),
    statChars: document.getElementById("stat-chars"),
    statWords: document.getElementById("stat-words"),
    statTokens: document.getElementById("stat-tokens"),
    btnCopy: document.getElementById("btn-copy"),
    btnDownload: document.getElementById("btn-download"),
    btnSaveHistory: document.getElementById("btn-save-history"),
    btnClear: document.getElementById("btn-clear"),
    btnPreferences: document.getElementById("btn-preferences"),
    btnHistory: document.getElementById("btn-history"),
    btnExamples: document.getElementById("btn-examples"),
    historyBadge: document.getElementById("history-badge"),
    historyList: document.getElementById("history-list"),
    examplesList: document.getElementById("examples-list"),
    btnClearHistory: document.getElementById("btn-clear-history"),
    prefTheme: document.getElementById("pref-theme"),
    prefDefaultTool: document.getElementById("pref-default-tool"),
    prefDefaultTone: document.getElementById("pref-default-tone"),
    prefDefaultFormat: document.getElementById("pref-default-format"),
    prefIncludeReasoning: document.getElementById("pref-include-reasoning"),
    prefIncludeClarify: document.getElementById("pref-include-clarify"),
    btnSavePrefs: document.getElementById("btn-save-prefs"),
    btnResetPrefs: document.getElementById("btn-reset-prefs"),
    toast: document.getElementById("toast")
  };

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? { ...fallback, ...JSON.parse(raw) } : structuredClone(fallback);
    } catch {
      return structuredClone(fallback);
    }
  }

  function loadArray(key) {
    try {
      const raw = localStorage.getItem(key);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveJSON(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function getActiveTool() {
    return tools.find(t => t.id === activeToolId) || tools[0];
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
  }

  function populatePrefToolDropdown() {
    el.prefDefaultTool.innerHTML = tools
      .map(t => `<option value="${t.id}">${t.name}</option>`)
      .join("");
  }

  function syncPrefsToUI() {
    applyTheme(prefs.theme);
    el.toggleReasoning.checked = Boolean(prefs.includeReasoning);
    el.toggleClarify.checked = Boolean(prefs.includeClarify);

    el.prefTheme.value = prefs.theme;
    el.prefDefaultTool.value = prefs.defaultTool;
    el.prefDefaultTone.value = prefs.defaultTone;
    el.prefDefaultFormat.value = prefs.defaultFormat;
    el.prefIncludeReasoning.checked = Boolean(prefs.includeReasoning);
    el.prefIncludeClarify.checked = Boolean(prefs.includeClarify);
  }

  function renderCategoryTabs() {
    const tabs = el.categoryTabs.querySelectorAll(".cat-tab");
    tabs.forEach(tab => {
      const isMatch = tab.dataset.category === activeCategory;
      tab.classList.toggle("active", isMatch);
      tab.setAttribute("aria-selected", String(isMatch));
    });
  }

  function renderToolGrid() {
    const filtered = tools.filter(t => t.category === activeCategory);
    el.toolGrid.innerHTML = filtered
      .map(t => {
        const active = t.id === activeToolId ? "active" : "";
        return `
          <button type="button" class="tool-card ${active}" data-tool="${t.id}" role="radio" aria-checked="${t.id === activeToolId}">
            <span class="tool-name">${escapeHtml(t.name)}</span>
            <span class="tool-tag">${escapeHtml(t.tag)}</span>
          </button>
        `;
      })
      .join("");

    el.toolGrid.querySelectorAll(".tool-card").forEach(btn => {
      btn.addEventListener("click", () => {
        selectTool(btn.dataset.tool);
      });
    });
  }

  function renderDynamicFields(tool) {
    const fields = tool.extraFields || [];
    el.dynamicFields.innerHTML = fields
      .map(f => {
        const val = extraValues[f.id] || "";
        return `
          <div class="field">
            <label for="extra-${f.id}">${escapeHtml(f.label)}</label>
            <input
              type="text"
              id="extra-${f.id}"
              data-extra-id="${f.id}"
              placeholder="${escapeHtml(f.placeholder || "")}"
              value="${escapeHtml(val)}"
            />
          </div>
        `;
      })
      .join("");

    el.dynamicFields.querySelectorAll("input").forEach(input => {
      input.addEventListener("input", () => {
        extraValues[input.dataset.extraId] = input.value;
        updateOutput();
      });
    });
  }

  function selectTool(toolId) {
    const tool = tools.find(t => t.id === toolId);
    if (!tool) return;
    activeToolId = tool.id;
    activeCategory = tool.category;
    renderCategoryTabs();
    renderToolGrid();
    el.toolTipTitle.textContent = tool.name;
    el.toolTipDesc.textContent = tool.tip;
    renderDynamicFields(tool);
    updateOutput();
  }

  function updateOutput() {
    const tool = getActiveTool();
    const resolvedTone = el.tone.value === "default" ? prefs.defaultTone : el.tone.value;
    const resolvedFormat = el.format.value === "default" ? prefs.defaultFormat : el.format.value;

    const payload = {
      goal: el.goal.value.trim(),
      context: el.context.value.trim(),
      constraints: el.constraints.value.trim(),
      tone: resolvedTone,
      format: resolvedFormat,
      includeReasoning: el.toggleReasoning.checked,
      includeClarify: el.toggleClarify.checked,
      extra: { ...extraValues }
    };

    const promptText = tool.build(payload);
    el.output.textContent = promptText;
    el.outputMeta.textContent = `Tailored for ${tool.name} (${tool.tag})`;

    const chars = promptText.length;
    const words = promptText ? promptText.trim().split(/\s+/).length : 0;
    const estTokens = Math.ceil(chars / 4);
    el.statChars.textContent = `${chars} chars`;
    el.statWords.textContent = `${words} words`;
    el.statTokens.textContent = `~${estTokens} tokens`;
  }

  function renderHistory() {
    if (history.length > 0) {
      el.historyBadge.textContent = String(history.length);
      el.historyBadge.classList.remove("hidden");
    } else {
      el.historyBadge.classList.add("hidden");
    }

    if (history.length === 0) {
      el.historyList.innerHTML = `<p class="hint">No saved prompts yet. Click "Save" on any generated prompt to keep it here.</p>`;
      return;
    }

    el.historyList.innerHTML = history
      .map((item, idx) => `
        <div class="list-card">
          <div class="list-card-top">
            <span class="list-card-title">${escapeHtml(item.toolName)}</span>
            <span class="list-card-meta">${escapeHtml(item.savedAt)}</span>
          </div>
          <p class="list-card-preview">${escapeHtml(item.prompt)}</p>
          <div class="list-card-actions">
            <button class="btn btn-secondary" data-history-load="${idx}" type="button">Load Inputs</button>
            <button class="btn btn-ghost" data-history-copy="${idx}" type="button">Copy</button>
            <button class="btn btn-ghost" data-history-del="${idx}" type="button">Delete</button>
          </div>
        </div>
      `)
      .join("");

    el.historyList.querySelectorAll("[data-history-load]").forEach(btn => {
      btn.addEventListener("click", () => {
        const item = history[Number(btn.dataset.historyLoad)];
        if (!item) return;
        loadSnapshot(item.snapshot);
        closeModal("modal-history");
        showToast("Loaded prompt into editor");
      });
    });

    el.historyList.querySelectorAll("[data-history-copy]").forEach(btn => {
      btn.addEventListener("click", () => {
        const item = history[Number(btn.dataset.historyCopy)];
        if (item) copyText(item.prompt);
      });
    });

    el.historyList.querySelectorAll("[data-history-del]").forEach(btn => {
      btn.addEventListener("click", () => {
        history.splice(Number(btn.dataset.historyDel), 1);
        saveJSON(HISTORY_KEY, history);
        renderHistory();
      });
    });
  }

  function renderExamples() {
    el.examplesList.innerHTML = examples
      .map((ex, idx) => `
        <div class="list-card">
          <div class="list-card-top">
            <span class="list-card-title">${escapeHtml(ex.title)}</span>
          </div>
          <p class="list-card-preview">${escapeHtml(ex.goal)}</p>
          <div class="list-card-actions">
            <button class="btn btn-primary" data-example-load="${idx}" type="button">Use Example</button>
          </div>
        </div>
      `)
      .join("");

    el.examplesList.querySelectorAll("[data-example-load]").forEach(btn => {
      btn.addEventListener("click", () => {
        const ex = examples[Number(btn.dataset.exampleLoad)];
        if (!ex) return;
        loadSnapshot({
          toolId: ex.toolId,
          goal: ex.goal,
          context: ex.context || "",
          constraints: ex.constraints || "",
          tone: "default",
          format: "default",
          extra: ex.extra || {}
        });
        closeModal("modal-examples");
        showToast("Example loaded");
      });
    });
  }

  function loadSnapshot(snap) {
    extraValues = { ...(snap.extra || {}) };
    el.goal.value = snap.goal || "";
    el.context.value = snap.context || "";
    el.constraints.value = snap.constraints || "";
    el.tone.value = snap.tone || "default";
    el.format.value = snap.format || "default";
    selectTool(snap.toolId || "chatgpt");
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      showToast("Prompt copied to clipboard!");
    } catch {
      showToast("Copy failed — please select and copy manually.");
    }
  }

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.remove("hidden");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      el.toast.classList.add("hidden");
    }, 2400);
  }

  function openModal(id) {
    document.getElementById(id)?.classList.remove("hidden");
  }

  function closeModal(id) {
    document.getElementById(id)?.classList.add("hidden");
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Event Wiring
  el.categoryTabs.querySelectorAll(".cat-tab").forEach(tab => {
    tab.addEventListener("click", () => {
      activeCategory = tab.dataset.category;
      const firstInCategory = tools.find(t => t.category === activeCategory);
      if (firstInCategory) {
        selectTool(firstInCategory.id);
      } else {
        renderCategoryTabs();
        renderToolGrid();
      }
    });
  });

  [el.goal, el.context, el.constraints, el.tone, el.format, el.toggleReasoning, el.toggleClarify].forEach(input => {
    input.addEventListener("input", updateOutput);
    input.addEventListener("change", updateOutput);
  });

  el.btnCopy.addEventListener("click", () => copyText(el.output.textContent));

  el.btnDownload.addEventListener("click", () => {
    const tool = getActiveTool();
    const blob = new Blob([el.output.textContent], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `prompt-${tool.id}.md`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Downloaded prompt-${tool.id}.md`);
  });

  el.btnSaveHistory.addEventListener("click", () => {
    const tool = getActiveTool();
    history.unshift({
      toolName: tool.name,
      savedAt: new Date().toLocaleString(),
      prompt: el.output.textContent,
      snapshot: {
        toolId: tool.id,
        goal: el.goal.value,
        context: el.context.value,
        constraints: el.constraints.value,
        tone: el.tone.value,
        format: el.format.value,
        extra: { ...extraValues }
      }
    });
    if (history.length > 30) history.pop();
    saveJSON(HISTORY_KEY, history);
    renderHistory();
    showToast("Saved to history");
  });

  el.btnClear.addEventListener("click", () => {
    el.goal.value = "";
    el.context.value = "";
    el.constraints.value = "";
    el.tone.value = "default";
    el.format.value = "default";
    extraValues = {};
    renderDynamicFields(getActiveTool());
    updateOutput();
  });

  el.btnPreferences.addEventListener("click", () => {
    syncPrefsToUI();
    openModal("modal-preferences");
  });

  el.btnHistory.addEventListener("click", () => {
    renderHistory();
    openModal("modal-history");
  });

  el.btnExamples.addEventListener("click", () => {
    renderExamples();
    openModal("modal-examples");
  });

  el.btnSavePrefs.addEventListener("click", () => {
    prefs = {
      theme: el.prefTheme.value,
      defaultTool: el.prefDefaultTool.value,
      defaultTone: el.prefDefaultTone.value,
      defaultFormat: el.prefDefaultFormat.value,
      includeReasoning: el.prefIncludeReasoning.checked,
      includeClarify: el.prefIncludeClarify.checked
    };
    saveJSON(PREFS_KEY, prefs);
    syncPrefsToUI();
    selectTool(prefs.defaultTool);
    closeModal("modal-preferences");
    showToast("Preferences saved");
  });

  el.btnResetPrefs.addEventListener("click", () => {
    prefs = structuredClone(DEFAULT_PREFS);
    saveJSON(PREFS_KEY, prefs);
    syncPrefsToUI();
    selectTool(prefs.defaultTool);
    showToast("Preferences reset to defaults");
  });

  el.btnClearHistory.addEventListener("click", () => {
    history = [];
    saveJSON(HISTORY_KEY, history);
    renderHistory();
    showToast("History cleared");
  });

  document.querySelectorAll("[data-close]").forEach(node => {
    node.addEventListener("click", () => closeModal(node.dataset.close));
  });

  // Init
  history = loadArray(HISTORY_KEY);
  populatePrefToolDropdown();
  syncPrefsToUI();
  selectTool(activeToolId);
  renderHistory();
})();

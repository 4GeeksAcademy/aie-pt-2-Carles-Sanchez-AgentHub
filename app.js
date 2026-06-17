const sectionConfig = {
  dashboard: { file: "sections/dashboard.html", title: "Dashboard" },
  usuarios: { file: "sections/usuarios.html", title: "Gestion de Usuarios" },
  agentes: { file: "sections/agentes.html", title: "Gestion de Agentes" },
  skills: { file: "sections/skills.html", title: "Skills" },
  contrataciones: {
    file: "sections/contrataciones.html",
    title: "Contrataciones de Agentes"
  },
  errores: { file: "sections/errores.html", title: "Log de Errores" }
};

const contentNode = document.querySelector("#main-content");
const titleNode = document.querySelector("#current-section-title");
const navMenuNode = document.querySelector("#nav-menu");

const sectionOrder = [
  "dashboard",
  "usuarios",
  "agentes",
  "skills",
  "contrataciones",
  "errores"
];

const modalOverlay = document.querySelector("#modal-overlay");
const modalTitle = document.querySelector("#modal-title");
const modalContent = document.querySelector("#modal-content");

const themeToggleButton = document.querySelector("#theme-toggle");
const iconSun = document.querySelector("#icon-sun");
const iconMoon = document.querySelector("#icon-moon");
const themeLabel = document.querySelector("#theme-label");
const agentPromptStore = {};
let reopenTargetRow = null;

function escapeHtml(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderSidebarMenu() {
  navMenuNode.innerHTML = sectionOrder
    .map((sectionId) => {
      const section = sectionConfig[sectionId];
      return `
        <button
          type="button"
          data-section="${sectionId}"
          class="nav-link flex w-full items-center justify-between rounded-xl border border-transparent px-4 py-3 text-left text-sm font-semibold text-slate-700 transition hover:border-[#C0C1FF] hover:bg-[#C0C1FF]/40 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-800"
        >
          <span>${section.title}</span>
          <span class="text-xs text-slate-500 dark:text-slate-400">→</span>
        </button>
      `;
    })
    .join("");
}

function getNavLinks() {
  return Array.from(document.querySelectorAll(".nav-link"));
}

function updateActiveNav(sectionId) {
  getNavLinks().forEach((link) => {
    const isActive = link.dataset.section === sectionId;
    link.classList.toggle("bg-[#3B82F6]", isActive);
    link.classList.toggle("text-white", isActive);
    link.classList.toggle("border-[#3B82F6]", isActive);
    link.classList.toggle("shadow-sm", isActive);

    link.classList.toggle("dark:bg-[#6366F1]", isActive);
    link.classList.toggle("dark:border-[#6366F1]", isActive);
    link.classList.toggle("dark:text-white", isActive);

    link.classList.toggle("text-slate-700", !isActive);
    link.classList.toggle("dark:text-slate-200", !isActive);
  });
}

function setTheme(theme) {
  const root = document.documentElement;
  const isDark = theme === "dark";

  root.classList.toggle("dark", isDark);
  localStorage.setItem("agenthub-theme", theme);

  iconSun.classList.toggle("hidden", isDark);
  iconMoon.classList.toggle("hidden", !isDark);
  themeLabel.textContent = isDark ? "Oscuro" : "Claro";
}

function loadSavedTheme() {
  const stored = localStorage.getItem("agenthub-theme");
  if (stored === "dark" || stored === "light") {
    setTheme(stored);
    return;
  }

  setTheme("dark");
}

async function loadSection(sectionId) {
  const section = sectionConfig[sectionId] || sectionConfig.dashboard;

  updateActiveNav(sectionId);

  titleNode.textContent = section.title;
  contentNode.innerHTML = "<p class='p-4 text-sm'>Cargando contenido...</p>";

  try {
    const response = await fetch(section.file);
    if (!response.ok) {
      throw new Error("No se pudo cargar la seccion");
    }

    const markup = await response.text();
    contentNode.innerHTML = markup;

    // Reaplica el estado del tema tras inyectar vistas para mantener consistencia visual.
    const activeTheme = document.documentElement.classList.contains("dark") ? "dark" : "light";
    setTheme(activeTheme);
  } catch (error) {
    contentNode.innerHTML = `
      <div class="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
        Error al cargar contenido: ${error.message}
      </div>
    `;
  }
}

function closeAllDropdowns() {
  document.querySelectorAll(".dropdown-menu").forEach((menu) => {
    menu.hidden = true;
  });
}

function getModalContentFromTrigger(trigger) {
  if (trigger.dataset.promptEditor === "true") {
    const promptKey = trigger.dataset.promptKey || "default";
    const initialPrompt = trigger.dataset.promptInitial || "";
    const currentPrompt = agentPromptStore[promptKey] ?? initialPrompt;
    const escapedPrompt = escapeHtml(currentPrompt);

    return `
      <div class="space-y-4">
        <p class="font-semibold">Prompt de sistema:</p>
        <p data-prompt-text data-prompt-key="${promptKey}" class="rounded-lg border border-[#C0C1FF] bg-[#D8E2FF]/40 p-3 dark:border-slate-700 dark:bg-slate-800/60">${escapedPrompt}</p>
        <label for="prompt-editor-${promptKey}" class="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Editar prompt</label>
        <textarea id="prompt-editor-${promptKey}" data-prompt-input data-prompt-key="${promptKey}" rows="6" class="w-full rounded-xl border border-[#C0C1FF] bg-white p-3 text-sm text-slate-900 focus:border-[#3B82F6] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">${escapedPrompt}</textarea>
        <div class="flex items-center gap-3">
          <button type="button" data-prompt-confirm data-prompt-key="${promptKey}" class="rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-600">Confirmar</button>
          <button type="button" data-prompt-clear data-prompt-key="${promptKey}" class="rounded-lg border border-[#C0C1FF] px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-[#D8E2FF] dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800">Limpiar</button>
        </div>
      </div>
    `;
  }

  const templateId = trigger.dataset.modalTemplate;
  if (templateId) {
    const templateNode = document.getElementById(templateId);
    if (templateNode?.content) {
      return templateNode.innerHTML;
    }
  }

  return trigger.dataset.modalContent || "Sin contenido";
}

function toggleCollapse(target, trigger) {
  const isOpen = target.classList.contains("max-h-[28rem]");

  target.classList.toggle("max-h-[28rem]", !isOpen);
  target.classList.toggle("opacity-100", !isOpen);
  target.classList.toggle("max-h-0", isOpen);
  target.classList.toggle("opacity-0", isOpen);

  if (trigger) {
    trigger.textContent = isOpen ? "Mostrar skills" : "Ocultar skills";
  }
}

function openModal(title, content) {
  modalTitle.textContent = title;
  modalContent.innerHTML = content;
  modalOverlay.classList.remove("hidden");
  modalOverlay.classList.add("flex");
}

function closeModal() {
  reopenTargetRow = null;
  modalOverlay.classList.remove("flex");
  modalOverlay.classList.add("hidden");
}

function getPriorityBadgeMarkup(priority) {
  const priorityMap = {
    "Crítico": "bg-rose-100 text-rose-700",
    Alto: "bg-amber-100 text-amber-700",
    Medio: "bg-yellow-100 text-yellow-700",
    Bajo: "bg-sky-100 text-sky-700"
  };

  const colorClasses = priorityMap[priority] || priorityMap.Medio;
  return `<span class="rounded-full px-2 py-1 text-xs font-bold ${colorClasses}">${priority}</span>`;
}

function markErrorAsResolved(row) {
  row.dataset.resolved = "true";

  const typeCell = row.querySelector("td:nth-child(3)");
  if (typeCell) {
    typeCell.innerHTML =
      '<span class="rounded-full bg-green-200 px-2 py-1 text-xs font-semibold text-green-800">Resuelto</span>';
  }

  const actionButton = row.querySelector("[data-mark-resolved], [data-reopen-error]");
  if (actionButton) {
    actionButton.textContent = "Reabrir error";
    actionButton.removeAttribute("data-mark-resolved");
    actionButton.setAttribute("data-reopen-error", "true");
    actionButton.classList.remove("text-emerald-700", "hover:bg-emerald-50", "dark:hover:bg-emerald-950/30");
    actionButton.classList.add("text-amber-700", "hover:bg-amber-50", "dark:hover:bg-amber-950/30");
  }
}

function openReopenErrorModal(row) {
  reopenTargetRow = row;
  openModal(
    "Reabrir error",
    `
      <div class="space-y-4">
        <p class="text-sm">Selecciona la prioridad que tendrá el error al reabrirse:</p>
        <label for="reopen-priority-select" class="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Prioridad</label>
        <select id="reopen-priority-select" class="w-full rounded-xl border border-[#C0C1FF] bg-white p-3 text-sm text-slate-900 focus:border-[#3B82F6] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
          <option value="Crítico">Crítico</option>
          <option value="Alto">Alto</option>
          <option value="Medio" selected>Medio</option>
          <option value="Bajo">Bajo</option>
        </select>
        <button type="button" data-reopen-confirm class="rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-600">Confirmar reapertura</button>
      </div>
    `
  );
}

function reopenErrorWithPriority(priority) {
  if (!reopenTargetRow) {
    return;
  }

  const typeCell = reopenTargetRow.querySelector("td:nth-child(3)");
  if (typeCell) {
    typeCell.innerHTML = getPriorityBadgeMarkup(priority);
  }

  reopenTargetRow.dataset.resolved = "false";

  const actionButton = reopenTargetRow.querySelector("[data-mark-resolved], [data-reopen-error]");
  if (actionButton) {
    actionButton.textContent = "Marcar como resuelto";
    actionButton.removeAttribute("data-reopen-error");
    actionButton.setAttribute("data-mark-resolved", "true");
    actionButton.classList.remove("text-amber-700", "hover:bg-amber-50", "dark:hover:bg-amber-950/30");
    actionButton.classList.add("text-emerald-700", "hover:bg-emerald-50", "dark:hover:bg-emerald-950/30");
  }

  closeModal();
}

document.querySelector("#modal-close").addEventListener("click", closeModal);
modalOverlay.addEventListener("click", (event) => {
  if (event.target === modalOverlay) {
    closeModal();
  }
});

themeToggleButton.addEventListener("click", () => {
  const isDark = document.documentElement.classList.contains("dark");
  setTheme(isDark ? "light" : "dark");
});

document.addEventListener("click", (event) => {
  const navButton = event.target.closest(".nav-link");
  if (navButton) {
    loadSection(navButton.dataset.section);
    return;
  }

  const dropdownButton = event.target.closest("[data-dropdown-target]");

  if (dropdownButton) {
    const menuId = dropdownButton.dataset.dropdownTarget;
    const menu = document.getElementById(menuId);
    const shouldOpen = Boolean(menu?.hidden);

    closeAllDropdowns();

    if (menu) {
      menu.hidden = !shouldOpen;
    }

    return;
  }

  if (!event.target.closest(".dropdown")) {
    closeAllDropdowns();
  }

  const collapseTrigger = event.target.closest("[data-collapse-target]");
  if (collapseTrigger) {
    const targetId = collapseTrigger.dataset.collapseTarget;
    const target = document.getElementById(targetId);
    if (target) {
      toggleCollapse(target, collapseTrigger);
    }
  }

  const modalTrigger = event.target.closest("[data-modal-open]");
  if (modalTrigger) {
    const title = modalTrigger.dataset.modalTitle || "Detalle";
    const content = getModalContentFromTrigger(modalTrigger);
    openModal(title, content);
  }

  const resolveTrigger = event.target.closest("[data-mark-resolved]");
  if (resolveTrigger) {
    const row = resolveTrigger.closest("tr");
    if (row) {
      if (row.dataset.resolved === "true") {
        return;
      }

      markErrorAsResolved(row);
    }
  }

  const reopenTrigger = event.target.closest("[data-reopen-error]");
  if (reopenTrigger) {
    const row = reopenTrigger.closest("tr");
    if (row) {
      openReopenErrorModal(row);
    }
  }

  const reopenConfirmTrigger = event.target.closest("[data-reopen-confirm]");
  if (reopenConfirmTrigger) {
    const prioritySelect = document.getElementById("reopen-priority-select");
    const selectedPriority = prioritySelect?.value || "Medio";
    reopenErrorWithPriority(selectedPriority);
  }

  const promptClearTrigger = event.target.closest("[data-prompt-clear]");
  if (promptClearTrigger) {
    const promptKey = promptClearTrigger.dataset.promptKey;
    const inputNode = modalContent.querySelector(`[data-prompt-input][data-prompt-key="${promptKey}"]`);
    if (inputNode) {
      inputNode.value = "";
      inputNode.focus();
    }
  }

  const promptConfirmTrigger = event.target.closest("[data-prompt-confirm]");
  if (promptConfirmTrigger) {
    const promptKey = promptConfirmTrigger.dataset.promptKey;
    const inputNode = modalContent.querySelector(`[data-prompt-input][data-prompt-key="${promptKey}"]`);
    const promptTextNode = modalContent.querySelector(`[data-prompt-text][data-prompt-key="${promptKey}"]`);

    if (inputNode && promptTextNode) {
      const updatedPrompt = inputNode.value;
      agentPromptStore[promptKey] = updatedPrompt;
      promptTextNode.textContent = updatedPrompt;
    }
  }
});

renderSidebarMenu();
loadSavedTheme();
loadSection("dashboard");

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
  modalOverlay.classList.remove("flex");
  modalOverlay.classList.add("hidden");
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

      row.classList.add("opacity-60");
      row.dataset.resolved = "true";
      row.querySelector("td:last-child")?.insertAdjacentHTML(
        "beforeend",
        '<span class="ml-2 rounded-full bg-green-200 px-2 py-1 text-xs font-semibold text-green-800">Resuelto</span>'
      );
    }
  }
});

renderSidebarMenu();
loadSavedTheme();
loadSection("dashboard");

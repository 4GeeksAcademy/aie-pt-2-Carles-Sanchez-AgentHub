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
const navLinks = Array.from(document.querySelectorAll(".nav-link"));

const modalOverlay = document.querySelector("#modal-overlay");
const modalTitle = document.querySelector("#modal-title");
const modalContent = document.querySelector("#modal-content");

const themeToggleButton = document.querySelector("#theme-toggle");
const iconSun = document.querySelector("#icon-sun");
const iconMoon = document.querySelector("#icon-moon");
const themeLabel = document.querySelector("#theme-label");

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

  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  setTheme(prefersDark ? "dark" : "light");
}

async function loadSection(sectionId) {
  const section = sectionConfig[sectionId] || sectionConfig.dashboard;

  navLinks.forEach((link) => {
    link.classList.toggle("is-active", link.dataset.section === sectionId);
  });

  titleNode.textContent = section.title;
  contentNode.innerHTML = "<p class='p-4 text-sm'>Cargando contenido...</p>";

  try {
    const response = await fetch(section.file);
    if (!response.ok) {
      throw new Error("No se pudo cargar la seccion");
    }

    const markup = await response.text();
    contentNode.innerHTML = markup;

    // Reaplica el estado de tema tras inyectar vistas para mantener consistencia visual.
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

navLinks.forEach((button) => {
  button.addEventListener("click", () => {
    loadSection(button.dataset.section);
  });
});

document.addEventListener("click", (event) => {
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
      target.classList.toggle("hidden");
    }
  }

  const modalTrigger = event.target.closest("[data-modal-open]");
  if (modalTrigger) {
    const title = modalTrigger.dataset.modalTitle || "Detalle";
    const content = modalTrigger.dataset.modalContent || "Sin contenido";
    openModal(title, content);
  }

  const resolveTrigger = event.target.closest("[data-mark-resolved]");
  if (resolveTrigger) {
    const row = resolveTrigger.closest("tr");
    if (row) {
      row.classList.add("opacity-60");
      row.querySelector("td:last-child")?.insertAdjacentHTML(
        "beforeend",
        '<span class="ml-2 rounded-full bg-green-200 px-2 py-1 text-xs font-semibold text-green-800">Resuelto</span>'
      );
    }
  }
});

loadSavedTheme();
loadSection("dashboard");

let currentCourseContext = 'root'; // 'root', 'curso-1', o 'curso-2'

document.addEventListener('DOMContentLoaded', () => {
  setupWindowButtonsStyles();
  setupTransitionStyles();
  setupTypingStyles();
  setupSidebar();
  renderSidebar();
  setupSearch();
  setupGenericCloseButtons();

  const urlParams = new URLSearchParams(window.location.search);
  const idPractica = urlParams.get('id');
  const catPractica = urlParams.get('cat');

  if (idPractica) {
    renderSinglePractica(idPractica);
  } else {
    setupNavigation();
    setupHistoryNavigation();

    if (catPractica) {
      updateFolderIcons();
      navigateByCategory(catPractica, false);
    } else {
      const sectionPracticas = document.getElementById('practicas');
      const promptEl = document.getElementById('path-prompt');
      const viewRoot = document.getElementById('view-root');

      if (promptEl && viewRoot && sectionPracticas) {
        sectionPracticas.style.opacity = '0';
        sectionPracticas.style.transform = 'translateY(10px)';
        sectionPracticas.style.transition = 'opacity 0.4s ease-out, transform 0.4s ease-out';
        viewRoot.style.display = 'none';
        promptEl.textContent = '';

        animateHeroTerminal(() => {
          sectionPracticas.style.opacity = '1';
          sectionPracticas.style.transform = 'translateY(0)';

          setTimeout(() => {
            const prefix = `<span style="color: #4ade80;">pedrooliver@asir</span>:<span style="color: #60a5fa;">~/la_sectasir/practicas</span>$ `;
            typeCommand(promptEl, prefix, 'ls -la', 80, () => {
              viewRoot.style.display = 'flex';
              updateFolderIcons();
            });
          }, 200);
        });
      } else {
        updateFolderIcons();
      }
    }
  }
});

/* Evita que la página quede congelada o con elementos invisibles al volver atrás (bfcache) */
window.addEventListener('pageshow', () => {
  document.querySelectorAll('.circular-overlay').forEach(el => el.remove());
  document.querySelectorAll('.terminal-window').forEach(win => {
    win.classList.remove('minimize-animation', 'flip-out-next', 'flip-out-prev');
    win.style.opacity = '';
    win.style.transform = '';
  });
  document.querySelectorAll('a, .file-item-desktop').forEach(el => {
    if (el.style.opacity === '0') {
      el.style.opacity = '1';
      el.style.transform = '';
    }
  });
});

/* ==========================================================================
   TRANSICIONES DE VENTANA (GIRO 3D TIPO PÁGINA DE LIBRO)
   ========================================================================== */
function setupTransitionStyles() {
  if (!document.getElementById('estilos-flip-3d')) {
    const style = document.createElement('style');
    style.id = 'estilos-flip-3d';
    style.textContent = `
      .section .wrap { perspective: 1400px; }
      @keyframes flipOutNext {
        0% { transform: rotateY(0deg); opacity: 1; }
        100% { transform: rotateY(-90deg); opacity: 0; }
      }
      @keyframes flipInNext {
        0% { transform: rotateY(90deg); opacity: 0; }
        100% { transform: rotateY(0deg); opacity: 1; }
      }
      @keyframes flipOutPrev {
        0% { transform: rotateY(0deg); opacity: 1; }
        100% { transform: rotateY(90deg); opacity: 0; }
      }
      @keyframes flipInPrev {
        0% { transform: rotateY(-90deg); opacity: 0; }
        100% { transform: rotateY(0deg); opacity: 1; }
      }
      .flip-out-next { animation: flipOutNext 0.28s ease-in forwards; transform-origin: left center; }
      .flip-in-next  { animation: flipInNext 0.35s cubic-bezier(0.2, 0.8, 0.2, 1) forwards; transform-origin: right center; }
      .flip-out-prev { animation: flipOutPrev 0.28s ease-in forwards; transform-origin: right center; }
      .flip-in-prev  { animation: flipInPrev 0.35s cubic-bezier(0.2, 0.8, 0.2, 1) forwards; transform-origin: left center; }
    `;
    document.head.appendChild(style);
  }
}

window.openFileAnim = function(event, url) {
  if (event) event.preventDefault();
  window.location.href = url;
};

window.closeFileAnim = function(event, url) {
  if (event) event.preventDefault();
  const mainWin = document.querySelector('main .terminal-window, .section .terminal-window:not(.site-sidebar .terminal-window)');
  if (mainWin) {
    mainWin.classList.remove('maximize-animation', 'flip-in-next', 'flip-in-prev');
    mainWin.classList.add('minimize-animation');
    setTimeout(() => { window.location.href = url || '/'; }, 320);
  } else {
    window.location.href = url || '/';
  }
};

/* ==========================================================================
   ANIMACIÓN DE LA TERMINAL DE LA PORTADA
   ========================================================================== */
function animateHeroTerminal(onComplete) {
  const heroTerminal = document.querySelector('.hero .terminal-body');
  const heroWindow = document.querySelector('.hero .terminal-window');
  if (!heroTerminal || !heroWindow) return;

  heroTerminal.innerHTML = '';

  if (!document.getElementById('estilos-hero-terminal')) {
    const style = document.createElement('style');
    style.id = 'estilos-hero-terminal';
    style.textContent = `
      @keyframes slideInBottomLeft {
        0% { opacity: 0; transform: translate(-50px, 40px); }
        100% { opacity: 1; transform: translate(0, 0); }
      }
      .hero .terminal-window { opacity: 0; animation: slideInBottomLeft 0.6s cubic-bezier(0.2, 0.8, 0.2, 1) forwards; }
      .hero .terminal-titlebar .tb-dot { pointer-events: none !important; }
      .hero { padding-bottom: 20px !important; }
      #practicas { padding-top: 10px !important; }
    `;
    document.head.appendChild(style);
  }

  const promptHTML = `<span style="color: #4ade80;">pedrooliver@asir</span>:<span style="color: #60a5fa;">~/la_sectasir</span> <span style="color: #c084fc;">(main)</span>$ `;

  const sequence = [
    { type: 'cmd', text: 'whoami' },
    { type: 'out', text: 'Futuro Administrador de Sistemas en Red\n' },
    { type: 'cmd', text: 'cat sobre-mi.txt' },
    { type: 'out', text: 'Soy Pedro Oliver Pozo, estudiante del IES Gonzalo Nazareno y Futuro Administrador de Sistemas y Redes. &nbsp;[ <a href="/sobre-mi" style="color: var(--celeste);">leer más →</a> ]\n' },
    { type: 'cmd-infinite', text: 'Realizando Prácticas...' }
  ];

  let currentStep = 0;

  function processNextStep() {
    if (currentStep >= sequence.length) return;
    const step = sequence[currentStep];
    const lineDiv = document.createElement('div');
    lineDiv.className = 'line';
    lineDiv.style.marginBottom = '14px';
    heroTerminal.appendChild(lineDiv);

    if (step.type === 'cmd' || step.type === 'cmd-infinite') {
      lineDiv.innerHTML = promptHTML + ' <span class="cmd typing-text"></span><span class="blinking-cursor"></span>';
      const textEl = lineDiv.querySelector('.typing-text');
      const cursorEl = lineDiv.querySelector('.blinking-cursor');

      let charIdx = 0;
      function typeChar() {
        if (charIdx < step.text.length) {
          textEl.textContent += step.text.charAt(charIdx);
          charIdx++;
          setTimeout(typeChar, Math.random() * 20 + 15);
        } else {
          if (step.type === 'cmd') {
            cursorEl.style.display = 'none';
            currentStep++;
            setTimeout(processNextStep, 100);
          } else if (step.type === 'cmd-infinite') {
            if (onComplete) setTimeout(onComplete, 200);
          }
        }
      }
      setTimeout(typeChar, 150);
    } else if (step.type === 'out') {
      lineDiv.innerHTML = `<div style="color: var(--text-bright); line-height: 1.6;">${step.text}</div>`;
      currentStep++;
      setTimeout(processNextStep, 150);
    }
  }
  setTimeout(processNextStep, 500);
}

/* ==========================================================================
   SISTEMA DE NAVEGACIÓN JERÁRQUICA + HISTORIAL (ATRÁS / ADELANTE)
   ========================================================================== */
function setupNavigation() {
  const folders = document.querySelectorAll('.folder-btn');
  const btnBackFiles = document.getElementById('btn-back');
  const btnsBackToRoot = document.querySelectorAll('.btn-back-to-root');

  folders.forEach(btn => {
    btn.addEventListener('click', (e) => {
      const botonClicado = e.target.closest('.folder-btn');
      if (!botonClicado) return;
      const target = botonClicado.getAttribute('data-target');

      if (target === 'curso-1' || target === 'curso-2') {
        openCourse(target, true);
      } else {
        openDirectory(target, true);
      }
    });
  });

  if (btnBackFiles) btnBackFiles.addEventListener('click', closeDirectory);
  btnsBackToRoot.forEach(btn => btn.addEventListener('click', () => closeToRoot(true)));
}

function setupHistoryNavigation() {
  window.addEventListener('popstate', () => {
    const params = new URLSearchParams(window.location.search);
    const cat = params.get('cat');
    if (cat) {
      navigateByCategory(cat, false);
    } else {
      closeToRoot(false);
    }
  });
}

function navigateByCategory(cat, pushState = false) {
  const lower = cat.toLowerCase();
  if (lower === 'curso-1' || lower === '1asir') {
    openCourse('curso-1', pushState);
  } else if (lower === 'curso-2' || lower === '2asir') {
    openCourse('curso-2', pushState);
  } else {
    openDirectory(lower, pushState);
  }
}

function openCourse(courseId, pushState = true) {
  currentCourseContext = courseId;
  const viewRoot = document.getElementById('view-root');
  const viewC1 = document.getElementById('view-curso-1');
  const viewC2 = document.getElementById('view-curso-2');
  const viewFiles = document.getElementById('files-view');

  if (viewRoot) viewRoot.style.display = 'none';
  if (viewC1) viewC1.style.display = 'none';
  if (viewC2) viewC2.style.display = 'none';
  if (viewFiles) viewFiles.style.display = 'none';

  const dirName = courseId === 'curso-1' ? '1_asir' : '2_asir';
  const targetView = courseId === 'curso-1' ? viewC1 : viewC2;

  if (targetView) {
    targetView.style.display = 'block';
    targetView.classList.remove('folder-anim');
    void targetView.offsetWidth;
    targetView.classList.add('folder-anim');
  }

  const promptEl = document.getElementById('path-prompt');
  if (promptEl) {
    promptEl.textContent = '';
    const prefix = `<span style="color: #4ade80;">pedrooliver@asir</span>:<span style="color: #60a5fa;">~/la_sectasir/practicas/${dirName}</span>$ `;
    typeCommand(promptEl, prefix, 'ls -la', 30);
  }

  updateFolderIcons();
  if (pushState) {
    window.history.pushState({}, document.title, window.location.pathname + `?cat=${courseId}#practicas`);
  }
}

function closeToRoot(pushState = true) {
  currentCourseContext = 'root';
  const viewRoot = document.getElementById('view-root');
  const viewC1 = document.getElementById('view-curso-1');
  const viewC2 = document.getElementById('view-curso-2');
  const viewFiles = document.getElementById('files-view');

  if (viewC1) viewC1.style.display = 'none';
  if (viewC2) viewC2.style.display = 'none';
  if (viewFiles) viewFiles.style.display = 'none';

  if (viewRoot) {
    viewRoot.style.display = 'flex';
    viewRoot.classList.remove('folder-anim');
    void viewRoot.offsetWidth;
    viewRoot.classList.add('folder-anim');
  }

  const promptEl = document.getElementById('path-prompt');
  if (promptEl) {
    promptEl.textContent = '';
    const prefix = `<span style="color: #4ade80;">pedrooliver@asir</span>:<span style="color: #60a5fa;">~/la_sectasir/practicas</span>$ `;
    typeCommand(promptEl, prefix, 'ls -la', 30);
  }

  updateFolderIcons();
  if (pushState) {
    window.history.pushState({}, document.title, window.location.pathname + '#practicas');
  }
}

function openDirectory(categoria, pushState = true) {
  const viewRoot = document.getElementById('view-root');
  const viewC1 = document.getElementById('view-curso-1');
  const viewC2 = document.getElementById('view-curso-2');
  const viewFiles = document.getElementById('files-view');
  const btnBackFiles = document.getElementById('btn-back');

  const cat1 = ['gbdd', 'redes'];
  const cat2 = ['servicios', 'iaw', 'infraestructura', 'sad', 'abd', 'aso', 'proyecto'];

  let coursePath = '';
  if (cat1.includes(categoria.toLowerCase())) {
    currentCourseContext = 'curso-1'; coursePath = '/1_asir';
    if (btnBackFiles) btnBackFiles.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg> cd .. (volver a 1_asir)`;
  } else if (cat2.includes(categoria.toLowerCase())) {
    currentCourseContext = 'curso-2'; coursePath = '/2_asir';
    if (btnBackFiles) btnBackFiles.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg> cd .. (volver a 2_asir)`;
  } else {
    currentCourseContext = 'root';
    if (btnBackFiles) btnBackFiles.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg> cd .. (volver a /practicas)`;
  }

  if (viewRoot) viewRoot.style.display = 'none';
  if (viewC1) viewC1.style.display = 'none';
  if (viewC2) viewC2.style.display = 'none';

  if (viewFiles) {
    viewFiles.style.display = 'block';
    viewFiles.classList.remove('folder-anim');
    void viewFiles.offsetWidth;
    viewFiles.classList.add('folder-anim');
  }

  const dirName = categoria === 'todas' ? '' : `${coursePath}/${categoria.toLowerCase()}`;
  const promptEl = document.getElementById('path-prompt');
  if (promptEl) {
    promptEl.textContent = '';
    const prefix = `<span style="color: #4ade80;">pedrooliver@asir</span>:<span style="color: #60a5fa;">~/la_sectasir/practicas${dirName}</span>$ `;
    typeCommand(promptEl, prefix, 'ls -la', 30);
  }

  renderGrid(categoria);
  if (pushState) {
    window.history.pushState({}, document.title, window.location.pathname + `?cat=${categoria}#practicas`);
  }
}

function closeDirectory() {
  if (currentCourseContext === 'curso-1') openCourse('curso-1', true);
  else if (currentCourseContext === 'curso-2') openCourse('curso-2', true);
  else closeToRoot(true);
}

/* ==========================================================================
   ICONOS DE CARPETA
   ========================================================================== */
function updateFolderIcons() {
  const folders = document.querySelectorAll('.folder-btn');

  if (!document.getElementById('estilos-anim-carpetas')) {
    const style = document.createElement('style');
    style.id = 'estilos-anim-carpetas';
    style.textContent = `
      @keyframes folderEntrance { 0% { opacity: 0; transform: translateY(15px) scale(0.95); } 100% { opacity: 1; transform: translateY(0) scale(1); } }
      .folder-btn { opacity: 0; animation: folderEntrance 0.3s cubic-bezier(0.2, 0.8, 0.2, 1) forwards; }
      .folder-closed-shape { opacity: 1; transition: opacity 0.2s ease; }
      .folder-open-shape { opacity: 0; transition: opacity 0.2s ease; }
      .folder-paper-hover { opacity: 0; transform-origin: center bottom; transform: translateY(0); transition: all 0.35s cubic-bezier(0.34, 1.56, 0.64, 1); }
      .folder-btn.has-practices:hover svg { transform: scale(1.08) translateY(-4px); filter: drop-shadow(0 8px 12px rgba(96, 165, 250, 0.3)); }
      .folder-btn.has-practices:hover .folder-closed-shape { opacity: 0; }
      .folder-btn.has-practices:hover .folder-open-shape { opacity: 1; }
      .folder-btn.has-practices:hover .folder-paper-hover { opacity: 1; transform: translateY(calc(-11px - (var(--depth) * 3.5px))) scale(calc(1 - (var(--depth) * 0.05))); }
    `;
    document.head.appendChild(style);
  }

  folders.forEach((btn, index) => {
    const category = btn.getAttribute('data-target');
    const spanElement = btn.querySelector('span');
    const spanText = spanElement ? spanElement.innerText : category;
    btn.style.animationDelay = `${index * 0.08}s`;

    let count = 0; let isCourseFolder = false;
    if (typeof PRACTICAS !== 'undefined') {
      if (category === 'todas') count = PRACTICAS.length;
      else if (category === 'curso-1') { count = 2; isCourseFolder = true; }
      else if (category === 'curso-2') { count = 7; isCourseFolder = true; }
      else count = PRACTICAS.filter(p => p.categoria && p.categoria.toLowerCase() === category.toLowerCase()).length;
    }

    if (count > 0) {
      btn.classList.add('has-practices');
      const maxVisualPapers = Math.min(count, 5);
      let papersHTML = '';

      for (let i = maxVisualPapers - 1; i >= 0; i--) {
        if (isCourseFolder) {
          papersHTML += `<g class="folder-paper-hover" style="--depth: ${i}; transition-delay: ${0.03 * i}s;"><path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" fill="#93c5fd" transform="translate(5, 4) scale(0.6)"/></g>`;
        } else {
          papersHTML += `<g class="folder-paper-hover" style="--depth: ${i}; transition-delay: ${0.03 * i}s;"><rect x="4" y="2" width="16" height="14" rx="1" fill="#f8fafc" stroke="#cbd5e1" stroke-width="0.5"/><rect x="7" y="5" width="8" height="1" fill="#cbd5e1"/><rect x="7" y="8" width="10" height="1" fill="#cbd5e1"/><rect x="7" y="11" width="6" height="1" fill="#cbd5e1"/></g>`;
        }
      }

      btn.innerHTML = `
        <svg viewBox="0 0 24 24" width="64" height="64" style="overflow: visible;">
          <path class="folder-open-shape" d="M20 6h-8l-2-2H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" fill="#3b82f6" opacity="0.6"/>
          ${papersHTML}
          <path class="folder-open-shape" d="M2.01 19.5c0 .83.67 1.5 1.5 1.5h15.07c.64 0 1.19-.4 1.39-.99l2.88-8.52c.18-.53-.21-1.09-.76-1.09H4.17c-.64 0-1.19.4-1.39.99L2.01 19.5z" fill="#60a5fa"/>
          <path class="folder-closed-shape" d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" fill="#3b82f6"/>
        </svg>
        <span style="color: #f8fafc; margin-top: 8px;">${spanText}</span>
      `;
    } else {
      btn.classList.remove('has-practices');
      btn.innerHTML = `<svg viewBox="0 0 24 24" width="64" height="64" fill="#475569" style="overflow: visible;"><path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z"/></svg><span style="color: #64748b; margin-top: 8px;">${spanText}</span>`;
    }
  });
}

/* ==========================================================================
   ESTILOS Y TECLEO
   ========================================================================== */
function setupTypingStyles() {
  if (!document.getElementById('estilos-tipeo-terminal')) {
    const style = document.createElement('style');
    style.id = 'estilos-tipeo-terminal';
    style.textContent = `.blinking-cursor { display: inline-block; width: 8px; height: 1.1em; background-color: #4ade80; margin-left: 4px; vertical-align: middle; animation: blink 1s step-start infinite; } @keyframes blink { 50% { opacity: 0; } } .typing-text { white-space: pre-wrap; } #path-prompt::before, .section-tag::before { content: none !important; display: none !important; }`;
    document.head.appendChild(style);
  }
}

function typeCommand(element, prefixHTML, commandText, speed = 30, callback = null) {
  if (element.typeTimeout) clearTimeout(element.typeTimeout);
  element.innerHTML = prefixHTML + '<span class="typing-text"></span><span class="blinking-cursor"></span>';
  const textContainer = element.querySelector('.typing-text');
  let i = 0;
  function type() {
    if (i < commandText.length) {
      textContainer.textContent += commandText.charAt(i);
      i++;
      element.typeTimeout = setTimeout(type, speed);
    } else if (callback) {
      callback();
    }
  }
  type();
}

function typeTextSimple(element, text, speed = 20) {
  if (element.typeTimeout) clearTimeout(element.typeTimeout);
  element.innerHTML = '<span class="typing-text"></span><span class="blinking-cursor" style="width:6px; height:0.9em; background-color: currentColor;"></span>';
  const textContainer = element.querySelector('.typing-text');
  let i = 0;
  function type() {
    if (i < text.length) {
      textContainer.textContent += text.charAt(i);
      i++;
      element.typeTimeout = setTimeout(type, speed);
    }
  }
  type();
}

function setupWindowButtonsStyles() {
  if (!document.getElementById('estilos-botones-ventana')) {
    const isPractica = new URLSearchParams(window.location.search).has('id');
    const style = document.createElement('style');
    style.id = 'estilos-botones-ventana';
    style.textContent = `
      .terminal-titlebar .tb-dot, .panel-header .dot { display: flex !important; align-items: center; justify-content: center; transition: transform 0.2s cubic-bezier(0.25, 0.8, 0.25, 1); position: relative; }
      .terminal-titlebar .tb-dot.r::after, .panel-header .dot.red::after { content: '✕'; opacity: 0.65; color: rgba(0, 0, 0, 0.8); font-size: 8px; font-weight: 900; font-family: system-ui, -apple-system, sans-serif; position: absolute; pointer-events: none; }
      .terminal-titlebar .tb-dot.r:hover, .panel-header .dot.red:hover { transform: scale(1.3) !important; filter: brightness(1.2); z-index: 10; }
      ${isPractica ? `
        @keyframes gentle-pulse { 0% { box-shadow: 0 0 0 0 rgba(255,255,255,0.4); } 70% { box-shadow: 0 0 0 4px rgba(255,255,255,0); } 100% { box-shadow: 0 0 0 0 rgba(255,255,255,0); } }
        .terminal-titlebar .tb-dot.y, .panel-header .dot.yellow, .terminal-titlebar .tb-dot.g, .panel-header .dot.green { animation: gentle-pulse 2s infinite ease-in-out; }
        .terminal-titlebar .tb-dot.y::after, .panel-header .dot.yellow::after { content: '◄'; opacity: 0.65; color: rgba(0, 0, 0, 0.8); font-size: 7px; font-weight: 900; margin-right: 1px; position: absolute; pointer-events: none; }
        .terminal-titlebar .tb-dot.g::after, .panel-header .dot.green::after { content: '►'; opacity: 0.65; color: rgba(0, 0, 0, 0.8); font-size: 7px; font-weight: 900; margin-left: 1px; position: absolute; pointer-events: none; }
        .terminal-titlebar .tb-dot.y:hover, .panel-header .dot.yellow:hover, .terminal-titlebar .tb-dot.g:hover, .panel-header .dot.green:hover { transform: scale(1.3) !important; filter: brightness(1.2); z-index: 10; animation: none; }
      ` : ''}
    `;
    document.head.appendChild(style);
  }
}

/* ==========================================================================
   BUSCADOR
   ========================================================================== */
function setupSearch() {
  const sidebarToggle = document.getElementById('sidebar-toggle');
  if (sidebarToggle && !document.getElementById('search-toggle')) {
    const searchBtn = document.createElement('div');
    searchBtn.id = 'search-toggle'; searchBtn.title = "Buscar fichero (Ctrl+K)";
    searchBtn.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>`;
    sidebarToggle.parentNode.insertBefore(searchBtn, sidebarToggle);
  }
  if (!document.getElementById('search-modal')) {
    const modal = document.createElement('div'); modal.id = 'search-modal'; modal.className = 'search-modal';
    modal.innerHTML = `<div class="search-container"><div class="search-header"><span style="color: #4ade80;">pedrooliver@asir</span>:<span style="color: #60a5fa;">~</span>$ find . -name<input type="text" id="search-input" placeholder='"termino_a_buscar"...' autocomplete="off"></div><div id="search-results" class="search-results"></div></div>`;
    document.body.appendChild(modal);
  }
  const searchModal = document.getElementById('search-modal');
  const searchInput = document.getElementById('search-input');
  const searchResults = document.getElementById('search-results');
  const searchToggle = document.getElementById('search-toggle');
  let searchHistory = JSON.parse(localStorage.getItem('bash_history')) || [];
  let historyIndex = searchHistory.length;

  const openSearch = () => { searchModal.classList.add('active'); searchInput.value = ''; searchResults.innerHTML = ''; historyIndex = searchHistory.length; setTimeout(() => searchInput.focus(), 100); };
  const closeSearch = () => { searchModal.classList.remove('active'); searchInput.blur(); };
  if (searchToggle) searchToggle.addEventListener('click', openSearch);
  searchModal.addEventListener('click', (e) => { if (e.target === searchModal) closeSearch(); });

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); openSearch(); }
    if (e.key === 'Escape' && searchModal.classList.contains('active')) { closeSearch(); }
  });

  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault(); const val = searchInput.value.trim();
      if (val && searchHistory[searchHistory.length - 1] !== val) { searchHistory.push(val); if (searchHistory.length > 50) searchHistory.shift(); localStorage.setItem('bash_history', JSON.stringify(searchHistory)); }
      historyIndex = searchHistory.length; const firstResult = searchResults.querySelector('a'); if (firstResult) firstResult.click();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault(); if (searchHistory.length > 0 && historyIndex > 0) { historyIndex--; searchInput.value = searchHistory[historyIndex]; searchInput.dispatchEvent(new Event('input')); }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault(); if (historyIndex < searchHistory.length - 1) { historyIndex++; searchInput.value = searchHistory[historyIndex]; searchInput.dispatchEvent(new Event('input')); } else if (historyIndex === searchHistory.length - 1) { historyIndex++; searchInput.value = ''; searchInput.dispatchEvent(new Event('input')); }
    }
  });

  searchInput.addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase().trim();
    if (query.length < 2) { searchResults.innerHTML = ''; return; }
    let html = ''; const homePath = '/'; const pathPrefix = '/practicas/';
    const safeCatLabel = (typeof CATEGORIAS_LABEL !== 'undefined') ? CATEGORIAS_LABEL : { 'gbdd': 'Gestión de Bases de Datos', 'redes': 'Planificación y Admin. de Redes', 'servicios': 'Servicios de Red e Internet', 'iaw': 'Implantación de Aplicaciones Web', 'infraestructura': 'Infraestructura Virtual', 'sad': 'Seguridad y Alta Disponibilidad', 'abd': 'Administración de Bases de Datos', 'aso': 'Administración de Sistemas Operativos', 'proyecto': 'Proyecto Integrado' };
    const categoriasNombres = Object.keys(safeCatLabel);
    const matchesCat = categoriasNombres.filter(c => c.toLowerCase().startsWith(query) || safeCatLabel[c].toLowerCase().includes(query));

    matchesCat.forEach(cat => { html += `<a href="${homePath}?cat=${cat}#practicas" class="search-result-item"><svg class="search-result-icon" viewBox="0 0 24 24"><path d="M20 6h-8l-2-2H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" fill="#3b82f6"/></svg><div class="search-result-info"><span class="search-result-title">Directorio: ${safeCatLabel[cat]}</span><span class="search-result-path">cd ~/${cat}</span></div></a>`; });

    if (typeof PRACTICAS !== 'undefined') {
      const matchesPrac = PRACTICAS.filter(p => p.titulo.toLowerCase().includes(query) || (p.tags && p.tags.some(t => t.toLowerCase().includes(query))));
      matchesPrac.forEach(p => { const extension = p.extension || '.pdf'; const nombreArchivo = p.filename || p.id; html += `<a href="${pathPrefix}practica?id=${p.id}" class="search-result-item"><svg class="search-result-icon" viewBox="0 0 24 24" fill="#cbd5e1"><path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/></svg><div class="search-result-info"><span class="search-result-title">${p.titulo}</span><span class="search-result-path">~/${p.categoria}/${nombreArchivo}${extension}</span></div></a>`; });
    }

    if (html === '') html = '<div style="padding: 20px; color: #64748b; text-align: center; font-family: var(--mono);">0 coincidencias encontradas en el sistema.</div>';
    searchResults.innerHTML = html;
  });
}

/* ==========================================================================
   MENÚ LATERAL
   ========================================================================== */
function renderSidebar() {
  const sidebarNav = document.getElementById('sidebar-nav');
  if (!sidebarNav || typeof PRACTICAS === 'undefined') return;
  const pathPrefix = '/practicas/'; const homePath = '/';
  let html = `<div class="line" style="margin-bottom: 16px; border-bottom: 1px solid #1e293b; padding-bottom: 12px;"><a href="${homePath}" style="color: #60a5fa; text-decoration: none; font-family: var(--mono); font-size: 0.9rem; font-weight: bold;" onmouseover="this.style.color='#93c5fd'" onmouseout="this.style.color='#60a5fa'">cd ~/la_sectasir (inicio)</a></div>`;
  const categorias = {};
  PRACTICAS.forEach(p => { const cat = p.categoria ? p.categoria.toLowerCase() : 'otras'; if (!categorias[cat]) categorias[cat] = []; categorias[cat].push(p); });
  const cat1ASIR = ['gbdd', 'redes']; const cat2ASIR = ['servicios', 'iaw', 'infraestructura', 'sad', 'abd', 'aso', 'proyecto']; const nombreVisible = { 'gbdd': 'GBDD', 'redes': 'REDES', 'servicios': 'SERVICIOS', 'iaw': 'IAW', 'infraestructura': 'IV', 'sad': 'SAD', 'abd': 'ABD', 'aso': 'ASO', 'proyecto': 'PROYECTO' };

  if (cat1ASIR.some(cat => categorias[cat] && categorias[cat].length > 0)) {
    html += `<div style="color: #94a3b8; margin-top: 16px; margin-bottom: 8px; font-family: var(--mono); font-size: 0.75rem; letter-spacing: 1px; text-transform: uppercase;">-- 1º ASIR --</div>`;
    cat1ASIR.forEach(cat => { if (categorias[cat] && categorias[cat].length > 0) { html += `<div style="color: #4ade80; margin-bottom: 6px; font-family: var(--mono); font-size: 0.85rem; font-weight: 600;">cd /${nombreVisible[cat]}</div>`; categorias[cat].forEach(p => { const nombreArchivo = p.filename || p.id; html += `<div class="line" style="margin-bottom: 8px; padding-left: 12px;"><a href="${pathPrefix}practica?id=${p.id}" style="color: #cbd5e1; text-decoration: none; font-family: var(--mono); font-size: 0.85rem;" onmouseover="this.style.color='#f8fafc'" onmouseout="this.style.color='#cbd5e1'">cat ${nombreArchivo}.md</a></div>`; }); } });
  }

  if (cat2ASIR.some(cat => categorias[cat] && categorias[cat].length > 0)) {
    html += `<div style="color: #94a3b8; margin-top: 20px; margin-bottom: 8px; font-family: var(--mono); font-size: 0.75rem; letter-spacing: 1px; text-transform: uppercase;">-- 2º ASIR --</div>`;
    cat2ASIR.forEach(cat => { if (categorias[cat] && categorias[cat].length > 0) { html += `<div style="color: #4ade80; margin-bottom: 6px; font-family: var(--mono); font-size: 0.85rem; font-weight: 600;">cd /${nombreVisible[cat]}</div>`; categorias[cat].forEach(p => { const nombreArchivo = p.filename || p.id; html += `<div class="line" style="margin-bottom: 8px; padding-left: 12px;"><a href="${pathPrefix}practica?id=${p.id}" style="color: #cbd5e1; text-decoration: none; font-family: var(--mono); font-size: 0.85rem;" onmouseover="this.style.color='#f8fafc'" onmouseout="this.style.color='#cbd5e1'">cat ${nombreArchivo}.md</a></div>`; }); } });
  }
  sidebarNav.innerHTML = html;
}

function setupSidebar() {
  const toggleBtn = document.getElementById('sidebar-toggle'); const sidebar = document.querySelector('.site-sidebar');
  if (toggleBtn && sidebar) {
    toggleBtn.addEventListener('click', () => { sidebar.classList.toggle('open'); sidebar.classList.toggle('active'); });
    const closeSidebarBtn = sidebar.querySelector('.terminal-titlebar .tb-dot.r');
    if (closeSidebarBtn) {
      closeSidebarBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        sidebar.classList.remove('open');
        sidebar.classList.remove('active');
      });
    }
  }
}

/* ==========================================================================
   VISUALIZACIÓN DE ARCHIVOS TIPO ESCRITORIO
   ========================================================================== */
function renderGrid(filtro) {
  const grid = document.getElementById('practice-grid');
  if (!grid || typeof PRACTICAS === 'undefined') return;
  grid.innerHTML = '';
  const datosFiltrados = filtro === 'todas' ? PRACTICAS : PRACTICAS.filter(p => p.categoria && p.categoria.toLowerCase() === filtro.toLowerCase());

  if (datosFiltrados.length === 0) { grid.innerHTML = '<div class="loading-state">El directorio está vacío...</div>'; return; }

  if (!document.getElementById('estilos-archivos-grid')) {
    const styleG = document.createElement('style'); styleG.id = 'estilos-archivos-grid';
    styleG.textContent = `.file-item-desktop { display: flex; flex-direction: column; align-items: center; justify-content: flex-start; width: 100px; text-decoration: none; gap: 10px; padding: 10px; border-radius: 8px; transition: all 0.2s ease; } .file-item-desktop:hover { background: rgba(255,255,255,0.05); transform: translateY(-4px); } .file-icon-svg { transition: transform 0.2s ease; } .file-item-desktop:hover .file-icon-svg { transform: scale(1.1); } .file-name-desktop { color: #cbd5e1; font-family: var(--mono); font-size: 0.8rem; text-align: center; word-wrap: break-word; word-break: break-word; line-height: 1.3; transition: color 0.2s; } .file-item-desktop:hover .file-name-desktop { color: #f8fafc; }`;
    document.head.appendChild(styleG);
  }

  grid.style.display = 'flex'; grid.style.flexWrap = 'wrap'; grid.style.gap = '24px';
  let html = '';

  datosFiltrados.forEach(p => {
    const nombreArchivo = p.filename || p.id; const extension = p.extension || '.pdf';
    html += `
      <a href="/practicas/practica?id=${p.id}" class="file-item-desktop">
        <svg class="file-icon-svg" viewBox="0 0 24 24" width="60" height="60">
          <path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6z" fill="#e2e8f0"/>
          <path d="M13 2v6h6L13 2z" fill="#cbd5e1"/>
          <path d="M8 12h8v1H8zm0 3h8v1H8zm0 3h5v1H8z" fill="#94a3b8"/>
        </svg>
        <span class="file-name-desktop">${nombreArchivo}${extension}</span>
      </a>
    `;
  });
  grid.innerHTML = html;
}

/* ==========================================================================
   PRÁCTICA INDIVIDUAL + GIRO 3D + CIERRE ANIMADO
   ========================================================================== */
function renderSinglePractica(id) {
  if (typeof PRACTICAS === 'undefined') return;
  const currentIndex = PRACTICAS.findIndex(p => p.id === id);
  const practica = currentIndex !== -1 ? PRACTICAS[currentIndex] : null;

  if (!practica) {
    const container = document.querySelector('main') || document.body;
    container.innerHTML = '<div style="text-align:center; padding: 100px 20px;"><h1 style="color:#ef4444;">Error 404</h1><p>El fichero solicitado no existe en el sistema.</p><a href="/" style="color:#60a5fa; text-decoration:none;">cd .. (volver al inicio)</a></div>';
    return;
  }

  document.title = practica.titulo + " — La SectASIR";
  const tituloEl = document.getElementById('practica-titulo');
  const contenidoEl = document.getElementById('practica-contenido');
  const fechaEl = document.getElementById('practica-fecha');
  const tagsEl = document.getElementById('practica-tags');

  if (tituloEl) typeTextSimple(tituloEl, practica.titulo, 20);
  if (contenidoEl) contenidoEl.innerHTML = practica.contenidoHTML;

  const nombreReal = practica.filename || practica.id;
  const extensionReal = practica.extension || '.md';
  document.querySelectorAll('.terminal-titlebar').forEach(tb => {
    tb.querySelectorAll('span, div').forEach(span => {
      if (span.textContent.toLowerCase().includes('cat ')) {
        typeTextSimple(span, `cat ${nombreReal}${extensionReal}`, 30);
      }
    });
  });

  if (fechaEl && practica.fecha) fechaEl.innerHTML = practica.fecha;
  if (tagsEl && practica.tags) tagsEl.innerHTML = practica.tags.map(t => `<span class="stack-tag">${t}</span>`).join('');

  const safeCategory = practica.categoria ? practica.categoria.toLowerCase() : 'todas';
  const urlRetorno = `/?cat=${safeCategory}#practicas`;
  const mainWin = document.querySelector('main .terminal-window, .section .terminal-window:not(.site-sidebar .terminal-window)');

  // Animación de entrada: giro 3D si viene de anterior/siguiente, o maximizar si viene de carpeta
  const flipDir = sessionStorage.getItem('pageFlipDir');
  sessionStorage.removeItem('pageFlipDir');
  if (mainWin) {
    if (flipDir === 'next') mainWin.classList.add('flip-in-next');
    else if (flipDir === 'prev') mainWin.classList.add('flip-in-prev');
    else mainWin.classList.add('maximize-animation');
  }

  // Botón Rojo (Cerrar con animación de minimizar)
  const closeBtns = document.querySelectorAll('#close-terminal-btn, .terminal-window .tb-dot.r, .terminal-window .dot.red');
  const btnBack = document.getElementById('btn-back-to-folder');

  function closePractica(e) {
    if (e) e.preventDefault();
    if (typeof window.limpiarIndiceFlotante === 'function') window.limpiarIndiceFlotante();
    if (mainWin) {
      mainWin.classList.remove('maximize-animation', 'flip-in-next', 'flip-in-prev');
      mainWin.classList.add('minimize-animation');
      setTimeout(() => { window.location.href = urlRetorno; }, 320);
    } else {
      window.location.href = urlRetorno;
    }
  }

  closeBtns.forEach(btn => {
    if (btn.closest('.site-sidebar')) return;
    btn.title = "Cerrar práctica";
    btn.style.cursor = 'pointer';
    btn.addEventListener('click', closePractica);
  });
  if (btnBack) {
    btnBack.href = urlRetorno;
    btnBack.addEventListener('click', closePractica);
  }

  // Botones Amarillo (Anterior) y Verde (Siguiente) con giro 3D
  const prevIndex = (currentIndex - 1 + PRACTICAS.length) % PRACTICAS.length;
  const nextIndex = (currentIndex + 1) % PRACTICAS.length;
  const prevPractica = PRACTICAS[prevIndex];
  const nextPractica = PRACTICAS[nextIndex];

  const prevBtns = document.querySelectorAll('.terminal-window .tb-dot.y, .terminal-window .dot.yellow');
  const nextBtns = document.querySelectorAll('.terminal-window .tb-dot.g, .terminal-window .dot.green');

  prevBtns.forEach(btn => {
    if (btn.closest('.site-sidebar')) return;
    btn.title = `Anterior: ${prevPractica.titulo}`;
    btn.style.cursor = 'pointer';
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      sessionStorage.setItem('pageFlipDir', 'prev');
      if (mainWin) {
        mainWin.classList.remove('maximize-animation', 'flip-in-next', 'flip-in-prev');
        mainWin.classList.add('flip-out-prev');
        setTimeout(() => { window.location.href = `/practicas/practica?id=${prevPractica.id}`; }, 260);
      } else {
        window.location.href = `/practicas/practica?id=${prevPractica.id}`;
      }
    });
  });

  nextBtns.forEach(btn => {
    if (btn.closest('.site-sidebar')) return;
    btn.title = `Siguiente: ${nextPractica.titulo}`;
    btn.style.cursor = 'pointer';
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      sessionStorage.setItem('pageFlipDir', 'next');
      if (mainWin) {
        mainWin.classList.remove('maximize-animation', 'flip-in-next', 'flip-in-prev');
        mainWin.classList.add('flip-out-next');
        setTimeout(() => { window.location.href = `/practicas/practica?id=${nextPractica.id}`; }, 260);
      } else {
        window.location.href = `/practicas/practica?id=${nextPractica.id}`;
      }
    });
  });
}

function setupGenericCloseButtons() {
  const params = new URLSearchParams(window.location.search);
  if (params.get('id')) return;

  const genericCloseBtns = document.querySelectorAll('#close-terminal-btn, .terminal-window .tb-dot.r, .terminal-window .dot.red');
  const homePath = '/';

  genericCloseBtns.forEach(closeBtn => {
    if (closeBtn.closest('.hero') || closeBtn.closest('.site-sidebar')) return;
    if (closeBtn.dataset.closeBound) return;
    closeBtn.dataset.closeBound = 'true';
    closeBtn.style.cursor = 'pointer';
    closeBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const win = closeBtn.closest('.terminal-window');
      if (win) {
        win.classList.add('minimize-animation');
        setTimeout(() => { window.location.href = homePath; }, 320);
      } else {
        window.location.href = homePath;
      }
    });
  });
}
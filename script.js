const API_BASE = (window.BLACKSUN_API_URL || '').replace(/\/$/, '');
const state = {
  portfolio: null,
  filter: 'All',
  selectedProject: 0,
  auth: null,
  user: null,
  authSdk: null,
  firebaseConfig: null,
  adminConfigured: false,
  motionInitialized: false
};

const projectMenu = document.getElementById('project-menu');
const projectPanel = document.getElementById('project-panel');
const filterMenu = document.getElementById('project-filters');
const navProjectList = document.getElementById('nav-project-list');
let projectTilePreviewObserver;
const accountDialog = document.getElementById('account-dialog');
const accountStatus = document.getElementById('account-status');
const accountForm = document.getElementById('account-form');
const adminDashboard = document.getElementById('admin-dashboard');
const adminEditor = document.getElementById('portfolio-editor');
const adminStatus = document.getElementById('admin-status');
const portraitTransform = document.getElementById('portrait-transform');
const portraitFragmentLayer = document.querySelector('.portrait-fragments');
const REVEAL_CONFIG = Object.freeze({
  imageUrl: 'assets/black-sun-abstract.png',
  desktopRadius: 180,
  tabletRadius: 145,
  mobileRadius: 125,
  edgeStart: 0.62,
  edgeMidpoint: 0.84,
  smoothing: 0.2,
  idleDelay: 1100,
  touchReleaseDelay: 280,
  maxPixelRatio: 2
});

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

function safeUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
}

function safeAssetPath(value) {
  const assetPath = String(value ?? '');
  return /^assets\/[a-z0-9][a-z0-9._/-]*$/i.test(assetPath) && !assetPath.split('/').includes('..')
    ? assetPath
    : '';
}

function projectArtworkDataUri(project) {
  const palettes = {
    'break-app': ['#ff9b65', '#ffd46d', 'FOOD · DELIVERY'],
    artisanlink: ['#57d5c1', '#b9f177', 'LOCAL SERVICES'],
    'gaming-africa': ['#e86dff', '#64e6ff', 'AFRICAN GAMING'],
    '3d-bounce': ['#5d9bff', '#75f4e3', '3D ARCADE'],
    'portfolio-website': ['#f1ae62', '#ffec9a', 'CREATIVE PORTFOLIO'],
    'ts-bank': ['#52d3a2', '#9dffd6', 'DIGITAL BANKING'],
    'student-management-system': ['#7aa7ff', '#c4d7ff', 'EDUCATION'],
    'velnut-luxury-page': ['#e8ae63', '#f7e1a3', 'LUXURY COMMERCE'],
    'jumia-inventory': ['#ff784f', '#ffc066', 'INVENTORY'],
    'student-profile-api': ['#83aaff', '#7fe5e0', 'STUDENT PROFILES'],
    'codepen-gblwxwy': ['#9a82ff', '#f0a3ff', 'FRONT-END STUDY'],
    'codepen-lebjpeq': ['#5cc9ee', '#b3f2a4', 'FRONT-END STUDY']
  };
  const [accent, highlight, label] = palettes[project.id] || ['#70c9ff', '#bbff53', 'PROJECT CONCEPT'];
  const motifs = {
    'break-app': `<circle r="43" fill="#08111a"/><path d="m-28 22 53-48 18 68Z" fill="${highlight}"/><circle cx="-4" cy="5" r="5" fill="${accent}"/><circle cx="20" cy="22" r="5" fill="${accent}"/>`,
    artisanlink: `<path d="M-35-27h40l21 21-45 45-21-21Z" fill="${highlight}"/><path d="m-16-5 25 25m-3-47 20 20" fill="none" stroke="#08111a" stroke-linecap="round" stroke-width="9"/><circle cx="13" cy="-17" r="11" fill="${accent}"/>`,
    'gaming-africa': `<path d="M-51-8q3-24 23-22h56q20 0 23 22l6 34q2 15-12 15-8 0-16-13H-29q-8 13-16 13-14 0-12-15Z" fill="#08111a"/><path d="M-32-8v27m-13-13h26" stroke="${highlight}" stroke-linecap="round" stroke-width="7"/><circle cx="29" cy="-4" r="7" fill="${accent}"/><circle cx="43" cy="10" r="7" fill="${highlight}"/>`,
    '3d-bounce': `<circle r="39" fill="${highlight}"/><path d="M-36 13q31-45 72-21M-25 30q26-16 55-4M2-38q-17 36 2 76" fill="none" stroke="#08111a" stroke-linecap="round" stroke-width="6"/><circle cx="17" cy="-18" r="8" fill="#fff" fill-opacity=".72"/>`,
    'portfolio-website': `<circle r="17" fill="${highlight}"/><path d="M0-51v18m0 66v18m-51-51h18m66 0h18m-87-36 13 13m46 46 13 13m0-72L23-23m-46 46-13 13" stroke="${highlight}" stroke-linecap="round" stroke-width="8"/><circle r="36" fill="none" stroke="${accent}" stroke-width="5"/>`,
    'ts-bank': `<rect x="-47" y="-31" width="94" height="62" rx="11" fill="#08111a"/><path d="M-46-10h92" stroke="${highlight}" stroke-width="7"/><rect x="-31" y="2" width="21" height="16" rx="4" fill="${accent}"/><path d="M14 12h17" stroke="#fff" stroke-linecap="round" stroke-width="5"/>`,
    'student-management-system': `<path d="M0-34q-21-13-43-4v68q23-9 43 4 20-13 43-4v-68Q20-47 0-34Z" fill="#08111a" stroke="${highlight}" stroke-width="5" stroke-linejoin="round"/><path d="M0-33v63m-30-45h16m-16 14h16m28-14h16m-16 14h16" stroke="${accent}" stroke-linecap="round" stroke-width="5"/>`,
    'velnut-luxury-page': `<path d="M-34-30h68l-6 69h-56Z" fill="${highlight}"/><path d="M-30-18h60v12h-60Z" fill="#08111a"/><path d="M-17 12q-4-12 8-17 8-4 14 2 10-9 18 0 9 10 0 20L5 39-12 20q-5-3-5-8Z" fill="${accent}"/>`,
    'jumia-inventory': `<path d="m0-45 42 23v48L0 49l-42-23v-48Z" fill="${highlight}"/><path d="M-42-22 0 2l42-24M0 2v47M-20-34l42 24" fill="none" stroke="#08111a" stroke-linejoin="round" stroke-width="6"/>`,
    'student-profile-api': `<path d="m-48-9 48-27 48 27-48 27Z" fill="${highlight}"/><path d="M-27 3v18q27 21 54 0V3M48-9v28" fill="none" stroke="#08111a" stroke-linejoin="round" stroke-width="7"/><circle cx="48" cy="29" r="6" fill="${accent}"/>`,
    'codepen-gblwxwy': `<path d="m-22-31-28 31 28 31m44-62 28 31-28 31M7-39l-14 78" fill="none" stroke="${highlight}" stroke-linecap="round" stroke-linejoin="round" stroke-width="9"/>`,
    'codepen-lebjpeq': `<path d="m0-47 42 24v47L0 48l-42-24v-47Z" fill="${accent}" fill-opacity=".82"/><path d="M-42-23 0 1l42-24M0 1v47m-21-60v24M21-35v24" fill="none" stroke="${highlight}" stroke-linejoin="round" stroke-width="5"/>`
  };
  const motif = motifs[project.id] || `<path d="m-24 1 17 17 35-39" fill="none" stroke="${highlight}" stroke-linecap="round" stroke-linejoin="round" stroke-width="9"/>`;
  const title = escapeHtml(project.name || 'Project');
  const category = escapeHtml(project.category || 'Portfolio project');
  const artwork = `
    <svg xmlns="http://www.w3.org/2000/svg" width="640" height="380" viewBox="0 0 640 380">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop stop-color="#172233"/><stop offset="1" stop-color="#070b12"/>
        </linearGradient>
        <radialGradient id="glow">
          <stop stop-color="${accent}" stop-opacity=".42"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="form" x1="0" y1="0" x2="1" y2="1">
          <stop stop-color="${highlight}"/><stop offset="1" stop-color="${accent}"/>
        </linearGradient>
      </defs>
      <rect width="640" height="380" fill="url(#bg)"/>
      <path d="M0 312 190 190l96 59 134-156 220 159v128H0Z" fill="${accent}" opacity=".055"/>
      <circle cx="460" cy="145" r="205" fill="url(#glow)"/>
      <g fill="none" stroke="#dce8f8" stroke-opacity=".09">
        <path d="M32 80h576M32 120h576M32 160h576M32 200h576M32 240h576M32 280h576"/>
        <path d="M80 48v284M128 48v284M176 48v284M224 48v284M272 48v284M320 48v284M368 48v284M416 48v284M464 48v284M512 48v284M560 48v284"/>
      </g>
      <text x="34" y="38" fill="#d9e8f4" fill-opacity=".72" font-family="Arial,sans-serif" font-size="12" font-weight="700" letter-spacing="3">BLACKSUN · ORIGINAL ARTWORK</text>
      <g transform="translate(405 169)">
        <circle r="91" fill="${accent}" fill-opacity=".12" stroke="${accent}" stroke-opacity=".52" stroke-width="2"/>
        <circle r="67" fill="none" stroke="${highlight}" stroke-opacity=".34"/>
        <path d="M0-57 50-28 43 31 0 57-43 31-50-28Z" fill="url(#form)" fill-opacity=".88"/>
        ${motif}
        <circle cx="67" cy="-57" r="9" fill="${highlight}"/>
        <circle cx="-72" cy="47" r="6" fill="${accent}"/>
      </g>
      <path d="M280 238c36-2 51-38 85-53s49 6 80 1" fill="none" stroke="url(#form)" stroke-linecap="round" stroke-width="3" opacity=".8"/>
      <circle cx="300" cy="237" r="7" fill="${highlight}"/>
      <circle cx="363" cy="196" r="5" fill="${accent}"/>
      <rect x="34" y="283" width="572" height="64" rx="14" fill="#08101a" fill-opacity=".82" stroke="#ffffff" stroke-opacity=".11"/>
      <text x="54" y="307" fill="${highlight}" font-family="Arial,sans-serif" font-size="11" font-weight="700" letter-spacing="2">${label}</text>
      <text x="54" y="333" fill="#f3f6fb" font-family="Arial,sans-serif" font-size="21" font-weight="700" textLength="520" lengthAdjust="spacingAndGlyphs">${title}</text>
      <text x="586" y="306" text-anchor="end" fill="#aebdce" font-family="Arial,sans-serif" font-size="10">${category}</text>
    </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(artwork)}`;
}

function apiUrl(path) {
  return `${API_BASE}${path}`;
}

function orderedProjects() {
  return (state.portfolio?.projects || [])
    .map((project, index) => ({
      project,
      index,
      order: Number.isFinite(project.menuOrder) ? project.menuOrder : index + 1
    }))
    .sort((a, b) => a.order - b.order || a.index - b.index)
    .map(({ project }) => project);
}

async function request(path, options = {}) {
  const response = await fetch(apiUrl(path), options);
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(result.error || `Request failed (${response.status}).`);
    error.status = response.status;
    error.result = result;
    throw error;
  }
  return result;
}

function selectedProjects() {
  const allProjects = orderedProjects();
  return state.filter === 'All'
    ? allProjects
    : allProjects.filter((project) => project.category === state.filter);
}

function renderNavigationProjects() {
  const projects = orderedProjects();
  navProjectList.innerHTML = projects.map((project) => `
    <a href="#projects" data-project-id="${escapeHtml(project.id)}">${escapeHtml(project.name)}</a>
  `).join('');
  navProjectList.querySelectorAll('[data-project-id]').forEach((link) => {
    link.addEventListener('click', () => selectProjectById(link.dataset.projectId));
  });
}

function renderFilters() {
  const categories = ['All', ...new Set((state.portfolio?.projects || []).map((project) => project.category))];
  filterMenu.innerHTML = categories.map((category) => `
    <button type="button" class="filter-button ${category === state.filter ? 'active' : ''}" aria-pressed="${category === state.filter}" data-filter="${escapeHtml(category)}">
      ${escapeHtml(category)}
    </button>
  `).join('');
  filterMenu.querySelectorAll('[data-filter]').forEach((button) => {
    button.addEventListener('click', () => {
      state.filter = button.dataset.filter;
      state.selectedProject = 0;
      renderProjects();
    });
  });
}

function renderProjects() {
  const projects = selectedProjects();
  if (!projects.length) {
    projectMenu.innerHTML = '<p class="empty-projects">No projects in this category yet.</p>';
    projectPanel.innerHTML = '';
    renderFilters();
    return;
  }

  state.selectedProject = Math.max(0, Math.min(state.selectedProject, projects.length - 1));
  projectMenu.innerHTML = projects.map((project, index) => {
    const selected = index === state.selectedProject;
    const repoUrl = safeUrl(project.repoUrl);
    const coverImage = safeAssetPath(project.coverImage) || projectArtworkDataUri(project);
    const previewUrl = safeUrl(project.previewUrl || (project.status === 'Live' ? project.href : ''));
    const canEmbedPreview = previewUrl && project.previewMode !== 'illustration';
    return `
      <article class="project-tile ${selected ? 'selected' : ''}" style="--tile-index:${index}">
        <span class="tile-art has-image" aria-hidden="true">
          <img src="${coverImage}" alt="">
          ${canEmbedPreview ? `<iframe data-preview-src="${previewUrl}" title="${escapeHtml(project.name)} ${project.status === 'Live' ? 'live site' : 'project'} thumbnail" loading="lazy" tabindex="-1" aria-hidden="true" sandbox="allow-forms allow-scripts allow-same-origin" referrerpolicy="strict-origin-when-cross-origin"></iframe>` : ''}
        </span>
        <button type="button" class="project-tile-select" data-project-index="${index}" aria-pressed="${selected}" aria-label="Show ${escapeHtml(project.name)}">
          <span class="tile-category">${escapeHtml(project.category)}</span>
          <span class="tile-title">${escapeHtml(project.name)}</span>
          <span class="status-tag status-${escapeHtml(String(project.status).toLowerCase().replace(/[^a-z]+/g, '-'))}">${escapeHtml(project.status)}</span>
          ${repoUrl ? '<span class="repo-hint">' + BRAND_SVGS.github + ' GitHub repo</span>' : ''}
        </button>
      </article>
    `;
  }).join('');

  projectTilePreviewObserver?.disconnect();
  const tilePreviewFrames = projectMenu.querySelectorAll('iframe[data-preview-src]');
  if ('IntersectionObserver' in window) {
    projectTilePreviewObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const frame = entry.target;
        frame.src = frame.dataset.previewSrc;
        delete frame.dataset.previewSrc;
        observer.unobserve(frame);
      });
    }, { root: projectMenu, rootMargin: '0px 400px' });
    tilePreviewFrames.forEach((frame) => projectTilePreviewObserver.observe(frame));
  } else {
    tilePreviewFrames.forEach((frame) => {
      frame.src = frame.dataset.previewSrc;
      delete frame.dataset.previewSrc;
    });
  }

  projectMenu.querySelectorAll('.project-tile-select[data-project-index]').forEach((button) => {
    button.addEventListener('click', () => {
      state.selectedProject = Number(button.dataset.projectIndex);
      renderProjects();
      const nextButton = projectMenu.querySelector(`.project-tile-select[data-project-index="${state.selectedProject}"]`);
      nextButton?.focus();
      nextButton?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    });
  });
  projectMenu.querySelectorAll('.project-tile').forEach((tile) => {
    tile.addEventListener('click', (event) => {
      if (event.target.closest('.project-tile-select')) return;
      tile.querySelector('.project-tile-select')?.click();
    });
  });

  renderProjectDetails(projects[state.selectedProject]);
  renderFilters();
}

function renderProjectDetails(project) {
  const liveUrl = safeUrl(project.href);
  const previewUrl = safeUrl(project.previewUrl || (project.status === 'Live' ? project.href : ''));
  const repoUrl = safeUrl(project.repoUrl);
  const coverImage = safeAssetPath(project.coverImage) || projectArtworkDataUri(project);
  const previewMarkup = project.previewMode === 'illustration' && coverImage
    ? `
      <div class="project-preview">
        <div class="preview-heading"><span>CONCEPT ARTWORK</span>${liveUrl ? `<a href="${liveUrl}" target="_blank" rel="noopener noreferrer">${project.status === 'Live' ? 'Open live project ↗' : 'Check project link ↗'}</a>` : ''}</div>
        <figure class="project-preview-art">
          <img src="${coverImage}" alt="Original concept artwork for ${escapeHtml(project.name)}">
          <figcaption>Original portfolio artwork — not a screenshot of the running application.</figcaption>
        </figure>
      </div>
    `
    : previewUrl
      ? `
        <div class="project-preview">
          <div class="preview-heading"><span>${project.status === 'Live' ? 'LIVE WEBSITE PREVIEW' : 'PROJECT PREVIEW'}</span><a href="${previewUrl}" target="_blank" rel="noopener noreferrer">Open in new tab ↗</a></div>
          <iframe src="${previewUrl}" title="${escapeHtml(project.name)} project preview" loading="lazy" sandbox="allow-forms allow-scripts allow-same-origin" referrerpolicy="strict-origin-when-cross-origin"></iframe>
        </div>
      `
      : `
        <div class="project-preview">
          <div class="preview-heading"><span>CONCEPT ARTWORK</span></div>
          <figure class="project-preview-art">
            <img src="${coverImage}" alt="Original concept artwork for ${escapeHtml(project.name)}">
            <figcaption>Original portfolio artwork — not a screenshot of the running application.</figcaption>
          </figure>
        </div>
      `;
  const tech = Array.isArray(project.tech) ? project.tech : [];
  projectPanel.innerHTML = `
    <div class="project-detail-copy">
      <div class="project-header">
        <div>
          <p class="eyebrow">${escapeHtml(project.category)}</p>
          <h3>${escapeHtml(project.name)}</h3>
        </div>
        <span class="status-tag status-${escapeHtml(String(project.status).toLowerCase().replace(/[^a-z]+/g, '-'))}">${escapeHtml(project.status)}</span>
      </div>
      <p>${escapeHtml(project.description)}</p>
      <div class="project-tags">${tech.map((item) => `<span class="project-tech">${brandIconMarkup(item)}<span>${escapeHtml(item)}</span></span>`).join('')}</div>
      <div class="project-card-actions">
        ${liveUrl ? `<a class="primary" href="${liveUrl}" target="_blank" rel="noopener noreferrer">${project.status === 'Live' ? 'Live preview' : 'View staging site'} ↗</a>` : ''}
        ${repoUrl ? `<a href="${repoUrl}" target="_blank" rel="noopener noreferrer">${actionIconMarkup("github")}<span>View repository</span></a>` : ''}
      </div>
      <p class="project-source">Source: ${escapeHtml(project.source || 'Public GitHub repository')}</p>
      ${project.caseStudy ? `<button class="project-case-study-toggle" type="button" aria-expanded="false" aria-controls="project-case-study-${escapeHtml(project.id)}">Explore case study <span aria-hidden="true">↓</span></button>` : ''}
    </div>
    ${previewMarkup}
    ${renderProjectCaseStudy(project)}
  `;

  const caseStudyToggle = projectPanel.querySelector('.project-case-study-toggle');
  if (caseStudyToggle) {
    const caseStudy = document.getElementById(`project-case-study-${project.id}`);
    caseStudyToggle.addEventListener('click', () => {
      const expanded = caseStudyToggle.getAttribute('aria-expanded') !== 'true';
      caseStudyToggle.setAttribute('aria-expanded', String(expanded));
      caseStudy.hidden = !expanded;
    });
  }
}

function renderProjectCaseStudy(project) {
  const caseStudy = project.caseStudy;
  if (!caseStudy) return '';

  const renderItems = (items) => (Array.isArray(items) ? items : []).map((item) => `
    <article class="case-study-item">
      <h5>${escapeHtml(item.title)}</h5>
      <p>${escapeHtml(item.description)}</p>
    </article>
  `).join('');
  const caseStudyId = `project-case-study-${escapeHtml(project.id)}`;

  return `
    <section id="${caseStudyId}" class="project-case-study" aria-labelledby="${caseStudyId}-title" hidden>
      <div class="case-study-heading">
        <p class="eyebrow">FULL-STACK MARKETPLACE</p>
        <h4 id="${caseStudyId}-title">${escapeHtml(project.name)} <span>— Engineering case study</span></h4>
        <p>${escapeHtml(caseStudy.overview)}</p>
      </div>
      <div class="case-study-grid">
        <article class="case-study-item">
          <h5>The problem</h5>
          <p>${escapeHtml(caseStudy.problem)}</p>
        </article>
        <article class="case-study-item">
          <h5>The approach</h5>
          <p>${escapeHtml(caseStudy.solution)}</p>
        </article>
        <div class="case-study-group">
          <h5>Marketplace workflows</h5>
          <div class="case-study-list">${renderItems(caseStudy.features)}</div>
        </div>
        <div class="case-study-group">
          <h5>System architecture</h5>
          <div class="case-study-list">${renderItems(caseStudy.architecture)}</div>
        </div>
        <div class="case-study-group case-study-wide">
          <h5>Engineering decisions</h5>
          <div class="case-study-list case-study-decisions">${renderItems(caseStudy.engineeringDecisions)}</div>
        </div>
      </div>
      <p class="case-study-visual-note">${escapeHtml(caseStudy.visualNote)}</p>
    </section>
  `;
}

function selectProjectById(id) {
  const allProjects = orderedProjects();
  const project = allProjects.find((entry) => entry.id === id);
  if (!project) return;
  state.filter = 'All';
  state.selectedProject = allProjects.indexOf(project);
  renderProjects();
  document.getElementById('projects').scrollIntoView({ behavior: 'smooth' });
  const tile = projectMenu.querySelector(`[data-project-index="${state.selectedProject}"]`);
  tile?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
}

const TECH_ICON_SLUGS = {
  HTML: 'html5', CSS: 'css3', JavaScript: 'javascript', React: 'react',
  'Next.js': 'nextjs', TypeScript: 'typescript', 'Node.js': 'nodejs',
  'Express.js': 'express', Python: 'python', FastAPI: 'fastapi',
  MongoDB: 'mongodb', PostgreSQL: 'postgresql', Firebase: 'firebase',
  Supabase: 'supabase', PyTorch: 'pytorch', Git: 'git', GitHub: 'github',
  'VS Code': 'vscode', Figma: 'figma', Docker: 'docker', Postman: 'postman',
  Arduino: 'arduino', Linux: 'linux'
};
const BRAND_SVGS = {
  github: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.56.1.76-.24.76-.54v-2.1c-3.1.67-3.76-1.32-3.76-1.32-.5-1.28-1.24-1.62-1.24-1.62-1.01-.69.08-.68.08-.68 1.12.08 1.71 1.15 1.71 1.15 1 .1.76 2.08 3.25 1.58.1-.72.39-1.21.7-1.49-2.48-.28-5.09-1.24-5.09-5.52 0-1.22.44-2.22 1.15-3-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.05 1.15a10.6 10.6 0 0 1 5.55 0c2.12-1.44 3.05-1.15 3.05-1.15.61 1.54.23 2.68.11 2.96.72.78 1.15 1.78 1.15 3 0 4.29-2.61 5.24-5.1 5.51.4.35.75 1.03.75 2.08v3.08c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9Z"/></svg>',
  linkedin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M5.2 3.4a2.2 2.2 0 1 1-4.4 0 2.2 2.2 0 0 1 4.4 0ZM1.2 8h3.9v14H1.2V8Zm6.3 0h3.7v1.9h.1c.5-1 1.8-2.2 3.8-2.2 4.1 0 4.9 2.7 4.9 6.2V22h-3.9v-7.2c0-1.7 0-3.8-2.3-3.8s-2.6 1.8-2.6 3.7V22H7.5V8Z"/></svg>',
  email: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M2.5 5.5h19a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5h-19A1.5 1.5 0 0 1 1 17V7a1.5 1.5 0 0 1 1.5-1.5Zm.2 2 9.3 6.2 9.3-6.2H2.7Zm18.8 9.5V9.7L12 15.9 2.5 9.7V17h19Z"/></svg>'
};
function brandIconMarkup(name) {
  const slug = TECH_ICON_SLUGS[name];
  if (slug) return `<img class="brand-icon" src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/${slug}/${slug}-original.svg" alt="" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'brand-icon-fallback',textContent:'${escapeHtml(name.slice(0,2).toUpperCase())}'}))">`;
  return `<span class="brand-icon-fallback" aria-hidden="true">${escapeHtml(name.slice(0,2).toUpperCase())}</span>`;
}
function actionIconMarkup(kind) {
  if (kind === 'github') return BRAND_SVGS.github;
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M5 12h13m-5-5 5 5-5 5"/></svg>';
}

function renderSkills(skills = {}) {
  const sections = [
    ['frontend', 'Frontend'],
    ['backend', 'Backend'],
    ['data', 'Databases and platforms'],
    ['ai', 'AI and computer vision'],
    ['hardware', 'Hardware and IoT'],
    ['tools', 'Tools']
  ];
  document.getElementById('skill-clusters').innerHTML = sections.map(([key, title]) => `
    <article class="skill-card">
      <h3>${escapeHtml(title)}</h3>
      <div class="tag-row">${(skills[key] || []).map((skill) => `<span class="skill-tag">${brandIconMarkup(skill)}<span>${escapeHtml(skill)}</span></span>`).join('')}</div>
    </article>
  `).join('');
}

function renderAiLab(projects = []) {
  document.getElementById('ai-projects').innerHTML = projects.map((project) => {
    const liveUrl = safeUrl(project.href);
    const repoUrl = safeUrl(project.repoUrl);
    return `
      <article class="ai-project">
        <p class="eyebrow">${escapeHtml(project.kind || 'Project')}</p>
        <h3>${escapeHtml(project.title)}</h3>
        <p>${escapeHtml(project.description)}</p>
        <div class="ai-tag-row">${(project.technology || []).map((tech) => `<span class="ai-tag">${escapeHtml(tech)}</span>`).join('')}</div>
        <span class="ai-status">${escapeHtml(project.status)}</span>
        <div class="project-card-actions">
          ${liveUrl ? `<a href="${liveUrl}" target="_blank" rel="noopener noreferrer">Live project ↗</a>` : ''}
          ${repoUrl ? `<a href="${repoUrl}" target="_blank" rel="noopener noreferrer">${actionIconMarkup("github")}<span>Repository</span></a>` : ''}
        </div>
      </article>
    `;
  }).join('');
}

function renderSupport(support) {
  document.getElementById('account-number').textContent = support.accountNumber || '';
  const holder = document.getElementById('account-holder');
  const holderLabel = document.getElementById('account-holder-label');
  holder.textContent = support.accountHolder || '';
  holder.hidden = !support.accountHolder;
  holderLabel.hidden = !support.accountHolder;
  const card = document.querySelector('.support-card > div:first-child');
  card.querySelector('p:last-child').textContent = support.note || 'Voluntary support for independent project work.';
}

function renderPortfolio(portfolio) {
  state.portfolio = portfolio;
  renderProjects();
  renderNavigationProjects();
  renderSkills(portfolio.skills);
  renderAiLab(portfolio.aiProjects);
  renderSupport(portfolio.support || {});
  document.getElementById('hero-lead').textContent = portfolio.headline || '';
  document.getElementById('profile-name').textContent = (portfolio.name || '').split(/\s+/)[1] || 'BLACKSUN';
  document.getElementById('professional-title').textContent = portfolio.title || '';
  document.getElementById('about-title').textContent = portfolio.about?.title || '';
  document.getElementById('about-paragraph-one').textContent = portfolio.about?.paragraphs?.[0] || '';
  document.getElementById('about-paragraph-two').textContent = portfolio.about?.paragraphs?.[1] || '';
  document.getElementById('contact-intro').textContent = portfolio.contact?.intro || '';
  document.getElementById('contact-location').textContent = portfolio.contact?.location || portfolio.location || '';
  document.querySelectorAll('[data-social]').forEach((link) => {
    const url = portfolio.socials?.[link.dataset.social];
    if (url) {
      link.href = url;
      link.hidden = false;
    } else {
      link.hidden = true;
    }
  });
  const directEmail = document.getElementById('direct-email');
  if (portfolio.email) {
    directEmail.textContent = portfolio.email;
    directEmail.href = `mailto:${portfolio.email}`;
  }
  const pageDescription = document.querySelector('meta[name="description"]');
  if (pageDescription) pageDescription.content = portfolio.headline || pageDescription.content;
  const socialDescription = document.querySelector('meta[property="og:description"]');
  if (socialDescription) socialDescription.content = portfolio.headline || socialDescription.content;
  if (portfolio.name) document.title = `BLACKSUN // DIGITAL UNIVERSE | ${portfolio.name}`;
}

async function loadPortfolio() {
  try {
    const localResponse = await fetch('./portfolio-data.json', { cache: 'no-store' });
    if (!localResponse.ok) throw new Error(`Portfolio data returned ${localResponse.status}.`);
    const localPortfolio = await localResponse.json();
    renderPortfolio(localPortfolio);
  } catch (error) {
    console.error('Could not load the bundled portfolio catalog:', error);
    projectPanel.textContent = 'Portfolio projects could not be loaded. Please try again later.';
  }

  try {
    const livePortfolio = await request('/api/portfolio');
    renderPortfolio(livePortfolio);
  } catch (error) {
    if (error.status !== 404) console.warn('Live portfolio updates are unavailable; using bundled project data.', error);
  }
}

function setAccountStatus(message, error = false) {
  accountStatus.textContent = message;
  accountStatus.classList.toggle('error', error);
  const signedInStatus = document.getElementById('signed-in-status');
  signedInStatus.textContent = message;
  signedInStatus.classList.toggle('error', error);
}

function openAccountDialog() {
  accountDialog.hidden = false;
  accountDialog.querySelector('input')?.focus();
  document.body.classList.add('dialog-open');
}

function closeAccountDialog() {
  accountDialog.hidden = true;
  document.body.classList.remove('dialog-open');
}

function toggleSupport() {
  const section = document.getElementById('support');
  section.hidden = !section.hidden;
  if (!section.hidden) section.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function bindNavigation() {
  const menuToggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.nav');
  const projectToggle = document.querySelector('.nav-project-toggle');
  menuToggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(open));
  });
  nav.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', () => {
      nav.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
    });
  });
  projectToggle.addEventListener('click', () => {
    const expanded = projectToggle.getAttribute('aria-expanded') !== 'true';
    projectToggle.setAttribute('aria-expanded', String(expanded));
    navProjectList.classList.toggle('open', expanded);
  });
  document.getElementById('support-open').addEventListener('click', () => {
    toggleSupport();
    nav.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
  });
  document.getElementById('account-open').addEventListener('click', openAccountDialog);
  document.getElementById('account-close').addEventListener('click', closeAccountDialog);
  accountDialog.addEventListener('click', (event) => {
    if (event.target === accountDialog) closeAccountDialog();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeAccountDialog();
      nav.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
    }
  });
}

function bindCarousel() {
  const scrollByOneCard = (direction) => {
    const tile = projectMenu.querySelector('.project-tile');
    const distance = tile ? tile.getBoundingClientRect().width + 14 : 260;
    projectMenu.scrollBy({ left: direction * distance, behavior: 'smooth' });
  };
  document.querySelector('.project-nav.prev').addEventListener('click', () => scrollByOneCard(-1));
  document.querySelector('.project-nav.next').addEventListener('click', () => scrollByOneCard(1));
  projectMenu.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      scrollByOneCard(-1);
      state.selectedProject = Math.max(0, state.selectedProject - 1);
      renderProjects();
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      scrollByOneCard(1);
      state.selectedProject = Math.min(selectedProjects().length - 1, state.selectedProject + 1);
      renderProjects();
    }
  });
}

function bindContact() {
  const form = document.getElementById('contact-form');
  const status = document.getElementById('form-status');
  const submitButton = form.querySelector('[type="submit"]');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    submitButton.disabled = true;
    status.textContent = 'Sending your message…';
    status.classList.remove('error');
    try {
      const body = Object.fromEntries(new FormData(form).entries());
      const result = await request('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      status.textContent = result.message;
      form.reset();
    } catch (error) {
      status.classList.add('error');
      status.textContent = `${error.message} Email Victor directly at ${state.portfolio?.email || 'victor4all2015@gmail.com'}.`;
    } finally {
      submitButton.disabled = false;
    }
  });
}

function bindSupport() {
  document.querySelector('.copy-button').addEventListener('click', async () => {
    const number = document.getElementById('account-number').textContent;
    const status = document.getElementById('copy-status');
    try {
      await navigator.clipboard.writeText(number);
      status.textContent = 'Account number copied';
    } catch (error) {
      status.textContent = 'Copy failed. Please copy the number manually.';
    }
  });
}

function bindToolLogoFallbacks() {
  document.querySelectorAll('.tool-logo-card img').forEach((image) => {
    image.addEventListener('error', () => {
      const mark = document.createElement('span');
      mark.className = 'tool-mark-fallback';
      mark.textContent = image.alt || image.nextElementSibling?.textContent?.slice(0, 2) || '•';
      image.replaceWith(mark);
    }, { once: true });
  });
}

function createPortraitFragments() {
  const columns = 10;
  const rows = 12;
  const fragments = document.createDocumentFragment();

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const fragment = document.createElement('span');
      const dx = (column - (columns - 1) / 2) * 13 + (Math.random() - 0.5) * 55;
      const dy = (row - (rows - 1) / 2) * 13 + (Math.random() - 0.5) * 55;
      fragment.className = 'portrait-fragment';
      fragment.style.setProperty('--fragment-left', `${column / columns * 100}%`);
      fragment.style.setProperty('--fragment-top', `${row / rows * 100}%`);
      fragment.style.setProperty('--fragment-x', `${column / (columns - 1) * 100}%`);
      fragment.style.setProperty('--fragment-y', `${row / (rows - 1) * 100}%`);
      fragment.style.setProperty('--fragment-delay', `${Math.random() * 220}ms`);
      fragment.style.setProperty('--fragment-dx', `${dx.toFixed(1)}px`);
      fragment.style.setProperty('--fragment-dy', `${dy.toFixed(1)}px`);
      fragment.style.setProperty('--fragment-dz', `${100 + Math.random() * 420}px`);
      fragment.style.setProperty('--fragment-rx', `${(Math.random() - 0.5) * 220}deg`);
      fragment.style.setProperty('--fragment-ry', `${(Math.random() - 0.5) * 260}deg`);
      fragment.style.setProperty('--fragment-rz', `${(Math.random() - 0.5) * 180}deg`);
      fragments.append(fragment);
    }
  }

  portraitFragmentLayer.replaceChildren(fragments);
}

function bindPortraitTransform() {
  createPortraitFragments();
  portraitTransform.addEventListener('click', () => {
    const showAvatar = portraitTransform.getAttribute('aria-pressed') !== 'true';
    portraitTransform.setAttribute('aria-pressed', String(showAvatar));
    const transitionImage = showAvatar ? 'assets/victor.png' : 'assets/victor-avatar.png';
    portraitFragmentLayer.querySelectorAll('.portrait-fragment').forEach((fragment) => {
      fragment.style.backgroundImage = `url("${transitionImage}")`;
    });
    document.querySelector('.portrait-source').setAttribute('aria-hidden', String(showAvatar));
    document.querySelector('.portrait-avatar').setAttribute('aria-hidden', String(!showAvatar));
    portraitTransform.classList.toggle('is-avatar', showAvatar);
    portraitTransform.classList.remove('is-transitioning');
    void portraitTransform.offsetWidth;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    portraitTransform.classList.add('is-transitioning');
  });

  portraitFragmentLayer.addEventListener('animationend', (event) => {
    if (!event.target.matches('.portrait-fragment')) return;
    const animationsRunning = [...portraitFragmentLayer.querySelectorAll('.portrait-fragment')]
      .some((fragment) => fragment.getAnimations().some((animation) => animation.playState === 'running'));
    if (!animationsRunning) portraitTransform.classList.remove('is-transitioning');
  });
}

async function idToken() {
  if (!state.user) throw new Error('Sign in before continuing.');
  return state.user.getIdToken();
}

async function authorizedRequest(path, options = {}) {
  const token = await idToken();
  const headers = { ...(options.headers || {}), Authorization: `Bearer ${token}` };
  return request(path, { ...options, headers });
}

function updateAdminVisibility(user) {
  const allowed = Boolean(user && user.emailVerified && state.adminConfigured && user.email?.toLowerCase() === state.firebaseConfig.adminEmail?.toLowerCase());
  adminDashboard.hidden = !allowed;
  document.getElementById('admin-open').hidden = !allowed;
  if (allowed) {
    loadAdminPortfolio().catch((error) => {
      adminStatus.textContent = error.message;
      adminStatus.classList.add('error');
    });
  } else {
    adminEditor.value = '';
  }
}

async function loadAdminPortfolio() {
  const portfolio = await authorizedRequest('/api/admin/portfolio');
  adminEditor.value = JSON.stringify(portfolio, null, 2);
  renderAdminProjectOptions();
  adminStatus.textContent = 'Loaded the current saved portfolio.';
  adminStatus.classList.remove('error');
}

function readAdminDraft() {
  const content = JSON.parse(adminEditor.value);
  if (!content || !Array.isArray(content.projects)) {
    throw new Error('Portfolio data must include a projects array.');
  }
  return content;
}

function renderAdminProjectOptions(selectedId = '') {
  const select = document.getElementById('admin-project-select');
  const content = readAdminDraft();
  select.replaceChildren(new Option('Select a project…', ''));
  content.projects.forEach((project) => {
    select.add(new Option(project.name, project.id));
  });
  select.value = selectedId;
}

function fillAdminProjectForm(project) {
  document.getElementById('admin-project-name').value = project?.name || '';
  document.getElementById('admin-project-category').value = project?.category || '';
  document.getElementById('admin-project-status').value = project?.status || 'In Development';
  document.getElementById('admin-project-description').value = project?.description || '';
  document.getElementById('admin-project-repo').value = project?.repoUrl || '';
  document.getElementById('admin-project-live').value = project?.href || '';
  document.getElementById('admin-project-preview').value = project?.previewUrl || '';
  document.getElementById('admin-project-tech').value = (project?.tech || []).join(', ');
}

function adminProjectFormError(error) {
  adminStatus.textContent = error.message;
  adminStatus.classList.add('error');
}

async function subscribeToUpdates(enabled) {
  return authorizedRequest('/api/subscriptions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ updatesEnabled: enabled })
  });
}

function updateAccountView(user) {
  const signedIn = Boolean(user);
  document.getElementById('account-form-wrap').hidden = signedIn;
  document.getElementById('account-signed-in').hidden = !signedIn;
  if (user) {
    document.getElementById('account-identity').textContent = user.emailVerified
      ? `Signed in as ${user.email}`
      : `Signed in as ${user.email}. Verify your email before subscribing to updates or using admin tools.`;
    document.getElementById('updates-toggle').hidden = !user.emailVerified;
  }
  updateAdminVisibility(user);
}

async function initAuth() {
  try {
    const config = await request('/api/auth-config');
    state.firebaseConfig = { ...config.firebase, adminEmail: config.adminEmail || '' };
    state.adminConfigured = config.adminConfigured;
    if (!config.firebase.apiKey || !config.firebase.authDomain || !config.firebase.projectId || !config.firebase.appId) {
      setAccountStatus('Account sign-in is not configured on this server. The portfolio itself remains available.');
      return;
    }

    const [appSdk, authSdk] = await Promise.all([
      import('https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js')
    ]);
    const firebaseApp = appSdk.getApps().length ? appSdk.getApp() : appSdk.initializeApp(config.firebase);
    state.auth = authSdk.getAuth(firebaseApp);
    state.authSdk = authSdk;

    authSdk.onAuthStateChanged(state.auth, async (user) => {
      state.user = user;
      updateAccountView(user);
      if (user?.emailVerified) {
        try {
          const prefs = await authorizedRequest('/api/subscriptions');
          accountForm.elements.updates.checked = Boolean(prefs.updatesEnabled);
          document.getElementById('updates-toggle').textContent = prefs.updatesEnabled
            ? 'Turn email updates off'
            : 'Turn email updates on';
        } catch (error) {
          console.warn('Could not load email update preferences:', error);
        }
      }
    });
  } catch (error) {
    console.error('Authentication setup is unavailable:', error);
    setAccountStatus('Sign-in services are temporarily unavailable. Please use the portfolio without an account for now.', true);
  }
}

function bindAuth() {
  accountForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const intent = event.submitter?.value || 'login';
    const formData = new FormData(accountForm);
    const email = String(formData.get('email')).trim();
    const password = String(formData.get('password'));
    setAccountStatus('Working…');
    try {
      const sdk = state.authSdk;
      if (!sdk || !state.auth) throw new Error('Sign-in is not configured.');
      let credential;
      if (intent === 'register') {
        credential = await sdk.createUserWithEmailAndPassword(state.auth, email, password);
        await sdk.sendEmailVerification(credential.user);
        setAccountStatus('Account created. Check your inbox for the email verification link, then sign in again.');
        return;
      }

      credential = await sdk.signInWithEmailAndPassword(state.auth, email, password);
      if (!credential.user.emailVerified) {
        await sdk.sendEmailVerification(credential.user);
        setAccountStatus('Please verify your email. We sent a verification link to your inbox.');
        return;
      }
      await subscribeToUpdates(formData.get('updates') === 'on');
      setAccountStatus('Signed in. Your email update preference has been saved.');
    } catch (error) {
      setAccountStatus(error.message || 'Could not complete sign-in.', true);
    }
  });

  document.getElementById('google-login').addEventListener('click', async () => {
    try {
      if (!state.auth || !state.authSdk) throw new Error('Sign-in is not configured.');
      const provider = new state.authSdk.GoogleAuthProvider();
      const credential = await state.authSdk.signInWithPopup(state.auth, provider);
      if (credential.user.emailVerified) {
        const enabled = accountForm.elements.updates.checked;
        await subscribeToUpdates(enabled);
      }
    } catch (error) {
      setAccountStatus(error.message || 'Google sign-in failed.', true);
    }
  });

  document.getElementById('account-logout').addEventListener('click', async () => {
    if (state.auth) await state.authSdk.signOut(state.auth);
  });

  document.getElementById('admin-open').addEventListener('click', () => {
    closeAccountDialog();
    adminDashboard.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  document.getElementById('updates-toggle').addEventListener('click', async () => {
    const enabled = accountForm.elements.updates.checked;
    try {
      await subscribeToUpdates(!enabled);
      accountForm.elements.updates.checked = !enabled;
      document.getElementById('updates-toggle').textContent = enabled
        ? 'Turn email updates on'
        : 'Turn email updates off';
      setAccountStatus(`Email updates ${enabled ? 'turned off' : 'turned on'}.`);
    } catch (error) {
      setAccountStatus(error.message, true);
    }
  });

  document.getElementById('admin-refresh').addEventListener('click', () => {
    loadAdminPortfolio().catch((error) => {
      adminStatus.textContent = error.message;
      adminStatus.classList.add('error');
    });
  });

  const adminProjectSelect = document.getElementById('admin-project-select');
  const adminProjectForm = document.getElementById('admin-project-form');
  adminProjectSelect.addEventListener('change', () => {
    try {
      const project = readAdminDraft().projects.find((item) => item.id === adminProjectSelect.value);
      fillAdminProjectForm(project);
    } catch (error) {
      adminProjectFormError(error);
    }
  });

  document.getElementById('admin-project-new').addEventListener('click', () => {
    adminProjectSelect.value = '';
    fillAdminProjectForm(null);
    document.getElementById('admin-project-name').focus();
  });

  adminProjectForm.addEventListener('submit', (event) => {
    event.preventDefault();
    try {
      const content = readAdminDraft();
      const selectedId = adminProjectSelect.value;
      const name = document.getElementById('admin-project-name').value.trim();
      const id = selectedId || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      if (!id) throw new Error('Enter a project name to create its project ID.');
      const repoUrl = document.getElementById('admin-project-repo').value.trim();
      const liveUrl = document.getElementById('admin-project-live').value.trim();
      if (!repoUrl && !liveUrl) throw new Error('Add a GitHub repository URL or a live project URL.');

      const project = {
        ...(content.projects.find((item) => item.id === id) || {}),
        id,
        name,
        category: document.getElementById('admin-project-category').value.trim(),
        status: document.getElementById('admin-project-status').value,
        description: document.getElementById('admin-project-description').value.trim(),
        tech: document.getElementById('admin-project-tech').value.split(',').map((item) => item.trim()).filter(Boolean),
        repoUrl,
        href: liveUrl,
        previewUrl: document.getElementById('admin-project-preview').value.trim()
      };
      const existingIndex = content.projects.findIndex((item) => item.id === id);
      if (existingIndex === -1) content.projects.push(project);
      else content.projects[existingIndex] = project;

      adminEditor.value = JSON.stringify(content, null, 2);
      renderAdminProjectOptions(id);
      adminStatus.textContent = 'Project draft updated. Save website updates to publish it.';
      adminStatus.classList.remove('error');
    } catch (error) {
      adminProjectFormError(error);
    }
  });

  document.getElementById('admin-project-delete').addEventListener('click', () => {
    try {
      const content = readAdminDraft();
      const selectedId = adminProjectSelect.value;
      if (!selectedId) throw new Error('Select a project before removing it.');
      const project = content.projects.find((item) => item.id === selectedId);
      if (!window.confirm(`Remove “${project?.name || selectedId}” from this draft?`)) return;
      content.projects = content.projects.filter((item) => item.id !== selectedId);
      adminEditor.value = JSON.stringify(content, null, 2);
      renderAdminProjectOptions();
      fillAdminProjectForm(null);
      adminStatus.textContent = 'Project removed from the draft. Save website updates to publish the change.';
      adminStatus.classList.remove('error');
    } catch (error) {
      adminProjectFormError(error);
    }
  });

  document.getElementById('admin-save').addEventListener('click', async () => {
    adminStatus.classList.remove('error');
    adminStatus.textContent = 'Saving changes…';
    try {
      const content = JSON.parse(adminEditor.value);
      const result = await authorizedRequest('/api/admin/portfolio', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content })
      });
      renderPortfolio(content);
      const sent = result.notifications?.sent || 0;
      const failed = result.notifications?.failed || 0;
      if (!result.notifications?.configured) {
        adminStatus.textContent = `${result.message} Update emails were not sent because email or Firebase is not configured.`;
      } else if (failed) {
        adminStatus.textContent = `${result.message} ${sent} update email${sent === 1 ? '' : 's'} sent; ${failed} failed. Check the server logs.`;
      } else {
        adminStatus.textContent = `${result.message} ${sent} update email${sent === 1 ? '' : 's'} sent.`;
      }
    } catch (error) {
      adminStatus.textContent = error instanceof SyntaxError ? 'The editor contains invalid JSON. Fix it before saving.' : error.message;
      adminStatus.classList.add('error');
    }
  });
}


/* ==========================================
   BLACKSUN PRELOADER CONTROLLER
   ========================================== */

let blacksunLoaderProgress = 0;
let blacksunLoaderTimer = null;
let blacksunLoaderFailsafe = null;

function updateBlackSunLoader(value, status) {
  const fill = document.getElementById('preloader-progress-fill');
  const percentage = document.getElementById('preloader-percentage');
  const label = document.getElementById('preloader-status');

  blacksunLoaderProgress = Math.max(
    blacksunLoaderProgress,
    Math.min(100, value)
  );

  if (fill) fill.style.width = `${blacksunLoaderProgress}%`;
  if (percentage) percentage.textContent = `${String(Math.round(blacksunLoaderProgress)).padStart(2, '0')}%`;
  if (label && status) label.textContent = status;
}

function startBlackSunLoader() {
  const loader = document.getElementById('blacksun-preloader');
  if (!loader) return;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    finishBlackSunLoader();
    return;
  }

  updateBlackSunLoader(8, 'INITIALIZING EXPERIENCE');

  const stages = [
    [24, 'PREPARING DIGITAL ENVIRONMENT'],
    [43, 'LOADING PORTFOLIO CONTENT'],
    [65, 'CONNECTING INTERACTIVE SYSTEMS'],
    [82, 'INITIALIZING USER EXPERIENCE'],
    [94, 'FINALIZING INTERFACE']
  ];

  let stage = 0;

  blacksunLoaderTimer = window.setInterval(() => {
    if (stage >= stages.length) return;
    updateBlackSunLoader(...stages[stage]);
    stage += 1;
  }, 550);

  blacksunLoaderFailsafe = window.setTimeout(() => {
    finishBlackSunLoader();
  }, 12000);
}

function finishBlackSunLoader() {
  const loader = document.getElementById('blacksun-preloader');
  if (!loader || loader.classList.contains('is-hidden')) return;

  if (blacksunLoaderTimer) {
    window.clearInterval(blacksunLoaderTimer);
    blacksunLoaderTimer = null;
  }

  if (blacksunLoaderFailsafe) {
    window.clearTimeout(blacksunLoaderFailsafe);
    blacksunLoaderFailsafe = null;
  }

  updateBlackSunLoader(100, 'WELCOME TO BLACKSUN');

  window.setTimeout(() => {
    loader.classList.add('is-hidden');
    window.setTimeout(() => loader.remove(), 1000);
  }, 250);
}
async function init() {
  startBlackSunLoader();
  bindNavigation();
  bindCarousel();
  bindContact();
  bindSupport();
  bindToolLogoFallbacks();
  bindPortraitTransform();
  bindAuth();
  setupMotion();
  setupInteractiveReveal();
  setupBackgroundStars();
  await loadPortfolio();
  await initAuth();
  finishBlackSunLoader();
}

function setupMotion() {
  if (state.motionInitialized) return;
  if (document.visibilityState === 'hidden') {
    const resumeWhenVisible = () => {
      if (document.visibilityState !== 'visible') return;
      document.removeEventListener('visibilitychange', resumeWhenVisible);
      setupMotion();
    };
    document.addEventListener('visibilitychange', resumeWhenVisible);
    return;
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) return;
  state.motionInitialized = true;
  const visual = document.querySelector('.hero-visual');

  const revealTargets = document.querySelectorAll(
    '.hero-copy, .hero-visual, .section-head, .about-visual, .about-copy, .ai-panel, .contact-form'
  );

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries, activeObserver) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          activeObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -36px 0px' });

    revealTargets.forEach((element) => {
      element.classList.add('reveal-on-scroll');
      observer.observe(element);
    });
    document.body.classList.add('motion-enabled');
  }

  if (!visual || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  visual.addEventListener('pointermove', (event) => {
    const bounds = visual.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    visual.style.setProperty('--pointer-tilt-x', `${(y * -7).toFixed(2)}deg`);
    visual.style.setProperty('--pointer-tilt-y', `${(x * 9).toFixed(2)}deg`);
  }, { passive: true });

  visual.addEventListener('pointerleave', () => {
    visual.style.setProperty('--pointer-tilt-x', '0deg');
    visual.style.setProperty('--pointer-tilt-y', '0deg');
  }, { passive: true });
}

function setupInteractiveReveal() {
  const canvas = document.getElementById('cursor-reveal');
  const context = canvas?.getContext('2d', { alpha: true, desynchronized: true });
  if (!canvas || !context) return;
  const maskCanvas = document.createElement('canvas');
  const maskContext = maskCanvas.getContext('2d', { alpha: true, desynchronized: true });
  if (!maskContext) return;

  const image = new Image();
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let pixelRatio = 1;
  let width = 0;
  let height = 0;
  let maskSize = 0;
  let radius = REVEAL_CONFIG.desktopRadius;
  let x = 0;
  let y = 0;
  let targetX = 0;
  let targetY = 0;
  let opacity = 0;
  let targetOpacity = 0;
  let frame = 0;
  let idleTimer = 0;
  let touchPointerId = null;
  const bubbles = Array.from({ length: 6 }, (_, index) => ({
    baseX: (Math.random() - 0.5) * 0.84,
    baseY: ((index / 5) - 0.5) * 2.4,
    radiusX: 0.2 + Math.random() * 0.1,
    radiusY: 0.17 + Math.random() * 0.08,
    phase: Math.random() * Math.PI * 2,
    speed: 0.38 + Math.random() * 0.58,
    drift: 0.08 + Math.random() * 0.1
  }));

  function requestDraw() {
    if (!frame && image.complete && image.naturalWidth) frame = requestAnimationFrame(draw);
  }

  function bubblePose(bubble, elapsed) {
    const phase = elapsed * bubble.speed + bubble.phase;
    return {
      x: maskSize / 2 + bubble.baseX * radius + Math.sin(phase * 0.72) * radius * bubble.drift,
      y: maskSize / 2 + bubble.baseY * radius + Math.sin(phase) * radius * bubble.drift,
      radiusX: radius * bubble.radiusX * (1 + Math.sin(phase * 1.3) * 0.08),
      radiusY: radius * bubble.radiusY * (1 + Math.cos(phase * 0.9) * 0.1),
      phase
    };
  }

  function drawBubblePath(targetContext, bubble, pose, amplitude, elapsed) {
    const points = 56;
    targetContext.beginPath();
    for (let index = 0; index <= points; index += 1) {
      const angle = (index / points) * Math.PI * 2;
      const wave = Math.sin(angle * 2 + elapsed * bubble.speed + bubble.phase) * amplitude
        + Math.cos(angle * 3 - elapsed * bubble.speed * 0.72 + bubble.phase) * amplitude * 0.46
        + Math.sin(angle * 5 + elapsed * bubble.speed * 0.44 - bubble.phase) * amplitude * 0.2;
      const px = pose.x + Math.cos(angle) * pose.radiusX * (1 + wave);
      const py = pose.y + Math.sin(angle) * pose.radiusY * (1 + wave);
      if (index === 0) targetContext.moveTo(px, py);
      else targetContext.lineTo(px, py);
    }
    targetContext.closePath();
  }

  function draw() {
    frame = 0;
    if (!image.complete || !image.naturalWidth) return;

    const smoothing = prefersReducedMotion ? 1 : REVEAL_CONFIG.smoothing;
    x += (targetX - x) * smoothing;
    y += (targetY - y) * smoothing;
    opacity += (targetOpacity - opacity) * smoothing;
    if (Math.abs(targetX - x) < 0.3) x = targetX;
    if (Math.abs(targetY - y) < 0.3) y = targetY;
    if (Math.abs(targetOpacity - opacity) < 0.01) opacity = targetOpacity;

    context.clearRect(0, 0, width, height);
    if (opacity > 0.002) {
      const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
      const imageWidth = image.naturalWidth * scale;
      const imageHeight = image.naturalHeight * scale;
      context.globalAlpha = 1;
      context.globalCompositeOperation = 'source-over';
      context.drawImage(image, (width - imageWidth) / 2, (height - imageHeight) / 2, imageWidth, imageHeight);

      const elapsed = prefersReducedMotion ? 0 : performance.now() * 0.001;
      const maskCenter = maskSize / 2;
      maskContext.clearRect(0, 0, maskSize, maskSize);
      maskContext.save();
      maskContext.filter = `blur(${Math.max(2, radius * 0.025)}px)`;
      maskContext.fillStyle = '#fff';
      const poses = bubbles.map((bubble) => bubblePose(bubble, elapsed));
      poses.forEach((pose, index) => {
        drawBubblePath(maskContext, bubbles[index], pose, prefersReducedMotion ? 0.035 : 0.11, elapsed);
        maskContext.fill();
      });
      maskContext.restore();

      context.globalCompositeOperation = 'destination-in';
      context.globalAlpha = opacity;
      context.drawImage(maskCanvas, x - maskCenter, y - maskCenter, maskSize, maskSize);
      context.globalCompositeOperation = 'source-atop';
      context.globalAlpha = opacity * 0.72;
      poses.forEach((pose, index) => {
        const bubble = bubbles[index];
        const highlight = context.createRadialGradient(
          x + pose.x - pose.radiusX * 0.32,
          y + pose.y - pose.radiusY * 0.34,
          0,
          x + pose.x,
          y + pose.y,
          Math.max(pose.radiusX, pose.radiusY) * 1.12
        );
        highlight.addColorStop(0, 'rgba(255,255,255,0.42)');
        highlight.addColorStop(0.28, 'rgba(111,225,255,0.16)');
        highlight.addColorStop(1, 'rgba(4,9,20,0)');
        context.beginPath();
        context.ellipse(x + pose.x, y + pose.y, pose.radiusX, pose.radiusY, 0, 0, Math.PI * 2);
        context.fillStyle = highlight;
        context.fill();

        const shade = context.createRadialGradient(
          x + pose.x + pose.radiusX * 0.56,
          y + pose.y + pose.radiusY * 0.48,
          0,
          x + pose.x,
          y + pose.y,
          Math.max(pose.radiusX, pose.radiusY) * 1.2
        );
        shade.addColorStop(0, 'rgba(1,4,12,0.32)');
        shade.addColorStop(0.72, 'rgba(2,8,18,0.08)');
        shade.addColorStop(1, 'rgba(2,8,18,0)');
        context.fillStyle = shade;
        context.fill();

        context.beginPath();
        context.ellipse(
          x + pose.x - pose.radiusX * 0.28,
          y + pose.y - pose.radiusY * 0.24,
          pose.radiusX * 0.17,
          pose.radiusY * 0.42,
          -0.28,
          -Math.PI * 0.42,
          Math.PI * 0.42
        );
        context.strokeStyle = `rgba(255,255,255,${0.17 + bubble.drift * 0.4})`;
        context.lineWidth = Math.max(1.5, radius * 0.018);
        context.lineCap = 'round';
        context.stroke();
      });
      context.globalAlpha = 1;
      context.globalCompositeOperation = 'source-over';
    }

    const stillMoving = Math.abs(targetX - x) >= 0.3
      || Math.abs(targetY - y) >= 0.3
      || Math.abs(targetOpacity - opacity) >= 0.01;
    if (stillMoving || (opacity > 0.002 && !prefersReducedMotion)) requestDraw();
  }

  function resize() {
    pixelRatio = Math.min(window.devicePixelRatio || 1, REVEAL_CONFIG.maxPixelRatio);
    width = window.innerWidth;
    height = window.innerHeight;
    radius = width <= 600
      ? REVEAL_CONFIG.mobileRadius
      : width <= 1024
        ? REVEAL_CONFIG.tabletRadius
        : REVEAL_CONFIG.desktopRadius;
    maskSize = radius * 3.5;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    maskCanvas.width = Math.round(maskSize * pixelRatio);
    maskCanvas.height = Math.round(maskSize * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    maskContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    requestDraw();
  }

  function fadeOut(delay = 0) {
    window.clearTimeout(idleTimer);
    idleTimer = window.setTimeout(() => {
      targetOpacity = 0;
      requestDraw();
    }, delay);
  }

  function updatePosition(event) {
    targetX = event.clientX;
    targetY = event.clientY;
    if (opacity <= 0) {
      x = targetX;
      y = targetY;
    }
    targetOpacity = 1;
    fadeOut(REVEAL_CONFIG.idleDelay);
    requestDraw();
  }

  function handlePointerMove(event) {
    if (event.pointerType === 'touch') {
      if (event.pointerId !== touchPointerId) return;
    } else if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') {
      return;
    }
    updatePosition(event);
  }

  image.addEventListener('load', requestDraw, { once: true });
  image.addEventListener('error', () => {
    console.warn(`Interactive background image could not be loaded: ${REVEAL_CONFIG.imageUrl}`);
    context.clearRect(0, 0, width, height);
  }, { once: true });
  image.src = REVEAL_CONFIG.imageUrl;

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('orientationchange', resize, { passive: true });
  window.addEventListener('pointermove', handlePointerMove, { passive: true });
  window.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'touch') return;
    touchPointerId = event.pointerId;
    updatePosition(event);
  }, { passive: true });
  window.addEventListener('pointerup', (event) => {
    if (event.pointerId !== touchPointerId) return;
    touchPointerId = null;
    fadeOut(REVEAL_CONFIG.touchReleaseDelay);
  }, { passive: true });
  window.addEventListener('pointercancel', (event) => {
    if (event.pointerId !== touchPointerId) return;
    touchPointerId = null;
    fadeOut();
  }, { passive: true });
  window.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'mouse' && touchPointerId === null) fadeOut(160);
  }, { passive: true });
  window.addEventListener('blur', () => fadeOut(), { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    targetOpacity = 0;
    context.clearRect(0, 0, width, height);
  }, { passive: true });

  resize();
}

function setupBackgroundStars() {
  const canvas = document.getElementById('space');
  const context = canvas?.getContext('2d');
  if (!canvas || !context) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stars = [];
  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    stars.length = 0;
    const count = Math.min(140, Math.max(50, Math.floor(window.innerWidth / 11)));
    for (let index = 0; index < count; index += 1) {
      stars.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        radius: Math.random() * 1.5 + 0.4,
        alpha: Math.random() * 0.6 + 0.15,
        drift: Math.random() * 0.3 + 0.08
      });
    }
    if (reducedMotion) draw();
  }

  function draw() {
    context.clearRect(0, 0, canvas.width, canvas.height);
    stars.forEach((star) => {
      if (!reducedMotion) {
        star.x += star.drift;
        if (star.x > canvas.width) star.x = 0;
      }
      context.beginPath();
      context.fillStyle = `rgba(220,238,255,${star.alpha})`;
      context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      context.fill();
    });
    if (!reducedMotion) requestAnimationFrame(draw);
  }

  resize();
  if (!reducedMotion) draw();
  window.addEventListener('resize', resize, { passive: true });
}

init();

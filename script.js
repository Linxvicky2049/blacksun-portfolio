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

function apiUrl(path) {
  return `${API_BASE}${path}`;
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
  const allProjects = state.portfolio?.projects || [];
  return state.filter === 'All'
    ? allProjects
    : allProjects.filter((project) => project.category === state.filter);
}

function renderNavigationProjects() {
  const projects = state.portfolio?.projects || [];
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
    const coverImage = safeAssetPath(project.coverImage);
    const initials = String(project.name || 'BS').split(/[\s.-]+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
    return `
      <button type="button" class="project-tile ${selected ? 'selected' : ''}" data-project-index="${index}" aria-pressed="${selected}" aria-label="Show ${escapeHtml(project.name)}">
        <span class="tile-art${coverImage ? ' has-image' : ''}" aria-hidden="true" style="--tile-index:${index}">${coverImage ? `<img src="${coverImage}" alt="">` : `<span>${escapeHtml(initials)}</span>`}</span>
        <span class="tile-category">${escapeHtml(project.category)}</span>
        <span class="tile-title">${escapeHtml(project.name)}</span>
        <span class="status-tag status-${escapeHtml(String(project.status).toLowerCase().replace(/[^a-z]+/g, '-'))}">${escapeHtml(project.status)}</span>
        ${repoUrl ? '<span class="repo-hint">' + BRAND_SVGS.github + ' GitHub repo</span>' : ''}
      </button>
    `;
  }).join('');

  projectMenu.querySelectorAll('[data-project-index]').forEach((tile) => {
    tile.addEventListener('click', () => {
      state.selectedProject = Number(tile.dataset.projectIndex);
      renderProjects();
      const nextTile = projectMenu.querySelector(`[data-project-index="${state.selectedProject}"]`);
      nextTile?.focus();
      nextTile?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    });
  });

  renderProjectDetails(projects[state.selectedProject]);
  renderFilters();
}

function renderProjectDetails(project) {
  const liveUrl = safeUrl(project.href);
  const previewUrl = safeUrl(project.previewUrl || (project.status === 'Live' ? project.href : ''));
  const repoUrl = safeUrl(project.repoUrl);
  const coverImage = safeAssetPath(project.coverImage);
  const previewMarkup = project.previewMode === 'illustration' && coverImage
    ? `
      <div class="project-preview">
        <div class="preview-heading"><span>CONCEPT ARTWORK</span>${liveUrl ? `<a href="${liveUrl}" target="_blank" rel="noopener noreferrer">Open live project ↗</a>` : ''}</div>
        <figure class="project-preview-art">
          <img src="${coverImage}" alt="Original concept illustration for the ArtisanLink local-services marketplace">
          <figcaption>Original portfolio artwork — not a screenshot of the running application.</figcaption>
        </figure>
      </div>
    `
    : previewUrl
      ? `
        <div class="project-preview">
          <div class="preview-heading"><span>${project.status === 'Live' ? 'LIVE PREVIEW' : 'PROJECT PREVIEW'}</span><a href="${previewUrl}" target="_blank" rel="noopener noreferrer">Open in new tab ↗</a></div>
          <iframe src="${previewUrl}" title="${escapeHtml(project.name)} project preview" loading="lazy" sandbox="allow-forms allow-scripts allow-same-origin" referrerpolicy="strict-origin-when-cross-origin"></iframe>
        </div>
      `
      : '<div class="preview-placeholder"><span>PROJECT PREVIEW</span><p>An embedded preview is not available. Use the project link above or the repository link to open it directly.</p></div>';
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
  const allProjects = state.portfolio?.projects || [];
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
    const localResponse = await fetch('./portfolio-data.json');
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

  const image = new Image();
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let pixelRatio = 1;
  let width = 0;
  let height = 0;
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

  function requestDraw() {
    if (!frame && image.complete && image.naturalWidth) frame = requestAnimationFrame(draw);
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

      // Morph continuously between a clean spotlight and an organic, dust-like warp.
      const elapsed = performance.now() * 0.001;
      const morph = prefersReducedMotion ? 0 : (Math.sin(elapsed * 0.42) + 1) * 0.5;
      const velocity = Math.min(1, Math.hypot(targetX - x, targetY - y) / 70);
      const points = 84;
      context.globalCompositeOperation = 'destination-in';
      context.beginPath();
      for (let index = 0; index <= points; index += 1) {
        const angle = (index / points) * Math.PI * 2;
        const wave = Math.sin(angle * 3 + elapsed * 1.7) * 0.095
          + Math.cos(angle * 7 - elapsed * 1.15) * 0.052
          + Math.sin(angle * 11 + elapsed * 0.8) * 0.025;
        const dustWarp = morph * (0.20 + velocity * 0.16);
        const r = radius * (1 + wave * dustWarp);
        const px = x + Math.cos(angle) * r;
        const py = y + Math.sin(angle) * r * (0.88 + morph * 0.08);
        if (index === 0) context.moveTo(px, py);
        else context.lineTo(px, py);
      }
      context.closePath();
      const mask = context.createRadialGradient(x, y, radius * 0.12, x, y, radius * 1.12);
      mask.addColorStop(0, `rgba(255,255,255,${opacity})`);
      mask.addColorStop(0.58, `rgba(255,255,255,${opacity})`);
      mask.addColorStop(0.82, `rgba(255,255,255,${opacity * 0.64})`);
      mask.addColorStop(1, 'rgba(255,255,255,0)');
      context.fillStyle = mask;
      context.fill();
      // Fine peripheral dust flecks add an airy, dissolving edge to the warp.
      if (!prefersReducedMotion && morph > 0.35) {
        for (let i = 0; i < 26; i += 1) {
          const angle = (i / 26) * Math.PI * 2 + elapsed * 0.12;
          const spread = radius * (0.91 + ((i * 17) % 11) / 35);
          const px = x + Math.cos(angle) * spread;
          const py = y + Math.sin(angle) * spread * 0.9;
          context.globalAlpha = opacity * (0.12 + ((i * 7) % 9) / 35);
          context.beginPath();
          context.arc(px, py, 1 + (i % 3) * 0.65, 0, Math.PI * 2);
          context.fillStyle = '#fff';
          context.fill();
        }
        context.globalAlpha = 1;
      }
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
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    radius = width <= 600
      ? REVEAL_CONFIG.mobileRadius
      : width <= 1024
        ? REVEAL_CONFIG.tabletRadius
        : REVEAL_CONFIG.desktopRadius;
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

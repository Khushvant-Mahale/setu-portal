// Setu Portal Minimal Lite Client - Vanilla JS Application Logic

state = {
  applications: [],
  filteredApplications: [],
  user: null,
  viewMode: localStorage.getItem('setu_lite_view') || 'list',
  density: localStorage.getItem('setu_lite_density') || 'normal',
  searchQuery: ''
};

// DOM Elements
const elements = {
  applicationsContainer: document.getElementById('applicationsContainer'),
  btnRefresh: document.getElementById('btnRefresh'),
  searchInput: document.getElementById('searchInput'),
  layoutToggle: document.getElementById('layoutToggle'),
  densityToggle: document.getElementById('densityToggle'),
  userName: document.getElementById('userName'),
  userRole: document.getElementById('userRole'),
  userAvatar: document.getElementById('userAvatar')
};

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
  setupEventListeners();
  applySavedPreferences();
  fetchUserProfile();
  fetchLiveApplications();
});

function setupEventListeners() {
  elements.btnRefresh.addEventListener('click', () => fetchLiveApplications());

  elements.searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value.toLowerCase().trim();
    filterAndRender();
  });

  // Layout Toggle
  elements.layoutToggle.querySelectorAll('.toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      elements.layoutToggle.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.viewMode = btn.dataset.view;
      localStorage.setItem('setu_lite_view', state.viewMode);
      renderApplications();
    });
  });

  // Density Toggle
  elements.densityToggle.querySelectorAll('.toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      elements.densityToggle.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.density = btn.dataset.density;
      localStorage.setItem('setu_lite_density', state.density);
      renderApplications();
    });
  });
}

function applySavedPreferences() {
  // Update Layout buttons
  elements.layoutToggle.querySelectorAll('.toggle-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.view === state.viewMode);
  });
  // Update Density buttons
  elements.densityToggle.querySelectorAll('.toggle-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.density === state.density);
  });
}

// Backend API Connections
async function fetchUserProfile() {
  try {
    const res = await fetch('/api/auth/me');
    if (res.ok) {
      const data = await res.json();
      if (data.user) {
        state.user = data.user;
        elements.userName.textContent = data.user.name || 'Setu User';
        elements.userRole.textContent = data.user.role || 'Portal User';
        elements.userAvatar.textContent = (data.user.name || 'S').charAt(0).toUpperCase();
        return;
      }
    }
  } catch (err) {
    console.warn('Backend session check:', err);
  }
  elements.userName.textContent = 'Setu Portal Demo';
  elements.userRole.textContent = 'Public Session';
}

async function fetchLiveApplications() {
  elements.applicationsContainer.innerHTML = `
    <div class="loading-state">
      <div class="spinner"></div>
      <p>Syncing live data from Setu backend REST API...</p>
    </div>
  `;

  try {
    const res = await fetch('/api/cyber-agent/applications');
    if (!res.ok) throw new Error(`HTTP Error ${res.status}`);
    const data = await res.json();
    state.applications = data.applications || [];
    filterAndRender();
  } catch (err) {
    console.error('Failed to fetch applications:', err);
    elements.applicationsContainer.innerHTML = `
      <div class="loading-state" style="color: #ef4444;">
        <p>⚠️ Unable to fetch live applications from backend API.</p>
        <p style="font-size: 12px; margin-top: 4px; opacity: 0.8;">${err.message}</p>
      </div>
    `;
  }
}

function filterAndRender() {
  if (!state.searchQuery) {
    state.filteredApplications = state.applications;
  } else {
    state.filteredApplications = state.applications.filter(app => {
      const appNo = (app.applicationNo || '').toLowerCase();
      const govtId = (app.officialApplicationId || '').toLowerCase();
      const applicantName = (app.applicant?.name || '').toLowerCase();
      const serviceName = (app.service?.name || '').toLowerCase();
      return appNo.includes(state.searchQuery) ||
             govtId.includes(state.searchQuery) ||
             applicantName.includes(state.searchQuery) ||
             serviceName.includes(state.searchQuery);
    });
  }
  renderApplications();
}

function renderApplications() {
  const container = elements.applicationsContainer;
  container.className = `view-${state.viewMode} density-${state.density}`;

  if (state.filteredApplications.length === 0) {
    container.innerHTML = `
      <div class="loading-state">
        <p>📁 No applications match your search query or criteria.</p>
      </div>
    `;
    return;
  }

  if (state.viewMode === 'list') {
    renderListView(container);
  } else {
    renderGridView(container);
  }
}

function renderListView(container) {
  const rowsHtml = state.filteredApplications.map(app => {
    const govtIdHtml = app.officialApplicationId ? `
      <div class="official-govt-badge" style="margin-top: 4px;">
        <span class="dot"></span>
        Govt Ref: ${escapeHtml(app.officialApplicationId)}
      </div>
    ` : '';

    return `
      <tr>
        <td>
          <div style="font-weight: 600; font-family: var(--font-mono);">${escapeHtml(app.applicationNo)}</div>
          ${govtIdHtml}
        </td>
        <td>
          <div style="font-weight: 500;">${escapeHtml(app.applicant?.name || 'N/A')}</div>
          <div style="font-size: 11px; color: var(--text-muted);">${escapeHtml(app.applicant?.phone || '')}</div>
        </td>
        <td>${escapeHtml(app.service?.name || 'Standard Service')}</td>
        <td><span class="status-badge status-${app.currentStatus}">${escapeHtml(app.currentStatus)}</span></td>
        <td style="font-size: 12px; color: var(--text-secondary);">${formatDate(app.createdAt)}</td>
      </tr>
    `;
  }).join('');

  container.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Application ID</th>
          <th>Applicant</th>
          <th>Service Requested</th>
          <th>Status</th>
          <th>Date Created</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>
  `;
}

function renderGridView(container) {
  const cardsHtml = state.filteredApplications.map(app => {
    const govtIdHtml = app.officialApplicationId ? `
      <div class="official-govt-badge">
        <span class="dot"></span>
        Govt Ref: ${escapeHtml(app.officialApplicationId)}
      </div>
    ` : '';

    return `
      <div class="app-card">
        <div>
          <div class="card-top">
            <span class="app-id-title">${escapeHtml(app.applicationNo)}</span>
            <span class="status-badge status-${app.currentStatus}">${escapeHtml(app.currentStatus)}</span>
          </div>
          <div style="margin-top: 10px;">
            ${govtIdHtml}
          </div>
        </div>

        <div style="border-top: 1px solid var(--border-color); pt-3; margin-top: 6px; padding-top: 12px;">
          <div style="font-size: 12px; color: var(--text-muted);">Customer</div>
          <div style="font-size: 14px; font-weight: 600;">${escapeHtml(app.applicant?.name || 'N/A')}</div>
          
          <div style="font-size: 12px; color: var(--text-muted); margin-top: 8px;">Service</div>
          <div style="font-size: 13px; color: var(--text-secondary);">${escapeHtml(app.service?.name || 'N/A')}</div>
        </div>

        <div style="font-size: 11px; color: var(--text-muted); border-top: 1px solid var(--border-color); padding-top: 10px;">
          Created on ${formatDate(app.createdAt)}
        </div>
      </div>
    `;
  }).join('');

  container.innerHTML = cardsHtml;
}

function formatDate(dateStr) {
  if (!dateStr) return '-';
  try {
    return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(dateStr));
  } catch (e) {
    return dateStr;
  }
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

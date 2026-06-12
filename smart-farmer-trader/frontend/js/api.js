// ============================================================
// js/api.js - Shared Frontend Utilities
// All pages import this for API calls and auth helpers
// ============================================================

const API_BASE = 'http://localhost:5000/api';

// ─── Token Management ─────────────────────────────────────
function getToken() {
  return localStorage.getItem('token');
}

function getUser() {
  const u = localStorage.getItem('user');
  return u ? JSON.parse(u) : null;
}

function saveAuth(token, user) {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
}

function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = '/pages/index.html';
}

// ─── Redirect if not logged in ────────────────────────────
function requireAuth() {
  const token = getToken();
  const user = getUser();
  if (!token || !user) {
    window.location.href = '/pages/index.html';
    return null;
  }
  return user;
}

// ─── Redirect based on role ───────────────────────────────
function requireRole(role) {
  const user = requireAuth();
  if (user && user.role !== role) {
    // Redirect to correct dashboard
    const dest = user.role === 'farmer' ? '/pages/farmer-dashboard.html' : '/pages/marketplace.html';
    window.location.href = dest;
    return null;
  }
  return user;
}

// ─── Core API Request Helper ──────────────────────────────
async function apiRequest(endpoint, method = 'GET', body = null) {
  const headers = {
    'Content-Type': 'application/json'
  };

  const token = getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const options = { method, headers };
  if (body) {
    options.body = JSON.stringify(body);
  }

  try {
    const response = await fetch(`${API_BASE}${endpoint}`, options);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Something went wrong');
    }

    return data;
  } catch (error) {
    throw error;
  }
}

// ─── Auth APIs ────────────────────────────────────────────
const authAPI = {
  register: (data) => apiRequest('/auth/register', 'POST', data),
  login: (data) => apiRequest('/auth/login', 'POST', data)
};

// ─── Crop APIs ────────────────────────────────────────────
const cropAPI = {
  add: (data) => apiRequest('/crops', 'POST', data),
  getAll: (filters = '') => apiRequest(`/crops?${filters}`),
  getMyCrops: () => apiRequest('/crops/my'),
  getById: (id) => apiRequest(`/crops/${id}`),
  delete: (id) => apiRequest(`/crops/${id}`, 'DELETE')
};

// ─── Sensor APIs ──────────────────────────────────────────
const sensorAPI = {
  getLatest: () => apiRequest('/sensor/latest')
};

// ─── Chat APIs ────────────────────────────────────────────
const chatAPI = {
  send: (data) => apiRequest('/chat/send', 'POST', data),
  getConversation: (userId) => apiRequest(`/chat/conversation/${userId}`),
  getContacts: () => apiRequest('/chat/contacts'),
  getUnread: () => apiRequest('/chat/unread')
};

// ─── Profile APIs ─────────────────────────────────────────
const profileAPI = {
  get: () => apiRequest('/profile'),
  update: (data) => apiRequest('/profile', 'PUT', data),
  getById: (id) => apiRequest(`/profile/${id}`)
};

// ─── UI Helpers ───────────────────────────────────────────

// Show an alert message inside a container
function showAlert(containerId, message, type = 'error') {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = `<div class="alert alert-${type}">${message}</div>`;
  setTimeout(() => { el.innerHTML = ''; }, 4000);
}

// Format date nicely
function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

// Format time
function formatTime(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

// Format currency (Indian Rupees)
function formatCurrency(amount) {
  return '₹' + Number(amount).toLocaleString('en-IN');
}

// Get quality badge HTML
function qualityBadge(label, score) {
  const cls = label ? label.toLowerCase() : 'medium';
  return `<span class="quality-badge quality-${cls}">
    ${cls === 'high' ? '🌟' : cls === 'medium' ? '⚡' : '⚠️'} ${label || 'N/A'} (${score}%)
  </span>`;
}

// Get initials for avatar
function getInitials(name) {
  return name ? name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) : '?';
}

// Build quality bar HTML
function qualityBar(score, label) {
  const cls = label ? label.toLowerCase() : 'medium';
  return `
    <div class="quality-bar-wrap">
      <div style="display:flex;justify-content:space-between;font-size:0.78rem;color:var(--text-muted)">
        <span>Quality Score</span><span>${score}%</span>
      </div>
      <div class="quality-bar">
        <div class="quality-bar-fill ${cls}" style="width:${score}%"></div>
      </div>
    </div>`;
}

// Populate navbar user info
function populateNavbar() {
  const user = getUser();
  if (!user) return;

  const nameEl = document.getElementById('nav-user-name');
  const roleEl = document.getElementById('nav-role-badge');
  if (nameEl) nameEl.textContent = user.name;
  if (roleEl) {
    roleEl.textContent = user.role;
    roleEl.className = `role-badge`;
  }
}

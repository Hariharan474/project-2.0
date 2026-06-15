/* ==========================================================================
   Project Hub - App Engine
   Architecture: Global functions for reliable navigation, then full SPA init
   ========================================================================== */

/* ── GLOBAL STATE (accessible before DOMContentLoaded) ─────────────── */
let _projects = [];
let _username  = '';
let _views     = null;
let _tableConfig = {
  search: '', statusFilter: 'All',
  sortBy: 'sno', sortOrder: 'asc',
  currentPage: 1, rowsPerPage: 5
};
let _activeProjectId = null;

try { _projects = JSON.parse(localStorage.getItem('projects')) || []; } catch(e) {}
try { _username  = localStorage.getItem('username') || ''; }           catch(e) {}

/* ── GLOBAL NAVIGATION (called from onclick attributes — never blocked) */
function goTo(viewId, forceAllow) {
  if (!forceAllow && !_username && viewId !== 'home') {
    _showToast('Please enter your name first.', 'error');
    return;
  }
  if (!_views) {
    _views = {
      home:  document.getElementById('home-view'),
      form:  document.getElementById('form-view'),
      table: document.getElementById('table-view')
    };
  }

  /* Hide all views instantly */
  Object.values(_views).forEach(v => {
    if (v) { v.style.display = 'none'; v.classList.remove('active'); }
  });

  /* Show target */
  const t = _views[viewId];
  if (!t) return;
  t.style.display = 'flex';
  // Force reflow so CSS animation restarts
  void t.offsetHeight;
  t.classList.add('active');

  /* Sync nav link highlights */
  document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
  const al = document.getElementById('nav-' + viewId);
  if (al) al.classList.add('active');

  /* Sync URL silently */
  try { history.replaceState(null, '', '#' + viewId); } catch(e) {}

  /* Title */
  document.title = 'Project Hub - ' + viewId.charAt(0).toUpperCase() + viewId.slice(1);

  /* Refresh table when entering table page */
  if (viewId === 'table') {
    _refreshDashboard();
  }
}

/* ── GLOBAL CONTINUE HANDLER (called via onclick="handleContinue()") ── */
function handleContinue() {
  const input = document.getElementById('username-input');
  const group = document.getElementById('username-group');
  const name  = (input ? input.value : '').trim();

  if (!name) {
    if (group) group.classList.add('invalid');
    return;
  }
  if (group) group.classList.remove('invalid');

  _username = name;
  try { localStorage.setItem('username', _username); } catch(e) {}

  /* Update nav user pill */
  const pill    = document.getElementById('user-pill');
  const display = document.getElementById('user-display');
  const welcome = document.getElementById('welcome-text');
  if (display) display.textContent = _username;
  if (pill)    pill.classList.add('visible');
  if (welcome) welcome.innerHTML = 'Welcome, <span>' + _escHtml(_username) + '</span>';

  _showToast('Welcome, ' + _username + '!', 'success');
  goTo('form', true);
}

/* ── GLOBAL PROJECT FORM SUBMIT ──────────────────────────────────────── */
function handleProjectSubmit(e) {
  if (e) e.preventDefault();
  const form = document.getElementById('project-form');
  if (!_validateForm(form, false)) {
    _showToast('Please fix the errors in the form.', 'error');
    return;
  }
  const proj = {
    id:          'PRJ-' + Date.now(),
    name:        _val('pname'),
    type:        _val('ptype'),
    owner:       _val('powner'),
    leader:      _val('pleader'),
    crew:        _val('pcrew'),
    status:      _val('pstatus'),
    startDate:   _val('pstart'),
    endDate:     _val('pend'),
    value:       parseFloat(_val('pvalue'))       || 0,
    collected:   parseFloat(_val('pcollected'))   || 0,
    outstanding: parseFloat(_val('poutstanding')) || 0
  };
  _projects.push(proj);
  try { localStorage.setItem('projects', JSON.stringify(_projects)); } catch(e) {}
  _showToast('Project submitted successfully!', 'success');
  form.reset();
  const out = document.getElementById('poutstanding');
  if (out) out.value = '0';
  goTo('table', true);
}

/* ── GLOBAL EDIT FORM SUBMIT ─────────────────────────────────────────── */
function handleEditSubmit(e) {
  if (e) e.preventDefault();
  const form = document.getElementById('edit-project-form');
  if (!_validateForm(form, true)) {
    _showToast('Please fix the errors in the edit form.', 'error');
    return;
  }
  const idx = _projects.findIndex(p => p.id === _activeProjectId);
  if (idx > -1) {
    _projects[idx].name        = _val('edit-pname');
    _projects[idx].type        = _val('edit-ptype');
    _projects[idx].owner       = _val('edit-powner');
    _projects[idx].leader      = _val('edit-pleader');
    _projects[idx].crew        = _val('edit-pcrew');
    _projects[idx].status      = _val('edit-pstatus');
    _projects[idx].startDate   = _val('edit-pstart');
    _projects[idx].endDate     = _val('edit-pend');
    _projects[idx].value       = parseFloat(_val('edit-pvalue'))       || 0;
    _projects[idx].collected   = parseFloat(_val('edit-pcollected'))   || 0;
    _projects[idx].outstanding = parseFloat(_val('edit-poutstanding')) || 0;
    try { localStorage.setItem('projects', JSON.stringify(_projects)); } catch(e) {}
    _showToast('Project updated successfully.', 'success');
    _closeModal(document.getElementById('edit-modal'));
    _refreshDashboard();
  }
}

/* ── TINY HELPERS (global) ───────────────────────────────────────────── */
function _val(id) {
  const el = document.getElementById(id);
  return el ? el.value : '';
}
function _escHtml(s) {
  if (typeof s !== 'string') return '';
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
          .replace(/"/g,'&quot;').replace(/'/g,'&#039;');
}
function _showToast(msg, type) {
  type = type || 'success';
  const c = document.getElementById('toast-container');
  if (!c) return;
  const t = document.createElement('div');
  t.className = 'toast toast-' + type;
  const icon = type === 'success' ? 'check-circle' : 'x-circle';
  t.innerHTML = '<i data-lucide="' + icon + '"></i><div class="toast-content">' + _escHtml(msg) + '</div>';
  c.appendChild(t);
  if (typeof lucide !== 'undefined') lucide.createIcons();
  setTimeout(() => {
    t.style.animation = 'fadeOut 0.3s ease forwards';
    setTimeout(() => t.remove(), 300);
  }, 3500);
}
function _openModal(modal) {
  if (modal) { modal.classList.add('active'); document.body.style.overflow = 'hidden'; }
}
function _closeModal(modal) {
  if (modal) { modal.classList.remove('active'); document.body.style.overflow = ''; _activeProjectId = null; }
}

/* ═══════════════════════════════════════════════════════════════════════
   DOMCONTENTLOADED — run after everything above is already defined
   ═══════════════════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {

  /* Icons */
  if (typeof lucide !== 'undefined') lucide.createIcons();

  /* Initialise view map */
  _views = {
    home:  document.getElementById('home-view'),
    form:  document.getElementById('form-view'),
    table: document.getElementById('table-view')
  };

  /* ── 1. Initial navigation ──────────────────────────────────────── */
  const hash = window.location.hash.substring(1);
  if (hash && _views[hash] && (_username || hash === 'home')) {
    goTo(hash);
  } else {
    goTo('home');
  }

  /* Restore username in input field */
  const usernameInput = document.getElementById('username-input');
  if (_username && usernameInput) usernameInput.value = _username;

  /* Update nav pill if already logged in */
  if (_username) {
    const pill    = document.getElementById('user-pill');
    const display = document.getElementById('user-display');
    const welcome = document.getElementById('welcome-text');
    if (display) display.textContent = _username;
    if (pill)    pill.classList.add('visible');
    if (welcome) welcome.innerHTML = 'Welcome, <span>' + _escHtml(_username) + '</span>';
  }

  /* ── 2. Hash change (browser back/forward) ──────────────────────── */
  window.addEventListener('hashchange', () => {
    const h = window.location.hash.substring(1);
    if (h && _views[h]) goTo(h, !!_username);
  });

  /* ── 3. Nav links ───────────────────────────────────────────────── */
  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      const target = link.getAttribute('data-target');
      if (!_username && target !== 'home') {
        _showToast('Please enter your name first.', 'error');
        return;
      }
      goTo(target);
    });
  });

  /* Nav brand link */
  const brandLink = document.getElementById('brand-link');
  if (brandLink) {
    brandLink.addEventListener('click', e => { e.preventDefault(); goTo('home'); });
  }

  /* ── 4. Hamburger menu ──────────────────────────────────────────── */
  const hamburger    = document.getElementById('mobile-menu-btn');
  const navLinksList = document.getElementById('navbar-links');
  if (hamburger) {
    hamburger.addEventListener('click', () => {
      hamburger.classList.toggle('open');
      if (navLinksList) navLinksList.classList.toggle('open');
    });
  }
  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
      if (hamburger) hamburger.classList.remove('open');
      if (navLinksList) navLinksList.classList.remove('open');
    });
  });

  /* Navbar scroll effect */
  window.addEventListener('scroll', () => {
    const navbar = document.getElementById('global-navbar');
    if (navbar) navbar.classList.toggle('scrolled', window.scrollY > 20);
  });

  /* ── 5. Form calculations (auto-compute outstanding) ────────────── */
  function bindCalc(valId, colId, outId) {
    const v = document.getElementById(valId);
    const c = document.getElementById(colId);
    const o = document.getElementById(outId);
    if (!v || !c || !o) return;
    const calc = () => { o.value = Math.max(0, (parseFloat(v.value)||0) - (parseFloat(c.value)||0)).toFixed(2); };
    v.addEventListener('input', calc);
    c.addEventListener('input', calc);
  }
  bindCalc('pvalue', 'pcollected', 'poutstanding');
  bindCalc('edit-pvalue', 'edit-pcollected', 'edit-poutstanding');

  /* ── 6. Reset Form button ───────────────────────────────────────── */
  const resetBtn = document.getElementById('reset-form-btn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      const form = document.getElementById('project-form');
      if (form) form.reset();
      document.querySelectorAll('#project-form .form-group').forEach(g => g.classList.remove('invalid'));
      const out = document.getElementById('poutstanding');
      if (out) out.value = '0';
      _showToast('Form fields cleared.', 'success');
    });
  }

  /* ── 7. Table controls ──────────────────────────────────────────── */
  const searchInput  = document.getElementById('table-search');
  const filterSelect = document.getElementById('table-filter-status');
  if (searchInput) {
    searchInput.addEventListener('input', e => {
      _tableConfig.search      = e.target.value.toLowerCase();
      _tableConfig.currentPage = 1;
      _renderTable();
    });
  }
  if (filterSelect) {
    filterSelect.addEventListener('change', e => {
      _tableConfig.statusFilter = e.target.value;
      _tableConfig.currentPage  = 1;
      _renderTable();
    });
  }

  /* Column sort */
  document.querySelectorAll('.project-table th[data-sort]').forEach(th => {
    th.addEventListener('click', () => {
      const field = th.getAttribute('data-sort');
      if (_tableConfig.sortBy === field) {
        _tableConfig.sortOrder = _tableConfig.sortOrder === 'asc' ? 'desc' : 'asc';
      } else {
        _tableConfig.sortBy    = field;
        _tableConfig.sortOrder = 'asc';
      }
      document.querySelectorAll('.project-table th[data-sort]').forEach(h => h.classList.remove('sort-asc','sort-desc'));
      th.classList.add(_tableConfig.sortOrder === 'asc' ? 'sort-asc' : 'sort-desc');
      _renderTable();
    });
  });

  /* Export buttons */
  const pdfBtn   = document.getElementById('btn-export-pdf');
  const excelBtn = document.getElementById('btn-export-excel');
  const printBtn = document.getElementById('btn-print-table');
  if (pdfBtn)   pdfBtn.addEventListener('click',   _exportPDF);
  if (excelBtn) excelBtn.addEventListener('click', _exportExcel);
  if (printBtn) printBtn.addEventListener('click', () => window.print());

  /* ── 8. Modals ──────────────────────────────────────────────────── */
  const detailModal = document.getElementById('detail-modal');
  const editModal   = document.getElementById('edit-modal');
  const deleteModal = document.getElementById('delete-modal');

  const closeIds = [
    ['detail-modal-close', detailModal],
    ['edit-modal-close',   editModal],
    ['edit-cancel-btn',    editModal],
    ['delete-modal-close', deleteModal],
    ['delete-cancel-btn',  deleteModal]
  ];
  closeIds.forEach(([id, modal]) => {
    const el = document.getElementById(id);
    if (el && modal) el.addEventListener('click', () => _closeModal(modal));
  });

  window.addEventListener('click', e => {
    if (e.target.classList.contains('modal-overlay')) _closeModal(e.target);
  });

  /* Delete confirm */
  const delConfirmBtn = document.getElementById('delete-confirm-btn');
  if (delConfirmBtn) {
    delConfirmBtn.addEventListener('click', () => {
      _projects = _projects.filter(p => p.id !== _activeProjectId);
      try { localStorage.setItem('projects', JSON.stringify(_projects)); } catch(e) {}
      _showToast('Project deleted successfully.', 'success');
      _closeModal(deleteModal);
      _refreshDashboard();
    });
  }

  /* ── 9. Canvas Particles (light theme) ──────────────────────────── */
  _initParticles();

  /* ── 10. Initial dashboard render ───────────────────────────────── */
  _refreshDashboard();

  /* Re-create icons after setup */
  if (typeof lucide !== 'undefined') lucide.createIcons();

}); /* end DOMContentLoaded */

/* ═══════════════════════════════════════════════════════════════════════
   PRIVATE FUNCTIONS (prefixed _)
   ═══════════════════════════════════════════════════════════════════════ */

function _validateForm(form, isEdit) {
  let ok = true;
  const p = isEdit ? 'edit-' : '';
  form.querySelectorAll('.form-group').forEach(g => g.classList.remove('invalid'));

  const req = ['pname','ptype','powner','pleader','pcrew','pstatus','pstart','pend','pvalue','pcollected'];
  req.forEach(field => {
    const el  = document.getElementById(p + field);
    const grp = document.getElementById(p + field + '-group');
    if (!el || !grp) return;
    if (!el.value || el.value.trim() === '') { grp.classList.add('invalid'); ok = false; }
  });

  /* Value >= 0 */
  const valEl = document.getElementById(p + 'pvalue');
  const valGrp = document.getElementById(p + 'pvalue-group');
  if (valEl && valGrp && valEl.value !== '' && parseFloat(valEl.value) < 0) {
    valGrp.classList.add('invalid'); ok = false;
  }

  /* Collected <= Value */
  const colEl  = document.getElementById(p + 'pcollected');
  const colGrp = document.getElementById(p + 'pcollected-group');
  if (colEl && colGrp && valEl) {
    const col = parseFloat(colEl.value) || 0;
    const val = parseFloat(valEl.value) || 0;
    if (col < 0) { colGrp.classList.add('invalid'); ok = false; }
    else if (col > val && valEl.value !== '') { colGrp.classList.add('invalid'); ok = false; }
  }

  /* End date >= Start date */
  const startEl  = document.getElementById(p + 'pstart');
  const endEl    = document.getElementById(p + 'pend');
  const endGrp   = document.getElementById(p + 'pend-group');
  if (startEl && endEl && endGrp && startEl.value && endEl.value) {
    if (new Date(endEl.value) < new Date(startEl.value)) {
      endGrp.classList.add('invalid'); ok = false;
    }
  }

  if (typeof lucide !== 'undefined') lucide.createIcons();
  return ok;
}

function _refreshDashboard() {
  const total       = _projects.length;
  const active      = _projects.filter(p => p.status === 'In Progress' || p.status === 'Pending').length;
  const completed   = _projects.filter(p => p.status === 'Completed').length;
  const totalVal    = _projects.reduce((s,p) => s + p.value,       0);
  const totalCol    = _projects.reduce((s,p) => s + p.collected,   0);
  const totalOut    = _projects.reduce((s,p) => s + p.outstanding, 0);

  _animCount('stat-total-projects',    total,     false);
  _animCount('stat-active-projects',   active,    false);
  _animCount('stat-completed-projects',completed, false);
  _animCount('stat-total-value',       totalVal,  true);
  _animCount('stat-total-collected',   totalCol,  true);
  _animCount('stat-total-outstanding', totalOut,  true);

  _renderTable();
}

function _animCount(id, end, isCurrency) {
  const el = document.getElementById(id);
  if (!el) return;
  const duration = 700;
  const start    = performance.now();
  (function step(now) {
    const progress = Math.min((now - start) / duration, 1);
    const ease     = progress * (2 - progress);
    const cur      = ease * end;
    el.textContent = isCurrency ? '$' + Math.floor(cur).toLocaleString() : Math.floor(cur).toString();
    if (progress < 1) requestAnimationFrame(step);
    else el.textContent = isCurrency ? '$' + end.toLocaleString() : end.toString();
  })(start);
}

function _renderTable() {
  const tbody = document.getElementById('project-table-rows');
  if (!tbody) return;
  tbody.innerHTML = '';

  let rows = _projects.filter(p => {
    if (_tableConfig.statusFilter !== 'All' && p.status !== _tableConfig.statusFilter) return false;
    if (_tableConfig.search) {
      const q = _tableConfig.search;
      return [p.name, p.type, p.owner, p.leader, p.crew].some(f => f.toLowerCase().includes(q));
    }
    return true;
  });

  rows.sort((a, b) => {
    let vA = _tableConfig.sortBy === 'sno' ? _projects.indexOf(a) : a[_tableConfig.sortBy];
    let vB = _tableConfig.sortBy === 'sno' ? _projects.indexOf(b) : b[_tableConfig.sortBy];
    if (typeof vA === 'string') vA = vA.toLowerCase();
    if (typeof vB === 'string') vB = vB.toLowerCase();
    if (vA < vB) return _tableConfig.sortOrder === 'asc' ? -1 : 1;
    if (vA > vB) return _tableConfig.sortOrder === 'asc' ?  1 : -1;
    return 0;
  });

  if (rows.length === 0) {
    tbody.innerHTML = `<tr><td colspan="13" style="text-align:center;padding:3rem;color:#718096;">
      <i data-lucide="folder-open" style="width:40px;height:40px;opacity:0.4;display:block;margin:0 auto 1rem;"></i>
      No projects found.
    </td></tr>`;
    _setText('pagination-description', 'Showing 0 of 0 entries');
    const pc = document.getElementById('pagination-buttons-container');
    if (pc) pc.innerHTML = '';
    if (typeof lucide !== 'undefined') lucide.createIcons();
    return;
  }

  const total = rows.length;
  const pages = Math.ceil(total / _tableConfig.rowsPerPage);
  _tableConfig.currentPage = Math.max(1, Math.min(_tableConfig.currentPage, pages));
  const s0 = (_tableConfig.currentPage - 1) * _tableConfig.rowsPerPage;
  const s1 = Math.min(s0 + _tableConfig.rowsPerPage, total);
  const page = rows.slice(s0, s1);

  page.forEach(proj => {
    const sno = _projects.indexOf(proj) + 1;
    const tr  = document.createElement('tr');
    const badges = { Pending:'badge-pending','In Progress':'badge-progress', Completed:'badge-completed','On Hold':'badge-hold' };
    const badge  = badges[proj.status] || 'badge-pending';
    const crew   = proj.crew ? proj.crew.split('\n')[0] + (proj.crew.includes('\n') ? '…' : '') : '';
    tr.innerHTML = `
      <td class="td-sno">${sno}</td>
      <td class="td-name" title="${_escHtml(proj.name)}">${_escHtml(proj.name)}</td>
      <td>${_escHtml(proj.type)}</td>
      <td class="td-owner">${_escHtml(proj.owner)}</td>
      <td class="td-leader">${_escHtml(proj.leader)}</td>
      <td title="${_escHtml(proj.crew)}">${_escHtml(crew)}</td>
      <td><span class="status-badge ${badge}">${proj.status}</span></td>
      <td>${proj.startDate}</td>
      <td>${proj.endDate}</td>
      <td class="td-value">$${proj.value.toLocaleString()}</td>
      <td class="td-collected">$${proj.collected.toLocaleString()}</td>
      <td class="td-outstanding">$${proj.outstanding.toLocaleString()}</td>
      <td>
        <div class="table-actions">
          <button class="action-btn action-btn-view" data-id="${proj.id}" title="View"><i data-lucide="eye"></i></button>
          <button class="action-btn action-btn-edit" data-id="${proj.id}" title="Edit"><i data-lucide="edit-3"></i></button>
          <button class="action-btn action-btn-duplicate" data-id="${proj.id}" title="Duplicate"><i data-lucide="copy"></i></button>
          <button class="action-btn action-btn-delete" data-id="${proj.id}" title="Delete"><i data-lucide="trash-2"></i></button>
        </div>
      </td>`;
    tbody.appendChild(tr);
  });

  _setText('pagination-description', `Showing ${s0+1}–${s1} of ${total} entries`);
  _renderPagination(pages);
  _bindTableActions();
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function _setText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

function _renderPagination(pages) {
  const c = document.getElementById('pagination-buttons-container');
  if (!c) return;
  c.innerHTML = '';
  if (pages <= 1) return;

  const mk = (label, page, disabled, isActive) => {
    const b = document.createElement('button');
    b.className = 'page-btn' + (isActive ? ' active' : '');
    b.innerHTML  = label;
    b.disabled   = disabled;
    b.addEventListener('click', () => { _tableConfig.currentPage = page; _renderTable(); });
    c.appendChild(b);
  };
  mk('<i data-lucide="chevron-left" style="width:14px;height:14px;"></i>', _tableConfig.currentPage - 1, _tableConfig.currentPage === 1, false);
  for (let i = 1; i <= pages; i++) mk(i, i, false, i === _tableConfig.currentPage);
  mk('<i data-lucide="chevron-right" style="width:14px;height:14px;"></i>', _tableConfig.currentPage + 1, _tableConfig.currentPage === pages, false);
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function _bindTableActions() {
  const detailModal = document.getElementById('detail-modal');
  const editModal   = document.getElementById('edit-modal');
  const deleteModal = document.getElementById('delete-modal');

  document.querySelectorAll('.action-btn-view').forEach(btn => {
    btn.addEventListener('click', () => {
      const p = _projects.find(x => x.id === btn.getAttribute('data-id'));
      if (!p) return;
      ['pname','ptype','powner','pleader','pcrew','pstatus','pstart','pend'].forEach(f => {
        _setText('view-' + f, p[f.replace('p','')]);
      });
      _setText('view-pname',   p.name);
      _setText('view-ptype',   p.type);
      _setText('view-powner',  p.owner);
      _setText('view-pleader', p.leader);
      _setText('view-pcrew',   p.crew);
      _setText('view-pstatus', p.status);
      _setText('view-pstart',  p.startDate);
      _setText('view-pend',    p.endDate);
      _setText('view-pvalue',       '$' + p.value.toLocaleString());
      _setText('view-pcollected',   '$' + p.collected.toLocaleString());
      _setText('view-poutstanding', '$' + p.outstanding.toLocaleString());
      _openModal(detailModal);
    });
  });

  document.querySelectorAll('.action-btn-edit').forEach(btn => {
    btn.addEventListener('click', () => {
      const p = _projects.find(x => x.id === btn.getAttribute('data-id'));
      if (!p) return;
      _activeProjectId = p.id;
      _setVal('edit-pname',   p.name);
      _setVal('edit-ptype',   p.type);
      _setVal('edit-powner',  p.owner);
      _setVal('edit-pleader', p.leader);
      _setVal('edit-pcrew',   p.crew);
      _setVal('edit-pstatus', p.status);
      _setVal('edit-pstart',  p.startDate);
      _setVal('edit-pend',    p.endDate);
      _setVal('edit-pvalue',       p.value);
      _setVal('edit-pcollected',   p.collected);
      _setVal('edit-poutstanding', p.outstanding);
      document.querySelectorAll('#edit-project-form .form-group').forEach(g => g.classList.remove('invalid'));
      _openModal(editModal);
    });
  });

  document.querySelectorAll('.action-btn-duplicate').forEach(btn => {
    btn.addEventListener('click', () => {
      const p = _projects.find(x => x.id === btn.getAttribute('data-id'));
      if (!p) return;
      _projects.push({ ...p, id: 'PRJ-' + Date.now(), name: p.name + ' (Copy)' });
      try { localStorage.setItem('projects', JSON.stringify(_projects)); } catch(e) {}
      _showToast('Duplicated "' + p.name + '".', 'success');
      _refreshDashboard();
    });
  });

  document.querySelectorAll('.action-btn-delete').forEach(btn => {
    btn.addEventListener('click', () => {
      const p = _projects.find(x => x.id === btn.getAttribute('data-id'));
      if (!p) return;
      _activeProjectId = p.id;
      _setText('delete-project-name', p.name);
      _openModal(deleteModal);
    });
  });
}

function _setVal(id, val) {
  const el = document.getElementById(id);
  if (el) el.value = val;
}

/* ── PDF Export ─────────────────────────────────────────────────────── */
function _exportPDF() {
  if (_projects.length === 0) { _showToast('No data to export.', 'error'); return; }
  try {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'landscape' });

    doc.setFillColor(30,58,95);    /* #1E3A5F Navy */
    doc.rect(0, 0, 300, 35, 'F');
    doc.setFont('Helvetica','bold'); doc.setFontSize(20); doc.setTextColor(255,255,255);
    doc.text('PROJECT HUB', 14, 15);
    doc.setFont('Helvetica','normal'); doc.setFontSize(10); doc.setTextColor(22,101,52);  /* #166534 */
    doc.text('Project Management Dashboard Report', 14, 22);
    doc.setFontSize(8); doc.setTextColor(160,170,180);
    doc.text(`Generated: ${new Date().toLocaleDateString()} | User: ${_username || 'Guest'}`, 14, 29);

    const totalVal = _projects.reduce((s,p) => s+p.value, 0);
    const totalCol = _projects.reduce((s,p) => s+p.collected, 0);
    const totalOut = _projects.reduce((s,p) => s+p.outstanding, 0);
    doc.setFontSize(9); doc.setFont('Helvetica','bold'); doc.setTextColor(30,58,95);
    doc.text(`Summary: ${_projects.length} Projects | Value: $${totalVal.toLocaleString()} | Collected: $${totalCol.toLocaleString()} | Outstanding: $${totalOut.toLocaleString()}`, 14, 42);

    doc.autoTable({
      head: [['#','Project Name','Type','Owner','Leader','Status','Start','End','Value','Collected','Outstanding']],
      body: _projects.map((p,i) => [i+1,p.name,p.type,p.owner,p.leader,p.status,p.startDate,p.endDate,`$${p.value.toLocaleString()}`,`$${p.collected.toLocaleString()}`,`$${p.outstanding.toLocaleString()}`]),
      startY: 48,
      theme: 'grid',
      headStyles: { fillColor:[30,58,95], textColor:[255,255,255], fontSize:9, fontStyle:'bold' },
      alternateRowStyles: { fillColor:[248,249,252] },
      styles: { fontSize:8, cellPadding:3 }
    });
    doc.save('project_hub_report.pdf');
    _showToast('PDF downloaded.', 'success');
  } catch(e) { console.error(e); _showToast('PDF export failed.', 'error'); }
}

/* ── Excel Export ───────────────────────────────────────────────────── */
function _exportExcel() {
  if (_projects.length === 0) { _showToast('No data to export.', 'error'); return; }
  const data = _projects.map((p,i) => ({
    'S.No': i+1, 'Project Name':p.name, 'Type':p.type, 'Owner':p.owner,
    'Leader':p.leader, 'Crew':p.crew, 'Status':p.status,
    'Start Date':p.startDate, 'End Date':p.endDate,
    'Value (USD)':p.value, 'Collected (USD)':p.collected, 'Outstanding (USD)':p.outstanding
  }));
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Projects');
  const maxLen = data.reduce((acc,row) => {
    Object.keys(row).forEach((k,i) => { acc[i] = Math.max(acc[i]||0, String(row[k]).length, k.length); });
    return acc;
  }, []);
  ws['!cols'] = maxLen.map(l => ({ wch: l + 2 }));
  XLSX.writeFile(wb, 'project_hub_export.xlsx');
  _showToast('Excel downloaded.', 'success');
}

/* ── Canvas Particles (light theme) ─────────────────────────────────── */
function _initParticles() {
  const canvas = document.getElementById('bg-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const mouse = { x: null, y: null, r: 110 };
  let particles = [];

  function resize() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
    build();
  }

  class Dot {
    constructor() {
      this.x  = Math.random() * canvas.width;
      this.y  = Math.random() * canvas.height;
      this.vx = (Math.random() - 0.5) * 0.5;
      this.vy = (Math.random() - 0.5) * 0.5;
      this.r  = Math.random() * 1.8 + 0.6;
      const palette = [
        `rgba(30,58,95,${Math.random()*0.16+0.07})`,
        `rgba(22,101,52,${Math.random()*0.13+0.05})`,
        `rgba(44,82,130,${Math.random()*0.11+0.04})`
      ];
      this.color = palette[Math.floor(Math.random()*palette.length)];
    }
    update() {
      if (this.x < 0 || this.x > canvas.width)  this.vx *= -1;
      if (this.y < 0 || this.y > canvas.height)  this.vy *= -1;
      if (mouse.x !== null) {
        const dx = this.x - mouse.x, dy = this.y - mouse.y;
        const d  = Math.sqrt(dx*dx + dy*dy);
        if (d < mouse.r) { const f = (mouse.r-d)/mouse.r; this.x += dx/d*f*1.2; this.y += dy/d*f*1.2; }
      }
      this.x += this.vx; this.y += this.vy;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.r, 0, Math.PI*2);
      ctx.fillStyle = this.color;
      ctx.fill();
    }
  }

  function build() {
    const n = window.innerWidth < 768 ? 18 : 38;
    particles = Array.from({ length: n }, () => new Dot());
  }

  function connect() {
    const maxD = 105;
    for (let a = 0; a < particles.length; a++) {
      for (let b = a+1; b < particles.length; b++) {
        const dx = particles[a].x - particles[b].x;
        const dy = particles[a].y - particles[b].y;
        const d  = Math.sqrt(dx*dx + dy*dy);
        if (d < maxD) {
          ctx.strokeStyle = `rgba(30,58,95,${(1-d/maxD)*0.08})`;
          ctx.lineWidth   = 0.75;
          ctx.beginPath();
          ctx.moveTo(particles[a].x, particles[a].y);
          ctx.lineTo(particles[b].x, particles[b].y);
          ctx.stroke();
        }
      }
    }
  }

  function loop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => p.update());
    connect();
    requestAnimationFrame(loop);
  }

  window.addEventListener('resize', resize);
  window.addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
  window.addEventListener('mouseout',  () => { mouse.x = null; mouse.y = null; });
  resize();
  loop();
}

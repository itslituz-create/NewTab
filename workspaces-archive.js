(() => {
  const PROJECTS_KEY = 'workspaceProjectsV1';
  const grid = document.getElementById('workspaces-grid');
  const createDialog = document.getElementById('workspace-create-dialog');
  const form = document.getElementById('workspace-create-form');
  const folderOptions = document.getElementById('workspace-folder-options');
  const groupSelect = document.getElementById('workspace-tab-group');
  const groupSelectWrap = document.querySelector('.workspace-tab-select-wrap');
  const groupSelectTrigger = document.getElementById('workspace-tab-group-trigger');
  const groupSelectValue = document.getElementById('workspace-tab-group-value');
  const groupSelectDetail = document.getElementById('workspace-tab-group-detail');
  const groupSelectMenu = document.getElementById('workspace-tab-group-menu');
  const formStatus = document.getElementById('workspace-create-status');
  const deleteDialog = document.getElementById('workspace-delete-dialog');
  const sectionActive = document.getElementById('show-active-workspaces');
  const sectionArchived = document.getElementById('show-archived-workspaces');
  const activeCount = document.getElementById('active-workspaces-count');
  const archivedCount = document.getElementById('archived-workspaces-count');
  if (!grid || !createDialog || !form || !folderOptions || !groupSelect || !formStatus || !deleteDialog || !sectionActive || !sectionArchived || !activeCount || !archivedCount) return;
  let workspaceView = 'active';
  let editingId = null;
  let deletingId = null;
  let projectsSnapshot = [];
  const completionPending = new Map();
  function setTabGroupMenuOpen(open) {
    if (!groupSelectMenu || !groupSelectTrigger) return;
    groupSelectMenu.hidden = !open;
    groupSelectTrigger.setAttribute('aria-expanded', String(open));
    groupSelectWrap?.classList.toggle('is-open', open);
  }
  function renderTabGroupPicker() {
    if (!groupSelectMenu || !groupSelectTrigger || !groupSelectValue || !groupSelectDetail) return;
    const selected = groupSelect.selectedOptions[0] || groupSelect.options[0];
    groupSelectValue.textContent = selected?.textContent || 'Sin grupo de Tabs';
    const selectedCount = Number(selected?.dataset.tabCount || 0);
    groupSelectDetail.textContent = selected?.value
      ? `${selectedCount} ${selectedCount === 1 ? 'pestaña guardada' : 'pestañas guardadas'}`
      : 'Continúa sin pestañas vinculadas';
    groupSelectMenu.replaceChildren();
    [...groupSelect.options].forEach((option) => {
      const choice = document.createElement('button');
      choice.type = 'button';
      choice.className = 'workspace-tab-option';
      choice.setAttribute('role', 'option');
      choice.setAttribute('aria-selected', String(option.value === groupSelect.value));
      const name = document.createElement('strong');
      name.textContent = option.textContent;
      const detail = document.createElement('small');
      const count = Number(option.dataset.tabCount || 0);
      detail.textContent = option.value ? `${count} ${count === 1 ? 'pestaña guardada' : 'pestañas guardadas'}` : 'Sin pestañas vinculadas';
      choice.append(name, detail);
      choice.addEventListener('click', () => {
        groupSelect.value = option.value;
        groupSelect.dispatchEvent(new Event('change', { bubbles: true }));
        setTabGroupMenuOpen(false);
        groupSelectTrigger.focus();
      });
      groupSelectMenu.append(choice);
    });
  }
  function populateTabGroupSelect(groups, selectedId = '') {
    groupSelect.replaceChildren(new Option('Sin grupo de Tabs', ''));
    (Array.isArray(groups) ? groups : []).forEach((group) => {
      const option = new Option(group.name, group.id);
      option.dataset.tabCount = String(Array.isArray(group.tabs) ? group.tabs.length : 0);
      groupSelect.add(option);
    });
    groupSelect.value = selectedId || '';
    renderTabGroupPicker();
    setTabGroupMenuOpen(false);
  }
  function openWorkspace(project) {
    location.assign(chrome.runtime.getURL('workspace.html?id=' + encodeURIComponent(project.id)));
  }
  function syncWorkspaceTask(project) {
    try {
      const tasks = JSON.parse(localStorage.getItem('mistareas') || '[]');
      let task = tasks.find((item) => item.workspaceProjectId === project.id);
      const due = getDeadline(project);
      if (!task && due) {
        task = { id: 'project-task-' + project.id, workspaceProjectId: project.id, titulo: project.name,
          dia: due.getDate(), mes: due.getMonth(), anio: due.getFullYear(),
          fechaTexto: String(due.getDate()).padStart(2, '0') + '/' + String(due.getMonth() + 1).padStart(2, '0'),
          completada: Boolean(project.completed) };
        tasks.push(task);
      } else if (task) {
        task.titulo = project.name;
        task.completada = Boolean(project.completed);
        if (due) { task.dia = due.getDate(); task.mes = due.getMonth(); task.anio = due.getFullYear(); }
      }
      localStorage.setItem('mistareas', JSON.stringify(tasks));
    } catch (_error) {}
  }
  async function populateCreateOptions() {
    const saved = await chrome.storage.local.get(['notebookWorkspace', 'savedTabWorkspaces']);
    folderOptions.replaceChildren();
    const folders = Array.isArray(saved.notebookWorkspace && saved.notebookWorkspace.folders) ? saved.notebookWorkspace.folders : [];
    if (!folders.length) {
      const empty = document.createElement('p');
      empty.className = 'workspace-folder-empty';
      empty.textContent = 'Primero crea al menos una carpeta en Notas.';
      folderOptions.append(empty);
    } else {
      folders.slice().sort((a, b) => a.name.localeCompare(b.name, 'es')).forEach((folder) => {
        const label = document.createElement('label');
        label.className = 'workspace-folder-choice';
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.value = folder.id;
        const name = document.createElement('span');
        name.textContent = folder.name;
        label.append(checkbox, name);
        folderOptions.append(label);
      });
    }
    populateTabGroupSelect(saved.savedTabWorkspaces);
  }

  function getDeadline(project) {
    if (!project || !project.deadline) return null;
    const date = new Date(project.deadline);
    return Number.isFinite(date.getTime()) ? date : null;
  }
  function isPastDeadline(project) {
    const date = getDeadline(project);
    return Boolean(date && date.getTime() < Date.now());
  }
  function archiveIfNeeded(items) {
    let changed = false;
    const now = Date.now();
    items.forEach((project) => {
      if (!project || project.archivedAt) return;
      if (project.completed) {
        project.archivedAt = project.completedAt || now;
        project.archiveReason = 'completed';
        changed = true;
      } else if (!project.restoredAfterExpiry && isPastDeadline(project)) {
        project.archivedAt = now;
        project.archiveReason = 'expired';
        changed = true;
      }
    });
    return changed;
  }
  function showFormStatus(message, isError) {
    formStatus.textContent = message || '';
    formStatus.hidden = !message;
    formStatus.classList.toggle('is-error', Boolean(isError));
  }
  function refreshFromProjects(items, persistArchive = true) {
    const projects = Array.isArray(items) ? items.map((project) => ({ ...project })) : [];
    const changed = archiveIfNeeded(projects);
    projectsSnapshot = projects;
    renderArchiveAwareProjects(projects);
    if (changed && persistArchive) chrome.storage.local.set({ [PROJECTS_KEY]: projects }).catch(() => {});
  }
  function button(label, title, className, text) {
    const element = document.createElement('button');
    element.type = 'button';
    element.className = className;
    if (className === 'workspace-card-delete') element.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg>';
    else element.textContent = text;
    element.title = title;
    element.setAttribute('aria-label', label);
    return element;
  }
  function deadlineLabel(project) {
    const date = getDeadline(project);
    return date ? 'Límite · ' + new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }).format(date) : 'Sin fecha límite';
  }
  function renderArchiveAwareProjects(input) {
    const projects = Array.isArray(input) ? input.map((project) => ({ ...project })) : [];
    const needsSave = archiveIfNeeded(projects);
    projectsSnapshot = projects;
    const active = projects.filter((project) => !project.archivedAt);
    const archived = projects.filter((project) => Boolean(project.archivedAt));
    activeCount.textContent = String(active.length);
    archivedCount.textContent = String(archived.length);
    sectionActive.classList.toggle('is-active', workspaceView === 'active');
    sectionArchived.classList.toggle('is-active', workspaceView === 'archived');
    sectionActive.setAttribute('aria-pressed', String(workspaceView === 'active'));
    sectionArchived.setAttribute('aria-pressed', String(workspaceView === 'archived'));
    grid.replaceChildren();
    const visible = (workspaceView === 'archived' ? archived : active)
      .sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));
    if (!visible.length) {
      const empty = document.createElement('div');
      empty.className = 'workspaces-empty';
      const inner = document.createElement('div');
      const heading = document.createElement('strong');
      const detail = document.createElement('span');
      heading.textContent = workspaceView === 'archived' ? 'No hay workspaces archivados' : 'Aún no tienes workspaces activos';
      detail.textContent = workspaceView === 'archived' ? 'Los completados o vencidos aparecerán aquí.' : 'Crea uno para reunir tus notas, enlaces y tareas.';
      inner.append(heading, detail);
      empty.append(inner);
      grid.append(empty);
    } else {
      visible.forEach((project) => {
        const isArchived = Boolean(project.archivedAt);
        const card = document.createElement('article');
        card.className = 'workspace-card' + (project.completed ? ' is-completed' : '') + (isArchived ? ' is-archived' : '');
        card.dataset.projectId = project.id;
        if (!isArchived) {
          card.tabIndex = 0;
          card.setAttribute('role', 'button');
          card.setAttribute('aria-label', 'Abrir ' + project.name);
        }

        const copy = document.createElement('div');
        copy.className = 'workspace-card-copy';
        const title = document.createElement('h2');
        title.textContent = project.name;
        const folderCount = Array.isArray(project.folderIds) ? project.folderIds.length : 0;
        const info = document.createElement('p');
        info.textContent = folderCount + (folderCount === 1 ? ' carpeta de notas' : ' carpetas de notas');
        copy.append(title, info);

        const top = document.createElement('div');
        top.className = 'workspace-card-top-actions';
        if (!isArchived) {
          top.append(button('Editar ' + project.name, 'Editar workspace', 'workspace-card-edit', '✎'));
        }
        top.append(button('Eliminar ' + project.name, 'Eliminar workspace', 'workspace-card-delete', '×'));

        const footer = document.createElement('div');
        footer.className = 'workspace-card-footer';
        const date = document.createElement('span');
        date.className = 'workspace-card-date';
        date.textContent = deadlineLabel(project);
        if (isArchived) {
          const badge = document.createElement('span');
          badge.className = 'workspace-completed-badge';
          badge.textContent = project.archiveReason === 'expired' ? 'Fecha límite vencida' : 'Completado';
          footer.append(date, badge, button('Recuperar ' + project.name, 'Recuperar workspace', 'workspace-card-restore', 'Recuperar'));
          card.append(copy, top, footer);
        } else {
          const complete = button('Completar ' + project.name, 'Pulsa dos veces para completar', 'workspace-card-complete', 'Completar');
          const pending = completionPending.get(project.id);
          if (pending) {
            complete.textContent = 'Confirmar';
            complete.title = 'Vuelve a pulsar para completar';
            complete.classList.add('is-confirming');
            complete.setAttribute('aria-label', 'Confirmar que completaste ' + project.name);
          }
          footer.append(date, complete, button('Entrar a ' + project.name, 'Entrar al workspace', 'workspace-card-open', 'Entrar'));
          card.append(copy, top, footer);
          card.addEventListener('click', (event) => {
            if (!event.target.closest('button')) openWorkspace(project);
          });
          card.addEventListener('keydown', (event) => {
            if ((event.key === 'Enter' || event.key === ' ') && event.target === card) {
              event.preventDefault();
              openWorkspace(project);
            }
          });
        }
        grid.append(card);
      });
    }
    if (needsSave) chrome.storage.local.set({ [PROJECTS_KEY]: projects }).catch(() => {});
  }

  function openWorkspaceEdit(project) {
    editingId = project.id;
    showFormStatus('', false);
    form.reset();
    document.getElementById('workspace-dialog-title').textContent = 'Editar trabajo';
    document.getElementById('workspace-create-submit').textContent = 'Guardar cambios';
    document.getElementById('workspace-name').value = project.name || '';
    const date = getDeadline(project);
    document.getElementById('workspace-day').value = date ? String(date.getDate()).padStart(2, '0') : '';
    document.getElementById('workspace-month').value = date ? String(date.getMonth() + 1).padStart(2, '0') : '';

    chrome.storage.local.get(['notebookWorkspace', 'savedTabWorkspaces']).then((saved) => {
      folderOptions.replaceChildren();
      const folders = Array.isArray(saved.notebookWorkspace && saved.notebookWorkspace.folders) ? saved.notebookWorkspace.folders : [];
      folders.slice().sort((a, b) => a.name.localeCompare(b.name, 'es')).forEach((folder) => {
        const label = document.createElement('label');
        label.className = 'workspace-folder-choice';
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.value = folder.id;
        checkbox.checked = (project.folderIds || []).includes(folder.id);
        const name = document.createElement('span');
        name.textContent = folder.name;
        label.append(checkbox, name);
        folderOptions.append(label);
      });
      if (!folders.length) {
        const empty = document.createElement('p');
        empty.className = 'workspace-folder-empty';
        empty.textContent = 'Primero crea al menos una carpeta en Notas.';
        folderOptions.append(empty);
      }
      populateTabGroupSelect(saved.savedTabWorkspaces, project.linkedTabGroupId || '');
      createDialog.showModal();
    }).catch((error) => showFormStatus(error.message || 'No se pudieron cargar las opciones.', true));
  }

  function askToDelete(project) {
    deletingId = project.id;
    document.getElementById('workspace-delete-message').textContent =
      '¿Seguro que quieres eliminar “' + project.name + '”? Esta acción no se puede deshacer.';
    deleteDialog.showModal();
  }
  async function confirmDelete() {
    if (!deletingId) return;
    const id = deletingId;
    const saved = await chrome.storage.local.get(PROJECTS_KEY);
    const projects = (Array.isArray(saved[PROJECTS_KEY]) ? saved[PROJECTS_KEY] : []).filter((project) => project.id !== id);
    await chrome.storage.local.set({ [PROJECTS_KEY]: projects });
    try {
      const tasks = JSON.parse(localStorage.getItem('mistareas') || '[]').filter((task) => task.workspaceProjectId !== id);
      localStorage.setItem('mistareas', JSON.stringify(tasks));
    } catch (_error) {}
    const confirmation = completionPending.get(id);
    if (confirmation) clearTimeout(confirmation.timer);
    completionPending.delete(id);
    deletingId = null;
    deleteDialog.close();
    renderArchiveAwareProjects(projects);
  }

  async function makeDeadline(day, month, previous) {
    const oldDate = previous ? getDeadline(previous) : null;
    if (oldDate && oldDate.getDate() === day && oldDate.getMonth() === month - 1) return oldDate;
    const now = new Date();
    for (let year = now.getFullYear(); year <= now.getFullYear() + 8; year += 1) {
      const candidate = new Date(year, month - 1, day, 23, 59, 59, 999);
      if (candidate.getDate() === day && candidate.getMonth() === month - 1 && candidate > now) return candidate;
    }
    return null;
  }
  async function saveWorkspace(event) {
    event.preventDefault();
    event.stopImmediatePropagation();
    showFormStatus('', false);
    const name = document.getElementById('workspace-name').value.trim();
    const day = Number(document.getElementById('workspace-day').value);
    const month = Number(document.getElementById('workspace-month').value);
    const folderIds = Array.from(folderOptions.querySelectorAll('input[type="checkbox"]:checked')).map((input) => input.value);
    if (!name || !day || !month || !folderIds.length) {
      showFormStatus(!folderIds.length ? 'Selecciona al menos una carpeta.' : 'Escribe el nombre y la fecha límite.', true);
      return;
    }
    if (!Number.isInteger(day) || day < 1 || day > 31 || !Number.isInteger(month) || month < 1 || month > 12) {
      showFormStatus('Escribe un día entre 1 y 31 y un mes entre 1 y 12.', true);
      return;
    }
    const saved = await chrome.storage.local.get([PROJECTS_KEY, 'savedTabWorkspaces']);
    const projects = Array.isArray(saved[PROJECTS_KEY]) ? saved[PROJECTS_KEY] : [];
    const previous = editingId ? projects.find((project) => project.id === editingId) : null;
    const deadline = await makeDeadline(day, month, previous);
    if (!deadline) {
      showFormStatus('Esa fecha no existe o no se encontró una fecha futura.', true);
      return;
    }
    const groups = Array.isArray(saved.savedTabWorkspaces) ? saved.savedTabWorkspaces : [];
    const linked = groups.find((group) => group.id === groupSelect.value) || null;
    const now = Date.now();
    if (previous) {
      previous.name = name;
      previous.folderIds = folderIds;
      previous.deadline = deadline.toISOString();
      previous.linkedTabGroupId = linked ? linked.id : null;
      previous.linkedTabGroupName = linked ? linked.name : '';
      previous.updatedAt = now;
      if (deadline.getTime() > now) previous.restoredAfterExpiry = false;
      await chrome.storage.local.set({ [PROJECTS_KEY]: projects });
      if (typeof syncWorkspaceTask === 'function') syncWorkspaceTask(previous);
      editingId = null;
      createDialog.close();
      refreshFromProjects(projects);
      return;
    }

    const id = 'project-' + (crypto.randomUUID ? crypto.randomUUID() : now + '-' + Math.random().toString(36).slice(2));
    const tabs = linked && Array.isArray(linked.tabs) ? linked.tabs : [];
    const project = {
      id: id,
      name: name,
      folderIds: folderIds,
      deadline: deadline.toISOString(),
      createdAt: now,
      updatedAt: now,
      linkedTabGroupId: linked ? linked.id : null,
      linkedTabGroupName: linked ? linked.name : '',
      savedTabs: tabs.map((tab) => ({ title: tab.title, url: tab.url, pinned: Boolean(tab.pinned) })),
      links: tabs.map((tab, index) => ({ id: 'link-' + id + '-' + index, title: tab.title || tab.url, url: tab.url, done: false, addedAt: now })),
      visitedSites: [],
      openTabs: [],
      scratchpad: '',
      checklist: [],
      completed: false,
      archivedAt: null,
      archiveReason: null
    };
    projects.unshift(project);
    try {
      await chrome.storage.local.set({ [PROJECTS_KEY]: projects });
      if (typeof syncWorkspaceTask === 'function') syncWorkspaceTask(project);
      openWorkspace(project);
    } catch (error) {
      showFormStatus(error.message || 'No se pudo crear el workspace.', true);
    }
  }

  grid?.addEventListener('click', async (event) => {
    const action = event.target.closest('button');
    if (!action || !action.closest('.workspace-card')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const card = action.closest('.workspace-card');
    const project = projectsSnapshot.find((item) => item.id === card.dataset.projectId);
    if (!project) return;
    if (action.classList.contains('workspace-card-edit')) {
      openWorkspaceEdit(project);
    } else if (action.classList.contains('workspace-card-delete')) {
      askToDelete(project);
    } else if (action.classList.contains('workspace-card-restore')) {
      const saved = await chrome.storage.local.get(PROJECTS_KEY);
      const projects = Array.isArray(saved[PROJECTS_KEY]) ? saved[PROJECTS_KEY] : [];
      const target = projects.find((item) => item.id === project.id);
      if (!target) return;
      const wasExpired = target.archiveReason === 'expired' || isPastDeadline(target);
      target.archivedAt = null;
      target.archiveReason = null;
      target.completed = false;
      target.completedAt = null;
      target.restoredAfterExpiry = wasExpired;
      target.updatedAt = Date.now();
      await chrome.storage.local.set({ [PROJECTS_KEY]: projects });
      if (typeof syncWorkspaceTask === 'function') syncWorkspaceTask(target);
      refreshFromProjects(projects);
    } else if (action.classList.contains('workspace-card-complete')) {
      const pending = completionPending.get(project.id);
      if (pending) {
        clearTimeout(pending.timer);
        completionPending.delete(project.id);
        const saved = await chrome.storage.local.get(PROJECTS_KEY);
        const projects = Array.isArray(saved[PROJECTS_KEY]) ? saved[PROJECTS_KEY] : [];
        const target = projects.find((item) => item.id === project.id);
        if (!target) return;
        const now = Date.now();
        target.completed = true;
        target.completedAt = now;
        target.archivedAt = now;
        target.archiveReason = 'completed';
        target.restoredAfterExpiry = false;
        target.updatedAt = now;
        await chrome.storage.local.set({ [PROJECTS_KEY]: projects });
        if (typeof syncWorkspaceTask === 'function') syncWorkspaceTask(target);
        refreshFromProjects(projects);
      } else {
        const timer = setTimeout(() => {
          completionPending.delete(project.id);
          chrome.storage.local.get(PROJECTS_KEY).then((saved) => renderArchiveAwareProjects(Array.isArray(saved[PROJECTS_KEY]) ? saved[PROJECTS_KEY] : []));
        }, 4500);
        completionPending.set(project.id, { timer: timer });
        action.textContent = 'Confirmar';
        action.title = 'Vuelve a pulsar para completar';
        action.setAttribute('aria-label', 'Confirmar que completaste ' + project.name);
        action.classList.add('is-confirming');
      }
    } else if (action.classList.contains('workspace-card-open')) {
      openWorkspace(project);
    }
  }, true);

  form?.addEventListener('submit', saveWorkspace, true);
  document.getElementById('create-workspace-open')?.addEventListener('click', async () => {
    editingId = null;
    form.reset();
    showFormStatus('', false);
    document.getElementById('workspace-dialog-title').textContent = 'Crear un trabajo';
    document.getElementById('workspace-create-submit').textContent = 'Crear y entrar';
    try {
      await populateCreateOptions();
      createDialog.showModal();
    } catch (error) {
      showFormStatus(error.message || 'No se pudieron cargar las opciones.', true);
      createDialog.showModal();
    }
  });
  groupSelectTrigger?.addEventListener('click', () => setTabGroupMenuOpen(groupSelectMenu?.hidden));
  groupSelectTrigger?.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setTabGroupMenuOpen(true);
      groupSelectMenu?.querySelector('[role="option"]')?.focus();
    } else if (event.key === 'Escape') setTabGroupMenuOpen(false);
  });
  groupSelectMenu?.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') { setTabGroupMenuOpen(false); groupSelectTrigger?.focus(); }
  });
  groupSelect.addEventListener('change', renderTabGroupPicker);
  document.addEventListener('pointerdown', (event) => {
    if (groupSelectWrap && !groupSelectWrap.contains(event.target)) setTabGroupMenuOpen(false);
  });
  for (const fieldId of ['workspace-day', 'workspace-month']) {
    document.getElementById(fieldId)?.addEventListener('input', (event) => {
      event.target.value = event.target.value.replace(/\D/g, '').slice(0, 2);
    });
  }
  createDialog?.addEventListener('click', (event) => { if (event.target === createDialog) createDialog.close(); });
  document.getElementById('workspace-dialog-close')?.addEventListener('click', () => { editingId = null; createDialog?.close(); });
  document.getElementById('workspace-delete-cancel')?.addEventListener('click', () => { deletingId = null; deleteDialog.close(); });
  document.getElementById('workspace-delete-confirm')?.addEventListener('click', () => confirmDelete().catch(() => {}));
  deleteDialog?.addEventListener('click', (event) => {
    if (event.target === deleteDialog) { deletingId = null; deleteDialog.close(); }
  });
  sectionActive?.addEventListener('click', () => { workspaceView = 'active'; renderArchiveAwareProjects(projectsSnapshot); });
  sectionArchived?.addEventListener('click', () => { workspaceView = 'archived'; renderArchiveAwareProjects(projectsSnapshot); });

  // Capture control actions before the original list handler can toggle or delete immediately.
  const originalRender = window.renderProjects;
  window.renderProjects = function (items) { renderArchiveAwareProjects(items); };
  if (typeof originalRender === 'function') window.renderProjectsOriginal = originalRender;
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[PROJECTS_KEY]) {
      refreshFromProjects(changes[PROJECTS_KEY].newValue, true);
    }
  });
  chrome.storage.local.get(PROJECTS_KEY).then((saved) => refreshFromProjects(saved[PROJECTS_KEY], true)).catch(() => {});
  window.setInterval(() => {
    chrome.storage.local.get(PROJECTS_KEY).then((saved) => refreshFromProjects(saved[PROJECTS_KEY], true)).catch(() => {});
  }, 60 * 1000);
})();

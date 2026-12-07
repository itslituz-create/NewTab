//--------------------hora----------------------------
const isExtensionActionOverlay = new URLSearchParams(location.search).get('extensionOverlay') === '1';
const isNotesWidgetsMode = new URLSearchParams(location.search).get('notesWidgets') === '1';
const isWorkspaceWidgetsMode = new URLSearchParams(location.search).get('workspaceWidgets') === '1';
if (isExtensionActionOverlay) document.documentElement.classList.add('extension-action-overlay');
if (isNotesWidgetsMode) document.documentElement.classList.add('notes-widgets-mode');
if (isWorkspaceWidgetsMode) document.documentElement.classList.add('workspace-widgets-mode');
if (!isExtensionActionOverlay && !isNotesWidgetsMode && !isWorkspaceWidgetsMode) {
    requestAnimationFrame(() => document.querySelector('.google')?.focus({ preventScroll: true }));
}

function clearHomeSearch() {
    const search = document.querySelector('.google');
    if (search) search.value = '';
}
clearHomeSearch();
window.addEventListener('pageshow', clearHomeSearch);

const relojElemento = document.getElementById('reloj');

function actualizarReloj() {
    const ahora = new Date();
    const horas = String(ahora.getHours()).padStart(2, '0');
    const minutos = String(ahora.getMinutes()).padStart(2, '0');
    const segundos = String(ahora.getSeconds()).padStart(2, '0');

    relojElemento.textContent = `${horas}:${minutos}:${segundos}`;
}
actualizarReloj();

//--------------------fecha----------------------------
const DiaMesElemento = document.getElementById('fecha');
function DiaMes() {
    const diasSemana = ['Domingo', 'Lunes', 'Martes', 'Miercoles', 'Jueves', 'Viernes', 'Sabado'];
    const meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

    const hoy = new Date();
    const dia = String(hoy.getDate()).padStart(2, '0');
    const semana = diasSemana[hoy.getDay()];
    const mes = meses[hoy.getMonth()];

    DiaMesElemento.textContent = `${semana}, ${dia} de ${mes}`;
}

DiaMes();

//--------------------panel----------------------------
const boton = document.getElementById('B_confi');
const menu = document.getElementById('menu');
const btnCerrar = document.getElementById('cerrar-menu');
const workspaceExitButton = document.getElementById('sidebar-workspace-exit');
function syncWorkspaceExitButton(focus) { workspaceExitButton.hidden = !focus?.projectId; }
if (typeof chrome !== 'undefined' && chrome.storage?.local) {
    chrome.storage.local.get('activeWorkspaceFocusV1').then((saved) => syncWorkspaceExitButton(saved.activeWorkspaceFocusV1)).catch(() => {});
    chrome.storage.onChanged.addListener((changes, area) => { if (area === 'local' && changes.activeWorkspaceFocusV1) syncWorkspaceExitButton(changes.activeWorkspaceFocusV1.newValue); });
}
workspaceExitButton.addEventListener('click', async () => {
    workspaceExitButton.disabled = true;
    try { await chrome.runtime.sendMessage({ type: 'PROJECT_FOCUS_EXIT_PROMPT' }); } catch (_error) {}
    finally { workspaceExitButton.disabled = false; }
});
if (isExtensionActionOverlay || isNotesWidgetsMode || isWorkspaceWidgetsMode) menu.classList.add('activo');
const requestOverlayClose = () => {
    if (isExtensionActionOverlay) window.parent.postMessage({ type: 'NEWTAB_WIDGETS_CLOSE_OVERLAY' }, '*');
};
boton.addEventListener('click', (e) => {
    e.stopPropagation();
    setDashboardMenuOpen(true);
});

// Cerrar con la "X"
btnCerrar.addEventListener('click', () => {
    if (isExtensionActionOverlay) requestOverlayClose();
    else setDashboardMenuOpen(false);
});

// Cerrar si haces clic fuera del panel
document.addEventListener('click', (e) => {
    if (!isExtensionActionOverlay && !isNotesWidgetsMode && !isWorkspaceWidgetsMode && !menu.contains(e.target) && e.target !== boton && !e.target.closest('#spotify-add-dialog, #spotify-lyrics-panel')) {
        setDashboardMenuOpen(false);
        requestOverlayClose();
    }
});

document.addEventListener('keydown', (event) => {
    const addDialog = document.getElementById('spotify-add-dialog');
    if (event.key === 'Escape' && !addDialog?.open) {
        if (isExtensionActionOverlay) requestOverlayClose();
    }
});

if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
    chrome.runtime.onMessage.addListener((message) => {
        if (message?.type !== 'NEWTAB_WIDGETS_TOGGLE_MENU' || isExtensionActionOverlay || isNotesWidgetsMode || isWorkspaceWidgetsMode) return;
        chrome.tabs.getCurrent((tab) => {
            if (tab?.id === message.tabId) {
                setDashboardMenuOpen(!menu.classList.contains('activo'));
                return;
            }
            // Fall back to the active tab in case Chrome doesn't expose the
            // overridden New Tab's id through tabs.getCurrent().
            chrome.tabs.query({ active: true, lastFocusedWindow: true }, (tabs) => {
                if (tabs[0]?.id === message.tabId) {
                    setDashboardMenuOpen(!menu.classList.contains('activo'));
                }
            });
        });
    });
}

//--------------------notas----------------------------
const cajaNotas = document.getElementById('notas');
const guardarNotaRapidaButton = document.getElementById('save-quick-note');
const moverNotaRapidaButton = document.getElementById('move-quick-note-to-note');
if (moverNotaRapidaButton && isNotesWidgetsMode) moverNotaRapidaButton.hidden = false;

const NOTAS_RECOVERY_KEY = 'misNotasPendingRecoveryV1';
function leerRespaldoNotas() {
    try { return localStorage.getItem(NOTAS_RECOVERY_KEY); } catch (_error) { return null; }
}
function guardarRespaldoNotas(value) {
    try { localStorage.setItem(NOTAS_RECOVERY_KEY, value); } catch (_error) {}
}
function limpiarRespaldoNotas() {
    try { localStorage.removeItem(NOTAS_RECOVERY_KEY); } catch (_error) {}
}

const respaldoInicialNotas = leerRespaldoNotas();
if (respaldoInicialNotas !== null) cajaNotas.value = respaldoInicialNotas;
if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
    try {
        chrome.storage.local.get(['misNotas'], (resultado) => {
            const respaldo = leerRespaldoNotas();
            if (respaldo !== null) {
                cajaNotas.value = respaldo;
                try {
                    const write = chrome.storage.local.set({ misNotas: respaldo });
                    if (write && typeof write.then === 'function') write.then(limpiarRespaldoNotas).catch(() => {});
                } catch (_error) {}
            } else if (typeof resultado?.misNotas === 'string') {
                cajaNotas.value = resultado.misNotas;
            }
            actualizarBotonGuardarNotaRapida();
        });
    } catch (_error) { actualizarBotonGuardarNotaRapida(); }
} else {
    try {
        const textoGuardado = localStorage.getItem('misNotas');
        if (textoGuardado !== null && respaldoInicialNotas === null) cajaNotas.value = textoGuardado;
    } catch (_error) {}
    actualizarBotonGuardarNotaRapida();
}

function actualizarBotonGuardarNotaRapida() {
    const disabled = !cajaNotas.value.trim();
    if (guardarNotaRapidaButton && guardarNotaRapidaButton.dataset.state !== 'saving') {
        guardarNotaRapidaButton.disabled = disabled;
    }
    if (moverNotaRapidaButton) moverNotaRapidaButton.disabled = disabled;
}

moverNotaRapidaButton?.addEventListener('click', () => {
    const text = cajaNotas.value.trim();
    if (!text || window.parent === window) return;
    window.parent.postMessage({ type: 'NOTES_WIDGET_MOVE_QUICK_NOTE', text }, location.origin);
});
window.addEventListener('message', (event) => {
    if (event.source !== window.parent || event.data?.type !== 'NOTES_WIDGET_QUICK_NOTE_MOVED') return;
    cajaNotas.value = '';
    guardarRespaldoNotas('');
    if (typeof chrome !== 'undefined' && chrome.storage?.local) chrome.storage.local.set({ misNotas: '' }).catch(() => {});
    actualizarBotonGuardarNotaRapida();
    if (moverNotaRapidaButton) {
        moverNotaRapidaButton.title = 'Nota rápida movida';
        moverNotaRapidaButton.setAttribute('aria-label', moverNotaRapidaButton.title);
        setTimeout(() => { moverNotaRapidaButton.title = 'Mover a una nota existente'; moverNotaRapidaButton.setAttribute('aria-label', 'Mover nota rápida a una nota existente'); }, 1800);
    }
});

function indicarNotaRapidaGuardada(success) {
    if (!guardarNotaRapidaButton) return;
    clearTimeout(guardarNotaRapidaButton.feedbackTimer);
    guardarNotaRapidaButton.dataset.state = success ? 'saved' : 'error';
    guardarNotaRapidaButton.innerHTML = success
        ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>'
        : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8v5m0 4h.01"/><circle cx="12" cy="12" r="9"/></svg>';
    guardarNotaRapidaButton.title = success ? 'Guardada como nota rapida' : 'No se pudo guardar la nota';
    guardarNotaRapidaButton.setAttribute('aria-label', guardarNotaRapidaButton.title);
    guardarNotaRapidaButton.classList.toggle('is-saved', success);
    guardarNotaRapidaButton.feedbackTimer = setTimeout(() => {
        guardarNotaRapidaButton.dataset.state = '';
        guardarNotaRapidaButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h12l4 4v14H3V3h2Z"/><path d="M7 3v6h10V3M7 21v-8h10v8"/></svg>';
        guardarNotaRapidaButton.title = 'Guardar como nota rapida';
        guardarNotaRapidaButton.setAttribute('aria-label', guardarNotaRapidaButton.title);
        guardarNotaRapidaButton.classList.remove('is-saved');
        actualizarBotonGuardarNotaRapida();
    }, 1600);
}

function guardarNotaRapida() {
    const content = cajaNotas.value;
    if (!content.trim() || guardarNotaRapidaButton.disabled) return;
    guardarNotaRapidaButton.disabled = true;
    guardarNotaRapidaButton.dataset.state = 'saving';
    const timestamp = Date.now();
    const id = `note-${typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `${timestamp}-${Math.random().toString(36).slice(2)}`}`;
    const quickNote = { id, folderId: null, title: 'nota rapida', content, contentFormat: 'text', createdAt: timestamp, updatedAt: timestamp, pinned: false, deletedAt: null, linkedTaskKey: null, tagIds: [], attachments: [] };
    const complete = (success) => { guardarNotaRapidaButton.dataset.state = ''; indicarNotaRapidaGuardada(success); };
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
        try {
            chrome.storage.local.get('notebookWorkspace').then(async (saved) => {
            const storedWorkspace = saved.notebookWorkspace;
            const workspace = storedWorkspace && typeof storedWorkspace === 'object' && !Array.isArray(storedWorkspace) ? storedWorkspace : {};
            workspace.folders = Array.isArray(workspace.folders) ? workspace.folders : [];
            workspace.notes = Array.isArray(workspace.notes) ? workspace.notes : [];
            workspace.tags = Array.isArray(workspace.tags) ? workspace.tags : [];
            workspace.notes.push(quickNote);
            await chrome.storage.local.set({ notebookWorkspace: workspace });
            complete(true);
            }).catch(() => complete(false));
        } catch (_error) { complete(false); }
    } else {
        try {
            const storedWorkspace = JSON.parse(localStorage.getItem('notebookWorkspace') || '{}');
            const workspace = storedWorkspace && typeof storedWorkspace === 'object' && !Array.isArray(storedWorkspace) ? storedWorkspace : {};
            workspace.folders = Array.isArray(workspace.folders) ? workspace.folders : [];
            workspace.notes = Array.isArray(workspace.notes) ? workspace.notes : [];
            workspace.tags = Array.isArray(workspace.tags) ? workspace.tags : [];
            workspace.notes.push(quickNote);
            localStorage.setItem('notebookWorkspace', JSON.stringify(workspace)); complete(true);
        } catch (_error) { complete(false); }
    }
}

guardarNotaRapidaButton?.addEventListener('click', guardarNotaRapida);

// Guarda las notas al terminar una ráfaga de escritura, no en cada tecla.
let notasSaveTimer = null;
function guardarNotas() {
    clearTimeout(notasSaveTimer);
    const value = cajaNotas.value;
    try {
        if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
            const write = chrome.storage.local.set({ misNotas: value });
            if (write && typeof write.then === 'function') {
                write.then(limpiarRespaldoNotas).catch(() => guardarRespaldoNotas(value));
            }
        } else {
            localStorage.setItem('misNotas', value);
        }
    } catch (_error) { guardarRespaldoNotas(value); }
}

cajaNotas.addEventListener('input', () => {
    actualizarBotonGuardarNotaRapida();
    clearTimeout(notasSaveTimer);
    notasSaveTimer = setTimeout(guardarNotas, 250);
});
cajaNotas.addEventListener('blur', guardarNotas);
window.addEventListener('pagehide', guardarNotas);

//--------------------pomodoro----------------------------
const pomoTiempo = document.getElementById('pomo-tiempo');
const pomoModo = document.getElementById('pomo-modo');
const btnPomoIniciar = document.getElementById('pomo-iniciar');
const btnPomoReiniciar = document.getElementById('pomo-reiniciar');
const btnPomoCambiar = document.getElementById('pomo-cambiar');

let pomodoroSnapshot = {
    mode: 'focus',
    durationSeconds: 25 * 60,
    remainingSeconds: 25 * 60,
    running: false,
    deadline: 0
};

function actualizarVistaPomo(state = pomodoroSnapshot) {
    if (!state) return;
    pomodoroSnapshot = state;
    const seconds = state.running
        ? Math.max(0, Math.ceil((state.deadline - Date.now()) / 1000))
        : Math.max(0, state.remainingSeconds);
    const min = String(Math.floor(seconds / 60)).padStart(2, '0');
    const seg = String(seconds % 60).padStart(2, '0');
    pomoTiempo.textContent = `${min}:${seg}`;
    pomoModo.textContent = state.mode === 'focus' ? 'Enfoque' : 'Descanso';
    btnPomoIniciar.textContent = state.running ? 'Pausar' : 'Iniciar';
}

async function enviarAccionPomodoro(action) {
    const status = document.getElementById('pomo-status');
    status.hidden = true;
    [btnPomoIniciar, btnPomoReiniciar, btnPomoCambiar].forEach((button) => { button.disabled = true; });
    try {
        const result = await chrome.runtime.sendMessage({ type: 'POMODORO_ACTION', action });
        if (result?.error) throw new Error(result.error);
        actualizarVistaPomo(result);
    } catch (error) {
        status.textContent = error.message || 'No se pudo actualizar el temporizador.';
        status.hidden = false;
    } finally {
        [btnPomoIniciar, btnPomoReiniciar, btnPomoCambiar].forEach((button) => { button.disabled = false; });
    }
}

btnPomoIniciar.addEventListener('click', () => enviarAccionPomodoro(pomodoroSnapshot.running ? 'pause' : 'start'));
btnPomoReiniciar.addEventListener('click', () => enviarAccionPomodoro('reset'));
btnPomoCambiar.addEventListener('click', () => enviarAccionPomodoro('switch'));
chrome.storage.local.get(['pomodoroState'], (saved) => {
    if (saved.pomodoroState) actualizarVistaPomo(saved.pomodoroState);
    else actualizarVistaPomo();
});
chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.pomodoroState?.newValue) actualizarVistaPomo(changes.pomodoroState.newValue);
});

//-----------------------calculadora----------------------------
const calculatorWidget = document.getElementById('calculator-widget');
const calculatorDisplay = document.getElementById('calculator-result');
const calculatorExpression = document.getElementById('calculator-expression');
let calculatorCurrent = '0';
let calculatorStored = null;
let calculatorOperator = null;
let calculatorWaitingForNumber = false;

const calculatorOperatorSymbols = { '+': '+', '-': '−', '*': '×', '/': '÷' };

function formatCalculatorValue(value) {
    if (!Number.isFinite(value)) return 'Error';
    const rounded = Number(value.toPrecision(12));
    return String(rounded);
}

function renderCalculator() {
    calculatorDisplay.textContent = calculatorCurrent;
    calculatorDisplay.classList.toggle('is-error', calculatorCurrent === 'Error');
}

function calculatorClear() {
    calculatorCurrent = '0';
    calculatorStored = null;
    calculatorOperator = null;
    calculatorWaitingForNumber = false;
    calculatorExpression.textContent = '';
    renderCalculator();
}

function calculatorInputDigit(digit) {
    if (calculatorCurrent === 'Error' || calculatorWaitingForNumber) {
        calculatorCurrent = digit;
        calculatorWaitingForNumber = false;
    } else if (calculatorCurrent.replace('-', '').replace('.', '').length < 14) {
        calculatorCurrent = calculatorCurrent === '0' ? digit : calculatorCurrent + digit;
    }
    renderCalculator();
}

function calculatorInputDecimal() {
    if (calculatorCurrent === 'Error' || calculatorWaitingForNumber) {
        calculatorCurrent = '0.';
        calculatorWaitingForNumber = false;
    } else if (!calculatorCurrent.includes('.')) {
        calculatorCurrent += '.';
    }
    renderCalculator();
}

function calculatorCalculate(left, right, operator) {
    if (operator === '+') return left + right;
    if (operator === '-') return left - right;
    if (operator === '*') return left * right;
    if (operator === '/') return right === 0 ? NaN : left / right;
    return right;
}

function calculatorChooseOperator(operator) {
    if (calculatorCurrent === 'Error') calculatorClear();
    const value = Number(calculatorCurrent);
    if (calculatorOperator && !calculatorWaitingForNumber) {
        const result = calculatorCalculate(calculatorStored, value, calculatorOperator);
        calculatorCurrent = formatCalculatorValue(result);
        calculatorStored = Number(calculatorCurrent);
        renderCalculator();
    } else {
        calculatorStored = value;
    }
    calculatorOperator = operator;
    calculatorWaitingForNumber = true;
    calculatorExpression.textContent = `${calculatorCurrent} ${calculatorOperatorSymbols[operator]}`;
}

function calculatorEquals() {
    if (!calculatorOperator || calculatorStored === null || calculatorCurrent === 'Error') return;
    const right = Number(calculatorCurrent);
    const expression = `${calculatorStored} ${calculatorOperatorSymbols[calculatorOperator]} ${calculatorCurrent} =`;
    calculatorCurrent = formatCalculatorValue(calculatorCalculate(calculatorStored, right, calculatorOperator));
    calculatorExpression.textContent = expression;
    calculatorStored = null;
    calculatorOperator = null;
    calculatorWaitingForNumber = true;
    renderCalculator();
}

function calculatorApplyAction(action) {
    if (action === 'clear') calculatorClear();
    else if (action === 'decimal') calculatorInputDecimal();
    else if (action === 'equals') calculatorEquals();
    else if (action === 'sign' && calculatorCurrent !== 'Error') {
        calculatorCurrent = formatCalculatorValue(-Number(calculatorCurrent));
        calculatorWaitingForNumber = false;
        renderCalculator();
    } else if (action === 'percent' && calculatorCurrent !== 'Error') {
        calculatorCurrent = formatCalculatorValue(Number(calculatorCurrent) / 100);
        calculatorWaitingForNumber = false;
        renderCalculator();
    } else if (action === 'delete' && calculatorCurrent !== 'Error') {
        calculatorCurrent = calculatorWaitingForNumber || calculatorCurrent.length <= 1
            ? '0'
            : calculatorCurrent.slice(0, -1);
        calculatorWaitingForNumber = false;
        renderCalculator();
    }
}

calculatorWidget.querySelectorAll('[data-calc-digit]').forEach((button) => {
    button.addEventListener('click', () => calculatorInputDigit(button.dataset.calcDigit));
});
calculatorWidget.querySelectorAll('[data-calc-operator]').forEach((button) => {
    button.addEventListener('click', () => calculatorChooseOperator(button.dataset.calcOperator));
});
calculatorWidget.querySelectorAll('[data-calc-action]').forEach((button) => {
    button.addEventListener('click', () => calculatorApplyAction(button.dataset.calcAction));
});
calculatorWidget.addEventListener('keydown', (event) => {
    if (event.target.matches('button') && ['Enter', ' '].includes(event.key)) return;
    if (/^\d$/.test(event.key)) calculatorInputDigit(event.key);
    else if (event.key === '.' || event.key === ',') calculatorInputDecimal();
    else if (['+', '-', '*', '/'].includes(event.key)) calculatorChooseOperator(event.key);
    else if (event.key === 'Enter' || event.key === '=') calculatorEquals();
    else if (event.key === 'Backspace') calculatorApplyAction('delete');
    else if (event.key === 'Escape') calculatorClear();
    else return;
    event.preventDefault();
});

//-----------------------todo--------------------------------
//--------------------panel----------------------------
const agregar = document.getElementById('mas');
const todoform = document.getElementById('todoform');
agregar.addEventListener('click', (e) => {
    e.stopPropagation();
    const opening = !todoform.classList.contains('activo');
    todoform.classList.toggle('activo', opening);
    agregar.setAttribute('aria-expanded', String(opening));
    if (!opening) { todoNoteMenu.hidden = true; todoNoteLinkButton.setAttribute('aria-expanded', 'false'); }
    if (opening) requestAnimationFrame(() => document.getElementById('titulo')?.focus());
});

// Cerrar si haces clic fuera del panel
document.addEventListener('click', (e) => {
    if (!todoform.contains(e.target) && e.target !== agregar) {
        todoform.classList.remove('activo');
        agregar.setAttribute('aria-expanded', 'false');
    }
});

//---------------------todo---------------------
let tareas = JSON.parse(localStorage.getItem('mistareas')) || [];
let canvasTasks = [];
let canvasTaskCompletedIds = new Set();
let canvasTaskDismissedIds = new Set();
window.addEventListener('storage', (event) => {
    if (event.key !== 'mistareas') return;
    try { tareas = JSON.parse(event.newValue || '[]'); } catch (_error) { tareas = []; }
    mostrarTareas();
});
const todoFormError = document.getElementById('todo-form-error');
const todoNotePicker = document.getElementById('todo-note-picker');
const todoNoteLinkButton = document.getElementById('todo-note-link');
const todoNoteLink = document.getElementById('todo-note-link-value');
const todoNoteLinkLabel = document.getElementById('todo-note-link-label');
const todoNoteMenu = document.getElementById('todo-note-menu');
const todoNoteSearch = document.getElementById('todo-note-search');
const todoNoteOptions = document.getElementById('todo-note-options');
const TASK_NOTE_LINKS_KEY = 'taskNoteLinksV1';
let taskNoteLinks = {};
let taskNoteChoices = [];

function refreshTaskNotePicker(notebookSnapshot = null) {
    if (!todoNoteLink) return;
    const selected = todoNoteLink.value;
    const update = (notebook) => {
        taskNoteChoices = Array.isArray(notebook?.notes) ? notebook.notes.filter((note) => note && !note.deletedAt).map((note) => {
            const content = note.contentFormat === 'html'
                ? new DOMParser().parseFromString(note.content || '', 'text/html').body.textContent || ''
                : note.content || '';
            return { ...note, _searchText: `${note.title || ''} ${content}`.toLocaleLowerCase('es') };
        }) : [];
        taskNoteChoices.sort((a, b) => (a.title || '').localeCompare(b.title || '', 'es'));
        setTaskNoteSelection(taskNoteChoices.some((note) => note.id === selected) ? selected : '');
        renderTaskNoteOptions();
    };
    if (notebookSnapshot) { update(notebookSnapshot); return; }
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
        chrome.storage.local.get('notebookWorkspace', (saved) => update(saved.notebookWorkspace));
    } else {
        try { update(JSON.parse(localStorage.getItem('notebookWorkspace') || '{}')); } catch (_error) { update({}); }
    }
}

function setTaskNoteSelection(noteId) {
    const note = taskNoteChoices.find((item) => item.id === noteId);
    todoNoteLink.value = note?.id || '';
    todoNoteLinkLabel.textContent = note ? (note.title || 'Sin título') : 'Sin nota vinculada';
    todoNoteLinkButton.setAttribute('aria-label', note ? `Nota vinculada: ${note.title || 'Sin título'}` : 'Buscar una nota para vincular');
    todoNoteLinkButton.title = note ? `Nota: ${note.title || 'Sin título'}` : 'Buscar una nota para vincular';
    todoNoteLinkButton.setAttribute('aria-pressed', String(Boolean(note)));
}

function renderTaskNoteOptions() {
    if (!todoNoteOptions) return;
    todoNoteOptions.replaceChildren();
    const query = todoNoteSearch.value.trim().toLocaleLowerCase('es');
    if (!query) {
        const hint = document.createElement('p'); hint.className = 'todo-note-empty';
        hint.textContent = taskNoteChoices.length ? 'Escribe para buscar una nota.' : 'Todavía no hay notas creadas.';
        todoNoteOptions.append(hint);
        if (todoNoteLink.value) {
            const clearChoice = document.createElement('button'); clearChoice.type = 'button'; clearChoice.className = 'todo-note-option';
            clearChoice.setAttribute('role', 'option'); clearChoice.setAttribute('aria-selected', 'false'); clearChoice.textContent = 'Quitar nota vinculada';
            clearChoice.addEventListener('click', () => { setTaskNoteSelection(''); todoNoteMenu.hidden = true; todoNoteLinkButton.setAttribute('aria-expanded', 'false'); });
            todoNoteOptions.append(clearChoice);
        }
        return;
    }
    const matches = taskNoteChoices.filter((note) => note._searchText.includes(query));
    if (!matches.length) {
        const empty = document.createElement('p'); empty.className = 'todo-note-empty'; empty.textContent = taskNoteChoices.length ? 'No hay notas que coincidan.' : 'Todavía no hay notas creadas.'; todoNoteOptions.append(empty); return;
    }
    matches.forEach((note) => {
        const option = document.createElement('button'); option.type = 'button'; option.className = 'todo-note-option'; option.setAttribute('role', 'option'); option.setAttribute('aria-selected', String(note.id === todoNoteLink.value));
        const title = document.createElement('strong'); title.textContent = note.title || 'Sin título';
        const detail = document.createElement('small'); detail.textContent = new Date(note.updatedAt || note.createdAt || Date.now()).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
        option.append(title, detail);
        option.addEventListener('click', () => { setTaskNoteSelection(note.id); todoNoteMenu.hidden = true; todoNoteLinkButton.setAttribute('aria-expanded', 'false'); });
        todoNoteOptions.append(option);
    });
}

function positionTaskNoteMenu() {
    if (todoNoteMenu.hidden) return;
    const rect = todoNoteLinkButton.getBoundingClientRect();
    const width = Math.min(window.innerWidth - 16, Math.max(rect.width, 240));
    const height = Math.min(280, window.innerHeight * 0.45);
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
    const top = rect.bottom + height + 8 <= window.innerHeight ? rect.bottom + 6 : Math.max(8, rect.top - height - 6);
    todoNoteMenu.style.left = `${left}px`;
    todoNoteMenu.style.top = `${top}px`;
    todoNoteMenu.style.width = `${width}px`;
}

todoNoteLinkButton.addEventListener('click', () => {
    todoNoteMenu.hidden = !todoNoteMenu.hidden;
    todoNoteLinkButton.setAttribute('aria-expanded', String(!todoNoteMenu.hidden));
    if (!todoNoteMenu.hidden) { todoNoteSearch.value = ''; renderTaskNoteOptions(); positionTaskNoteMenu(); todoNoteSearch.focus(); }
});
todoNoteSearch.addEventListener('input', renderTaskNoteOptions);
todoNoteSearch.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') { todoNoteMenu.hidden = true; todoNoteLinkButton.setAttribute('aria-expanded', 'false'); todoNoteLinkButton.focus(); }
});
window.addEventListener('resize', positionTaskNoteMenu);
window.addEventListener('scroll', positionTaskNoteMenu, true);
document.addEventListener('click', (event) => {
    if (!todoNotePicker.contains(event.target)) { todoNoteMenu.hidden = true; todoNoteLinkButton.setAttribute('aria-expanded', 'false'); }
});

async function persistTaskNoteLinks() {
    try { localStorage.setItem(TASK_NOTE_LINKS_KEY, JSON.stringify(taskNoteLinks)); } catch (_error) {}
    if (typeof chrome !== 'undefined' && chrome.storage?.local) await chrome.storage.local.set({ [TASK_NOTE_LINKS_KEY]: taskNoteLinks });
}

async function linkNoteToTask(noteId, taskKey) {
    Object.entries(taskNoteLinks).forEach(([key, linkedNoteId]) => {
        if (linkedNoteId === noteId || key === taskKey) delete taskNoteLinks[key];
    });
    if (noteId && taskKey) taskNoteLinks[taskKey] = noteId;
    await persistTaskNoteLinks();
}

async function removeTaskNoteLink(taskKey) {
    if (!taskKey || !taskNoteLinks[taskKey]) return;
    delete taskNoteLinks[taskKey]; await persistTaskNoteLinks();
}

function openLinkedNote(noteId) {
    if (!noteId || typeof chrome === 'undefined' || !chrome.runtime?.getURL) return;
    chrome.tabs.create({ url: chrome.runtime.getURL(`notes.html?noteId=${encodeURIComponent(noteId)}`) });
}

if (typeof chrome !== 'undefined' && chrome.storage?.local) {
    chrome.storage.local.get([TASK_NOTE_LINKS_KEY, 'notebookWorkspace'], (saved) => {
        taskNoteLinks = saved[TASK_NOTE_LINKS_KEY] && typeof saved[TASK_NOTE_LINKS_KEY] === 'object' ? saved[TASK_NOTE_LINKS_KEY] : {};
        refreshTaskNotePicker(saved.notebookWorkspace || {});
        mostrarTareas();
    });
    chrome.storage.onChanged.addListener((changes, areaName) => {
        if (areaName !== 'local') return;
        if (changes[TASK_NOTE_LINKS_KEY]) {
            taskNoteLinks = changes[TASK_NOTE_LINKS_KEY].newValue && typeof changes[TASK_NOTE_LINKS_KEY].newValue === 'object' ? changes[TASK_NOTE_LINKS_KEY].newValue : {};
            mostrarTareas();
        }
        if (changes.notebookWorkspace) refreshTaskNotePicker(changes.notebookWorkspace.newValue || {});
    });
} else {
    try { taskNoteLinks = JSON.parse(localStorage.getItem(TASK_NOTE_LINKS_KEY) || '{}'); } catch (_error) { taskNoteLinks = {}; }
    refreshTaskNotePicker();
}

function canvasTaskStorageId(task) {
    return `${String(task?.courseId || '')}:${String(task?.id || '')}`;
}

function visibleCanvasTaskCount() {
    const now = Date.now();
    return canvasTasks.filter((task) => {
        const dueAt = Date.parse(task?.dueAt || '');
        return Number.isFinite(dueAt)
            && dueAt > now
            && !canvasTaskDismissedIds.has(canvasTaskStorageId(task))
            && !canvasTaskCompletedIds.has(canvasTaskStorageId(task));
    }).length;
}

function updateCanvasTaskCountStatus() {
    const status = document.getElementById('canvas-task-status');
    if (!status || !/pendientes? de Canvas|Sin tareas pendientes de Canvas/i.test(status.textContent)) return;
    const count = visibleCanvasTaskCount();
    status.textContent = count ? `${count} ${count === 1 ? 'pendiente' : 'pendientes'} de Canvas` : 'Sin tareas pendientes de Canvas';
}

todoform.addEventListener('submit', async (event) => {
    event.preventDefault();
    const dia = Number(document.getElementById('dia').value);
    const mes = Number(document.getElementById('mes').value) - 1;
    const titulo = document.getElementById('titulo').value.trim();

    const today = new Date(); today.setHours(0, 0, 0, 0);
    if (!titulo) {
        todoFormError.textContent = 'Escribe un título para la tarea.';
        todoFormError.hidden = false;
        todoform.classList.add('has-error');
        document.getElementById('titulo').focus();
        return;
    }

    if (!Number.isInteger(dia) || !Number.isInteger(mes) || dia < 1 || mes < 0 || mes > 11) {
        todoFormError.textContent = 'Escribe una fecha válida en formato dd / mm.';
        todoFormError.hidden = false; todoform.classList.add('has-error'); return;
    }
    let fecha = null;
    for (let year = today.getFullYear(); year <= today.getFullYear() + 8; year += 1) {
        const candidate = new Date(year, mes, dia);
        if (candidate.getDate() === dia && candidate.getMonth() === mes && candidate >= today) { fecha = candidate; break; }
    }
    if (!fecha) {
        todoFormError.textContent = 'Esa fecha no existe. Revisa el día y el mes.';
        todoFormError.hidden = false; todoform.classList.add('has-error'); return;
    }
    todoFormError.hidden = true; todoFormError.textContent = ''; todoform.classList.remove('has-error');

    const nuevaTarea = {
        id: Date.now(),
        titulo: titulo,
        dia: dia,
        mes: mes,
        anio: fecha.getFullYear(),
        fechaTexto: `${String(dia).padStart(2, '0')}/${String(mes + 1).padStart(2, '0')}`,
        completada: false
    };
    tareas.push(nuevaTarea);
    localStorage.setItem('mistareas', JSON.stringify(tareas));
    const linkedNoteId = todoNoteLink?.value || '';
    if (linkedNoteId) await linkNoteToTask(linkedNoteId, `local:${nuevaTarea.id}`);

    document.getElementById('titulo').value = '';
    document.getElementById('dia').value = '';
    document.getElementById('mes').value = '';
    if (todoNoteLink) setTaskNoteSelection('');
    mostrarTareas();
    todoform.classList.remove('activo');
    agregar.setAttribute('aria-expanded', 'false');
});

['titulo', 'dia', 'mes'].forEach((id) => document.getElementById(id).addEventListener('input', () => {
    if (todoFormError.hidden) return;
    todoFormError.hidden = true; todoform.classList.remove('has-error');
}));

function mostrarTareas() {
    const contenedorDias = document.getElementById('dias');
    contenedorDias.innerHTML = '';

    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const manana = new Date(hoy);
    manana.setDate(hoy.getDate() + 1);
    const anioActual = hoy.getFullYear();

    const tareasLocales = tareas.map((tarea) => ({
        ...tarea,
        _esCanvas: false,
        _fecha: new Date(Number(tarea.anio) || anioActual, tarea.mes, tarea.dia)
    }));
    const tareasCanvas = canvasTasks
        .filter((tarea) => !canvasTaskDismissedIds.has(canvasTaskStorageId(tarea)))
        .map((tarea) => ({
            ...tarea,
            titulo: tarea.title,
            completada: canvasTaskCompletedIds.has(canvasTaskStorageId(tarea)),
            _canvasStorageId: canvasTaskStorageId(tarea),
            _esCanvas: true,
            _fecha: new Date(tarea.dueAt)
        })).filter((tarea) => Number.isFinite(tarea._fecha.getTime()));
    const tareasOrdenadas = [...tareasLocales, ...tareasCanvas]
        .sort((a, b) => a._fecha - b._fecha);
    const gruposPorDia = {};

    tareasOrdenadas.forEach((tarea) => {
        const fechaTarea = new Date(tarea._fecha);
        const horaVencimiento = tarea._fecha.getTime();
        fechaTarea.setHours(0, 0, 0, 0);
        if (fechaTarea.getTime() < hoy.getTime()) return;
        if (tarea._esCanvas && horaVencimiento < Date.now()) return;

        const dia = String(fechaTarea.getDate()).padStart(2, '0');
        const mes = String(fechaTarea.getMonth() + 1).padStart(2, '0');
        const fechaTexto = `${dia}/${mes}`;
        const claveFecha = `${fechaTarea.getFullYear()}-${mes}-${dia}`;
        if (!gruposPorDia[claveFecha]) {
            let etiquetaDia = fechaTexto;
            if (fechaTarea.getTime() === hoy.getTime()) etiquetaDia = `Hoy (${fechaTexto})`;
            else if (fechaTarea.getTime() === manana.getTime()) etiquetaDia = `Mañana (${fechaTexto})`;
            gruposPorDia[claveFecha] = { titulo: etiquetaDia, lista: [] };
        }
        gruposPorDia[claveFecha].lista.push(tarea);
    });

    Object.values(gruposPorDia).forEach((grupo) => {
        const divGrupo = document.createElement('div');
        divGrupo.classList.add('grupodia');
        const h4 = document.createElement('h4');
        h4.textContent = grupo.titulo;
        const ul = document.createElement('ul');
        ul.classList.add('lista-tareas');

        grupo.lista.forEach((tarea) => {
            const li = document.createElement('li');
            if (tarea.completada) li.classList.add('completada');
            if (tarea._esCanvas) li.classList.add('canvas-task-item');

            const copy = document.createElement('div');
            copy.classList.add('tarea-copy');
            const titleRow = document.createElement('div');
            titleRow.classList.add('tarea-title-row');
            const texto = document.createElement(tarea._esCanvas ? 'a' : 'span');
            texto.classList.add('tarea-titulo');
            texto.textContent = tarea.titulo;
            if (tarea._esCanvas && tarea.url) {
                try {
                    const taskUrl = new URL(tarea.url, 'https://canvas.example.com');
                    if (taskUrl.origin === 'https://canvas.example.com') {
                        texto.href = taskUrl.href;
                        texto.target = '_blank';
                        texto.rel = 'noopener noreferrer';
                    }
                } catch (_error) {}
            }
            titleRow.appendChild(texto);

            if (tarea._esCanvas) {
                const meta = document.createElement('span');
                meta.classList.add('tarea-meta');
                const hora = new Intl.DateTimeFormat('es-MX', { hour: 'numeric', minute: '2-digit' }).format(tarea._fecha);
                meta.textContent = `${tarea.courseName || 'Canvas'} · vence ${hora}`;
                const badge = document.createElement('span');
                badge.classList.add('canvas-task-badge');
                badge.textContent = 'Canvas';
                titleRow.appendChild(badge);
                copy.append(titleRow, meta);
            } else {
                copy.appendChild(titleRow);
            }
            li.appendChild(copy);

            const acciones = document.createElement('div');
            acciones.classList.add('tarea-acciones');
            const taskLinkKey = tarea._esCanvas ? `canvas:${tarea._canvasStorageId}` : `local:${tarea.id}`;
            const linkedNoteId = taskNoteLinks[taskLinkKey];
            if (linkedNoteId) {
                const openNoteButton = document.createElement('button');
                openNoteButton.type = 'button';
                openNoteButton.classList.add('btn-abrir-nota-tarea');
                openNoteButton.title = 'Abrir nota vinculada';
                openNoteButton.setAttribute('aria-label', 'Abrir nota vinculada');
                openNoteButton.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3h7v7"/><path d="M10 14 21 3"/><path d="M19 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h6"/></svg>';
                openNoteButton.addEventListener('click', (event) => { event.stopPropagation(); openLinkedNote(linkedNoteId); });
                acciones.append(openNoteButton);
            }
            const btnCompletar = document.createElement('button');
            btnCompletar.classList.add('btn-completar');
            btnCompletar.title = tarea.completada ? 'Desmarcar tarea' : 'Completar tarea';
            btnCompletar.setAttribute('aria-label', btnCompletar.title);
            btnCompletar.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>';
            btnCompletar.addEventListener('click', async (e) => {
                e.stopPropagation();
                if (tarea._esCanvas) {
                    const key = tarea._canvasStorageId;
                    if (canvasTaskCompletedIds.has(key)) canvasTaskCompletedIds.delete(key);
                    else canvasTaskCompletedIds.add(key);
                    await chrome.storage.local.set({ canvasTaskCompletedIds: [...canvasTaskCompletedIds] });
                    mostrarTareas();
                    return;
                }
                const tareaLocal = tareas.find((localTask) => localTask.id === tarea.id);
                if (!tareaLocal) return;
                tareaLocal.completada = !tareaLocal.completada;
                localStorage.setItem('mistareas', JSON.stringify(tareas));
                mostrarTareas();
            });

            const btnEliminar = document.createElement('button');
            btnEliminar.classList.add('btn-eliminar');
            btnEliminar.title = tarea._esCanvas ? 'Quitar de esta extensión' : 'Eliminar tarea';
            btnEliminar.setAttribute('aria-label', tarea._esCanvas ? 'Quitar tarea de Canvas de esta extensión' : 'Eliminar tarea');
            btnEliminar.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
            btnEliminar.addEventListener('click', async (e) => {
                e.stopPropagation();
                if (tarea._esCanvas) {
                    const key = tarea._canvasStorageId;
                    canvasTaskDismissedIds.add(key);
                    canvasTaskCompletedIds.delete(key);
                    await chrome.storage.local.set({
                        canvasTaskDismissedIds: [...canvasTaskDismissedIds],
                        canvasTaskCompletedIds: [...canvasTaskCompletedIds]
                    });
                    mostrarTareas();
                    return;
                }
                await removeTaskNoteLink(`local:${tarea.id}`);
                tareas = tareas.filter((localTask) => localTask.id !== tarea.id);
                localStorage.setItem('mistareas', JSON.stringify(tareas));
                mostrarTareas();
            });
            acciones.append(btnCompletar, btnEliminar);
            li.appendChild(acciones);
            ul.appendChild(li);
        });

        divGrupo.append(h4, ul);
        contenedorDias.appendChild(divGrupo);
    });
    updateCanvasTaskCountStatus();
    updateTaskCountdown();
}

let taskCountdownKey = '';

function updateTaskCountdown() {
    const card = document.getElementById('task-countdown-widget');
    if (!card) return;

    const now = Date.now();
    const today = new Date();
    const candidates = [];

    for (const task of tareas) {
        if (!task || task.completada) continue;
        const dueYear = Number(task.anio) || today.getFullYear();
        const dueAt = new Date(dueYear, Number(task.mes), Number(task.dia), 23, 59, 59, 999).getTime();
        if (Number.isFinite(dueAt) && dueAt > now) {
            candidates.push({
                id: `local:${task.id}`,
                title: task.titulo || 'Tarea sin título',
                source: task.workspaceProjectId ? 'Trabajo' : 'Tarea personal',
                dueAt,
                dateOnly: true
            });
        }
    }

    for (const task of canvasTasks) {
        const taskKey = canvasTaskStorageId(task);
        if (!task?.dueAt || canvasTaskDismissedIds.has(taskKey) || canvasTaskCompletedIds.has(taskKey)) continue;
        const dueAt = Date.parse(task.dueAt);
        if (Number.isFinite(dueAt) && dueAt > now) {
            candidates.push({
                id: `canvas:${task.id}`,
                title: task.title || 'Tarea sin título',
                source: task.courseName ? `Canvas · ${task.courseName}` : 'Canvas',
                dueAt,
                dateOnly: false
            });
        }
    }

    candidates.sort((a, b) => a.dueAt - b.dueAt);
    const nextTask = candidates[0];
    const empty = document.getElementById('task-countdown-empty');
    const content = document.getElementById('task-countdown-content');
    empty.hidden = Boolean(nextTask);
    content.hidden = !nextTask;
    card.classList.toggle('has-countdown-task', Boolean(nextTask));
    if (!nextTask) {
        taskCountdownKey = '';
        return;
    }

    const nextKey = `${nextTask.id}:${nextTask.dueAt}:${nextTask.title}`;
    if (taskCountdownKey !== nextKey) {
        taskCountdownKey = nextKey;
        document.getElementById('task-countdown-title').textContent = nextTask.title;
        document.getElementById('task-countdown-source').textContent = nextTask.source;
        const dueDate = new Date(nextTask.dueAt);
        const dateLabel = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short' }).format(dueDate);
        document.getElementById('task-countdown-due').textContent = dateLabel;
    }

    const remaining = Math.max(0, Math.floor((nextTask.dueAt - now) / 1000));
    const days = Math.floor(remaining / 86400);
    const hours = Math.floor((remaining % 86400) / 3600);
    const minutes = Math.floor((remaining % 3600) / 60);
    const seconds = remaining % 60;
    document.getElementById('task-countdown-days').textContent = String(days).padStart(2, '0');
    document.getElementById('task-countdown-hours').textContent = String(hours).padStart(2, '0');
    document.getElementById('task-countdown-minutes').textContent = String(minutes).padStart(2, '0');
    document.getElementById('task-countdown-seconds').textContent = String(seconds).padStart(2, '0');
}

async function initializeCanvasTasks() {
    const canvasPanel = document.querySelector('.canvas-tasks');
    const setup = document.getElementById('canvas-task-setup');
    const status = document.getElementById('canvas-task-status');
    const tokenInput = document.getElementById('canvas-api-token');
    const saveButton = document.getElementById('canvas-api-save');
    const cancelButton = document.getElementById('canvas-api-cancel');
    const refreshButton = document.getElementById('canvas-task-refresh');
    const configureButton = document.getElementById('canvas-task-configure');
    let isRefreshing = false;

    const setSetupOpen = (open) => {
        setup.hidden = !open;
        cancelButton.hidden = !open;
        configureButton.setAttribute('aria-expanded', String(open));
    };
    const setCanvasConnected = (connected) => {
        canvasPanel.classList.toggle('is-configured', connected);
    };
    const setStatus = (message, state = '') => {
        status.textContent = message;
        status.dataset.state = state;
    };
    const refreshCanvasTasks = async (quiet = false, force = !quiet) => {
        if (isRefreshing) return;
        const { canvasApiToken, canvasTaskUpdatedAt } = await chrome.storage.local.get(['canvasApiToken', 'canvasTaskUpdatedAt']);
        if (!canvasApiToken) {
            setStatus('Conecta Canvas para ver tus pendientes');
            setCanvasConnected(false);
            setSetupOpen(true);
            return;
        }
        if (quiet && canvasTaskUpdatedAt && Date.now() - canvasTaskUpdatedAt < 5 * 60 * 1000) return;

        isRefreshing = true;
        refreshButton.disabled = true;
        if (!quiet) setStatus('Actualizando tareas de Canvas…', 'busy');
        try {
            const result = await chrome.runtime.sendMessage({ type: 'CANVAS_UPCOMING_TASKS', token: canvasApiToken, force });
            if (result?.unauthorized) {
                setStatus('Token rechazado. Revisa o vuelve a pegar tu token de Canvas.', 'error');
                setCanvasConnected(false);
                setSetupOpen(true);
                return;
            }
            if (result?.error) throw new Error(result.error);
            canvasTasks = Array.isArray(result?.tasks) ? result.tasks : [];
            await chrome.storage.local.set({
                canvasTaskSnapshot: canvasTasks,
                canvasTaskUpdatedAt: result?.updatedAt || Date.now()
            });
            mostrarTareas();
            const count = visibleCanvasTaskCount();
            const summary = count ? `${count} ${count === 1 ? 'pendiente' : 'pendientes'} de Canvas` : 'Sin tareas pendientes de Canvas';
            setStatus(result.stale ? `${summary} · usando datos guardados` : summary);
            setSetupOpen(false);
            setCanvasConnected(true);
            tokenInput.value = '';
        } catch (error) {
            setStatus(error.message || 'No se pudieron cargar las tareas de Canvas.', 'error');
            setCanvasConnected(false);
            setSetupOpen(true);
        } finally {
            isRefreshing = false;
            refreshButton.disabled = false;
        }
    };

    setup.addEventListener('submit', async (event) => {
        event.preventDefault();
        const token = tokenInput.value.trim();
        if (!token) {
            setStatus('Pega tu token personal de Canvas.', 'error');
            tokenInput.focus();
            return;
        }
        saveButton.disabled = true;
        saveButton.textContent = 'Conectando…';
        await chrome.storage.local.set({ canvasApiToken: token });
        tokenInput.value = '';
        await refreshCanvasTasks();
        saveButton.disabled = false;
        saveButton.textContent = 'Conectar';
    });
    refreshButton.addEventListener('click', () => refreshCanvasTasks());
    configureButton.addEventListener('click', () => setSetupOpen(setup.hidden));
    cancelButton.addEventListener('click', () => setSetupOpen(false));

    const saved = await chrome.storage.local.get([
        'canvasApiToken',
        'canvasTaskSnapshot',
        'canvasTaskUpdatedAt',
        'canvasTaskCompletedIds',
        'canvasTaskDismissedIds'
    ]);
    canvasTasks = Array.isArray(saved.canvasTaskSnapshot) ? saved.canvasTaskSnapshot : [];
    canvasTaskCompletedIds = new Set(Array.isArray(saved.canvasTaskCompletedIds) ? saved.canvasTaskCompletedIds : []);
    canvasTaskDismissedIds = new Set(Array.isArray(saved.canvasTaskDismissedIds) ? saved.canvasTaskDismissedIds : []);
    chrome.storage.onChanged.addListener((changes, areaName) => {
        if (areaName !== 'local') return;
        let taskStateChanged = false;
        if (changes.canvasTaskCompletedIds) {
            canvasTaskCompletedIds = new Set(Array.isArray(changes.canvasTaskCompletedIds.newValue)
                ? changes.canvasTaskCompletedIds.newValue : []);
            taskStateChanged = true;
        }
        if (changes.canvasTaskDismissedIds) {
            canvasTaskDismissedIds = new Set(Array.isArray(changes.canvasTaskDismissedIds.newValue)
                ? changes.canvasTaskDismissedIds.newValue : []);
            taskStateChanged = true;
        }
        if (taskStateChanged) mostrarTareas();
    });
    mostrarTareas();
    if (saved.canvasApiToken) {
        const count = visibleCanvasTaskCount();
        const freshSnapshot = saved.canvasTaskUpdatedAt && Date.now() - saved.canvasTaskUpdatedAt < 5 * 60 * 1000;
        setCanvasConnected(true);
        setStatus(freshSnapshot
            ? (count ? `${count} ${count === 1 ? 'pendiente' : 'pendientes'} de Canvas` : 'Sin tareas pendientes de Canvas')
            : (count ? `${count} ${count === 1 ? 'pendiente' : 'pendientes'} · actualizando…` : 'Sincronizando Canvas…'));
        setSetupOpen(false);
        if (!freshSnapshot) refreshCanvasTasks(true);
    } else {
        setCanvasConnected(false);
        setStatus('Conecta Canvas para ver tus pendientes');
        setSetupOpen(true);
    }
    window.setInterval(() => {
        if (document.visibilityState === 'visible') refreshCanvasTasks(true, false);
    }, 15 * 60 * 1000);
}

mostrarTareas();
initializeCanvasTasks();


//-----------------------spotify now playing---------------------
const spotifyPlayer = document.getElementById('now-playing');
const spotifyStatus = document.getElementById('player-status');
let spotifyTrack = null;
let spotifyProgressRenderKey = '';
const spotifyLyricsPanel = document.getElementById('spotify-lyrics-panel');
const spotifyLyricsToggle = document.getElementById('spotify-lyrics-toggle');
const spotifyLyricsLinesContainer = document.getElementById('spotify-lyrics-lines');
let spotifyLyricsVisible = false;
let spotifyLyricsTrackUri = null;
let spotifyLyricsDataTrackUri = null;
let spotifyLyricsData = null;
let spotifyLyricsRequestUri = null;
let spotifyLyricsRequestGeneration = 0;
let spotifyLyricsLineData = [];
let spotifyLyricsLineElements = [];
let spotifyLyricsRenderedIndex = null;
let spotifyLyricsRenderedLayoutWidth = null;
let spotifyLyricsPanelHideTimer = null;
let spotifyPendingAddTrack = null;
let spotifyAddDialogAnchor = null;
let spotifyAddMembershipRun = 0;
let spotifyAddOpenRun = 0;
let spotifyPinnedPlaylistIds = new Set();

function formatTrackTime(milliseconds) {
    const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
    return Math.floor(totalSeconds / 60) + ':' + String(totalSeconds % 60).padStart(2, '0');
}

function parseSpotifySyncedLyrics(lyricsText) {
    const entries = [];
    const timestampPattern = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;
    String(lyricsText || '').split(/\r?\n/).forEach((rawLine) => {
        const timestamps = [...rawLine.matchAll(timestampPattern)];
        if (!timestamps.length) return;
        const text = rawLine.replace(timestampPattern, '').trim();
        if (!text) return;
        timestamps.forEach((match) => {
            const fraction = Number((match[3] || '').padEnd(3, '0') || '0');
            entries.push({
                timeMs: (Number(match[1]) * 60 + Number(match[2])) * 1000 + fraction,
                text
            });
        });
    });
    return entries.sort((a, b) => a.timeMs - b.timeMs);
}

function renderSpotifyLyricsAt(progressMs) {
    if (!spotifyLyricsVisible || isExtensionActionOverlay || isNotesWidgetsMode
        || !spotifyLyricsData?.syncedLyrics || spotifyLyricsDataTrackUri !== spotifyTrack?.uri) return;

    let low = 0;
    let high = spotifyLyricsLineData.length - 1;
    let currentIndex = -1;
    while (low <= high) {
        const middle = (low + high) >> 1;
        if (spotifyLyricsLineData[middle].timeMs <= progressMs) {
            currentIndex = middle;
            low = middle + 1;
        } else {
            high = middle - 1;
        }
    }
    if (!spotifyLyricsLineElements.length) return;
    currentIndex = Math.max(0, currentIndex);
    const layoutWidth = spotifyLyricsLinesContainer.clientWidth;
    if (currentIndex === spotifyLyricsRenderedIndex && layoutWidth === spotifyLyricsRenderedLayoutWidth) return;

    spotifyLyricsLineElements.forEach((line, index) => {
        line.classList.toggle('is-current', index === currentIndex);
    });

    // Space each lyric by its measured height so wrapped lines cannot overlap.
    const lineHeights = spotifyLyricsLineElements.map((line) => Math.max(line.getBoundingClientRect().height, 1));
    const lineOffsets = new Array(spotifyLyricsLineElements.length).fill(0);
    const lineGap = 12;
    for (let index = currentIndex + 1; index < lineOffsets.length; index += 1) {
        lineOffsets[index] = lineOffsets[index - 1] + lineHeights[index - 1] / 2 + lineGap + lineHeights[index] / 2;
    }
    for (let index = currentIndex - 1; index >= 0; index -= 1) {
        lineOffsets[index] = lineOffsets[index + 1] - lineHeights[index + 1] / 2 - lineGap - lineHeights[index] / 2;
    }

    spotifyLyricsRenderedIndex = currentIndex;
    spotifyLyricsRenderedLayoutWidth = layoutWidth;
    spotifyLyricsLineElements.forEach((line, index) => {
        const relativeIndex = index - currentIndex;
        const distance = Math.abs(relativeIndex);
        const opacity = distance === 0 ? 1 : distance === 1 ? .58 : distance === 2 ? .3 : distance === 3 ? .1 : 0;
        line.setAttribute('aria-current', index === currentIndex ? 'true' : 'false');
        line.style.opacity = String(opacity);
        line.style.transform = `translateY(calc(-50% + ${Math.round(lineOffsets[index])}px))`;
    });
}

function updateSpotifyLyricsPanelVisibility() {
    const hasCurrentTrackLyrics = spotifyLyricsLineElements.length > 0
        && spotifyLyricsDataTrackUri === spotifyTrack?.uri;
    const canShowPanel = spotifyLyricsVisible && Boolean(spotifyTrack) && hasCurrentTrackLyrics
        && !isExtensionActionOverlay && !isNotesWidgetsMode;

    clearTimeout(spotifyLyricsPanelHideTimer);
    if (canShowPanel) {
        spotifyLyricsPanel.hidden = false;
        spotifyLyricsPanel.setAttribute('aria-hidden', 'false');
        requestAnimationFrame(() => {
            if (spotifyLyricsVisible && spotifyTrack && spotifyLyricsLineElements.length > 0
                && spotifyLyricsDataTrackUri === spotifyTrack.uri
                && !isExtensionActionOverlay && !isNotesWidgetsMode) {
                spotifyLyricsPanel.classList.add('is-visible');
            }
        });
        return;
    }

    spotifyLyricsPanel.classList.remove('is-visible');
    spotifyLyricsPanel.setAttribute('aria-hidden', 'true');
    if (spotifyLyricsPanel.hidden) return;
    spotifyLyricsPanelHideTimer = setTimeout(() => {
        if (!spotifyLyricsVisible || !spotifyTrack || spotifyLyricsLineElements.length === 0
            || spotifyLyricsDataTrackUri !== spotifyTrack.uri || isExtensionActionOverlay || isNotesWidgetsMode) {
            spotifyLyricsPanel.hidden = true;
        }
    }, 360);
}

function populateSpotifyLyrics(data, track, trackUri) {
    if (spotifyLyricsTrackUri !== trackUri || spotifyTrack?.uri !== trackUri) return;
    spotifyLyricsData = data;
    spotifyLyricsDataTrackUri = trackUri;
    spotifyLyricsRenderedIndex = null;

    const syncedLines = data?.syncedLyrics ? parseSpotifySyncedLyrics(data.syncedLyrics) : [];
    if (syncedLines.length) {
        spotifyLyricsPanel.dataset.syncMode = 'synced';
        spotifyLyricsLineData = syncedLines;
    } else if (data?.plainLyrics) {
        spotifyLyricsPanel.dataset.syncMode = 'plain';
        spotifyLyricsLineData = String(data.plainLyrics).split(/\r?\n/)
            .map((text) => ({ text: text.trim(), timeMs: 0 }))
            .filter((line) => line.text);
    } else {
        spotifyLyricsPanel.dataset.syncMode = 'none';
        spotifyLyricsLineData = [];
    }

    spotifyLyricsLineElements = spotifyLyricsLineData.map((lineData) => {
        const line = document.createElement('p');
        line.className = 'spotify-lyrics-line';
        line.textContent = lineData.text;
        return line;
    });
    spotifyLyricsLinesContainer.replaceChildren(...spotifyLyricsLineElements);
    updateSpotifyLyricsPanelVisibility();
    if (spotifyLyricsPanel.dataset.syncMode === 'synced') renderSpotifyLyricsAt(spotifyTrack.progress || 0);
}

async function loadSpotifyLyrics(track) {
    const trackUri = track?.uri;
    if (!trackUri || spotifyLyricsRequestUri === trackUri) return;
    if (spotifyLyricsDataTrackUri === trackUri && spotifyLyricsData) {
        populateSpotifyLyrics(spotifyLyricsData, track, trackUri);
        return;
    }

    const generation = spotifyLyricsRequestGeneration;
    spotifyLyricsRequestUri = trackUri;
    spotifyLyricsPanel.dataset.syncMode = 'none';
    spotifyLyricsLinesContainer.replaceChildren();
    spotifyLyricsLineData = [];
    spotifyLyricsLineElements = [];
    updateSpotifyLyricsPanelVisibility();
    try {
        const result = await chrome.runtime.sendMessage({
            type: 'SPOTIFY_GET_LYRICS',
            track: {
                title: track.title,
                artist: track.artist,
                album: track.album,
                duration: track.duration
            }
        });
        if (generation !== spotifyLyricsRequestGeneration || spotifyLyricsTrackUri !== trackUri) return;
        if (result?.error) throw new Error(result.error);
        populateSpotifyLyrics(result || { found: false }, track, trackUri);
    } catch (error) {
        if (generation !== spotifyLyricsRequestGeneration || spotifyLyricsTrackUri !== trackUri) return;
        spotifyLyricsData = null;
        spotifyLyricsDataTrackUri = trackUri;
        spotifyLyricsLineData = [];
        spotifyLyricsLineElements = [];
        spotifyLyricsPanel.dataset.syncMode = 'none';
        spotifyLyricsLinesContainer.replaceChildren();
        updateSpotifyLyricsPanelVisibility();
    } finally {
        if (spotifyLyricsRequestUri === trackUri) spotifyLyricsRequestUri = null;
    }
}

function setSpotifyLyricsVisible(visible, persist = true) {
    spotifyLyricsVisible = Boolean(visible);
    spotifyLyricsToggle?.classList.toggle('is-active', spotifyLyricsVisible);
    spotifyLyricsToggle?.setAttribute('aria-pressed', String(spotifyLyricsVisible));
    spotifyLyricsToggle?.setAttribute('aria-label', `${spotifyLyricsVisible ? 'Ocultar' : 'Mostrar'} letra de la canción actual`);
    if (spotifyLyricsToggle) spotifyLyricsToggle.title = `${spotifyLyricsVisible ? 'Ocultar' : 'Mostrar'} letra`;

    if (spotifyLyricsVisible && spotifyTrack && !isExtensionActionOverlay && !isNotesWidgetsMode) {
        if (spotifyLyricsDataTrackUri === spotifyTrack.uri && spotifyLyricsData) {
            populateSpotifyLyrics(spotifyLyricsData, spotifyTrack, spotifyTrack.uri);
        } else {
            loadSpotifyLyrics(spotifyTrack);
        }
    } else {
        updateSpotifyLyricsPanelVisibility();
    }

    if (persist) chrome.storage.local.set({ spotifyLyricsVisible });
}

function prepareSpotifyLyricsForTrack(track) {
    const nextUri = track?.uri || null;
    if (spotifyLyricsTrackUri === nextUri) return;
    spotifyLyricsTrackUri = nextUri;
    spotifyLyricsRequestGeneration += 1;
    spotifyLyricsRequestUri = null;
    spotifyLyricsDataTrackUri = null;
    spotifyLyricsData = null;
    spotifyLyricsLineData = [];
    spotifyLyricsLineElements = [];
    spotifyLyricsRenderedIndex = null;
    spotifyLyricsRenderedLayoutWidth = null;
    spotifyLyricsLinesContainer.replaceChildren();
    updateSpotifyLyricsPanelVisibility();
    if (track) {
        if (spotifyLyricsVisible && !isExtensionActionOverlay && !isNotesWidgetsMode) {
            loadSpotifyLyrics(track);
        }
    }
}

spotifyLyricsToggle?.addEventListener('click', () => setSpotifyLyricsVisible(!spotifyLyricsVisible));
chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'local' && changes.spotifyLyricsVisible) {
        setSpotifyLyricsVisible(changes.spotifyLyricsVisible.newValue === true, false);
    }
});
chrome.storage.local.get(['spotifyLyricsVisible']).then(({ spotifyLyricsVisible: savedVisibility }) => {
    setSpotifyLyricsVisible(savedVisibility === true, false);
});

function renderSpotifyProgress() {
    if (!spotifyTrack) return;
    const elapsed = Math.min(
        spotifyTrack.duration,
        spotifyTrack.progress + (spotifyTrack.isPlaying ? Date.now() - spotifyTrack.fetchedAt : 0)
    );
    const renderKey = `${spotifyTrack.uri || spotifyTrack.title}|${Math.floor(elapsed / 1000)}|${spotifyTrack.duration}|${spotifyTrack.isPlaying}`;
    renderSpotifyLyricsAt(elapsed);
    if (renderKey === spotifyProgressRenderKey) return;
    spotifyProgressRenderKey = renderKey;
    document.getElementById('elapsed').textContent = formatTrackTime(elapsed);
    document.getElementById('duration').textContent = formatTrackTime(spotifyTrack.duration);
    document.getElementById('progress-fill').style.width =
        (spotifyTrack.duration ? (elapsed / spotifyTrack.duration) * 100 : 0) + '%';
}

function updateSpotifyControls() {
    const toggle = document.getElementById('spotify-toggle');
    if (!spotifyTrack) return;
    const iconPath = document.querySelector('#spotify-toggle-icon path');
    iconPath.setAttribute('d', spotifyTrack.isPlaying
        ? 'M6 5h4v14H6zM14 5h4v14h-4z'
        : 'M7 4.5v15l12-7.5z');
    toggle.setAttribute('aria-label', spotifyTrack.isPlaying ? 'Pausar' : 'Reproducir');
    toggle.title = spotifyTrack.isPlaying ? 'Pausar' : 'Reproducir';

    spotifyPlayer.classList.toggle('is-paused', !spotifyTrack.isPlaying);
}

function showSpotifyTrack(track) {
    const previousUri = spotifyTrack?.uri || null;
    spotifyTrack = track;
    if (!track || !track.duration) {
        spotifyPlayer.hidden = true;
        spotifyTrack = null;
        prepareSpotifyLyricsForTrack(null);
        return;
    }
    if (previousUri !== track.uri) prepareSpotifyLyricsForTrack(track);
    const art = document.getElementById('album-art');
    art.decoding = 'async';
    art.src = track.artwork || '';
    art.hidden = !track.artwork;
    document.getElementById('track-title').textContent = track.title;
    document.getElementById('track-artist').textContent = track.artist;
    updateSpotifyControls();
    spotifyPlayer.hidden = false;
    renderSpotifyProgress();
}

async function runSpotifyControl(command) {
    if (!spotifyTrack) return;
    const buttons = [
        document.getElementById('spotify-previous'),
        document.getElementById('spotify-toggle'),
        document.getElementById('spotify-next')
    ];
    buttons.forEach((button) => { button.disabled = true; });
    spotifyStatus.textContent = '';
    try {
        const result = await chrome.runtime.sendMessage({ type: 'SPOTIFY_CONTROL', command });
        if (result?.reauthorize) {
            spotifyStatus.textContent = 'Vuelve a conectar Spotify para autorizar los controles.';
            showSpotifySetupPanel(spotifyStatus.textContent);
            return;
        }
        if (result?.error) throw new Error(result.error);
        await new Promise((resolve) => setTimeout(resolve, 500));
        await refreshSpotifyPlayback();
    } catch (error) {
        spotifyStatus.textContent = error.message || 'No se pudo controlar Spotify.';
        showSpotifySetupPanel(spotifyStatus.textContent);
    } finally {
        buttons.forEach((button) => { button.disabled = false; });
    }
}

document.getElementById('spotify-previous').addEventListener('click', () => runSpotifyControl('previous'));
document.getElementById('spotify-next').addEventListener('click', () => runSpotifyControl('next'));
document.getElementById('spotify-toggle').addEventListener('click', () => {
    if (spotifyTrack) runSpotifyControl(spotifyTrack.isPlaying ? 'pause' : 'play');
});

let spotifyShuffleState = false;
let spotifyPlaylists = [];
let spotifyDevices = [];
let spotifyPlaylistRetryScheduled = false;
let spotifyDeviceLoadGeneration = 0;
let spotifyPlaybackPlaylistId = null;
let spotifyManualPlaylistChoice = false;
let spotifyConnectionNeedsAttention = false;
let spotifySetupVisibilityRevision = 0;
let spotifySetupCooldownTimer = null;
let spotifySetupDeferred = false;
let spotifySetupDeferredMessage = '';
const spotifyPlaylistTrackCache = new Map();
const spotifyPlaylistTrackRequests = new Map();
let spotifyMembershipLookupId = 0;
let spotifyAddMembershipObserver = null;

function scheduleSpotifySetupPanelAfterCooldown(until) {
    clearTimeout(spotifySetupCooldownTimer);
    const delay = Math.min(Math.max(until - Date.now() + 250, 250), 2147483647);
    spotifySetupCooldownTimer = setTimeout(async () => {
        const { spotifyRateLimitUntil = 0 } = await chrome.storage.local.get(['spotifyRateLimitUntil']);
        if (spotifyRateLimitUntil > Date.now()) {
            scheduleSpotifySetupPanelAfterCooldown(spotifyRateLimitUntil);
            return;
        }

        if (!spotifySetupDeferred) return;
        const message = spotifySetupDeferredMessage;
        spotifySetupDeferred = false;
        spotifySetupDeferredMessage = '';
        showSpotifySetupPanel(message || undefined);
    }, delay);
}

function showSpotifySetupPanel(message) {
    const revision = ++spotifySetupVisibilityRevision;
    const isRateLimitMessage = /429|too many requests|rate.?limit|limit[oó] las solicitudes|l[ií]mite(?:s)? de solicitudes|paus[oó] temporalmente|temporarily|quota/i.test(message || '');

    if (isRateLimitMessage) {
        hideSpotifySetupPanel(true);
        return;
    }

    const revealPanel = () => {
        if (revision !== spotifySetupVisibilityRevision) return;
        const panel = document.getElementById('spotify-settings');
        const menu = document.getElementById('menu');
        const configure = document.getElementById('spotify-configure');
        const connect = document.getElementById('spotify-connect');
        const compactStatus = document.getElementById('spotify-compact-status');
        const details = document.getElementById('spotify-settings-details');
        panel.hidden = false;
        menu.classList.add('has-spotify-setup');
        if (message) {
            spotifyConnectionNeedsAttention = true;
            panel.classList.add('is-compact');
            details.hidden = true;
            configure.hidden = false;
            configure.textContent = 'Configurar';
            compactStatus.hidden = false;
            compactStatus.textContent = message;
            connect.textContent = 'Reconectar';
        }
    };

    chrome.storage.local.get(['spotifyRateLimitUntil']).then(({ spotifyRateLimitUntil = 0 }) => {
        if (revision !== spotifySetupVisibilityRevision) return;
        if (spotifyRateLimitUntil > Date.now()) {
            spotifySetupDeferred = true;
            spotifySetupDeferredMessage = message || '';
            hideSpotifySetupPanel(true);
            scheduleSpotifySetupPanelAfterCooldown(spotifyRateLimitUntil);
            return;
        }
        clearTimeout(spotifySetupCooldownTimer);
        spotifySetupDeferred = false;
        spotifySetupDeferredMessage = '';
        revealPanel();
    }).catch(revealPanel);
}

function hideSpotifySetupPanel(preserveDeferred = false) {
    spotifySetupVisibilityRevision += 1;
    if (!preserveDeferred) {
        clearTimeout(spotifySetupCooldownTimer);
        spotifySetupCooldownTimer = null;
        spotifySetupDeferred = false;
        spotifySetupDeferredMessage = '';
    }
    const panel = document.getElementById('spotify-settings');
    const menu = document.getElementById('menu');
    if (!panel || !menu) return;
    panel.hidden = true;
    menu.classList.remove('has-spotify-setup');
    spotifyConnectionNeedsAttention = false;
}

function setSpotifyToolsStatus(message) {
    document.getElementById('spotify-tools-status').textContent = message || '';
}

function selectedSpotifyPlaylist() {
    const select = document.getElementById('spotify-playlist-select');
    return spotifyPlaylists.find((playlist) => playlist.id === select.value) || null;
}

function setSpotifyMembershipState(state, playlist, key = '') {
    const button = document.getElementById('spotify-add-current');
    if (!button) return;
    button.classList.remove('is-in-playlist', 'is-not-in-playlist', 'is-checking', 'is-unknown');
    button.classList.add(state === 'present' ? 'is-in-playlist'
        : state === 'missing' ? 'is-not-in-playlist'
            : state === 'checking' ? 'is-checking' : 'is-unknown');
    button.dataset.membershipState = state;
    button.dataset.membershipKey = key;

    const path = button.querySelector('svg path');
    if (path) path.setAttribute('d', state === 'present' ? 'M5 14l4 4L19 8' : 'M12 5v14M5 12h14');

    const playlistName = playlist?.name ? ` “${playlist.name}”` : ' una playlist';
    const title = state === 'present' ? `La canción actual ya está en${playlistName}; elegir otras playlists`
        : state === 'checking' ? `Comprobando la playlist${playlistName}`
            : state === 'unknown' ? `No se pudo comprobar la playlist${playlistName}`
                : `Elegir playlists para la canción actual${playlistName}`;
    button.title = title;
    button.setAttribute('aria-label', title);
    button.setAttribute('aria-pressed', String(state === 'present'));
    button.disabled = state === 'checking';
}

function spotifyPlaylistMembershipKey(playlistId, trackUri) {
    return `${playlistId}::${trackUri}`;
}

async function getSpotifyPlaylistTrackCache(playlistId, trackUri) {
    const cacheKey = spotifyPlaylistMembershipKey(playlistId, trackUri);
    const cached = spotifyPlaylistTrackCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) return cached;
    if (spotifyPlaylistTrackRequests.has(cacheKey)) return spotifyPlaylistTrackRequests.get(cacheKey);

    const request = (async () => {
        const result = await chrome.runtime.sendMessage({
            type: 'SPOTIFY_LIST_PLAYLIST_TRACK_URIS',
            playlistId,
            trackUri
        });
        if (result?.reauthorize) {
            const message = 'Vuelve a conectar Spotify para revisar las canciones de la playlist.';
            showSpotifySetupPanel(message);
            throw new Error(message);
        }
        if (result?.error) throw new Error(result.error);
        const value = {
            contains: Boolean(result?.contains),
            complete: Boolean(result?.complete),
            expiresAt: Date.now() + 5 * 60_000
        };
        spotifyPlaylistTrackCache.set(cacheKey, value);
        return value;
    })();
    spotifyPlaylistTrackRequests.set(cacheKey, request);
    try {
        return await request;
    } finally {
        spotifyPlaylistTrackRequests.delete(cacheKey);
    }
}

async function refreshSpotifyMembershipState() {
    const playlist = selectedSpotifyPlaylist();
    const trackUri = spotifyTrack?.uri;
    const key = playlist && trackUri ? `${playlist.id}::${trackUri}` : '';
    if (!playlist || !trackUri) {
        spotifyMembershipLookupId++;
        setSpotifyMembershipState('unknown', playlist, key);
        return;
    }
    const button = document.getElementById('spotify-add-current');
    if (button.dataset.membershipState === 'checking' && button.dataset.membershipKey === key) return;
    const lookupId = ++spotifyMembershipLookupId;
    const cached = spotifyPlaylistTrackCache.get(spotifyPlaylistMembershipKey(playlist.id, trackUri));
    if (cached && cached.expiresAt > Date.now()) {
        const state = cached.contains ? 'present' : cached.complete ? 'missing' : 'unknown';
        setSpotifyMembershipState(state, playlist, key);
        return;
    }

    setSpotifyMembershipState('checking', playlist, key);
    try {
        const result = await getSpotifyPlaylistTrackCache(playlist.id, trackUri);
        if (lookupId !== spotifyMembershipLookupId) return;
        const state = result.contains ? 'present' : result.complete ? 'missing' : 'unknown';
        setSpotifyMembershipState(state, playlist, key);
    } catch (_error) {
        if (lookupId === spotifyMembershipLookupId) setSpotifyMembershipState('unknown', playlist, key);
    }
}

function syncPlaylistWithPlayback(track) {
    const playlistId = track?.playlistId || null;
    if (playlistId !== spotifyPlaybackPlaylistId) {
        spotifyPlaybackPlaylistId = playlistId;
        spotifyManualPlaylistChoice = false;
    }
    if (!playlistId || spotifyManualPlaylistChoice) return;
    const playlist = spotifyPlaylists.find((item) => item.id === playlistId);
    if (!playlist) return;
    const select = document.getElementById('spotify-playlist-select');
    if (select.value !== playlist.id) {
        select.value = playlist.id;
        renderSpotifyPlaylistPicker();
        chrome.storage.local.set({ spotifySelectedPlaylistId: playlist.id });
    }
    refreshSpotifyMembershipState();
}

async function spotifyMessage(type, payload = {}) {
    const result = await chrome.runtime.sendMessage({ type, ...payload });
    if (result?.reauthorize) {
        const message = 'Vuelve a conectar Spotify para autorizar los permisos necesarios.';
        showSpotifySetupPanel(message);
        throw new Error(message);
    }
    if (result?.error) {
        showSpotifySetupPanel(result.error);
        throw new Error(result.error);
    }
    return result || {};
}

function renderSpotifyPlaylistPicker() {
    const menu = document.getElementById('spotify-playlist-menu');
    const trigger = document.getElementById('spotify-playlist-trigger');
    const image = document.getElementById('spotify-playlist-current-image');
    const name = document.getElementById('spotify-playlist-current-name');
    const meta = document.getElementById('spotify-playlist-current-meta');
    const selected = selectedSpotifyPlaylist();

    image.hidden = !selected?.image;
    image.onerror = () => { image.hidden = true; };
    if (selected?.image) image.src = selected.image;
    else image.removeAttribute('src');
    name.textContent = selected?.name || (spotifyPlaylists.length ? 'Elige una playlist' : 'Sin playlists');
    meta.textContent = selected
        ? ((selected.recentPlays ? selected.recentPlays + ' escuchas recientes · ' : '') + selected.total + ' canciones')
        : 'Ordenadas por tus escuchas recientes';
    trigger.disabled = !spotifyPlaylists.length;

    menu.replaceChildren();
    for (const playlist of spotifyPlaylists) {
        const option = document.createElement('button');
        option.type = 'button';
        option.className = 'spotify-playlist-option';
        option.setAttribute('role', 'option');
        option.setAttribute('aria-selected', String(playlist.id === selected?.id));
        option.dataset.playlistId = playlist.id;

        const cover = document.createElement('img');
        cover.className = 'spotify-playlist-option-image';
        cover.alt = '';
        cover.loading = 'lazy';
        cover.decoding = 'async';
        cover.hidden = !playlist.image;
        cover.onerror = () => { cover.hidden = true; };
        if (playlist.image) cover.src = playlist.image;

        const copy = document.createElement('span');
        copy.className = 'spotify-playlist-option-copy';
        const title = document.createElement('strong');
        title.textContent = playlist.name;
        const detail = document.createElement('small');
        detail.textContent = playlist.recentPlays
            ? playlist.recentPlays + ' escuchas recientes · ' + playlist.total + ' canciones'
            : playlist.total + ' canciones';
        copy.append(title, detail);

        const check = document.createElement('span');
        check.className = 'spotify-playlist-option-check';
        check.textContent = playlist.id === selected?.id ? '✓' : '';
        option.append(cover, copy, check);
        option.addEventListener('click', () => {
            const select = document.getElementById('spotify-playlist-select');
            select.value = playlist.id;
            select.dispatchEvent(new Event('change', { bubbles: true }));
            menu.hidden = true;
            trigger.setAttribute('aria-expanded', 'false');
        });
        menu.append(option);
    }
}

function formatSpotifyDeviceType(type) {
    const labels = {
        computer: 'Computadora',
        smartphone: 'Teléfono',
        speaker: 'Bocina',
        tv: 'TV',
        game_console: 'Consola',
        cast_video: 'Pantalla',
        audio_dongle: 'Adaptador de audio',
        automobile: 'Auto'
    };
    return labels[type] || String(type || 'Dispositivo').replaceAll('_', ' ');
}

function renderSpotifyDevicePicker() {
    const currentName = document.getElementById('spotify-device-current-name');
    const options = document.getElementById('spotify-device-options');
    const activeDevice = spotifyDevices.find((device) => device.active);
    currentName.textContent = activeDevice?.name || 'Seleccionar dispositivo';
    currentName.title = activeDevice?.name || 'Seleccionar dispositivo Spotify';
    options.replaceChildren();

    for (const device of spotifyDevices) {
        const option = document.createElement('button');
        option.type = 'button';
        option.className = 'spotify-device-option';
        option.setAttribute('role', 'option');
        option.setAttribute('aria-selected', String(device.active));
        option.disabled = !device.id || device.restricted;

        const copy = document.createElement('span');
        copy.className = 'spotify-device-option-copy';
        const name = document.createElement('strong');
        name.textContent = device.name;
        const type = document.createElement('small');
        type.textContent = device.restricted ? 'No disponible para controlar' : formatSpotifyDeviceType(device.type);
        copy.append(name, type);

        const check = document.createElement('span');
        check.className = 'spotify-device-option-check';
        check.textContent = device.active ? '✓' : '';
        option.append(copy, check);
        option.addEventListener('click', () => selectSpotifyDevice(device));
        options.append(option);
    }
}

function setSpotifyDeviceStatus(message) {
    const status = document.getElementById('spotify-device-status');
    status.textContent = message || '';
    status.hidden = !message;
}

async function loadSpotifyDevices() {
    const generation = ++spotifyDeviceLoadGeneration;
    const refresh = document.getElementById('spotify-device-refresh');
    const options = document.getElementById('spotify-device-options');
    refresh.disabled = true;
    options.replaceChildren();
    setSpotifyDeviceStatus('Buscando dispositivos…');
    try {
        const result = await spotifyMessage('SPOTIFY_LIST_DEVICES');
        if (generation !== spotifyDeviceLoadGeneration) return;
        spotifyDevices = (result.devices || []).filter((device) => device && (device.id || device.name));
        renderSpotifyDevicePicker();
        setSpotifyDeviceStatus(spotifyDevices.length
            ? ''
            : 'No hay dispositivos disponibles. Abre Spotify en el dispositivo y actualiza.');
    } catch (error) {
        if (generation === spotifyDeviceLoadGeneration) {
            spotifyDevices = [];
            renderSpotifyDevicePicker();
            setSpotifyDeviceStatus(error.message || 'No se pudieron cargar los dispositivos.');
        }
    } finally {
        if (generation === spotifyDeviceLoadGeneration) refresh.disabled = false;
    }
}

async function selectSpotifyDevice(device) {
    if (!device?.id || device.restricted) return;
    const picker = document.getElementById('spotify-device-picker');
    const trigger = document.getElementById('spotify-device-trigger');
    const menu = document.getElementById('spotify-device-menu');
    trigger.disabled = true;
    setSpotifyDeviceStatus(`Conectando con ${device.name}…`);
    try {
        await spotifyMessage('SPOTIFY_TRANSFER_PLAYBACK', { deviceId: device.id });
        spotifyDevices = spotifyDevices.map((item) => ({ ...item, active: item.id === device.id }));
        renderSpotifyDevicePicker();
        menu.hidden = true;
        trigger.setAttribute('aria-expanded', 'false');
        setSpotifyToolsStatus(`Reproducción transferida a ${device.name}.`);
        setTimeout(async () => {
            await refreshSpotifyPlayback();
            if (picker.isConnected) await loadSpotifyDevices();
        }, 900);
    } catch (error) {
        setSpotifyDeviceStatus(error.message || 'No se pudo cambiar el dispositivo.');
    } finally {
        trigger.disabled = false;
    }
}

async function loadSpotifyPlaylists() {
    const select = document.getElementById('spotify-playlist-select');
    const previous = select.value || (await chrome.storage.local.get(['spotifySelectedPlaylistId'])).spotifySelectedPlaylistId || '';
    let historyAvailable = true;
    try {
        const result = await spotifyMessage('SPOTIFY_LIST_PLAYLISTS');
        spotifyPlaylists = result.playlists || [];
        spotifyPlaylistRetryScheduled = false;
        if (result.stale && result.warning) setSpotifyToolsStatus(`${result.warning} Mostrando las playlists guardadas.`);
        else setSpotifyToolsStatus('');
        let historyStats = {};
        let historyError = null;
        try {
            const history = await spotifyMessage('SPOTIFY_PLAYLIST_HISTORY');
            historyStats = history.stats || {};
            if (history.stale && history.warning) {
                historyAvailable = false;
                historyError = new Error(history.warning);
            }
        } catch (error) {
            historyAvailable = false;
            historyError = error;
        }
        for (const playlist of spotifyPlaylists) {
            playlist.recentPlays = historyStats[playlist.id]?.plays || 0;
            playlist.lastPlayedAt = historyStats[playlist.id]?.lastPlayedAt || 0;
        }
        spotifyPlaylists.sort((a, b) =>
            b.recentPlays - a.recentPlays ||
            b.lastPlayedAt - a.lastPlayedAt ||
            a.name.localeCompare(b.name, 'es')
        );

        select.replaceChildren(new Option('Elige una playlist', ''));
        for (const playlist of spotifyPlaylists) {
            select.add(new Option(playlist.name, playlist.id));
        }
        if (spotifyPlaylists.some((playlist) => playlist.id === previous)) select.value = previous;
        if (!spotifyPlaylists.length) setSpotifyToolsStatus('No encontré playlists en esta cuenta.');
        syncPlaylistWithPlayback(spotifyTrack);
        renderSpotifyPlaylistPicker();
        refreshSpotifyMembershipState();
        if (!historyAvailable) {
            const historyMessage = historyError?.message || '';
            if (/limit|cuota|requests|429/i.test(historyMessage)) {
                setSpotifyToolsStatus(`${historyMessage} Las playlists siguen disponibles.`);
            } else {
                showSpotifySetupPanel('Reconecta Spotify y acepta el permiso de historial para ordenar las playlists.');
            }
        }
    } catch (error) {
        setSpotifyToolsStatus(error.message);
        const retryText = error.message.match(/\(([\d,]+) s\)/i)?.[1]
            || error.message.match(/Intenta de nuevo en (\d+) s\./i)?.[1]
            || '0';
        const retrySeconds = Number(retryText.replace(/,/g, ''));
        if (retrySeconds > 0 && !spotifyPlaylistRetryScheduled) {
            spotifyPlaylistRetryScheduled = true;
            setTimeout(() => {
                loadSpotifyPlaylists();
            }, (retrySeconds + 1) * 1000);
        }
    }
}

let spotifyPlaybackRefreshPromise = null;

function refreshSpotifyPlayback() {
    if (spotifyPlaybackRefreshPromise) return spotifyPlaybackRefreshPromise;
    spotifyPlaybackRefreshPromise = refreshSpotifyPlaybackNow().finally(() => {
        spotifyPlaybackRefreshPromise = null;
    });
    return spotifyPlaybackRefreshPromise;
}

async function refreshSpotifyPlaybackNow() {
    const { spotifyAccessToken } = await chrome.storage.local.get(['spotifyAccessToken']);
    if (!spotifyAccessToken) {
        showSpotifyTrack(null);
        refreshSpotifyMembershipState();
        return;
    }
    try {
        const result = await spotifyMessage('SPOTIFY_GET_PLAYBACK');
        spotifyStatus.textContent = '';
        const shuffleButton = document.getElementById('spotify-now-shuffle');
        if (typeof result.shuffleState === 'boolean') {
            spotifyShuffleState = result.shuffleState;
            shuffleButton.disabled = false;
            shuffleButton.setAttribute('aria-pressed', String(spotifyShuffleState));
            shuffleButton.title = spotifyShuffleState ? 'Desactivar mezcla' : 'Activar mezcla';
            shuffleButton.setAttribute('aria-label', shuffleButton.title);
        } else {
            shuffleButton.disabled = true;
            spotifyShuffleState = false;
            shuffleButton.setAttribute('aria-pressed', 'false');
        }
        syncPlaylistWithPlayback(result.track);
        showSpotifyTrack(result.track);
        refreshSpotifyMembershipState();
        const { spotifyClientId } = await chrome.storage.local.get(['spotifyClientId']);
        if (!spotifyConnectionNeedsAttention && spotifyClientId) hideSpotifySetupPanel();
        else if (!spotifyClientId) showSpotifySetupPanel();
    } catch (error) {
        const errorMessage = error.message || 'No se pudo actualizar Spotify. Reintentando…';
        spotifyStatus.textContent = errorMessage;
        if (/429|l[ií]mit|cuota|too many requests|temporarily|paus[oó] temporalmente/i.test(errorMessage)) {
            // Keep the last known player state; a rate limit does not mean the
            // user needs to reconnect Spotify.
            return;
        }
        showSpotifyTrack(null);
        refreshSpotifyMembershipState();
        showSpotifySetupPanel(errorMessage);
    }
}

function setAddPlaylistAlreadySaved(input, playlist) {
    input.checked = true;
    input.disabled = true;
    input.dataset.alreadySaved = 'true';
    const row = input.closest('.spotify-add-option');
    row.classList.remove('is-checking', 'is-unverified', 'is-not-saved');
    row.classList.add('is-saved');
    row.title = `La canción ya está en “${playlist.name}”`;
}

function updateSpotifyAddSelectionCount() {
    const list = document.getElementById('spotify-add-playlists');
    const confirm = document.getElementById('spotify-add-confirm');
    const count = list.querySelectorAll('input[type="checkbox"]:checked:not(:disabled)').length;
    confirm.textContent = count ? `Agregar a ${count}` : 'Agregar';
    confirm.disabled = confirm.dataset.busy === 'true' || count === 0;
}

function updateSpotifyPinButton(button, playlist) {
    const pinned = spotifyPinnedPlaylistIds.has(playlist.id);
    button.classList.toggle('is-pinned', pinned);
    button.setAttribute('aria-pressed', String(pinned));
    button.setAttribute('aria-label', `${pinned ? 'Desfijar' : 'Fijar'} “${playlist.name}” ${pinned ? 'de arriba' : 'arriba'}`);
    button.title = pinned ? 'Quitar de playlists fijadas' : 'Fijar arriba';
}

function reorderSpotifyAddPlaylistRows() {
    const list = document.getElementById('spotify-add-playlists');
    const rows = [...list.querySelectorAll('.spotify-add-option')];
    rows.sort((a, b) => {
        const aPinned = spotifyPinnedPlaylistIds.has(a.dataset.playlistId);
        const bPinned = spotifyPinnedPlaylistIds.has(b.dataset.playlistId);
        return Number(bPinned) - Number(aPinned) || Number(a.dataset.order) - Number(b.dataset.order);
    });
    rows.forEach((row) => list.append(row));
}

async function toggleSpotifyPlaylistPin(button, playlist) {
    button.disabled = true;
    const wasPinned = spotifyPinnedPlaylistIds.has(playlist.id);
    if (wasPinned) spotifyPinnedPlaylistIds.delete(playlist.id);
    else spotifyPinnedPlaylistIds.add(playlist.id);
    updateSpotifyPinButton(button, playlist);
    reorderSpotifyAddPlaylistRows();
    try {
        await chrome.storage.local.set({ spotifyPinnedPlaylistIds: [...spotifyPinnedPlaylistIds] });
    } catch (_error) {
        if (wasPinned) spotifyPinnedPlaylistIds.add(playlist.id);
        else spotifyPinnedPlaylistIds.delete(playlist.id);
        updateSpotifyPinButton(button, playlist);
        reorderSpotifyAddPlaylistRows();
        setSpotifyToolsStatus('No se pudieron guardar las playlists fijadas.');
    } finally {
        button.disabled = false;
    }
}

function positionSpotifyAddDialog(anchor) {
    const dialog = document.getElementById('spotify-add-dialog');
    const margin = 12;
    dialog.style.position = 'fixed';
    dialog.style.margin = '0';
    dialog.style.left = '0px';
    dialog.style.top = '0px';
    dialog.style.visibility = 'hidden';
    const width = dialog.offsetWidth;
    const height = dialog.offsetHeight;
    const anchorRect = anchor?.getBoundingClientRect();
    const maxLeft = Math.max(margin, window.innerWidth - width - margin);
    const desiredLeft = anchorRect
        ? anchorRect.left + (anchorRect.width - width) / 2
        : (window.innerWidth - width) / 2;
    const left = Math.min(maxLeft, Math.max(margin, desiredLeft));
    const below = anchorRect ? anchorRect.bottom + 8 : (window.innerHeight - height) / 2;
    const above = anchorRect ? anchorRect.top - height - 8 : below;
    const desiredTop = below + height <= window.innerHeight - margin ? below : above;
    const maxTop = Math.max(margin, window.innerHeight - height - margin);
    dialog.style.left = `${left}px`;
    dialog.style.top = `${Math.min(maxTop, Math.max(margin, desiredTop))}px`;
    dialog.style.visibility = 'visible';
}

async function loadSpotifyAddPlaylistMembership(uri, rowsToCheck) {
    const run = ++spotifyAddMembershipRun;
    const dialog = document.getElementById('spotify-add-dialog');
    const list = document.getElementById('spotify-add-playlists');
    const status = document.getElementById('spotify-add-status');
    if (spotifyAddMembershipObserver) {
        spotifyAddMembershipObserver.disconnect();
        spotifyAddMembershipObserver = null;
    }
    if (!rowsToCheck.length) return;

    const queue = [];
    let checking = false;
    const updateStatus = () => {
        if (run !== spotifyAddMembershipRun || !dialog.open || spotifyPendingAddTrack?.uri !== uri) return;
        status.hidden = !checking && queue.length === 0;
        status.textContent = status.hidden ? '' : 'Comprobando playlists visibles…';
    };

    const processQueue = async () => {
        if (checking || run !== spotifyAddMembershipRun || !dialog.open) return;
        const next = queue.shift();
        if (!next) {
            updateStatus();
            return;
        }
        checking = true;
        updateStatus();
        const { input, playlist } = next;
        const row = input.closest('.spotify-add-option');
        row.classList.add('is-checking');
        try {
            const membership = await getSpotifyPlaylistTrackCache(playlist.id, uri);
            if (run !== spotifyAddMembershipRun || !dialog.open || spotifyPendingAddTrack?.uri !== uri) return;
            if (membership.contains) {
                setAddPlaylistAlreadySaved(input, playlist);
            } else {
                row.classList.remove('is-checking', 'is-saved');
                row.classList.toggle('is-unverified', !membership.complete);
                row.classList.toggle('is-not-saved', membership.complete);
                input.disabled = document.getElementById('spotify-add-confirm').dataset.busy === 'true';
            }
        } catch (_error) {
            if (run !== spotifyAddMembershipRun || !dialog.open || spotifyPendingAddTrack?.uri !== uri) return;
            row.classList.remove('is-checking', 'is-saved', 'is-not-saved');
            row.classList.add('is-unverified');
            input.disabled = document.getElementById('spotify-add-confirm').dataset.busy === 'true';
        }
        updateSpotifyAddSelectionCount();
        checking = false;
        updateStatus();
        if (queue.length) processQueue();
    };

    const enqueue = (entry) => {
        if (entry.queued) return;
        entry.queued = true;
        queue.push(entry);
        updateStatus();
        processQueue();
    };

    if ('IntersectionObserver' in window) {
        spotifyAddMembershipObserver = new IntersectionObserver((entries) => {
            for (const entry of entries) {
                if (!entry.isIntersecting) continue;
                const row = entry.target;
                spotifyAddMembershipObserver.unobserve(row);
                const pending = rowsToCheck.find((item) => item.input.closest('.spotify-add-option') === row);
                if (pending) enqueue(pending);
            }
        }, { root: list, rootMargin: '60px 0px' });
        for (const item of rowsToCheck) {
            const row = item.input.closest('.spotify-add-option');
            if (row) spotifyAddMembershipObserver.observe(row);
        }
    } else {
        rowsToCheck.slice(0, 5).forEach(enqueue);
    }
}

async function openSpotifyAddDialog(track, anchor) {
    if (!track?.uri) return;
    const openRun = ++spotifyAddOpenRun;
    let savedPins = {};
    try { savedPins = await chrome.storage.local.get(['spotifyPinnedPlaylistIds']); } catch (_error) {}
    if (openRun !== spotifyAddOpenRun) return;
    spotifyPinnedPlaylistIds = new Set(Array.isArray(savedPins.spotifyPinnedPlaylistIds)
        ? savedPins.spotifyPinnedPlaylistIds.filter((id) => typeof id === 'string')
        : []);
    const dialog = document.getElementById('spotify-add-dialog');
    spotifyAddDialogAnchor = anchor || null;
    const list = document.getElementById('spotify-add-playlists');
    const status = document.getElementById('spotify-add-status');
    spotifyPendingAddTrack = {
        uri: track.uri,
        title: track.title || track.name || 'Canción',
        artist: track.artist || (track.artists || []).map((item) => item.name).join(', '),
        artwork: track.artwork || track.album?.images?.[2]?.url || track.album?.images?.[0]?.url || ''
    };
    status.hidden = true;
    status.textContent = '';
    list.replaceChildren();
    const currentSelection = selectedSpotifyPlaylist();
    const rowsToCheck = [];
    const playlistOrder = new Map(spotifyPlaylists.map((playlist, index) => [playlist.id, index]));

    const orderedPlaylists = [...spotifyPlaylists].sort((a, b) =>
        Number(spotifyPinnedPlaylistIds.has(b.id)) - Number(spotifyPinnedPlaylistIds.has(a.id))
    );
    for (let index = 0; index < orderedPlaylists.length; index++) {
        const playlist = orderedPlaylists[index];
        const row = document.createElement('div');
        row.className = 'spotify-add-option';
        row.dataset.playlistId = playlist.id;
        row.dataset.order = String(playlistOrder.get(playlist.id) ?? index);
        const selector = document.createElement('label');
        selector.className = 'spotify-add-option-select';
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.dataset.playlistId = playlist.id;
        checkbox.checked = playlist.id === currentSelection?.id;
        checkbox.addEventListener('change', updateSpotifyAddSelectionCount);

        const cover = document.createElement('img');
        cover.className = 'spotify-add-option-image';
        cover.alt = '';
        cover.loading = 'lazy';
        cover.decoding = 'async';
        cover.hidden = !playlist.image;
        cover.onerror = () => { cover.hidden = true; };
        if (playlist.image) cover.src = playlist.image;

        const copy = document.createElement('span');
        copy.className = 'spotify-add-option-copy';
        const name = document.createElement('strong');
        name.textContent = playlist.name;
        const detail = document.createElement('small');
        detail.textContent = `${playlist.total} canciones`;
        copy.append(name, detail);

        const pinButton = document.createElement('button');
        pinButton.type = 'button';
        pinButton.className = 'spotify-add-pin';
        pinButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 3 21 8l-4 1-3 4 2 2-1 1-4-4-5 7-1-1 7-5-4-4 1-1 2 2 4-4Z"/></svg>';
        updateSpotifyPinButton(pinButton, playlist);
        pinButton.addEventListener('click', () => toggleSpotifyPlaylistPin(pinButton, playlist));
        selector.append(checkbox, cover, copy);
        row.append(selector, pinButton);
        list.append(row);

        const cache = spotifyPlaylistTrackCache.get(spotifyPlaylistMembershipKey(playlist.id, spotifyPendingAddTrack.uri));
        if (cache?.expiresAt > Date.now()) {
            if (cache.contains) {
                setAddPlaylistAlreadySaved(checkbox, playlist);
            } else {
                row.classList.add(cache.complete ? 'is-not-saved' : 'is-unverified');
            }
        } else {
            row.classList.add('is-checking');
            rowsToCheck.push({ input: checkbox, playlist });
        }
    }
    if (!spotifyPlaylists.length) {
        const empty = document.createElement('p');
        empty.className = 'spotify-add-empty';
        empty.textContent = 'No se encontraron playlists en esta cuenta.';
        list.append(empty);
    }
    updateSpotifyAddSelectionCount();
    if (!dialog.open) dialog.show();
    positionSpotifyAddDialog(spotifyAddDialogAnchor);
    loadSpotifyAddPlaylistMembership(spotifyPendingAddTrack.uri, rowsToCheck);
}

async function submitSpotifyAddDialog() {
    if (!spotifyPendingAddTrack) return;
    const list = document.getElementById('spotify-add-playlists');
    const status = document.getElementById('spotify-add-status');
    const confirm = document.getElementById('spotify-add-confirm');
    const selected = [...list.querySelectorAll('input[type="checkbox"]:checked:not(:disabled)')];
    if (!selected.length) return;

    confirm.disabled = true;
    let added = 0;
    let alreadySaved = 0;
    const errors = [];
    const total = selected.length;
    const addClose = document.getElementById('spotify-add-close');
    const addCancel = document.getElementById('spotify-add-cancel');
    confirm.dataset.busy = 'true';
    addClose.disabled = true;
    addCancel.disabled = true;
    list.querySelectorAll('input[type="checkbox"]').forEach((input) => { input.disabled = true; });
    for (let index = 0; index < selected.length; index++) {
        const input = selected[index];
        const playlist = spotifyPlaylists.find((item) => item.id === input.dataset.playlistId);
        if (!playlist) continue;
        status.hidden = false;
        status.textContent = `Revisando “${playlist.name}”… (${index + 1}/${total})`;
        try {
            const cache = await getSpotifyPlaylistTrackCache(playlist.id, spotifyPendingAddTrack.uri);
            if (cache.contains) {
                alreadySaved++;
                setAddPlaylistAlreadySaved(input, playlist);
                continue;
            }
        } catch (_lookupError) {
            // Try the add operation anyway; some playlists may allow adding when listing is unavailable.
        }

        try {
            status.textContent = `Agregando a “${playlist.name}”… (${index + 1}/${total})`;
            await spotifyMessage('SPOTIFY_ADD_TO_PLAYLIST', {
                playlistId: playlist.id,
                trackUri: spotifyPendingAddTrack.uri
            });
            const cacheKey = spotifyPlaylistMembershipKey(playlist.id, spotifyPendingAddTrack.uri);
            let cache = spotifyPlaylistTrackCache.get(cacheKey);
            if (!cache || cache.expiresAt <= Date.now()) {
                cache = { contains: true, complete: false, expiresAt: Date.now() + 5 * 60_000 };
                spotifyPlaylistTrackCache.set(cacheKey, cache);
            }
            cache.contains = true;
            cache.expiresAt = Date.now() + 5 * 60_000;
            setAddPlaylistAlreadySaved(input, playlist);
            added++;

            if (spotifyTrack?.uri === spotifyPendingAddTrack.uri && selectedSpotifyPlaylist()?.id === playlist.id) {
                setSpotifyMembershipState('present', playlist, `${playlist.id}::${spotifyPendingAddTrack.uri}`);
            }
        } catch (error) {
            errors.push(`${playlist.name}: ${error.message}`);
        }
    }

    const trackTitle = spotifyPendingAddTrack.title;
    const summary = added
        ? `“${trackTitle}” se agregó a ${added} playlist${added === 1 ? '' : 's'}${alreadySaved ? `; ya estaba en ${alreadySaved}` : ''}.`
        : alreadySaved ? `“${trackTitle}” ya estaba en ${alreadySaved} playlist${alreadySaved === 1 ? '' : 's'}.`
            : 'No se agregó a ninguna playlist.';
    if (added) await loadSpotifyPlaylists();
    if (added || alreadySaved) {
        setSpotifyToolsStatus(summary);
        spotifyStatus.textContent = summary;
    }
    if (errors.length) {
        status.hidden = false;
        status.textContent = `${summary} ${errors.join(' · ')}`;
        confirm.dataset.busy = 'false';
        addClose.disabled = false;
        addCancel.disabled = false;
        list.querySelectorAll('input[type="checkbox"]').forEach((input) => {
            input.disabled = input.dataset.alreadySaved === 'true';
        });
        updateSpotifyAddSelectionCount();
        return;
    }
    document.getElementById('spotify-add-dialog').close();
    if (!added && !alreadySaved) setSpotifyToolsStatus(summary);
}

function renderSpotifySearchResults(tracks) {
    const results = document.getElementById('spotify-search-results');
    results.replaceChildren();
    if (!tracks.length) {
        results.textContent = 'No encontré canciones con ese nombre.';
        return;
    }
    for (const track of tracks) {
        const row = document.createElement('article');
        row.className = 'spotify-result';
        const image = document.createElement('img');
        image.src = track.album?.images?.[2]?.url || track.album?.images?.[0]?.url || '';
        image.alt = '';
        image.loading = 'lazy';
        image.decoding = 'async';
        const info = document.createElement('div');
        info.className = 'spotify-result-info';
        const title = document.createElement('p');
        title.className = 'spotify-result-title';
        title.textContent = track.name;
        const artist = document.createElement('p');
        artist.className = 'spotify-result-artist';
        artist.textContent = (track.artists || []).map((item) => item.name).join(', ');
        info.append(title, artist);
        const actions = document.createElement('div');
        actions.className = 'spotify-result-actions';
        const play = document.createElement('button');
        play.type = 'button';
        play.className = 'spotify-play-result';
        play.textContent = '▶';
        play.title = 'Reproducir canción';
        play.setAttribute('aria-label', `Reproducir ${track.name}`);
        play.addEventListener('click', async () => {
            setSpotifyToolsStatus(`Reproduciendo “${track.name}”…`);
            try {
                await spotifyMessage('SPOTIFY_PLAY_TRACK', { trackUri: track.uri });
                setSpotifyToolsStatus('');
                setTimeout(refreshSpotifyPlayback, 600);
            } catch (error) { setSpotifyToolsStatus(error.message); }
        });
        const queue = document.createElement('button');
        queue.type = 'button';
        queue.className = 'spotify-queue-result';
        queue.textContent = '≡+';
        queue.title = 'Agregar a la cola de reproducción';
        queue.setAttribute('aria-label', `Agregar ${track.name} a la cola`);
        queue.addEventListener('click', async () => {
            queue.disabled = true;
            setSpotifyToolsStatus(`Agregando “${track.name}” a la cola…`);
            try {
                await spotifyMessage('SPOTIFY_ADD_TO_QUEUE', { trackUri: track.uri });
                setSpotifyToolsStatus(`“${track.name}” quedó en la cola.`);
            } catch (error) { setSpotifyToolsStatus(error.message); }
            finally { queue.disabled = false; }
        });
        const add = document.createElement('button');
        add.type = 'button';
        add.className = 'spotify-add-result';
        add.textContent = '+';
        add.title = 'Elegir una o varias playlists';
        add.setAttribute('aria-label', `Agregar ${track.name} a una o varias playlists`);
        add.addEventListener('click', (event) => openSpotifyAddDialog(track, event.currentTarget));
        actions.append(play, queue, add);
        row.append(image, info, actions);
        results.append(row);
    }
}

function initializeSpotifyTools() {
    const select = document.getElementById('spotify-playlist-select');
    const picker = document.getElementById('spotify-playlist-picker');
    const pickerTrigger = document.getElementById('spotify-playlist-trigger');
    const pickerMenu = document.getElementById('spotify-playlist-menu');
    pickerTrigger.addEventListener('click', () => {
        const isOpen = pickerTrigger.getAttribute('aria-expanded') === 'true';
        pickerMenu.hidden = isOpen;
        pickerTrigger.setAttribute('aria-expanded', String(!isOpen));
    });
    document.addEventListener('click', (event) => {
        if (!picker.contains(event.target)) {
            pickerMenu.hidden = true;
            pickerTrigger.setAttribute('aria-expanded', 'false');
        }
    });
    pickerTrigger.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            pickerMenu.hidden = true;
            pickerTrigger.setAttribute('aria-expanded', 'false');
        }
    });
    const devicePicker = document.getElementById('spotify-device-picker');
    const deviceTrigger = document.getElementById('spotify-device-trigger');
    const deviceMenu = document.getElementById('spotify-device-menu');
    deviceTrigger.addEventListener('click', () => {
        const isOpen = deviceTrigger.getAttribute('aria-expanded') === 'true';
        deviceMenu.hidden = isOpen;
        deviceTrigger.setAttribute('aria-expanded', String(!isOpen));
        if (!isOpen) loadSpotifyDevices();
    });
    document.getElementById('spotify-device-refresh').addEventListener('click', loadSpotifyDevices);
    document.addEventListener('click', (event) => {
        if (!devicePicker.contains(event.target)) {
            deviceMenu.hidden = true;
            deviceTrigger.setAttribute('aria-expanded', 'false');
        }
    });
    deviceTrigger.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            deviceMenu.hidden = true;
            deviceTrigger.setAttribute('aria-expanded', 'false');
        }
    });
    const addDialog = document.getElementById('spotify-add-dialog');
    const addClose = document.getElementById('spotify-add-close');
    const addCancel = document.getElementById('spotify-add-cancel');
    const addConfirm = document.getElementById('spotify-add-confirm');
    addClose.addEventListener('click', () => addDialog.close());
    addCancel.addEventListener('click', () => addDialog.close());
    document.addEventListener('pointerdown', (event) => {
        if (addDialog.open && addConfirm.dataset.busy !== 'true' && !addDialog.contains(event.target)) {
            addDialog.close();
        }
    });
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && addDialog.open) {
            event.preventDefault();
            if (addConfirm.dataset.busy !== 'true') addDialog.close();
        }
    });
    window.addEventListener('scroll', () => {
        if (addDialog.open && addConfirm.dataset.busy !== 'true') addDialog.close();
    }, { passive: true });
    window.addEventListener('resize', () => {
        if (addDialog.open) positionSpotifyAddDialog(spotifyAddDialogAnchor);
    });
    addDialog.addEventListener('close', () => {
        spotifyAddMembershipRun++;
        spotifyAddOpenRun++;
        if (spotifyAddMembershipObserver) {
            spotifyAddMembershipObserver.disconnect();
            spotifyAddMembershipObserver = null;
        }
        spotifyPendingAddTrack = null;
        spotifyAddDialogAnchor = null;
    });
    addConfirm.addEventListener('click', submitSpotifyAddDialog);
    document.getElementById('spotify-now-shuffle').addEventListener('click', async () => {
        const button = document.getElementById('spotify-now-shuffle');
        const nextState = !spotifyShuffleState;
        button.disabled = true;
        try {
            const result = await chrome.runtime.sendMessage({
                type: 'SPOTIFY_CONTROL',
                command: 'shuffle',
                options: { state: nextState }
            });
            if (result?.reauthorize) throw new Error('Vuelve a conectar Spotify desde Widgets.');
            if (result?.error) throw new Error(result.error);
            spotifyShuffleState = nextState;
            button.setAttribute('aria-pressed', String(nextState));
            button.title = nextState ? 'Desactivar mezcla' : 'Activar mezcla';
            button.setAttribute('aria-label', button.title);
            spotifyStatus.textContent = '';
        } catch (error) {
            spotifyStatus.textContent = error.message || 'No se pudo cambiar la reproducción aleatoria.';
            showSpotifySetupPanel(spotifyStatus.textContent);
        } finally {
            button.disabled = false;
        }
    });
    document.getElementById('spotify-add-current').addEventListener('click', (event) => {
        if (!spotifyTrack?.uri) {
            spotifyStatus.textContent = 'No hay una canción actual para agregar.';
            return;
        }
        openSpotifyAddDialog({
            uri: spotifyTrack.uri,
            title: spotifyTrack.title,
            artist: spotifyTrack.artist,
            artwork: spotifyTrack.artwork
        }, event.currentTarget);
    });
    select.addEventListener('change', async () => {
        spotifyManualPlaylistChoice = true;
        await chrome.storage.local.set({ spotifySelectedPlaylistId: select.value });
        renderSpotifyPlaylistPicker();
        refreshSpotifyMembershipState();
        setSpotifyToolsStatus('');
    });
    document.getElementById('spotify-search-form').addEventListener('submit', async (event) => {
        event.preventDefault();
        const query = document.getElementById('spotify-search-input').value.trim();
        if (!query) return;
        setSpotifyToolsStatus('Buscando canciones…');
        document.getElementById('spotify-search-results').replaceChildren();
        try {
            const result = await spotifyMessage('SPOTIFY_SEARCH', { query });
            renderSpotifySearchResults(result.tracks || []);
            setSpotifyToolsStatus('');
        } catch (error) { setSpotifyToolsStatus(error.message); }
    });
    document.getElementById('spotify-play-playlist').addEventListener('click', async () => {
        const playlist = selectedSpotifyPlaylist();
        if (!playlist) { setSpotifyToolsStatus('Elige una playlist para reproducirla.'); return; }
        setSpotifyToolsStatus(`Abriendo “${playlist.name}”…`);
        try {
            await spotifyMessage('SPOTIFY_PLAY_PLAYLIST', { playlistUri: playlist.uri });
            setSpotifyToolsStatus('');
            setTimeout(refreshSpotifyPlayback, 600);
        } catch (error) { setSpotifyToolsStatus(error.message); }
    });


}

const dashboardWidgets = document.querySelector('.menu-contenido');
const pinnedWidgetHome = document.getElementById('pinned-widgets');
const DASHBOARD_WIDGET_COLLAPSE_CACHE_KEY = 'dashboardWidgetCollapsedCacheV1';
let dashboardWidgetOrderState = [];
let dashboardWidgetPinnedIds = new Set();
let dashboardWidgetMoveGeneration = 0;
const dashboardWidgetMoveAnimations = new WeakMap();

function dashboardWidgetCards() {
    return [
        ...dashboardWidgets.querySelectorAll(':scope > .widget-card'),
        ...pinnedWidgetHome.querySelectorAll(':scope > .widget-card')
    ];
}

function dashboardWidgetIds() {
    const domIds = dashboardWidgetCards().map((card) => card.id);
    const available = new Set(domIds);
    const ordered = [...new Set(dashboardWidgetOrderState.filter((id) => available.has(id)))];
    return [...ordered, ...domIds.filter((id) => !ordered.includes(id))];
}

const widgetCollapseTransitions = new WeakMap();

function animateWidgetCollapse(card, body, collapsing) {
    const previous = widgetCollapseTransitions.get(body);
    if (previous) {
        clearTimeout(previous.timer);
        body.removeEventListener('transitionend', previous.onTransitionEnd);
    }

    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 260;
    const state = { timer: null, onTransitionEnd: null };
    widgetCollapseTransitions.set(body, state);
    const finish = () => {
        if (widgetCollapseTransitions.get(body) !== state) return;
        clearTimeout(state.timer);
        body.removeEventListener('transitionend', state.onTransitionEnd);
        body.style.removeProperty('height');
        body.style.removeProperty('opacity');
        body.style.removeProperty('overflow');
        if (!collapsing) {
            body.inert = false;
            body.removeAttribute('aria-hidden');
        }
        widgetCollapseTransitions.delete(body);
    };
    state.onTransitionEnd = (event) => {
        if (event.target === body && event.propertyName === 'height') finish();
    };
    body.addEventListener('transitionend', state.onTransitionEnd);
    body.style.overflow = 'hidden';

    if (collapsing) {
        const currentHeight = body.getBoundingClientRect().height;
        body.style.height = `${currentHeight}px`;
        body.style.opacity = '1';
        void body.offsetHeight;
        body.inert = true;
        body.setAttribute('aria-hidden', 'true');
        card.classList.add('is-collapsed');
        requestAnimationFrame(() => {
            if (widgetCollapseTransitions.get(body) !== state) return;
            body.style.height = '0px';
            body.style.opacity = '0';
            if (!duration) finish();
        });
    } else {
        body.inert = false;
        body.removeAttribute('aria-hidden');
        body.style.height = '0px';
        body.style.opacity = '0';
        card.classList.remove('is-collapsed');
        const expandedHeight = body.scrollHeight;
        void body.offsetHeight;
        requestAnimationFrame(() => {
            if (widgetCollapseTransitions.get(body) !== state) return;
            body.style.height = `${expandedHeight}px`;
            body.style.opacity = '1';
            if (!duration) finish();
        });
    }

    if (duration) state.timer = setTimeout(finish, duration + 100);
}

async function saveDashboardWidgetLayout() {
    const collapsed = {};
    dashboardWidgetCards().forEach((card) => {
        collapsed[card.id] = card.classList.contains('is-collapsed');
    });
    try { localStorage.setItem(DASHBOARD_WIDGET_COLLAPSE_CACHE_KEY, JSON.stringify(collapsed)); } catch (_error) {}
    const order = dashboardWidgetIds();
    await chrome.storage.local.set({
        dashboardWidgetOrder: order,
        dashboardWidgetCollapsed: collapsed,
        dashboardWidgetPinned: order.filter((id) => dashboardWidgetPinnedIds.has(id))
    });
}

function animateWidgetRelocations(cards, startingRects) {
    const animations = [];
    cards.forEach((card) => {
        const start = startingRects.get(card.id);
        if (!start || !card.isConnected) return;
        const end = card.getBoundingClientRect();
        const dx = start.left - end.left;
        const dy = start.top - end.top;
        const scaleX = end.width ? Math.max(.5, Math.min(1.8, start.width / end.width)) : 1;
        if (Math.abs(dx) < 2 && Math.abs(dy) < 2 && Math.abs(scaleX - 1) < .03) return;

        dashboardWidgetMoveAnimations.get(card)?.cancel();
        card.classList.add('is-pin-transitioning');
        const animation = card.animate([
            { transformOrigin: 'top left', transform: `translate3d(${dx}px, ${dy}px, 0) scaleX(${scaleX})` },
            { transformOrigin: 'top left', transform: 'translate3d(0, 0, 0) scaleX(1)' }
        ], { duration: 430, easing: 'cubic-bezier(.22,.8,.25,1)' });
        dashboardWidgetMoveAnimations.set(card, animation);
        const clearAnimation = () => {
            if (dashboardWidgetMoveAnimations.get(card) !== animation) return;
            dashboardWidgetMoveAnimations.delete(card);
            card.classList.remove('is-pin-transitioning');
        };
        animation.onfinish = clearAnimation;
        animation.oncancel = clearAnimation;
        animations.push(animation.finished.catch(() => {}));
    });
    return Promise.all(animations);
}

function cancelWidgetRelocations(cards) {
    cards.forEach((card) => dashboardWidgetMoveAnimations.get(card)?.cancel());
}

function setDashboardMenuOpen(open) {
    const isOpen = menu.classList.contains('activo');
    if (isOpen === open) return;

    if (open) {
        const movingCards = [...pinnedWidgetHome.querySelectorAll(':scope > .widget-card')];
        const startingRects = new Map(movingCards.map((card) => [card.id, card.getBoundingClientRect()]));
        cancelWidgetRelocations(movingCards);
        const generation = ++dashboardWidgetMoveGeneration;
        menu.classList.remove('is-widget-morphing');
        pinnedWidgetHome.classList.remove('is-transitioning');
        const cardsById = new Map(dashboardWidgetCards().map((card) => [card.id, card]));
        dashboardWidgetIds().forEach((id) => {
            const card = cardsById.get(id);
            if (card) dashboardWidgets.append(card);
        });
        if (movingCards.length) menu.classList.add('is-widget-morphing');
        menu.classList.add('activo');
        animateWidgetRelocations(movingCards, startingRects).finally(() => {
            if (generation === dashboardWidgetMoveGeneration) menu.classList.remove('is-widget-morphing');
        });
        return;
    }

    const movingCards = [...dashboardWidgets.querySelectorAll(':scope > .widget-card')]
        .filter((card) => dashboardWidgetPinnedIds.has(card.id));
    const startingRects = new Map(movingCards.map((card) => [card.id, card.getBoundingClientRect()]));
    cancelWidgetRelocations(movingCards);
    const generation = ++dashboardWidgetMoveGeneration;
    menu.classList.remove('is-widget-morphing');
    pinnedWidgetHome.classList.remove('is-transitioning');
    movingCards.forEach((card) => pinnedWidgetHome.append(card));
    if (movingCards.length) pinnedWidgetHome.classList.add('is-transitioning');
    menu.classList.remove('activo');
    animateWidgetRelocations(movingCards, startingRects).finally(() => {
        if (generation === dashboardWidgetMoveGeneration) pinnedWidgetHome.classList.remove('is-transitioning');
    });
}

function updateWidgetPinButton(button, card) {
    const isPinned = dashboardWidgetPinnedIds.has(card.id);
    const name = card.querySelector('.widget-header h4')?.textContent.trim() || 'widget';
    button.classList.toggle('is-pinned', isPinned);
    button.setAttribute('aria-pressed', String(isPinned));
    button.setAttribute('aria-label', `${isPinned ? 'Desfijar' : 'Fijar'} ${name} ${isPinned ? 'de la página principal' : 'en la página principal'}`);
    button.title = isPinned ? 'Quitar de la página principal' : 'Fijar en la página principal';
}

function installWidgetPinButton(card) {
    const header = card.querySelector('.widget-header');
    if (!header || header.querySelector('.widget-pin')) return;
    const dragHandle = header.querySelector('.widget-drag');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'widget-pin';
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m16 3 5 5-4 1-3 3v5l-2 2-2-7-7-7 2-2 7 7 5-1 3-3Z"/><path d="m4 20 5-5"/></svg>';
    updateWidgetPinButton(button, card);
    if (dragHandle) dragHandle.parentElement.insertBefore(button, dragHandle);
    else header.append(button);

    button.addEventListener('click', async (event) => {
        event.stopPropagation();
        const wasPinned = dashboardWidgetPinnedIds.has(card.id);
        if (wasPinned) dashboardWidgetPinnedIds.delete(card.id);
        else dashboardWidgetPinnedIds.add(card.id);
        updateWidgetPinButton(button, card);
        await saveDashboardWidgetLayout();

        if (!menu.classList.contains('activo') && wasPinned) {
            const fade = card.animate([
                { opacity: 1, transform: 'scale(1)' },
                { opacity: 0, transform: 'scale(.96)' }
            ], { duration: 170, easing: 'ease-in' });
            fade.onfinish = () => {
                if (!dashboardWidgetPinnedIds.has(card.id) && pinnedWidgetHome.contains(card)) dashboardWidgets.append(card);
            };
        }
    });
}

function updateOrderAfterDrag(container, previousOrder) {
    if (container === dashboardWidgets) {
        dashboardWidgetOrderState = [...dashboardWidgets.querySelectorAll(':scope > .widget-card')].map((card) => card.id);
        return;
    }
    if (container !== pinnedWidgetHome) return;
    const reorderedPinned = [...pinnedWidgetHome.querySelectorAll(':scope > .widget-card')].map((card) => card.id);
    const pinnedPositions = previousOrder.map((id, index) => dashboardWidgetPinnedIds.has(id) ? index : -1).filter((index) => index >= 0);
    dashboardWidgetOrderState = [...previousOrder];
    pinnedPositions.forEach((position, index) => {
        if (reorderedPinned[index]) dashboardWidgetOrderState[position] = reorderedPinned[index];
    });
}

async function initializeDashboardWidgets() {
    if (!isWorkspaceWidgetsMode) {
        try {
            const cachedCollapsed = JSON.parse(localStorage.getItem(DASHBOARD_WIDGET_COLLAPSE_CACHE_KEY) || '{}');
            dashboardWidgetCards().forEach((card) => {
                if (!cachedCollapsed[card.id]) return;
                card.classList.add('is-collapsed');
                const body = card.querySelector(':scope > .widget-body');
                if (body) { body.inert = true; body.setAttribute('aria-hidden', 'true'); }
            });
        } catch (_error) {}
    }
    const stored = await chrome.storage.local.get(['dashboardWidgetOrder', 'dashboardWidgetCollapsed', 'dashboardWidgetPinned']);
    if (!isWorkspaceWidgetsMode) {
        try { localStorage.setItem(DASHBOARD_WIDGET_COLLAPSE_CACHE_KEY, JSON.stringify(stored.dashboardWidgetCollapsed || {})); } catch (_error) {}
    }
    const cards = isWorkspaceWidgetsMode
        ? dashboardWidgetCards()
        : [...dashboardWidgets.querySelectorAll(':scope > .widget-card')];
    const byId = new Map(cards.map((card) => [card.id, card]));
    const savedOrder = Array.isArray(stored.dashboardWidgetOrder) ? stored.dashboardWidgetOrder : [];
    const ordered = savedOrder.filter((id) => byId.has(id));
    cards.map((card) => card.id).filter((id) => !ordered.includes(id)).forEach((id) => {
        if (id === 'now-playing' && ordered.includes('spotify-tools')) ordered.splice(ordered.indexOf('spotify-tools'), 0, id);
        else ordered.push(id);
    });
    dashboardWidgetOrderState = ordered;
    dashboardWidgetPinnedIds = new Set(Array.isArray(stored.dashboardWidgetPinned)
        ? stored.dashboardWidgetPinned.filter((id) => byId.has(id))
        : []);
    ordered.forEach((id) => dashboardWidgets.append(byId.get(id)));

    dashboardWidgets.querySelectorAll(':scope > .widget-card').forEach((card) => {
        installWidgetPinButton(card);
        const collapseButton = card.querySelector('[data-widget-collapse]');
        const body = card.querySelector(':scope > .widget-body');
        if (!isWorkspaceWidgetsMode) {
            const isCollapsed = Boolean(stored.dashboardWidgetCollapsed?.[card.id]);
            card.classList.toggle('is-collapsed', isCollapsed);
            if (body) {
                body.inert = isCollapsed;
                if (isCollapsed) body.setAttribute('aria-hidden', 'true');
                else body.removeAttribute('aria-hidden');
            }
        }
        if (collapseButton) {
            const collapsed = card.classList.contains('is-collapsed');
            collapseButton.textContent = collapsed ? '▸' : '▾';
            collapseButton.setAttribute('aria-expanded', String(!collapsed));
            const heading = card.querySelector('.widget-header h4')?.textContent || 'widget';
            collapseButton.setAttribute('aria-label', (collapsed ? 'Expandir ' : 'Colapsar ') + heading);
            collapseButton.addEventListener('click', () => {
                const isCollapsed = !card.classList.contains('is-collapsed');
                if (body) animateWidgetCollapse(card, body, isCollapsed);
                else card.classList.toggle('is-collapsed', isCollapsed);
                collapseButton.textContent = isCollapsed ? '▸' : '▾';
                collapseButton.setAttribute('aria-expanded', String(!isCollapsed));
                const heading = card.querySelector('.widget-header h4')?.textContent || 'widget';
                collapseButton.setAttribute('aria-label', (isCollapsed ? 'Expandir ' : 'Colapsar ') + heading);
                saveDashboardWidgetLayout();
            });
        }
    });

    let draggedCard = null;
    let originalOrder = [];
    let markedDropCard = null;
    let markedDropSide = null;
    dashboardWidgets.querySelectorAll('.widget-drag').forEach((handle) => {
        handle.addEventListener('dragstart', (event) => {
            draggedCard = handle.closest('.widget-card');
            if (!draggedCard) return;
            originalOrder = dashboardWidgetIds();
            event.dataTransfer.effectAllowed = 'move';
            event.dataTransfer.setData('text/plain', draggedCard.id);
            draggedCard.classList.add('is-dragging');
        });
        handle.addEventListener('dragend', () => {
            markedDropCard?.classList.remove('drop-before', 'drop-after');
            markedDropCard = null;
            markedDropSide = null;
            draggedCard?.classList.remove('is-dragging');
            const finalContainer = draggedCard?.parentElement;
            updateOrderAfterDrag(finalContainer, originalOrder);
            draggedCard = null;
            if (originalOrder.some((id, index) => dashboardWidgetOrderState[index] !== id)) saveDashboardWidgetLayout();
            originalOrder = [];
        });
    });
    [dashboardWidgets, pinnedWidgetHome].forEach((container) => {
        container.addEventListener('dragover', (event) => {
            if (!draggedCard) return;
            const target = event.target.closest('.widget-card');
            if (!target || target === draggedCard || target.parentElement !== container) return;
            event.preventDefault();
            const targetRect = target.getBoundingClientRect();
            const targetMidpoint = targetRect.top + targetRect.height / 2;
            const placeBefore = event.clientY < targetMidpoint;
            const side = placeBefore ? 'before' : 'after';
            if (markedDropCard !== target || markedDropSide !== side) {
                markedDropCard?.classList.remove('drop-before', 'drop-after');
                markedDropCard = target;
                markedDropSide = side;
                target.classList.add(placeBefore ? 'drop-before' : 'drop-after');
            }
            const alreadyPlaced = placeBefore
                ? draggedCard.nextSibling === target
                : target.nextSibling === draggedCard;
            if (!alreadyPlaced) container.insertBefore(draggedCard, placeBefore ? target : target.nextSibling);
        });
        container.addEventListener('drop', (event) => {
            if (draggedCard?.parentElement === container) event.preventDefault();
        });
    });

    if (!isWorkspaceWidgetsMode && !menu.classList.contains('activo')) {
        dashboardWidgetIds().filter((id) => dashboardWidgetPinnedIds.has(id)).forEach((id) => {
            const card = byId.get(id);
            if (card) pinnedWidgetHome.append(card);
        });
    }
}

function requestGoogleCalendarToken(interactive) {
    return new Promise((resolve, reject) => {
        chrome.identity.getAuthToken({ interactive }, (token) => {
            const error = chrome.runtime.lastError;
            if (error) reject(new Error(error.message));
            else if (!token) reject(new Error('Google no devolvió un token de acceso.'));
            else resolve(token);
        });
    });
}

function calendarEventDate(value) {
    if (!value) return null;
    const allDay = /^\d{4}-\d{2}-\d{2}$/.test(value);
    return new Date(allDay ? value + 'T00:00:00' : value);
}

function calendarDateKey(date) {
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

function formatGoogleEventTime(value) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return 'Todo el día';
    const date = calendarEventDate(value);
    return date ? new Intl.DateTimeFormat('es-MX', { hour: 'numeric', minute: '2-digit' }).format(date) : '';
}

function formatGoogleDayHeading(date, dayOffset) {
    const weekday = new Intl.DateTimeFormat('es-MX', { weekday: 'long' }).format(date);
    const dateLabel = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short' }).format(date);
    const dayName = weekday.charAt(0).toLocaleUpperCase('es-MX') + weekday.slice(1);
    if (dayOffset === 0) return 'Hoy · ' + dayName + ' ' + dateLabel;
    if (dayOffset === 1) return 'Mañana · ' + dayName + ' ' + dateLabel;
    return dayName + ' · ' + dateLabel;
}

function renderGoogleCalendarEvents(events) {
    const container = document.getElementById('google-calendar-events');
    container.replaceChildren();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const days = Array.from({ length: 7 }, (_, offset) => {
        const date = new Date(today);
        date.setDate(today.getDate() + offset);
        return { date, events: [] };
    });
    const dayIndexes = new Map(days.map((day, index) => [calendarDateKey(day.date), index]));
    for (const item of events) {
        const date = calendarEventDate(item.start);
        const dayIndex = date ? dayIndexes.get(calendarDateKey(date)) : undefined;
        if (dayIndex !== undefined) days[dayIndex].events.push(item);
    }

    for (let index = 0; index < days.length; index++) {
        const day = days[index];
        const section = document.createElement('section');
        section.className = 'google-calendar-day';
        const heading = document.createElement('h5');
        heading.className = 'google-calendar-day-heading';
        heading.textContent = formatGoogleDayHeading(day.date, index);
        section.append(heading);
        if (!day.events.length) {
            const empty = document.createElement('p');
            empty.className = 'google-calendar-empty';
            empty.textContent = 'Sin eventos';
            section.append(empty);
        } else {
            for (const item of day.events) {
                const row = item.url ? document.createElement('a') : document.createElement('div');
                row.className = 'google-calendar-event';
                if (item.url) {
                    row.href = item.url;
                    row.target = '_blank';
                    row.rel = 'noopener noreferrer';
                    row.title = 'Abrir evento en Google Calendar';
                }
                const time = document.createElement('time');
                time.textContent = formatGoogleEventTime(item.start);
                const title = document.createElement('strong');
                title.textContent = item.title;
                row.append(time, title);
                if (item.location) {
                    const location = document.createElement('small');
                    location.textContent = item.location;
                    row.append(location);
                }
                section.append(row);
            }
        }
        container.append(section);
    }
}

function setGoogleCalendarControl(connected) {
    const button = document.getElementById('google-calendar-connect');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const paths = connected
        ? ['M20 11a8 8 0 0 0-14.9-3M4 4v4h4', 'M4 13a8 8 0 0 0 14.9 3M20 20v-4h-4']
        : ['M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71', 'M14 11a5 5 0 0 0-7.07 0l-3 3A5 5 0 0 0 11 21.07l1.71-1.71'];
    paths.forEach((data) => {
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', data);
        svg.append(path);
    });
    button.replaceChildren(svg);
    button.title = connected ? 'Actualizar eventos' : 'Conectar Google Calendar';
    button.setAttribute('aria-label', button.title);
    button.dataset.connected = String(connected);
}

async function loadGoogleCalendarEvents(interactive = false, force = false) {
    const status = document.getElementById('google-calendar-status');
    const connect = document.getElementById('google-calendar-connect');
    if (connect.dataset.connected === 'true') connect.classList.add('is-refreshing');
    status.hidden = false;
    status.textContent = 'Cargando próximos eventos…';
    connect.disabled = true;
    try {
        let token;
        try {
            token = await requestGoogleCalendarToken(interactive);
        } catch (error) {
            if (/OAuth2|client_id|invalid_client|not found/i.test(error.message)) {
                throw new Error('Configura el Client ID OAuth de Chrome en manifest.json y vuelve a cargar la extensión.');
            }
            throw error;
        }
        let result = await chrome.runtime.sendMessage({ type: 'GOOGLE_CALENDAR_EVENTS', accessToken: token, force });
        if (result?.reauthorize) {
            await new Promise((resolve) => chrome.identity.removeCachedAuthToken({ token }, resolve));
            token = await requestGoogleCalendarToken(interactive);
            result = await chrome.runtime.sendMessage({ type: 'GOOGLE_CALENDAR_EVENTS', accessToken: token, force });
        }
        if (result?.error) throw new Error(result.error);
        await chrome.storage.local.set({ googleCalendarConnected: true });
        renderGoogleCalendarEvents(result.events || []);
        status.textContent = result.stale ? 'No se pudo actualizar; mostrando eventos guardados.' : '';
        status.hidden = !result.stale;
        setGoogleCalendarControl(true);
    } catch (error) {
        await chrome.storage.local.set({ googleCalendarConnected: false });
        renderGoogleCalendarEvents([]);
        status.hidden = false;
        status.textContent = error.message || 'No se pudieron cargar los eventos.';
        setGoogleCalendarControl(false);
    } finally {
        connect.disabled = false;
        connect.classList.remove('is-refreshing');
    }
}

function weatherDescription(code) {
    if (code === 0) return 'Despejado';
    if ([1, 2, 3].includes(code)) return 'Nublado';
    if ([45, 48].includes(code)) return 'Niebla';
    if ([51, 53, 55, 56, 57].includes(code)) return 'Llovizna';
    if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'Lluvia';
    if ([71, 73, 75, 77, 85, 86].includes(code)) return 'Nieve';
    if ([95, 96, 99].includes(code)) return 'Tormenta';
    return 'Clima actual';
}

function weatherIcon(code, isDay) {
    if (code === 0) return isDay ? '☀️' : '🌙';
    if ([1, 2, 3].includes(code)) return '☁️';
    if ([45, 48].includes(code)) return '🌫️';
    if ([71, 73, 75, 77, 85, 86].includes(code)) return '❄️';
    if ([95, 96, 99].includes(code)) return '⛈️';
    if ([51, 53, 55, 56, 57].includes(code)) return '🌦️';
    return '🌧️';
}

function renderWeather(weather) {
    document.getElementById('weather-icon').textContent = weatherIcon(weather.code, weather.isDay);
    document.getElementById('weather-temperature').textContent = Math.round(weather.temperature) + '°C';
    document.getElementById('weather-description').textContent = weatherDescription(weather.code);
    document.getElementById('weather-location').textContent = weather.place;
    document.getElementById('weather-range').textContent = '↑ ' + Math.round(weather.high) + '°  ↓ ' + Math.round(weather.low) + '°';
    document.getElementById('weather-status').textContent = 'Sensación ' + Math.round(weather.feelsLike) + '° · Humedad ' + Math.round(weather.humidity) + '%';
}

let weatherLastRefreshAt = 0;
let weatherCityToRefresh = '';

async function updateWeather(city, announce = true) {
    const status = document.getElementById('weather-status');
    const button = document.querySelector('#weather-form button');
    if (announce) status.textContent = 'Buscando el clima…';
    button.disabled = true;
    try {
        const result = await chrome.runtime.sendMessage({ type: 'WEATHER_LOOKUP', city });
        if (result?.error) throw new Error(result.error);
        weatherLastRefreshAt = Date.now();
        weatherCityToRefresh = city;
        await chrome.storage.local.set({ weatherCity: city, weatherSnapshot: result, weatherUpdatedAt: weatherLastRefreshAt });
        document.getElementById('weather-city').value = city;
        renderWeather(result);
        if (result.stale) status.textContent += ' · datos guardados';
        document.getElementById('weather-form').hidden = true;
        const changeCity = document.getElementById('weather-change-city');
        changeCity.hidden = false;
        changeCity.setAttribute('aria-expanded', 'false');
    } catch (error) {
        status.textContent = error.message || 'No se pudo cargar el clima.';
    } finally {
        button.disabled = false;
    }
}

function initializeCalendarAndWeather() {
    const connect = document.getElementById('google-calendar-connect');
    if (!isWorkspaceWidgetsMode) {
        connect.addEventListener('click', () => {
            const connected = connect.dataset.connected === 'true';
            loadGoogleCalendarEvents(!connected, connected);
        });
    }
    const weatherForm = document.getElementById('weather-form');
    const cityInput = document.getElementById('weather-city');
    const changeCity = document.getElementById('weather-change-city');
    changeCity.addEventListener('click', () => {
        const isOpen = !weatherForm.hidden;
        weatherForm.hidden = isOpen;
        changeCity.setAttribute('aria-expanded', String(!isOpen));
        if (!isOpen) cityInput.focus();
    });
    const storageKeys = isWorkspaceWidgetsMode
        ? ['weatherCity', 'weatherSnapshot', 'weatherUpdatedAt']
        : ['googleCalendarConnected', 'weatherCity', 'weatherSnapshot', 'weatherUpdatedAt'];
    chrome.storage.local.get(storageKeys, (saved) => {
        if (!isWorkspaceWidgetsMode) {
            if (saved.googleCalendarConnected) {
                setGoogleCalendarControl(true);
                loadGoogleCalendarEvents(false);
            } else {
                setGoogleCalendarControl(false);
            }
        }
        if (saved.weatherCity) {
            weatherCityToRefresh = saved.weatherCity;
            weatherLastRefreshAt = saved.weatherUpdatedAt || 0;
            cityInput.value = saved.weatherCity;
            weatherForm.hidden = true;
            changeCity.hidden = false;
            if (saved.weatherSnapshot) renderWeather(saved.weatherSnapshot);
            updateWeather(saved.weatherCity, false);
        }
    });
    weatherForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const city = cityInput.value.trim();
        if (city) updateWeather(city);
    });
    setInterval(() => {
        if (document.visibilityState === 'visible' && weatherCityToRefresh && Date.now() - weatherLastRefreshAt >= 30 * 60 * 1000) {
            updateWeather(weatherCityToRefresh, false);
        }
    }, 30 * 60 * 1000);
}

function requestBrowserBookmarks() {
    return new Promise((resolve, reject) => {
        chrome.bookmarks.getTree((tree) => {
            const error = chrome.runtime.lastError;
            if (error) reject(new Error(error.message));
            else resolve(tree || []);
        });
    });
}

function collectBrowserBookmarks(tree) {
    const bookmarks = [];
    function visit(nodes, folders) {
        for (const node of nodes || []) {
            if (node.url) {
                try {
                    const url = new URL(node.url);
                    if (url.protocol !== 'http:' && url.protocol !== 'https:') continue;
                    bookmarks.push({
                        title: node.title || url.hostname,
                        url: url.href,
                        host: url.hostname.replace(/^www\./i, ''),
                        folder: folders.join(' · ')
                    });
                } catch (_error) {}
            } else if (node.children) {
                visit(node.children, node.title ? [...folders, node.title] : folders);
            }
        }
    }
    for (const root of tree[0]?.children || []) visit(root.children || [], []);
    return bookmarks;
}

function renderBrowserBookmarks(bookmarks) {
    const list = document.getElementById('favorites-list');
    const status = document.getElementById('favorites-status');
    list.replaceChildren();
    status.hidden = bookmarks.length > 0;
    status.textContent = bookmarks.length ? '' : 'No hay sitios guardados en tus favoritos.';
    for (const bookmark of bookmarks) {
        const link = document.createElement('a');
        link.className = 'favorite-link';
        link.href = bookmark.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.title = bookmark.url;

        const icon = document.createElement('span');
        icon.className = 'favorite-monogram';
        icon.setAttribute('aria-hidden', 'true');
        icon.textContent = (bookmark.title.trim()[0] || '↗').toLocaleUpperCase('es-MX');

        const copy = document.createElement('span');
        copy.className = 'favorite-copy';
        const title = document.createElement('strong');
        title.textContent = bookmark.title;
        const detail = document.createElement('small');
        detail.textContent = bookmark.folder || bookmark.host;
        copy.append(title, detail);

        const openIcon = document.createElement('span');
        openIcon.className = 'favorite-open-icon';
        openIcon.setAttribute('aria-hidden', 'true');
        openIcon.textContent = '↗';
        link.append(icon, copy, openIcon);
        list.append(link);
    }
}

async function loadBrowserBookmarks() {
    const status = document.getElementById('favorites-status');
    try {
        const tree = await requestBrowserBookmarks();
        renderBrowserBookmarks(collectBrowserBookmarks(tree));
    } catch (_error) {
        status.hidden = false;
        status.textContent = 'No se pudieron cargar los favoritos de Chrome.';
    }
}

function initializeBrowserFavorites() {
    loadBrowserBookmarks();
    let refreshTimer = null;
    const refresh = () => {
        clearTimeout(refreshTimer);
        refreshTimer = setTimeout(loadBrowserBookmarks, 180);
    };
    [
        chrome.bookmarks.onCreated,
        chrome.bookmarks.onChanged,
        chrome.bookmarks.onMoved,
        chrome.bookmarks.onRemoved,
        chrome.bookmarks.onChildrenReordered
    ].forEach((event) => event.addListener(refresh));
}

initializeSpotifyTools();
initializeDashboardWidgets().finally(() => document.documentElement.classList.remove('dashboard-widgets-pending'));
initializeCalendarAndWeather();
if (!isWorkspaceWidgetsMode) initializeBrowserFavorites();

async function initializeWorkspacesWidget() {
    const form = document.getElementById('workspace-form');
    const nameInput = document.getElementById('workspace-name');
    const saveButton = document.getElementById('workspace-save');
    const status = document.getElementById('workspace-status');
    const list = document.getElementById('workspace-list');
    const homeUrl = new URL(chrome.runtime.getURL('hello.html'));
    let savedWorkspaces = [];

    const isHomePageTab = (tab) => {
        try {
            const url = new URL(tab.url || tab.pendingUrl);
            return url.origin === homeUrl.origin && url.pathname === homeUrl.pathname;
        } catch (_error) {
            return false;
        }
    };
    const canRestoreUrl = (value) => {
        try { return ['http:', 'https:', 'file:'].includes(new URL(value).protocol); }
        catch (_error) { return false; }
    };
    const setStatus = (message, error = false) => {
        status.textContent = message;
        status.classList.toggle('is-error', error);
    };
    const saveWorkspaces = async () => {
        await chrome.storage.local.set({ savedTabWorkspaces: savedWorkspaces });
    };
    const renderWorkspaces = () => {
        list.replaceChildren();
        if (!savedWorkspaces.length) {
            const empty = document.createElement('p');
            empty.className = 'workspace-empty';
            empty.textContent = 'Todavía no tienes grupos de Tabs guardados.';
            list.appendChild(empty);
            return;
        }

        savedWorkspaces.forEach((workspace) => {
            const item = document.createElement('article');
            item.className = 'workspace-item';
            const top = document.createElement('div');
            top.className = 'workspace-item-top';
            const copy = document.createElement('div');
            copy.className = 'workspace-item-copy';
            const title = document.createElement('strong');
            title.textContent = workspace.name;
            const details = document.createElement('span');
            const dateLabel = workspace.createdAt
                ? new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(workspace.createdAt))
                : '';
            details.textContent = `${workspace.tabs.length} ${workspace.tabs.length === 1 ? 'pestaña' : 'pestañas'}${dateLabel ? ` · ${dateLabel}` : ''}`;
            copy.append(title, details);

            const actions = document.createElement('div');
            actions.className = 'workspace-actions';
            const openButton = document.createElement('button');
            openButton.type = 'button';
            openButton.className = 'workspace-open';
            openButton.textContent = 'Abrir';
            openButton.disabled = !workspace.tabs.some((tab) => canRestoreUrl(tab.url));
            openButton.setAttribute('aria-label', `Abrir grupo de Tabs ${workspace.name}`);
            openButton.addEventListener('click', () => openWorkspace(workspace, openButton));

            const deleteButton = document.createElement('button');
            deleteButton.type = 'button';
            deleteButton.className = 'workspace-delete';
            deleteButton.textContent = '×';
            deleteButton.title = 'Eliminar grupo de Tabs';
            deleteButton.setAttribute('aria-label', `Eliminar grupo de Tabs ${workspace.name}`);
            deleteButton.addEventListener('click', async () => {
                savedWorkspaces = savedWorkspaces.filter((saved) => saved.id !== workspace.id);
                await saveWorkspaces();
                renderWorkspaces();
                setStatus(`Se eliminó “${workspace.name}”.`);
            });
            actions.append(openButton, deleteButton);
            top.append(copy, actions);
            item.appendChild(top);

            const tabDetails = document.createElement('details');
            tabDetails.className = 'workspace-tabs-details';
            const summary = document.createElement('summary');
            summary.textContent = 'Ver pestañas';
            const tabList = document.createElement('ul');
            workspace.tabs.forEach((tab) => {
                const tabItem = document.createElement('li');
                const tabTitle = document.createElement('span');
                tabTitle.textContent = tab.title || tab.url;
                const tabUrl = document.createElement('small');
                tabUrl.textContent = tab.url;
                tabItem.append(tabTitle, tabUrl);
                tabList.appendChild(tabItem);
            });
            tabDetails.append(summary, tabList);
            item.appendChild(tabDetails);
            list.appendChild(item);
        });
    };
    const openWorkspace = async (workspace, button) => {
        const tabsToOpen = workspace.tabs.filter((tab) => canRestoreUrl(tab.url));
        if (!tabsToOpen.length) {
            setStatus('Este grupo de Tabs no contiene pestañas que Chrome pueda abrir.', true);
            return;
        }
        button.disabled = true;
        setStatus(`Abriendo “${workspace.name}”…`);
        const openedTabs = [];
        let failed = 0;
        for (const savedTab of tabsToOpen) {
            try {
                const created = await chrome.tabs.create({
                    url: savedTab.url,
                    active: false,
                    pinned: Boolean(savedTab.pinned)
                });
                openedTabs.push(created);
            } catch (_error) {
                failed += 1;
            }
        }
        const skipped = workspace.tabs.length - tabsToOpen.length + failed;
        setStatus(`Se abrieron ${openedTabs.length} pestañas${skipped ? `; ${skipped} no se pudieron restaurar` : ''}.`);
        if (openedTabs.length) await chrome.tabs.update(openedTabs[0].id, { active: true });
        button.disabled = false;
    };

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const name = nameInput.value.trim();
        if (!name) {
            setStatus('Ponle un nombre al grupo de Tabs.', true);
            nameInput.focus();
            return;
        }
        saveButton.disabled = true;
        saveButton.textContent = 'Guardando…';
        try {
            const openTabs = await chrome.tabs.query({});
            const capturedTabs = openTabs
                .filter((tab) => !isHomePageTab(tab) && (tab.url || tab.pendingUrl))
                .sort((a, b) => a.windowId - b.windowId || a.index - b.index)
                .map((tab) => ({
                    title: tab.title || tab.url || tab.pendingUrl,
                    url: tab.url || tab.pendingUrl,
                    pinned: Boolean(tab.pinned)
                }));
            if (!capturedTabs.length) {
                setStatus('No encontré otras pestañas abiertas para guardar.', true);
                return;
            }
            const workspace = {
                id: crypto.randomUUID(),
                name,
                createdAt: Date.now(),
                tabs: capturedTabs
            };
            savedWorkspaces = [workspace, ...savedWorkspaces];
            await saveWorkspaces();
            renderWorkspaces();
            nameInput.value = '';
            const withoutUrl = openTabs.filter((tab) => !isHomePageTab(tab) && !(tab.url || tab.pendingUrl)).length;
            setStatus(`“${name}” guardado con ${capturedTabs.length} pestañas${withoutUrl ? `; ${withoutUrl} sin URL se omitieron` : ''}.`);
        } catch (error) {
            setStatus(error.message || 'No se pudieron guardar las pestañas.', true);
        } finally {
            saveButton.disabled = false;
            saveButton.textContent = 'Guardar';
        }
    });

    try {
        const stored = await chrome.storage.local.get(['savedTabWorkspaces']);
        savedWorkspaces = Array.isArray(stored.savedTabWorkspaces) ? stored.savedTabWorkspaces : [];
        renderWorkspaces();
    } catch (_error) {
        setStatus('No se pudieron cargar los grupos de Tabs guardados.', true);
    }
}

initializeWorkspacesWidget();

const WORKSPACE_PROJECTS_KEY = 'workspaceProjectsV1';
async function initializeProjectLauncher() {
    const launch = document.getElementById('projects-page-launch');
    const dialog = document.getElementById('project-dialog');
    const form = document.getElementById('project-create-form');
    const folderOptions = document.getElementById('project-folder-options');
    const groupSelect = document.getElementById('project-tab-group');
    const status = document.getElementById('project-create-status');
    const projectList = document.getElementById('project-saved-list');
    if (!launch || !dialog || !form) return;

    const setStatus = (message, error = false) => {
        status.textContent = message; status.hidden = !message; status.classList.toggle('is-error', error);
    };
    const openProject = (project) => chrome.tabs.create({ url: chrome.runtime.getURL(`workspace.html?id=${encodeURIComponent(project.id)}`) });
    const renderProjects = (projects) => {
        projectList.replaceChildren();
        if (!projects.length) {
            const empty = document.createElement('p'); empty.className = 'project-folder-empty'; empty.textContent = 'Todavía no has creado trabajos.'; projectList.append(empty); return;
        }
        projects.slice().sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0)).forEach((project) => {
            const row = document.createElement('div'); row.className = 'project-saved-item';
            const copy = document.createElement('div');
            const title = document.createElement('strong'); title.textContent = project.name;
            const deadline = document.createElement('small');
            deadline.textContent = project.deadline ? `Límite: ${new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium' }).format(new Date(project.deadline))}` : 'Sin fecha límite';
            copy.append(title, deadline);
            const open = document.createElement('button'); open.type = 'button'; open.textContent = 'Abrir'; open.addEventListener('click', () => openProject(project));
            row.append(copy, open); projectList.append(row);
        });
    };
    const loadOptions = async () => {
        const saved = await chrome.storage.local.get(['notebookWorkspace', 'savedTabWorkspaces', WORKSPACE_PROJECTS_KEY]);
        const folders = Array.isArray(saved.notebookWorkspace?.folders) ? saved.notebookWorkspace.folders : [];
        folderOptions.replaceChildren();
        if (!folders.length) {
            const empty = document.createElement('p'); empty.className = 'project-folder-empty'; empty.textContent = 'Primero crea al menos una carpeta en Notas.'; folderOptions.append(empty);
        } else {
            folders.slice().sort((a, b) => a.name.localeCompare(b.name, 'es')).forEach((folder) => {
                const label = document.createElement('label'); label.className = 'project-folder-choice';
                const checkbox = document.createElement('input'); checkbox.type = 'checkbox'; checkbox.value = folder.id;
                const name = document.createElement('span'); name.textContent = folder.name;
                label.append(checkbox, name); folderOptions.append(label);
            });
        }
        groupSelect.replaceChildren(new Option('Sin grupo de Tabs', ''));
        (Array.isArray(saved.savedTabWorkspaces) ? saved.savedTabWorkspaces : []).forEach((group) => {
            groupSelect.add(new Option(`${group.name} (${(group.tabs || []).length})`, group.id));
        });
        renderProjects(Array.isArray(saved[WORKSPACE_PROJECTS_KEY]) ? saved[WORKSPACE_PROJECTS_KEY] : []);
    };

    launch.addEventListener('click', async () => {
        setStatus('');
        try { await loadOptions(); dialog.showModal(); }
        catch (error) { setStatus(error.message || 'No se pudieron cargar las carpetas y grupos.', true); dialog.showModal(); }
    });
    document.getElementById('project-dialog-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
    form.addEventListener('submit', async (event) => {
        event.preventDefault(); setStatus('');
        const name = document.getElementById('project-name').value.trim();
        const deadlineDay = Number(document.getElementById('project-day').value);
        const deadlineMonth = Number(document.getElementById('project-month').value);
        const folderIds = [...folderOptions.querySelectorAll('input[type="checkbox"]:checked')].map((input) => input.value);
        if (!name || !deadlineDay || !deadlineMonth || !folderIds.length) {
            setStatus(!folderIds.length ? 'Selecciona al menos una carpeta.' : 'Escribe un nombre y el día y mes límite.', true); return;
        }
        if (!Number.isInteger(deadlineDay) || deadlineDay < 1 || deadlineDay > 31 || !Number.isInteger(deadlineMonth) || deadlineMonth < 1 || deadlineMonth > 12) {
            setStatus('Escribe un día entre 1 y 31 y un mes entre 1 y 12.', true); return;
        }
        const currentTime = new Date();
        let deadline = null;
        for (let year = currentTime.getFullYear(); year <= currentTime.getFullYear() + 8; year += 1) {
            const candidate = new Date(year, deadlineMonth - 1, deadlineDay, 23, 59, 59, 999);
            if (candidate.getDate() === deadlineDay && candidate.getMonth() === deadlineMonth - 1 && candidate > currentTime) { deadline = candidate; break; }
        }
        if (!deadline) { setStatus('Esa fecha no existe o no se pudo encontrar una fecha futura.', true); return; }
        const id = `project-${crypto.randomUUID()}`;
        const stored = await chrome.storage.local.get(['savedTabWorkspaces', WORKSPACE_PROJECTS_KEY, 'notebookWorkspace']);
        const groups = Array.isArray(stored.savedTabWorkspaces) ? stored.savedTabWorkspaces : [];
        const linkedGroup = groups.find((group) => group.id === groupSelect.value) || null;
        const initialLinks = (linkedGroup?.tabs || []).map((tab, index) => ({ id: `link-${id}-${index}`, title: tab.title || tab.url, url: tab.url, done: false, addedAt: Date.now() }));
        const now = Date.now();
        const project = {
            id, name, folderIds, deadline: deadline.toISOString(), createdAt: now, updatedAt: now,
            linkedTabGroupId: linkedGroup?.id || null, linkedTabGroupName: linkedGroup?.name || '',
            savedTabs: (linkedGroup?.tabs || []).map((tab) => ({ title: tab.title, url: tab.url, pinned: Boolean(tab.pinned) })),
            links: initialLinks, visitedSites: [], openTabs: [], scratchpad: '', checklist: []
        };
        const projects = Array.isArray(stored[WORKSPACE_PROJECTS_KEY]) ? stored[WORKSPACE_PROJECTS_KEY] : [];
        projects.unshift(project);
        try {
            await chrome.storage.local.set({ [WORKSPACE_PROJECTS_KEY]: projects });
            const tasks = JSON.parse(localStorage.getItem('mistareas') || '[]').filter((task) => task.workspaceProjectId !== id);
            tasks.push({ id: `project-task-${id}`, workspaceProjectId: id, titulo: name, dia: deadline.getDate(), mes: deadline.getMonth(), anio: deadline.getFullYear(), fechaTexto: `${String(deadline.getDate()).padStart(2, '0')}/${String(deadline.getMonth() + 1).padStart(2, '0')}`, completada: false });
            localStorage.setItem('mistareas', JSON.stringify(tasks));
            tareas = tasks;
            mostrarTareas();
            await openProject(project);
            renderProjects(projects);
            form.reset();
        } catch (error) { setStatus(error.message || 'No se pudo crear el trabajo.', true); }
    });
    ['project-day', 'project-month'].forEach((id) => {
        const input = document.getElementById(id);
        input.addEventListener('input', () => { input.value = input.value.replace(/\D/g, '').slice(0, 2); });
    });
}
initializeProjectLauncher();

async function initializeCitationWidget() {
    const form = document.getElementById('citation-form');
    const sourceUrlInput = document.getElementById('citation-source-url');
    const typeSelect = document.getElementById('citation-type');
    const yearField = document.getElementById('citation-year-field');
    const dateField = document.getElementById('citation-date-field');
    const journalFields = document.getElementById('citation-journal-fields');
    const publicationLabel = document.getElementById('citation-publication-label');
    const publicationInput = document.getElementById('citation-publication');
    const status = document.getElementById('citation-status');
    const resultPanel = document.getElementById('citation-result');
    const preview = document.getElementById('citation-preview');
    const inText = document.getElementById('citation-intext');
    const list = document.getElementById('citation-list');
    let citations = [];
    let currentCitation = null;
    let metadataCache = {};

    const escapeHtml = (value) => String(value || '').replace(/[&<>"']/g, (character) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[character]);
    const setStatus = (message, isError = false) => {
        status.textContent = message;
        status.classList.toggle('is-error', isError);
    };
    const parseAuthors = (value) => String(value || '').split(';').map((part) => part.trim()).filter(Boolean).map((value) => {
        const parts = value.split(',');
        if (parts.length > 1 && parts[0].trim() && parts.slice(1).join(',').trim()) {
            const family = parts[0].trim();
            const given = parts.slice(1).join(' ').trim();
            const initials = given.split(/\s+/).filter(Boolean).map((name) => `${name.charAt(0).toLocaleUpperCase('es-MX')}.`).join(' ');
            return { family, reference: `${family}, ${initials}`, organization: false };
        }
        return { family: value, reference: value, organization: true };
    });
    const formatAuthors = (authors, key, forHtml = false) => {
        const names = authors.map((author) => String(author[key] || ''));
        if (!names.length) return '';
        const joined = names.length < 2 ? names[0] : `${names.slice(0, -1).join(', ')}, & ${names[names.length - 1]}`;
        return forHtml ? escapeHtml(joined) : joined;
    };
    const normalizeDoiOrUrl = (value) => {
        let normalized = String(value || '').trim();
        if (!normalized) return '';
        normalized = normalized.replace(/^doi:\s*/i, '').trim();
        if (/^10\.\d{4,9}\//i.test(normalized)) normalized = `https://doi.org/${normalized}`;
        else if (!/^https?:\/\//i.test(normalized)) normalized = `https://${normalized}`;
        const parsed = new URL(normalized);
        if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('El DOI o URL debe ser un enlace web válido.');
        return parsed.href;
    };
    const authorDateLabel = (type, dateValue, yearValue) => {
        if (type === 'website' && dateValue) {
            const date = new Date(`${dateValue}T12:00:00`);
            const year = dateValue.slice(0, 4);
            const monthAndDay = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long' }).format(date);
            return { year, label: `${year}, ${monthAndDay}` };
        }
        const year = String(yearValue || '').trim();
        return { year: year || 's. f.', label: year || 's. f.' };
    };
    const buildCitation = () => {
        const type = typeSelect.value;
        const authors = parseAuthors(document.getElementById('citation-authors').value);
        const title = document.getElementById('citation-title').value.trim();
        const publication = publicationInput.value.trim();
        const dateValue = document.getElementById('citation-date').value;
        const yearValue = document.getElementById('citation-year').value.trim();
        const volume = document.getElementById('citation-volume').value.trim();
        const issue = document.getElementById('citation-issue').value.trim();
        const pages = document.getElementById('citation-pages').value.trim();
        const citedPage = document.getElementById('citation-page').value.trim();
        const url = normalizeDoiOrUrl(document.getElementById('citation-url').value);

        if (!title) throw new Error('Escribe el título de la fuente.');
        if (type === 'website' && !url) throw new Error('Agrega la URL de la página web.');
        if (type === 'book' && !publication) throw new Error('Agrega la editorial del libro.');
        if (type === 'journal' && !publication) throw new Error('Agrega el nombre de la revista.');
        if (type !== 'website' && yearValue && !/^\d{4}$/.test(yearValue)) throw new Error('Escribe el año con cuatro números.');

        const date = authorDateLabel(type, dateValue, yearValue);
        const authorHtml = formatAuthors(authors, 'reference', true);
        const authorText = formatAuthors(authors, 'reference');
        const titleHtml = escapeHtml(title);
        const publicationHtml = escapeHtml(publication);
        const urlHtml = url ? escapeHtml(url) : '';
        let referenceHtml = '';
        let referenceText = '';

        if (type === 'website') {
            const siteName = publication || (() => {
                try { return new URL(url).hostname.replace(/^www\./i, ''); }
                catch (_error) { return ''; }
            })();
            const sameAsAuthor = authors.length === 1 && authors[0].organization
                && authors[0].family.trim().toLocaleLowerCase('es-MX') === siteName.trim().toLocaleLowerCase('es-MX');
            const visibleSiteName = sameAsAuthor ? '' : siteName;
            const siteHtml = visibleSiteName ? `${escapeHtml(visibleSiteName)}. ` : '';
            const siteText = visibleSiteName ? `${visibleSiteName}. ` : '';
            referenceHtml = authors.length
                ? `${authorHtml}. (${escapeHtml(date.label)}). <em>${titleHtml}</em>. ${siteHtml}<a href="${urlHtml}" target="_blank" rel="noopener noreferrer">${urlHtml}</a>`
                : `<em>${titleHtml}</em>. (${escapeHtml(date.label)}). ${siteHtml}<a href="${urlHtml}" target="_blank" rel="noopener noreferrer">${urlHtml}</a>`;
            referenceText = authors.length
                ? `${authorText}. (${date.label}). ${title}. ${siteText}${url}`
                : `${title}. (${date.label}). ${siteText}${url}`;
        } else if (type === 'book') {
            const beginHtml = authors.length ? `${authorHtml}. ` : '';
            const beginText = authors.length ? `${authorText}. ` : '';
            const titlePartHtml = authors.length ? `<em>${titleHtml}</em>` : '';
            const titlePartText = authors.length ? title : '';
            const urlPartHtml = url ? ` <a href="${urlHtml}" target="_blank" rel="noopener noreferrer">${urlHtml}</a>` : '';
            const urlPartText = url ? ` ${url}` : '';
            referenceHtml = authors.length
                ? `${beginHtml}(${escapeHtml(date.year)}). ${titlePartHtml}. ${publicationHtml}.${urlPartHtml}`
                : `<em>${titleHtml}</em>. (${escapeHtml(date.year)}). ${publicationHtml}.${urlPartHtml}`;
            referenceText = authors.length
                ? `${beginText}(${date.year}). ${titlePartText}. ${publication}.${urlPartText}`
                : `${title}. (${date.year}). ${publication}.${urlPartText}`;
        } else {
            const beginHtml = authors.length ? `${authorHtml}. ` : `${titleHtml}. `;
            const beginText = authors.length ? `${authorText}. ` : `${title}. `;
            const journalVolumeHtml = volume ? `${escapeHtml(publication)}, <em>${escapeHtml(volume)}</em>` : `<em>${publicationHtml}</em>`;
            const journalVolumeText = volume ? `${publication}, ${volume}` : publication;
            const issuePartHtml = issue ? `(${escapeHtml(issue)})` : '';
            const issuePartText = issue ? `(${issue})` : '';
            const pagePartHtml = pages ? `, ${escapeHtml(pages)}` : '';
            const pagePartText = pages ? `, ${pages}` : '';
            const urlPartHtml = url ? ` <a href="${urlHtml}" target="_blank" rel="noopener noreferrer">${urlHtml}</a>` : '';
            const urlPartText = url ? ` ${url}` : '';
            referenceHtml = `${beginHtml}(${escapeHtml(date.year)}). ${authors.length ? `${titleHtml}. ` : ''}${journalVolumeHtml}${issuePartHtml}${pagePartHtml}.${urlPartHtml}`;
            referenceText = `${beginText}(${date.year}). ${authors.length ? `${title}. ` : ''}${journalVolumeText}${issuePartText}${pagePartText}.${urlPartText}`;
        }

        let inTextAuthor;
        if (!authors.length) {
            inTextAuthor = type === 'book' ? title : `“${title}”`;
        } else if (authors.length > 2) {
            inTextAuthor = `${authors[0].family} et al.`;
        } else if (authors.length === 2) {
            inTextAuthor = `${authors[0].family} & ${authors[1].family}`;
        } else {
            inTextAuthor = authors[0].family;
        }
        const inTextAuthorHtml = authors.length
            ? escapeHtml(inTextAuthor)
            : type === 'book' ? `<em>${escapeHtml(title)}</em>` : `“${escapeHtml(title)}”`;
        const pagePart = citedPage ? `, ${/[–-]/.test(citedPage) ? 'pp.' : 'p.'} ${citedPage}` : '';
        return {
            id: crypto.randomUUID(),
            title,
            type,
            savedAt: Date.now(),
            referenceHtml,
            referenceText,
            inText: `(${inTextAuthor}, ${date.year}${pagePart})`,
            inTextHtml: `(${inTextAuthorHtml}, ${escapeHtml(date.year)}${escapeHtml(pagePart)})`
        };
    };
    const copyCitation = async (html, plainText) => {
        if (navigator.clipboard?.write && typeof ClipboardItem !== 'undefined') {
            try {
                const content = new ClipboardItem({
                    'text/html': new Blob([`<div>${html}</div>`], { type: 'text/html' }),
                    'text/plain': new Blob([plainText], { type: 'text/plain' })
                });
                await navigator.clipboard.write([content]);
                return;
            } catch (_error) {}
        }
        if (!navigator.clipboard?.writeText) throw new Error('Chrome no permitió copiar.');
        await navigator.clipboard.writeText(plainText);
    };
    const normalizeSourceUrl = (value) => {
        let raw = String(value || '').trim().replace(/^doi:\s*/i, '').trim();
        if (/^10\.\d{4,9}\//i.test(raw)) raw = `https://doi.org/${raw}`;
        else if (!/^https?:\/\//i.test(raw)) raw = `https://${raw}`;
        const parsed = new URL(raw);
        if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Pega un enlace web válido.');
        if (parsed.username || parsed.password) throw new Error('No se pueden usar enlaces que incluyan usuario o contraseña.');
        if ([...parsed.searchParams.keys()].some((key) => /token|auth|session|password|secret|signature|access.?token|refresh.?token|client.?secret|^code$/i.test(key))) {
            throw new Error('Ese enlace parece incluir datos privados. Quita los parámetros de acceso antes de citarlo.');
        }
        parsed.hash = '';
        return parsed.href;
    };
    const metadataAuthorsToInput = (value) => {
        const authors = Array.isArray(value) ? value : typeof value === 'string' ? value.split(/\s*;\s*|\s+and\s+|\s+&\s+/i) : value ? [value] : [];
        return authors.map((author) => {
            if (typeof author === 'string') {
                const name = author.trim();
                if (!name || name.includes(',')) return name;
                if (/\b(university|universidad|organization|organización|organisation|association|fundación|foundation|instituto|institute|department|departamento|government|gobierno|society|sociedad|committee|comité|council|consejo)\b/i.test(name)) return name;
                const parts = name.split(/\s+/).filter(Boolean);
                return parts.length > 1 ? `${parts.pop()}, ${parts.join(' ')}` : name;
            }
            if (author && typeof author === 'object') {
                if (author.family) return `${author.family}, ${author.given || ''}`.trim().replace(/,\s*$/, '');
                return author.organization || author.name || '';
            }
            return '';
        }).filter(Boolean).join('; ');
    };
    const fallbackCitationMetadata = (url) => {
        const parsed = new URL(url);
        let lastPath = parsed.pathname.split('/').filter(Boolean).pop() || '';
        try { lastPath = decodeURIComponent(lastPath); } catch (_error) {}
        lastPath = lastPath.replace(/[._-]+/g, ' ').trim();
        return {
            sourceType: 'website', title: lastPath || parsed.hostname.replace(/^www\./i, ''), authors: [], date: '',
            publisher: parsed.hostname.replace(/^www\./i, ''), url
        };
    };
    const getCitationMetadata = async (url) => {
        const stored = await chrome.storage.local.get(['citationMetadataCache']);
        metadataCache = stored.citationMetadataCache && typeof stored.citationMetadataCache === 'object'
            ? stored.citationMetadataCache : metadataCache;
        const cached = metadataCache[url];
        if (cached?.metadata && Date.now() - cached.savedAt < 30 * 24 * 60 * 60 * 1000) return cached.metadata;
        const result = await chrome.runtime.sendMessage({ type: 'CITATION_FETCH_METADATA', url });
        if (result?.error) throw new Error(result.error);
        const metadata = result || {};
        metadataCache[url] = { savedAt: Date.now(), metadata };
        await chrome.storage.local.set({ citationMetadataCache: metadataCache });
        return metadata;
    };
    const fillCitationFields = (metadata, sourceUrl) => {
        const sourceType = ['book', 'journal'].includes(metadata.sourceType) ? metadata.sourceType : 'website';
        typeSelect.value = sourceType;
        const title = String(metadata.title || '').trim() || fallbackCitationMetadata(sourceUrl).title;
        document.getElementById('citation-title').value = title;
        document.getElementById('citation-authors').value = metadataAuthorsToInput(metadata.authors || metadata.author || '');

        const rawDate = String(metadata.date || '').trim();
        let dateOnly = '';
        let year = rawDate.match(/\b(?:18|19|20|21)\d{2}\b/)?.[0] || '';
        if (/^\d{4}-\d{2}-\d{2}/.test(rawDate)) {
            const parsedDate = new Date(`${rawDate.slice(0, 10)}T12:00:00`);
            if (Number.isFinite(parsedDate.getTime())) dateOnly = rawDate.slice(0, 10);
        } else if (rawDate && !/^\d{4}$/.test(rawDate)) {
            const parsedDate = new Date(rawDate);
            if (Number.isFinite(parsedDate.getTime())) {
                year = String(parsedDate.getFullYear());
                if (sourceType === 'website') dateOnly = `${year}-${String(parsedDate.getMonth() + 1).padStart(2, '0')}-${String(parsedDate.getDate()).padStart(2, '0')}`;
            }
        }
        document.getElementById('citation-year').value = year;
        document.getElementById('citation-date').value = sourceType === 'website' ? dateOnly : '';
        const host = new URL(sourceUrl).hostname.replace(/^www\./i, '');
        document.getElementById('citation-publication').value = metadata.journal || metadata.publisher || host;
        document.getElementById('citation-volume').value = metadata.volume || '';
        document.getElementById('citation-issue').value = metadata.issue || '';
        document.getElementById('citation-pages').value = metadata.pages || '';
        const citationUrl = metadata.doi ? `https://doi.org/${metadata.doi}` : metadata.url || sourceUrl;
        document.getElementById('citation-url').value = citationUrl;
        document.getElementById('citation-page').value = '';
        updateFields();
    };
    const renderCitations = () => {
        list.replaceChildren();
        citations.forEach((citation) => {
            const item = document.createElement('article');
            item.className = 'citation-saved-item';
            const heading = document.createElement('div');
            heading.className = 'citation-saved-heading';
            const title = document.createElement('strong');
            title.textContent = citation.title;
            const actions = document.createElement('div');
            actions.className = 'citation-saved-actions';
            const copyButton = document.createElement('button');
            copyButton.type = 'button';
            copyButton.textContent = 'Copiar';
            copyButton.addEventListener('click', async () => {
                try {
                    await copyCitation(citation.referenceHtml, citation.referenceText);
                    setStatus('Referencia copiada.');
                } catch (error) { setStatus(error.message, true); }
            });
            const deleteButton = document.createElement('button');
            deleteButton.type = 'button';
            deleteButton.className = 'citation-delete';
            deleteButton.textContent = '×';
            deleteButton.title = 'Eliminar cita';
            deleteButton.setAttribute('aria-label', `Eliminar cita de ${citation.title}`);
            deleteButton.addEventListener('click', async () => {
                citations = citations.filter((saved) => saved.id !== citation.id);
                await chrome.storage.local.set({ savedCitations: citations });
                renderCitations();
            });
            actions.append(copyButton, deleteButton);
            heading.append(title, actions);
            const reference = document.createElement('div');
            reference.className = 'citation-saved-reference';
            reference.innerHTML = citation.referenceHtml;
            const citationInText = document.createElement('small');
            citationInText.textContent = `En el texto: ${citation.inText}`;
            item.append(heading, reference, citationInText);
            list.appendChild(item);
        });
    };
    const updateFields = () => {
        const type = typeSelect.value;
        yearField.hidden = type === 'website';
        dateField.hidden = type !== 'website';
        journalFields.hidden = type !== 'journal';
        publicationLabel.textContent = type === 'book' ? 'Editorial' : type === 'journal' ? 'Revista' : 'Nombre del sitio';
        publicationInput.placeholder = type === 'book' ? 'Editorial' : type === 'journal' ? 'Nombre de la revista' : 'Sitio web (opcional)';
    };

    typeSelect.addEventListener('change', updateFields);
    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const submitButton = document.getElementById('citation-generate');
        submitButton.disabled = true;
        submitButton.textContent = 'Buscando datos…';
        try {
            const sourceUrl = normalizeSourceUrl(sourceUrlInput.value);
            let metadata;
            let metadataWarning = '';
            try { metadata = await getCitationMetadata(sourceUrl); }
            catch (metadataError) {
                metadata = fallbackCitationMetadata(sourceUrl);
                metadataWarning = metadataError.message || 'No se recuperaron automáticamente todos los datos.';
            }
            fillCitationFields(metadata, sourceUrl);
            currentCitation = buildCitation();
            citations = [currentCitation, ...citations];
            await chrome.storage.local.set({ savedCitations: citations });
            preview.innerHTML = currentCitation.referenceHtml;
            inText.innerHTML = currentCitation.inTextHtml;
            resultPanel.hidden = false;
            renderCitations();
            setStatus(metadataWarning
                ? `Cita guardada con los datos disponibles. ${metadataWarning}`
                : 'Cita APA 7 generada y guardada.');
        } catch (error) {
            setStatus(error.message || 'No se pudo generar la cita.', true);
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = 'Crear cita APA 7';
        }
    });
    document.getElementById('citation-copy-reference').addEventListener('click', async () => {
        if (!currentCitation) return;
        try {
            await copyCitation(currentCitation.referenceHtml, currentCitation.referenceText);
            setStatus('Referencia copiada.');
        } catch (error) { setStatus(error.message, true); }
    });
    document.getElementById('citation-copy-intext').addEventListener('click', async () => {
        if (!currentCitation) return;
        try {
            await copyCitation(currentCitation.inTextHtml, currentCitation.inText);
            setStatus('Cita en el texto copiada.');
        } catch (_error) { setStatus('Chrome no permitió copiar.', true); }
    });

    updateFields();
    try {
        const stored = await chrome.storage.local.get(['savedCitations', 'citationMetadataCache']);
        citations = Array.isArray(stored.savedCitations) ? stored.savedCitations : [];
        metadataCache = stored.citationMetadataCache && typeof stored.citationMetadataCache === 'object' ? stored.citationMetadataCache : {};
        renderCitations();
    } catch (_error) {
        setStatus('No se pudieron cargar las citas guardadas.', true);
    }
}

initializeCitationWidget();

async function initializeSpotifySettings() {
    const redirect = document.getElementById('spotify-redirect-uri');
    redirect.textContent = chrome.identity.getRedirectURL('spotify');
    const input = document.getElementById('spotify-client-id');
    const message = document.getElementById('spotify-setup-message');
    const clientEntry = document.getElementById('spotify-client-entry');
    const settings = document.getElementById('spotify-settings');
    const details = document.getElementById('spotify-settings-details');
    const configure = document.getElementById('spotify-configure');
    const compactStatus = document.getElementById('spotify-compact-status');
    const changeClient = document.getElementById('spotify-change-client');
    const saved = await chrome.storage.local.get(['spotifyClientId', 'spotifyAccessToken']);
    input.value = saved.spotifyClientId || '';

    function compactSettings() {
        settings.classList.add('is-compact');
        configure.hidden = false;
        configure.textContent = 'Configurar';
        compactStatus.hidden = false;
        compactStatus.textContent = 'Client ID guardado';
    }

    function expandSettings() {
        settings.classList.remove('is-compact');
        configure.textContent = 'Ocultar';
        compactStatus.hidden = true;
        changeClient.hidden = !saved.spotifyClientId;
    }

    if (saved.spotifyClientId) {
        clientEntry.hidden = true;
        changeClient.hidden = false;
        compactSettings();
    }
    if (saved.spotifyAccessToken && saved.spotifyClientId) {
        hideSpotifySetupPanel();
    } else {
        showSpotifySetupPanel();
        if (saved.spotifyClientId) {
            compactStatus.hidden = false;
            compactStatus.textContent = 'Client ID guardado · conecta Spotify';
        }
    }

    document.getElementById('spotify-save-client').addEventListener('click', async () => {
        const clientId = input.value.trim();
        if (!clientId) {
            message.textContent = 'Pega primero el Client ID de tu aplicación.';
            showSpotifySetupPanel();
            return;
        }
        await chrome.storage.local.set({ spotifyClientId: clientId });
        saved.spotifyClientId = clientId;
        clientEntry.hidden = true;
        changeClient.hidden = false;
        compactSettings();
        message.textContent = 'Guardado. Si aún falta, abre Configurar para copiar la Redirect URI.';
    });

    configure.addEventListener('click', () => {
        if (settings.classList.contains('is-compact')) {
            expandSettings();
            details.hidden = false;
        } else {
            compactSettings();
            details.hidden = true;
        }
    });

    changeClient.addEventListener('click', () => {
        clientEntry.hidden = false;
        changeClient.hidden = true;
        input.focus();
    });

    document.getElementById('spotify-connect').addEventListener('click', async () => {
        const clientId = input.value.trim();
        if (!clientId) {
            expandSettings();
            configure.hidden = true;
            details.hidden = false;
            clientEntry.hidden = false;
            input.focus();
            message.textContent = 'Pega primero el Client ID de tu aplicación.';
            return;
        }
        await chrome.storage.local.set({ spotifyClientId: clientId });
        saved.spotifyClientId = clientId;
        clientEntry.hidden = true;
        compactSettings();
        message.textContent = 'Abriendo Spotify…';
        try {
            const result = await chrome.runtime.sendMessage({ type: 'SPOTIFY_CONNECT' });
            if (result?.error) throw new Error(result.error);
            message.textContent = 'Spotify conectado.';
            spotifyStatus.textContent = '';
            spotifyConnectionNeedsAttention = false;
            await loadSpotifyPlaylists();
            await refreshSpotifyPlayback();
            if (!spotifyConnectionNeedsAttention) hideSpotifySetupPanel();
        } catch (error) {
            const errorMessage = error.message || 'No se pudo conectar. Revisa Client ID y Redirect URI.';
            message.textContent = errorMessage;
            showSpotifySetupPanel(errorMessage);
        }
    });
}

initializeSpotifySettings().then(async () => {
    const { spotifyAccessToken, spotifyClientId } = await chrome.storage.local.get(['spotifyAccessToken', 'spotifyClientId']);
    if (spotifyAccessToken && spotifyClientId) {
        await loadSpotifyPlaylists();
        await refreshSpotifyPlayback();
    } else {
        showSpotifySetupPanel();
    }
});

let dashboardUiTimer = null;
let spotifyPollTimer = null;

function updateVisibleDashboardUi() {
    actualizarReloj();
    if (pomodoroSnapshot.running) actualizarVistaPomo();
    renderSpotifyProgress();
    updateTaskCountdown();
}

function startVisibleDashboardTimers() {
    if (document.visibilityState !== 'visible') return;
    if (!dashboardUiTimer) dashboardUiTimer = setInterval(updateVisibleDashboardUi, 1000);
    if (!spotifyPollTimer) spotifyPollTimer = setInterval(refreshSpotifyPlayback, 5000);
}

function stopVisibleDashboardTimers() {
    clearInterval(dashboardUiTimer);
    clearInterval(spotifyPollTimer);
    dashboardUiTimer = null;
    spotifyPollTimer = null;
}

document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') {
        stopVisibleDashboardTimers();
        return;
    }
    DiaMes();
    updateVisibleDashboardUi();
    refreshSpotifyPlayback();
    if (weatherCityToRefresh && Date.now() - weatherLastRefreshAt >= 30 * 60 * 1000) {
        updateWeather(weatherCityToRefresh, false);
    }
    startVisibleDashboardTimers();
});

startVisibleDashboardTimers();






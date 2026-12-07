const NOTEBOOK_STORAGE_KEY = 'notebookWorkspace';
const notePlainTextCache = new WeakMap();
const notesUrlParams = new URLSearchParams(location.search);
const projectNotesMode = notesUrlParams.has('projectId');
const projectFolderIds = (notesUrlParams.get('folders') || '').split(',').filter(Boolean);
let projectFolderChooser = projectNotesMode && projectFolderIds.length > 1;
const TASK_NOTE_LINKS_KEY = 'taskNoteLinksV1';
const TRASH_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;
const NOTES_LAYOUT_PREFS_KEY = 'notebookLayoutPrefsV1';
const NOTE_ATTACHMENTS_DB = 'newtab-note-attachments';
const NOTE_ATTACHMENTS_STORE = 'files';
const DEFAULT_FOLDER_COLOR = '#287747';
const FOLDER_COLOR_PALETTE = [
    { name: 'Rojo', color: '#a82b37' }, { name: 'Naranja rojizo', color: '#ad4624' },
    { name: 'Naranja', color: '#b4621a' }, { name: 'Ámbar', color: '#a47416' },
    { name: 'Amarillo', color: '#907b1a' }, { name: 'Lima', color: '#6e801d' },
    { name: 'Verde', color: DEFAULT_FOLDER_COLOR }, { name: 'Turquesa', color: '#1d7169' },
    { name: 'Cian', color: '#176b86' }, { name: 'Azul', color: '#285a9a' },
    { name: 'Morado', color: '#603f88' }, { name: 'Magenta', color: '#8c3472' }
];

const notesLayout = document.querySelector('.notes-layout');
const folderTree = document.getElementById('folder-tree');
const folderView = document.getElementById('folder-view');
const folderContents = document.getElementById('folder-contents');
const folderEmpty = document.getElementById('folder-empty');
const notesFilterToggle = document.getElementById('notes-filter-toggle');
const notesFilterPopover = document.getElementById('notes-filter-popover');
const notesFilterDate = document.getElementById('notes-filter-date');
const notesFilterExactDate = document.getElementById('notes-filter-exact-date');
const notesFilterTags = document.getElementById('notes-filter-tags');
const notesFilterNewTag = document.getElementById('notes-filter-new-tag');
const notesFilterCreateTag = document.getElementById('notes-filter-create-tag');
const notesFilterClear = document.getElementById('notes-filter-clear');
const folderNameHeading = document.getElementById('current-folder-name');
const folderViewEyebrow = document.getElementById('folder-view-eyebrow');
const breadcrumb = document.getElementById('notes-breadcrumb');
const noteEditor = document.getElementById('note-editor');
const noteTitleInput = document.getElementById('note-title');
const noteContentInput = document.getElementById('note-content');
const noteFontSizeDisplay = document.getElementById('note-font-size-display');
const noteCreatedDate = document.getElementById('note-created-date');
const noteSaveStatus = document.getElementById('note-save-status');
const noteLocation = document.getElementById('note-location');
const noteTaskLinkToggle = document.getElementById('note-task-link-toggle');
const noteTaskLinkLabel = document.getElementById('note-task-link-label');
const noteTaskPopover = document.getElementById('note-task-popover');
const noteTaskSearch = document.getElementById('note-task-search');
const noteTaskOptions = document.getElementById('note-task-options');
const clearNoteTaskLink = document.getElementById('clear-note-task-link');
const noteTaskLinkControl = document.querySelector('.note-task-link-control');
const noteTagsToggle = document.getElementById('note-tags-toggle');
const noteTagsPopover = document.getElementById('note-tags-popover');
const noteTagsControl = document.querySelector('.note-tags-control');
const noteTagOptions = document.getElementById('note-tag-options');
const noteTagChips = document.getElementById('note-tag-chips');
const noteNewTagName = document.getElementById('note-new-tag-name');
const noteCreateTagButton = document.getElementById('note-create-tag');
const noteCompareToggle = document.getElementById('note-compare-toggle');
const noteComparePopover = document.getElementById('note-compare-popover');
const noteCompareControl = document.querySelector('.note-compare-control');
const noteCompareSearch = document.getElementById('note-compare-search');
const noteCompareOptions = document.getElementById('note-compare-options');
const secondaryNotePane = document.getElementById('secondary-note-pane');
const secondaryNoteTitle = document.getElementById('secondary-note-title');
const secondaryNoteContent = document.getElementById('secondary-note-content');
const secondaryNoteAttachments = document.getElementById('secondary-note-attachments');
const closeSecondaryNoteButton = document.getElementById('close-secondary-note');
const noteAttachmentInput = document.getElementById('note-attachment-input');
const attachNoteFileButton = document.getElementById('attach-note-file');
const noteAttachments = document.getElementById('note-attachments');
const noteImageFormatControl = document.getElementById('note-image-format-control');
const noteImageFormatToggle = document.getElementById('note-image-format-toggle');
const noteImageFormatPopover = document.getElementById('note-image-format-popover');
const noteImageSize = document.getElementById('note-image-size');
const noteHighlightColor = document.getElementById('note-highlight-color');
const noteHighlightToggle = document.getElementById('note-highlight-toggle');
const noteHighlightPopover = document.getElementById('note-highlight-popover');
const noteHighlightRemove = document.getElementById('note-highlight-remove');
document.body.append(noteHighlightPopover);
const toggleNoteFocusButton = document.getElementById('toggle-note-focus');
const formatToolbar = document.getElementById('format-toolbar');
const formatToolbarItems = document.getElementById('format-toolbar-items');
const formatOverflowWrap = document.getElementById('format-overflow-wrap');
const formatOverflowToggle = document.getElementById('format-overflow-toggle');
const formatOverflowMenu = document.getElementById('format-overflow-menu');
const notesSearch = document.getElementById('notes-search');
const trashCount = document.getElementById('trash-count');
const folderDialog = document.getElementById('folder-dialog');
const moveItemDialog = document.getElementById('move-item-dialog');
const moveItemTitle = document.getElementById('move-item-title');
const moveItemDescription = document.getElementById('move-item-description');
const moveFolderSearch = document.getElementById('move-folder-search');
const moveFolderBreadcrumb = document.getElementById('move-folder-breadcrumb');
const moveFolderOptions = document.getElementById('move-folder-options');
const moveItemConfirm = document.getElementById('move-item-confirm');
const moveItemCancel = document.getElementById('move-item-cancel');
const moveItemForm = document.getElementById('move-item-form');
const folderDeleteDialog = document.getElementById('folder-delete-dialog');
const deleteConfirmEyebrow = document.getElementById('delete-confirm-eyebrow');
const folderDeleteTitle = document.getElementById('folder-delete-title');
const folderDeleteMessage = document.getElementById('folder-delete-message');
const folderDeleteCancel = document.getElementById('folder-delete-cancel');
const folderDeleteConfirm = document.getElementById('folder-delete-confirm');
const folderForm = document.getElementById('folder-form');
const folderNameInput = document.getElementById('folder-name');
const folderColorInput = document.getElementById('folder-color');
const folderColorToggle = document.getElementById('folder-color-toggle');
const folderColorPreview = document.getElementById('folder-color-preview');
const folderColorLabel = document.getElementById('folder-color-label');
const folderColorOptions = document.getElementById('folder-color-options');
const folderTagOptions = document.getElementById('folder-tag-options');
const newFolderTagName = document.getElementById('new-folder-tag-name');
const folderDialogEyebrow = document.getElementById('folder-dialog-eyebrow');
const folderDialogTitle = document.getElementById('folder-dialog-title');
const folderSubmitButton = document.getElementById('folder-submit');
const editFolderButton = document.getElementById('edit-current-folder');
const deleteFolderButton = document.getElementById('delete-current-folder');
const emptyTrashButton = document.getElementById('empty-trash');
const createFolderButton = document.getElementById('create-folder');
const createNoteButton = document.getElementById('create-note');
const projectCreateFolderButton = document.getElementById('project-create-folder');
const projectCreateNoteButton = document.getElementById('project-create-note');
const editorCreateActions = document.getElementById('editor-create-actions');
const notesHeaderActions = document.querySelector('.notes-header-actions');
const projectCreateActions = document.querySelector('.project-notes-actions');
const notesAppElement = document.querySelector('.notes-app');
const toggleWidgetsPanelButton = document.getElementById('toggle-widgets-panel');
const toggleFoldersPanelButton = document.getElementById('toggle-folders-panel');

let notebook = { folders: [], notes: [], tags: [] };
let taskNoteLinks = {};
let workspaceFolderIds = new Set();
let canvasTaskSnapshot = [];
let canvasTaskCompletedIds = new Set();
let canvasTaskDismissedIds = new Set();
let currentFolderId = null;
let activeNoteId = null;
let activeSaveTimer = null;
let storageWriteQueue = Promise.resolve();
let folderDeleteResolver = null;
let editingFolderId = null;
let movingItem = null;
let selectedMoveFolderId;
let moveFolderBrowseId = null;
let selectedFolderTagIds = new Set();
let viewMode = 'recent';
let searchQuery = '';
let isReady = false;
let focusMode = false;
function notifyWorkspaceNoteFocus(active = focusMode && Boolean(activeNoteId)) {
    if (!projectNotesMode || window.parent === window) return;
    window.parent.postMessage({ type: 'WORKSPACE_NOTE_FOCUS', active: Boolean(active) }, location.origin);
}
let secondaryNoteId = null;
let selectedFilterTagIds = new Set();
let activeStickyForTools = null;
let draggingQuickNoteSticky = null;
const stickyNoteTools = document.getElementById('sticky-note-tools');
let filterDateRange = 'all';
let attachmentDbPromise = null;
let pendingInlineImagePaste = Promise.resolve();
const attachmentUrls = new WeakMap();
const attachmentRenderVersions = new WeakMap();
const inlineImageUrls = new WeakMap();
const inlineImageRenderVersions = new WeakMap();
let selectedNoteImage = null;
let savedHighlightSelection = null;
let draggingNoteImage = null;
let originalFormatGroups = [...formatToolbarItems.querySelectorAll('.format-group')];
let notesLayoutPrefs = { widgetsVisible: true, foldersVisible: true };

try {
    const saved = JSON.parse(localStorage.getItem(NOTES_LAYOUT_PREFS_KEY) || '{}');
    notesLayoutPrefs = { widgetsVisible: saved.widgetsVisible !== false, foldersVisible: saved.foldersVisible !== false };
} catch (_error) {}

function syncNotesLayout() {
    notesLayout.classList.toggle('is-widgets-hidden', !notesLayoutPrefs.widgetsVisible);
    const foldersSectionActive = viewMode === 'folders' || viewMode === 'folder';
    notesLayout.classList.toggle('is-folders-unavailable', !foldersSectionActive);
    notesLayout.classList.toggle('is-folders-hidden', foldersSectionActive && !notesLayoutPrefs.foldersVisible);
    toggleWidgetsPanelButton.setAttribute('aria-pressed', String(notesLayoutPrefs.widgetsVisible));
    toggleWidgetsPanelButton.setAttribute('aria-label', `${notesLayoutPrefs.widgetsVisible ? 'Ocultar' : 'Mostrar'} widgets`);
    toggleWidgetsPanelButton.title = `${notesLayoutPrefs.widgetsVisible ? 'Ocultar' : 'Mostrar'} widgets`;
    toggleFoldersPanelButton.setAttribute('aria-pressed', String(notesLayoutPrefs.foldersVisible));
    toggleFoldersPanelButton.setAttribute('aria-label', `${notesLayoutPrefs.foldersVisible ? 'Ocultar' : 'Mostrar'} carpetas`);
    toggleFoldersPanelButton.title = `${notesLayoutPrefs.foldersVisible ? 'Ocultar' : 'Mostrar'} carpetas`;
    try { localStorage.setItem(NOTES_LAYOUT_PREFS_KEY, JSON.stringify(notesLayoutPrefs)); } catch (_error) {}
}

toggleWidgetsPanelButton.addEventListener('click', () => { notesLayoutPrefs.widgetsVisible = !notesLayoutPrefs.widgetsVisible; syncNotesLayout(); });
toggleFoldersPanelButton.addEventListener('click', () => { notesLayoutPrefs.foldersVisible = !notesLayoutPrefs.foldersVisible; syncNotesLayout(); });
syncNotesLayout();

function createNotebookId(kind) {
    const id = typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    return `${kind}-${id}`;
}

function getFolder(folderId) { return notebook.folders.find((folder) => folder.id === folderId) || null; }
function getNote(noteId) { return notebook.notes.find((note) => note.id === noteId) || null; }
function setWorkspaceFolderIds(projects) {
    workspaceFolderIds = new Set((Array.isArray(projects) ? projects : []).flatMap((project) => Array.isArray(project?.folderIds) ? project.folderIds : []).filter((id) => typeof id === 'string'));
    if (isReady && !projectNotesMode) renderFolderTree();
}
function currentProjectRootId() {
    return projectFolderIds.find((id) => currentFolderId === id || folderIsWithin(getFolder(currentFolderId), id)) || null;
}
function isNoteInProject(note) {
    if (!projectNotesMode) return true;
    return projectFolderIds.some((folderId) => note?.folderId === folderId || (note?.folderId && folderIsWithin(getFolder(note.folderId), folderId)));
}
function isValidFolderColor(value) { return typeof value === 'string' && /^#[\da-f]{6}$/i.test(value); }
function safeFolderColor(folder) { return isValidFolderColor(folder?.color) ? folder.color : DEFAULT_FOLDER_COLOR; }
function syncEditorCreateActions(inEditor) {
    if (!editorCreateActions || !notesAppElement) return;
    const source = projectNotesMode ? projectCreateActions : notesHeaderActions;
    const buttons = projectNotesMode
        ? [projectCreateFolderButton, projectCreateNoteButton]
        : [createFolderButton, createNoteButton];
    if (source) buttons.filter(Boolean).forEach((button) => source.append(button));
    notesAppElement.classList.toggle('has-open-note', inEditor);
}
function plainTextToHtml(value) {
    const text = document.createElement('div');
    text.textContent = String(value || '');
    return text.innerHTML.replace(/\r?\n/g, '<br>');
}

function createStickyChrome(collapsed = false) {
    const header = document.createElement('span');
    header.className = 'note-sticky-header';
    header.setAttribute('contenteditable', 'false');
    const drag = document.createElement('button');
    drag.type = 'button'; drag.className = 'note-sticky-drag-handle'; drag.dataset.noteStickyDrag = 'true'; drag.draggable = false;
    drag.setAttribute('aria-label', 'Arrastrar nota adhesiva'); drag.title = 'Arrastra para mover esta nota';
    drag.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01"/></svg>';
    const toggle = document.createElement('button');
    toggle.type = 'button'; toggle.className = 'note-sticky-toggle'; toggle.dataset.noteStickyToggle = 'true';
    toggle.setAttribute('aria-expanded', String(!collapsed));
    toggle.setAttribute('aria-label', collapsed ? 'Expandir nota rápida' : 'Colapsar nota rápida');
    toggle.title = toggle.getAttribute('aria-label');
    toggle.innerHTML = collapsed ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 14 5-5 5 5"/></svg>';
    header.append(drag, toggle);
    return header;
}

function sanitizeRichHtml(value) {
    const parsed = new DOMParser().parseFromString(String(value || ''), 'text/html');
    const output = document.createElement('div');
    const allowedTags = new Set(['p', 'div', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'del', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'blockquote', 'pre', 'code', 'a', 'mark', 'span', 'hr', 'img']);
    const blockedTags = new Set(['script', 'style', 'iframe', 'object', 'embed', 'svg', 'math', 'template', 'form', 'input', 'button', 'textarea', 'select', 'video', 'audio']);
    function copySafeNodes(source, target) {
        [...source.childNodes].forEach((node) => {
            if (node.nodeType === Node.TEXT_NODE) { target.append(document.createTextNode(node.nodeValue || '')); return; }
            if (node.nodeType !== Node.ELEMENT_NODE) return;
            const tag = node.tagName.toLowerCase();
            if (blockedTags.has(tag)) return;
            if (tag === 'span' && node.getAttribute('data-note-sticky') === 'true') {
                const sticky = document.createElement('span');
                sticky.className = 'note-sticky-note';
                sticky.setAttribute('data-note-sticky', 'true');
                sticky.setAttribute('contenteditable', 'false');
                const width = Number.parseInt(node.style.width, 10);
                const height = Number.parseInt(node.style.height, 10);
                if (Number.isFinite(width)) sticky.style.width = `${Math.min(700, Math.max(150, width))}px`;
                if (Number.isFinite(height)) sticky.style.height = `${Math.min(4000, Math.max(90, height))}px`;
                const savedAlign = node.getAttribute('data-note-sticky-align');
                const legacyX = Number.parseFloat(node.getAttribute('data-note-sticky-x'));
                const legacyY = Number.parseFloat(node.getAttribute('data-note-sticky-y'));
                const savedLayout = node.getAttribute('data-note-sticky-layout');
                const isFree = savedLayout === 'free' || (!savedLayout && Number.isFinite(legacyX) && Number.isFinite(legacyY));
                if (isFree) {
                    const x = Math.max(0, Number.isFinite(legacyX) ? legacyX : 0);
                    const y = Math.max(0, Number.isFinite(legacyY) ? legacyY : 0);
                    sticky.dataset.noteStickyLayout = 'free';
                    sticky.dataset.noteStickyX = String(x); sticky.dataset.noteStickyY = String(y);
                    sticky.style.position = 'absolute'; sticky.style.left = `${x}px`; sticky.style.top = `${y}px`;
                } else {
                    const align = ['left', 'right'].includes(savedAlign) ? savedAlign : 'left';
                    sticky.dataset.noteStickyLayout = 'wrap'; sticky.dataset.noteStickyAlign = align;
                }
                const collapsed = node.getAttribute('data-note-sticky-collapsed') === 'true';
                sticky.setAttribute('data-note-sticky-collapsed', String(collapsed));
                const color = node.getAttribute('data-note-sticky-color');
                sticky.setAttribute('data-note-sticky-color', ['yellow', 'mint', 'blue', 'pink'].includes(color) ? color : 'yellow');
                const content = document.createElement('span');
                content.className = 'note-sticky-text';
                content.setAttribute('contenteditable', 'true');
                const sourceContent = node.querySelector('.note-sticky-text') || node;
                copySafeNodes(sourceContent, content);
                sticky.append(createStickyChrome(collapsed), content);
                target.append(sticky);
                return;
            }
            if (tag === 'img') {
                const id = node.getAttribute('data-note-attachment-id') || '';
                if (!/^[\w-]{1,180}$/.test(id)) return;
                const image = document.createElement('img');
                image.setAttribute('data-note-attachment-id', id);
                image.setAttribute('alt', (node.getAttribute('alt') || 'Imagen en la nota').slice(0, 180));
                const layout = node.getAttribute('data-note-image-layout');
                const size = node.getAttribute('data-note-image-size');
                image.setAttribute('data-note-image-layout', ['inline', 'left', 'right', 'center'].includes(layout) ? layout : 'inline');
                image.setAttribute('data-note-image-size', ['small', 'medium', 'large', 'wide'].includes(size) ? size : 'medium');
                image.draggable = true;
                target.append(image);
                return;
            }
            if (!allowedTags.has(tag)) { copySafeNodes(node, target); return; }
            const clean = document.createElement(tag);
            if (tag === 'a') {
                try {
                    const url = new URL(node.getAttribute('href') || '', location.href);
                    if (['http:', 'https:', 'mailto:'].includes(url.protocol)) {
                        clean.setAttribute('href', url.href); clean.setAttribute('rel', 'noopener noreferrer'); clean.setAttribute('target', '_blank');
                    }
                } catch (_error) {}
            }
            const alignment = node.style?.textAlign?.toLowerCase();
            if (['left', 'right', 'center', 'justify'].includes(alignment)) clean.style.textAlign = alignment;
            const highlight = node.style?.backgroundColor;
            if (highlight && ['span', 'mark'].includes(tag)) {
                clean.style.backgroundColor = highlight;
                clean.style.color = highlightTextColor(highlight);
                clean.style.setProperty('--note-highlight-color', highlight);
                clean.setAttribute('data-note-highlight', 'true');
            }
            const fontSize = node.style?.fontSize?.toLowerCase();
            if (fontSize && /^(?:\d+(?:\.\d+)?)(?:px|pt|em|rem|%)$/.test(fontSize) && parseFloat(fontSize) >= 8 && parseFloat(fontSize) <= 72) clean.style.fontSize = fontSize;
            copySafeNodes(node, clean); target.append(clean);
        });
    }
    copySafeNodes(parsed.body, output);
    return output.innerHTML;
}

function getFolderPath(folderId) {
    const path = [];
    let folder = getFolder(folderId);
    while (folder) { path.unshift(folder); folder = folder.parentId ? getFolder(folder.parentId) : null; }
    return path;
}

function saveTaskLinks() {
    const snapshot = { ...taskNoteLinks };
    try { localStorage.setItem(TASK_NOTE_LINKS_KEY, JSON.stringify(snapshot)); } catch (_error) {}
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
        return new Promise((resolve) => chrome.storage.local.set({ [TASK_NOTE_LINKS_KEY]: snapshot }, resolve));
    }
    return Promise.resolve();
}

function saveNotebook() {
    const savedNotes = notebook.notes.filter((note) => {
        if (!note._draft) return true;
        if (!noteHasSavedContent(note)) return false;
        note.title = note.title.trim() || 'Sin título';
        delete note._draft;
        return true;
    });
    const snapshot = JSON.parse(JSON.stringify({ ...notebook, notes: savedNotes }));
    storageWriteQueue = storageWriteQueue.catch(() => {}).then(() => new Promise((resolve, reject) => {
        if (typeof chrome !== 'undefined' && chrome.storage?.local) {
            chrome.storage.local.set({ [NOTEBOOK_STORAGE_KEY]: snapshot }, () => {
                const error = chrome.runtime.lastError;
                if (error) reject(new Error(error.message)); else resolve();
            });
        } else {
            try { localStorage.setItem(NOTEBOOK_STORAGE_KEY, JSON.stringify(snapshot)); resolve(); }
            catch (error) { reject(error); }
        }
    }));
    return storageWriteQueue;
}

function openNoteAttachmentsDb() {
    if (attachmentDbPromise) return attachmentDbPromise;
    attachmentDbPromise = new Promise((resolve, reject) => {
        const request = indexedDB.open(NOTE_ATTACHMENTS_DB, 1);
        request.onupgradeneeded = () => {
            if (!request.result.objectStoreNames.contains(NOTE_ATTACHMENTS_STORE)) request.result.createObjectStore(NOTE_ATTACHMENTS_STORE, { keyPath: 'id' });
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error || new Error('No se pudo abrir el almacenamiento de adjuntos.'));
    });
    return attachmentDbPromise;
}

async function storeNoteAttachment(record) {
    const db = await openNoteAttachmentsDb();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(NOTE_ATTACHMENTS_STORE, 'readwrite');
        transaction.objectStore(NOTE_ATTACHMENTS_STORE).put(record);
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error || new Error('No se pudo guardar el archivo.'));
        transaction.onabort = () => reject(transaction.error || new Error('No se pudo guardar el archivo.'));
    });
}

async function readNoteAttachment(id) {
    const db = await openNoteAttachmentsDb();
    return new Promise((resolve, reject) => {
        const request = db.transaction(NOTE_ATTACHMENTS_STORE, 'readonly').objectStore(NOTE_ATTACHMENTS_STORE).get(id);
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error || new Error('No se pudo leer el archivo.'));
    });
}

async function deleteNoteAttachment(id) {
    if (!id) return;
    try {
        const db = await openNoteAttachmentsDb();
        await new Promise((resolve, reject) => {
            const transaction = db.transaction(NOTE_ATTACHMENTS_STORE, 'readwrite');
            transaction.objectStore(NOTE_ATTACHMENTS_STORE).delete(id);
            transaction.oncomplete = resolve;
            transaction.onerror = () => reject(transaction.error);
        });
    } catch (_error) {}
}

async function cleanupOrphanedNoteAttachments() {
    try {
        const db = await openNoteAttachmentsDb();
        const records = await new Promise((resolve, reject) => {
            const request = db.transaction(NOTE_ATTACHMENTS_STORE, 'readonly').objectStore(NOTE_ATTACHMENTS_STORE).getAll();
            request.onsuccess = () => resolve(request.result || []);
            request.onerror = () => reject(request.error);
        });
        const retained = new Set(notebook.notes.flatMap((note) => (note.attachments || []).map((attachment) => attachment.id)));
        await Promise.all(records.filter((record) => !retained.has(record.id)).map((record) => deleteNoteAttachment(record.id)));
    } catch (_error) {}
}

function dateLabel(timestamp, options = { day: 'numeric', month: 'short' }) {
    if (!timestamp) return '—';
    const date = new Date(timestamp);
    return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('es-MX', options).format(date);
}

function noteHasSavedContent(note) {
    return Boolean((note.title || '').trim() || notePlainText(note) || note.attachments?.length || note.tagIds?.length || note.linkedTaskKey);
}
function getActiveNotes() { return notebook.notes.filter((note) => !note.deletedAt && (!note._draft || noteHasSavedContent(note))); }
function getTrashedNotes() { return notebook.notes.filter((note) => Boolean(note.deletedAt)).sort((a, b) => b.deletedAt - a.deletedAt); }
function getChildFolders(parentId) { return notebook.folders.filter((folder) => (folder.parentId || null) === parentId).sort((a, b) => a.name.localeCompare(b.name, 'es')); }
function getChildNotes(folderId) {
    return getActiveNotes().filter((note) => (note.folderId || null) === folderId)
        .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || (b.updatedAt || 0) - (a.updatedAt || 0));
}
function notePlainText(note) {
    const content = String(note.content || '');
    const format = note.contentFormat === 'html' ? 'html' : 'text';
    const cached = notePlainTextCache.get(note);
    if (cached && cached.content === content && cached.format === format) return cached.text;
    const holder = document.createElement('div');
    holder.innerHTML = format === 'html' ? sanitizeRichHtml(content) : plainTextToHtml(content);
    holder.querySelectorAll('[data-note-sticky-toggle]').forEach((control) => control.remove());
    const text = (holder.textContent || '').replace(/\s+/g, ' ').trim();
    notePlainTextCache.set(note, { content, format, text });
    return text;
}
function purgeExpiredNotes(shouldRender = false) {
    const now = Date.now();
    const before = notebook.notes.length;
    const expired = notebook.notes.filter((note) => note.deletedAt && now - note.deletedAt >= TRASH_RETENTION_MS);
    notebook.notes = notebook.notes.filter((note) => !note.deletedAt || now - note.deletedAt < TRASH_RETENTION_MS);
    expired.forEach((note) => (note.attachments || []).forEach((attachment) => deleteNoteAttachment(attachment.id)));
    const removed = before !== notebook.notes.length;
    if (removed) {
        for (const [key, noteId] of Object.entries(taskNoteLinks)) {
            if (!getNote(noteId)) delete taskNoteLinks[key];
        }
        saveNotebook().catch(() => {}); saveTaskLinks();
    }
    if (removed && shouldRender) renderNotebook();
    return removed;
}

function setView(mode) {
    viewMode = mode;
    currentFolderId = mode === 'folder' ? currentFolderId : null;
    activeNoteId = null;
    secondaryNoteId = null;
    focusMode = false;
    if (mode === 'folders') notesLayoutPrefs.foldersVisible = true;
    renderNotebook();
}

function getAllFoldersInDisplayOrder() {
    return [...notebook.folders].sort((a, b) => (a.name || '').localeCompare(b.name || '', 'es'));
}

function renderFolderTree() {
    folderTree.replaceChildren();
    const foldersByParent = new Map();
    getAllFoldersInDisplayOrder().forEach((folder) => {
        const parentId = folder.parentId || null;
        if (!foldersByParent.has(parentId)) foldersByParent.set(parentId, []);
        foldersByParent.get(parentId).push(folder);
    });
    const notesByFolder = new Map();
    getActiveNotes().forEach((note) => {
        const parentId = note.folderId || null;
        if (!notesByFolder.has(parentId)) notesByFolder.set(parentId, []);
        notesByFolder.get(parentId).push(note);
    });
    notesByFolder.forEach((notes) => notes.sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || (b.updatedAt || 0) - (a.updatedAt || 0)));
    function appendNotes(parentId, container) {
        (notesByFolder.get(parentId) || []).forEach((note) => {
            const row = document.createElement('div'); row.className = 'folder-tree-row';
            const spacer = document.createElement('span'); spacer.className = 'folder-tree-toggle-spacer';
            const button = document.createElement('button'); button.type = 'button'; button.className = 'folder-tree-note';
            button.classList.toggle('is-active', note.id === activeNoteId); button.title = note.title || 'Sin título';
            const icon = document.createElement('span'); icon.className = 'folder-tree-note-icon'; icon.textContent = note.pinned ? '◆' : '✎'; icon.setAttribute('aria-hidden', 'true');
            const name = document.createElement('span'); name.className = 'folder-tree-name'; name.textContent = note.title || 'Sin título';
            button.append(icon, name); button.addEventListener('click', () => openNote(note.id)); row.append(spacer, button); container.append(row);
        });
    }
    function appendFolders(parentId, container) {
        (foldersByParent.get(parentId) || []).forEach((folder) => {
            const node = document.createElement('div'); node.className = 'folder-tree-node';
            const row = document.createElement('div'); row.className = 'folder-tree-row';
            const hasChildren = (foldersByParent.get(folder.id)?.length || 0) > 0 || (notesByFolder.get(folder.id)?.length || 0) > 0;
            if (hasChildren) {
                const toggle = document.createElement('button'); toggle.type = 'button'; toggle.className = 'folder-tree-toggle';
                toggle.textContent = folder.collapsed ? '›' : '⌄'; toggle.setAttribute('aria-label', `${folder.collapsed ? 'Expandir' : 'Contraer'} ${folder.name}`);
                toggle.setAttribute('aria-expanded', String(!folder.collapsed)); toggle.addEventListener('click', () => toggleFolderCollapsed(folder.id)); row.append(toggle);
            } else { const spacer = document.createElement('span'); spacer.className = 'folder-tree-toggle-spacer'; row.append(spacer); }
            const button = document.createElement('button'); button.type = 'button'; button.className = 'folder-tree-item';
            button.classList.toggle('is-active', viewMode === 'folder' && folder.id === currentFolderId); button.style.setProperty('--folder-accent', safeFolderColor(folder));
            const icon = document.createElement('span'); icon.className = 'folder-tree-icon'; icon.textContent = '▰'; icon.setAttribute('aria-hidden', 'true');
            const name = document.createElement('span'); name.className = 'folder-tree-name'; name.textContent = folder.name;
            button.append(icon, name);
            if (!projectNotesMode && workspaceFolderIds.has(folder.id)) {
                const workspaceMark = document.createElement('span');
                workspaceMark.className = 'folder-tree-workspace-mark';
                workspaceMark.setAttribute('role', 'img');
                workspaceMark.setAttribute('aria-label', 'Incluida en un workspace');
                workspaceMark.title = 'Incluida en un workspace';
                workspaceMark.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 6.5h5l1.5 2H17v7.8H3z"/><path d="m7 12 1.6 1.6L12.5 10"/></svg>';
                button.append(workspaceMark);
            }
            button.addEventListener('click', () => navigateToFolder(folder.id)); row.append(button); node.append(row); container.append(node);
            if (!folder.collapsed && hasChildren) { const children = document.createElement('div'); children.className = 'folder-tree-children'; appendNotes(folder.id, children); appendFolders(folder.id, children); node.append(children); }
        });
    }
    // El árbol de "Carpetas" solo organiza elementos que pertenecen a una carpeta.
    // Las notas sin carpeta siguen apareciendo en Recientes y en la búsqueda.
    appendFolders(null, folderTree);
}

function toggleFolderCollapsed(folderId) {
    const folder = getFolder(folderId); if (!folder) return;
    folder.collapsed = !folder.collapsed; renderFolderTree(); saveNotebook().catch(() => {});
}

function renderBreadcrumb() {
    // Some embedded/legacy Notes surfaces omit the folder breadcrumb.
    // Keep their render path working even when the optional nav is absent.
    if (!breadcrumb) return;
    breadcrumb.replaceChildren();
    const path = getFolderPath(currentFolderId);
    if (viewMode !== 'folder' || path.length < 2) {
        breadcrumb.hidden = true;
        return;
    }
    let segments;
    if (projectNotesMode) {
        const projectRootId = projectFolderIds.find((id) => folderIsWithin(getFolder(currentFolderId), id)) || projectFolderIds[0];
        const rootIndex = Math.max(0, path.findIndex((folder) => folder.id === projectRootId));
        const root = getFolder(projectRootId);
        segments = [{ id: projectRootId, name: root?.name || 'Carpetas del trabajo', projectRoot: true }, ...path.slice(rootIndex + 1, -1)];
        const currentFolderName = path[path.length - 1]?.name;
        while (segments.length && segments[segments.length - 1].name === currentFolderName) segments.pop();
    } else segments = [{ id: null, name: 'Carpetas' }, ...path.slice(0, -1)];
    breadcrumb.hidden = segments.length === 0;
    segments.forEach((segment, index) => {
        if (index) { const separator = document.createElement('span'); separator.textContent = '›'; separator.setAttribute('aria-hidden', 'true'); breadcrumb.append(separator); }
        const button = document.createElement('button'); button.type = 'button'; button.className = 'breadcrumb-button'; button.textContent = segment.name;
        button.addEventListener('click', () => {
            if (segment.projectRoot && projectFolderIds.length > 1) {
                flushActiveNote().then(() => { activeNoteId = null; currentFolderId = null; viewMode = 'project-folders'; projectFolderChooser = true; renderNotebook(); });
            } else if (segment.id === null) setView('folders');
            else navigateToFolder(segment.id);
        });
        breadcrumb.append(button);
    });
}

function folderIsWithin(folder, ancestorId) {
    let current = folder; const visited = new Set();
    while (current && !visited.has(current.id)) {
        if (current.id === ancestorId) return true;
        visited.add(current.id);
        current = current.parentId ? getFolder(current.parentId) : null;
    }
    return false;
}

function renderMoveFolderOptions() {
    moveFolderOptions.replaceChildren();
    moveFolderBreadcrumb.replaceChildren();
    if (!movingItem) return;
    const query = moveFolderSearch.value.trim().toLocaleLowerCase('es');
    const source = movingItem.type === 'folder' ? getFolder(movingItem.id) : getNote(movingItem.id);
    let browseFolder = moveFolderBrowseId ? getFolder(moveFolderBrowseId) : null;
    if (moveFolderBrowseId && (!browseFolder || (movingItem.type === 'folder' && folderIsWithin(browseFolder, movingItem.id)))) {
        moveFolderBrowseId = null; browseFolder = null; selectedMoveFolderId = undefined;
    }

    const path = browseFolder ? getFolderPath(browseFolder.id) : [];
    const rootCrumb = document.createElement(path.length ? 'button' : 'span');
    rootCrumb.className = path.length ? 'move-folder-crumb' : 'move-folder-crumb is-current';
    rootCrumb.textContent = 'Carpetas principales';
    rootCrumb.setAttribute('aria-current', path.length ? 'false' : 'page');
    if (path.length) rootCrumb.addEventListener('click', () => { moveFolderBrowseId = null; selectedMoveFolderId = undefined; renderMoveFolderOptions(); });
    moveFolderBreadcrumb.append(rootCrumb);
    path.forEach((folder, index) => {
        const separator = document.createElement('span'); separator.className = 'move-folder-crumb-separator'; separator.textContent = '›'; separator.setAttribute('aria-hidden', 'true'); moveFolderBreadcrumb.append(separator);
        const current = index === path.length - 1;
        const crumb = document.createElement(current ? 'span' : 'button');
        crumb.className = current ? 'move-folder-crumb is-current' : 'move-folder-crumb';
        crumb.textContent = folder.name;
        if (current) crumb.setAttribute('aria-current', 'page');
        else crumb.addEventListener('click', () => { moveFolderBrowseId = folder.id; selectedMoveFolderId = folder.id; renderMoveFolderOptions(); });
        moveFolderBreadcrumb.append(crumb);
    });

    const addOption = (folder, nameText, detailText, selected, onClick) => {
        const option = document.createElement('button'); option.type = 'button'; option.className = 'move-folder-option'; option.setAttribute('role', 'option');
        option.setAttribute('aria-selected', String(selected));
        const color = document.createElement('span'); color.className = 'move-folder-color';
        if (folder) color.style.setProperty('--folder-accent', safeFolderColor(folder));
        color.setAttribute('aria-hidden', 'true');
        const name = document.createElement('span'); name.className = 'move-folder-name'; name.textContent = nameText;
        const detail = document.createElement('small'); detail.textContent = detailText;
        option.append(color, name, detail); option.addEventListener('click', onClick); moveFolderOptions.append(option);
    };

    if (!browseFolder) {
        addOption(null, 'Sin carpeta', 'Guardar en la raíz', selectedMoveFolderId === null, () => selectMoveFolder(null));
    } else {
        addOption(browseFolder, `Mover a “${browseFolder.name}”`, 'Elegir esta carpeta como destino', selectedMoveFolderId === browseFolder.id, () => selectMoveFolder(browseFolder.id));
    }

    const folders = getChildFolders(moveFolderBrowseId)
        .filter((folder) => movingItem.type !== 'folder' || !folderIsWithin(folder, movingItem.id))
        .filter((folder) => !query || folder.name.toLocaleLowerCase('es').includes(query));
    folders.forEach((folder) => {
        const childCount = getChildFolders(folder.id).filter((child) => movingItem.type !== 'folder' || !folderIsWithin(child, movingItem.id)).length;
        addOption(folder, folder.name, childCount ? 'Abrir subcarpetas' : 'Abrir carpeta', selectedMoveFolderId === folder.id, () => {
            moveFolderBrowseId = folder.id; selectedMoveFolderId = folder.id; renderMoveFolderOptions();
        });
    });
    if (!folders.length) {
        const empty = document.createElement('p'); empty.className = 'move-folder-empty';
        empty.textContent = query ? 'No hay carpetas que coincidan aquí.' : browseFolder ? 'No hay subcarpetas aquí.' : 'No hay carpetas principales.';
        moveFolderOptions.append(empty);
    }
    moveItemConfirm.disabled = selectedMoveFolderId === undefined || !source;
}

function selectMoveFolder(folderId) {
    selectedMoveFolderId = folderId;
    renderMoveFolderOptions();
    moveFolderOptions.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
}

async function openMoveItemDialog(type, id) {
    if (type === 'note' && activeNoteId === id) await flushActiveNote();
    const item = type === 'folder' ? getFolder(id) : getNote(id);
    if (!item || (type === 'note' && item.deletedAt)) return;
    movingItem = { type, id };
    selectedMoveFolderId = undefined;
    moveFolderBrowseId = null;
    moveFolderSearch.value = '';
    moveItemTitle.textContent = type === 'folder' ? 'Mover carpeta' : 'Mover nota';
    moveItemDescription.textContent = `Elige una carpeta de destino para “${type === 'folder' ? item.name : (item.title || 'Sin título')}”.`;
    moveItemConfirm.textContent = 'Mover aquí';
    renderMoveFolderOptions();
    if (!moveItemDialog.open) moveItemDialog.showModal();
    requestAnimationFrame(() => { if (moveItemDialog.open) moveFolderSearch.focus(); });
}

async function confirmMoveItem() {
    if (!movingItem || selectedMoveFolderId === undefined) return;
    const { type, id } = movingItem;
    const destinationId = selectedMoveFolderId || null;
    if (destinationId && !getFolder(destinationId)) return;
    if (type === 'folder') {
        const folder = getFolder(id);
        if (!folder || (destinationId && folderIsWithin(getFolder(destinationId), id))) return;
        folder.parentId = destinationId; folder.updatedAt = Date.now();
    } else {
        if (activeNoteId === id) await flushActiveNote();
        const note = getNote(id);
        if (!note || note.deletedAt) return;
        note.folderId = destinationId; note.updatedAt = Date.now();
    }
    movingItem = null; moveItemDialog.close(); await saveNotebook(); renderNotebook();
}

function createStaticSvgIcon(paths, viewBox = '0 0 24 24') {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', viewBox);
    svg.setAttribute('aria-hidden', 'true');
    paths.forEach((data) => {
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', data);
        svg.append(path);
    });
    return svg;
}

function buildFolderChildCounts() {
    const folderCounts = new Map();
    const noteCounts = new Map();
    notebook.folders.forEach((folder) => folderCounts.set(folder.parentId || null, (folderCounts.get(folder.parentId || null) || 0) + 1));
    getActiveNotes().forEach((note) => noteCounts.set(note.folderId || null, (noteCounts.get(note.folderId || null) || 0) + 1));
    return { folderCounts, noteCounts };
}

function createFolderCard(folder, childCounts = null) {
    const card = document.createElement('article'); card.className = 'note-card folder-card'; card.style.setProperty('--folder-accent', safeFolderColor(folder));
    card.dataset.folderId = folder.id;
    const top = document.createElement('div'); top.className = 'note-card-top';
    const title = document.createElement('button'); title.type = 'button'; title.className = 'note-card-title folder-card-title'; title.textContent = folder.name; title.title = folder.name;
    const isProjectFolder = projectNotesMode && projectFolderIds.includes(folder.id);
    if (isProjectFolder) {
        card.classList.add('is-workspace-folder');
        const selected = document.createElement('span'); selected.className = 'project-folder-card-check'; selected.textContent = '✓';
        selected.title = 'Incluida en este trabajo'; selected.setAttribute('aria-label', 'Incluida en este trabajo');
        top.append(selected);
    }
    const modified = document.createElement('time'); modified.className = 'note-card-date'; modified.textContent = dateLabel(folder.updatedAt || folder.createdAt); top.append(title, modified);
    const detail = document.createElement('p'); detail.className = 'note-card-preview';
    const childCount = childCounts ? childCounts.folderCounts.get(folder.id) || 0 : getChildFolders(folder.id).length;
    const noteCount = childCounts ? childCounts.noteCounts.get(folder.id) || 0 : getChildNotes(folder.id).length;
    detail.textContent = `${childCount} ${childCount === 1 ? 'subcarpeta' : 'subcarpetas'} · ${noteCount} ${noteCount === 1 ? 'nota' : 'notas'}`;
    const tags = document.createElement('div'); tags.className = 'folder-tag-chips';
    (folder.tagIds || []).map((id) => notebook.tags.find((tag) => tag.id === id)).filter(Boolean).forEach((tag) => { const chip = document.createElement('span'); chip.textContent = tag.name; tags.append(chip); });
    const actions = document.createElement('div'); actions.className = 'folder-card-actions';
    const edit = document.createElement('button'); edit.type = 'button'; edit.className = 'note-card-action folder-card-edit';
    edit.setAttribute('aria-label', `Editar carpeta ${folder.name}`); edit.title = 'Editar carpeta';
    edit.append(createStaticSvgIcon(['m14 5 5 5M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16l-1 4Z']));
    const move = document.createElement('button'); move.type = 'button'; move.className = 'note-card-action folder-card-move';
    move.setAttribute('aria-label', `Mover carpeta ${folder.name}`); move.title = 'Mover a otra carpeta';
    move.append(createStaticSvgIcon(['M3 7.5a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v1', 'M3 9.5v8a2 2 0 0 0 2 2h6', 'M15 16h6m-3-3 3 3-3 3']));
    actions.append(edit, move);
    card.append(top, detail, tags, actions); title.addEventListener('click', () => navigateToFolder(folder.id));
    edit.addEventListener('click', (event) => { event.stopPropagation(); openFolderDialog(folder.id); });
    move.addEventListener('click', (event) => { event.preventDefault(); event.stopPropagation(); openMoveItemDialog('folder', folder.id).catch((error) => console.error('No se pudo abrir el selector de carpeta:', error)); });
    card.addEventListener('click', (event) => { if (event.target === card || event.target === detail || event.target === tags) navigateToFolder(folder.id); });
    return card;
}

function createNoteCard(note, mode = 'normal') {
    const card = document.createElement('article'); card.className = 'note-card';
    card.dataset.noteId = note.id;
    card.classList.toggle('is-interactive', mode !== 'trash');
    if (note.pinned) card.classList.add('is-pinned');
    const top = document.createElement('div'); top.className = 'note-card-top';
    const title = document.createElement('button'); title.type = 'button'; title.className = 'note-card-title'; title.textContent = note.title || 'Sin título'; title.title = title.textContent;
    const cardTimestamp = mode === 'trash' ? (note.deletedAt || note.updatedAt || note.createdAt) : (note.updatedAt || note.createdAt);
    const date = document.createElement('time'); date.className = 'note-card-date'; date.textContent = dateLabel(cardTimestamp); date.dateTime = new Date(cardTimestamp || Date.now()).toISOString();
    top.append(title, date);
    const preview = document.createElement('button'); preview.type = 'button'; preview.className = 'note-card-preview'; preview.textContent = notePlainText(note) || 'Sin contenido'; preview.title = preview.textContent;
    const tags = document.createElement('div'); tags.className = 'note-card-tags';
    (note.tagIds || []).map((id) => notebook.tags.find((tag) => tag.id === id)).filter(Boolean).forEach((tag) => { const chip = document.createElement('span'); chip.textContent = tag.name; tags.append(chip); });
    const move = document.createElement('button'); move.type = 'button'; move.className = 'note-card-action note-card-move';
    move.setAttribute('aria-label', `Mover nota ${note.title || 'Sin título'} a una carpeta`); move.title = 'Mover a una carpeta';
    move.append(createStaticSvgIcon(['M3 7.5a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v1', 'M3 9.5v8a2 2 0 0 0 2 2h6', 'M15 16h6m-3-3 3 3-3 3']));
    const pin = document.createElement('button'); pin.type = 'button'; pin.className = `note-card-pin${note.pinned ? ' is-active' : ''}`; pin.setAttribute('aria-pressed', String(Boolean(note.pinned)));
    pin.setAttribute('aria-label', note.pinned ? 'Quitar de notas fijadas' : 'Fijar nota'); pin.title = pin.getAttribute('aria-label');
    pin.append(createStaticSvgIcon(['m16 3 5 5-4 1-4 4 1 4-2 2-3-5-5-5 2-2 4 1 4-4z', 'm5 19 5-5']));
    const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'note-card-delete';
    remove.setAttribute('aria-label', 'Mover nota a la papelera'); remove.title = 'Mover a la papelera';
    remove.append(createStaticSvgIcon(['M4 7h16M10 11v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3']));
    card.append(top, preview, tags, move, pin, remove);
    const open = () => openNote(note.id);
    card.addEventListener('click', (event) => {
        if (mode === 'trash' || event.target.closest('.note-card-pin, .note-card-delete, .note-card-move')) return;
        open();
    });
    pin.addEventListener('click', async (event) => { event.stopPropagation(); note.pinned = !note.pinned; await saveNotebook(); renderNotebook(); });
    remove.addEventListener('click', async (event) => { event.stopPropagation(); await moveNoteToTrash(note); });
    move.addEventListener('click', (event) => { event.preventDefault(); event.stopPropagation(); openMoveItemDialog('note', note.id).catch((error) => console.error('No se pudo abrir el selector de carpeta:', error)); });
    if (mode === 'trash') {
        remove.hidden = true; move.hidden = true;
        const actions = document.createElement('div'); actions.className = 'trash-card-actions';
        const daysLeft = Math.max(0, Math.ceil((TRASH_RETENTION_MS - (Date.now() - note.deletedAt)) / 86400000));
        const expiration = document.createElement('small'); expiration.className = 'trash-expiry'; expiration.textContent = `Se eliminará en ${daysLeft} ${daysLeft === 1 ? 'día' : 'días'}`;
        const restore = document.createElement('button'); restore.type = 'button'; restore.className = 'notes-button notes-button-secondary'; restore.textContent = 'Restaurar';
        restore.addEventListener('click', async () => { note.deletedAt = null; note.folderId = getFolder(note.trashedFromFolderId) ? note.trashedFromFolderId : null; delete note.trashedFromFolderId; note.updatedAt = Date.now(); await saveNotebook(); renderNotebook(); });
        const erase = document.createElement('button'); erase.type = 'button'; erase.className = 'notes-button notes-button-danger'; erase.textContent = 'Eliminar';
        erase.addEventListener('click', () => permanentlyDeleteNote(note));
        actions.append(expiration, restore, erase); card.append(actions); pin.hidden = true;
    }
    return card;
}

function matchesSelectedTags(item) {
    return !selectedFilterTagIds.size || [...selectedFilterTagIds].some((tagId) => (item.tagIds || []).includes(tagId));
}

function matchesSelectedDate(item) {
    if (filterDateRange === 'all') return true;
    const stamp = Number(item.updatedAt || item.createdAt || 0);
    const rangeMs = ({ day: 86400000, week: 7 * 86400000, month: 30 * 86400000, year: 365 * 86400000 })[filterDateRange];
    return Number.isFinite(stamp) && stamp >= Date.now() - rangeMs;
}

function matchesExactDate(item) {
    const value = notesFilterExactDate?.value?.trim();
    if (!value) return true;
    const match = value.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2}|\d{4}))?$/);
    if (!match) return false;
    const day = Number(match[1]);
    const month = Number(match[2]);
    const rawYear = match[3];
    const year = rawYear ? (Number(rawYear) < 100 ? 2000 + Number(rawYear) : Number(rawYear)) : null;
    const date = new Date(Number(item.updatedAt || item.createdAt || 0));
    if (!Number.isFinite(date.getTime())) return false;
    if (date.getDate() !== day || date.getMonth() + 1 !== month) return false;
    if (year !== null && date.getFullYear() !== year) return false;
    return true;
}

function renderNotesFilterTags() {
    notesFilterToggle.setAttribute('aria-pressed', String(filterDateRange !== 'all' || Boolean(notesFilterExactDate?.value.trim()) || selectedFilterTagIds.size > 0));
    notesFilterTags.replaceChildren();
    const tags = notebook.tags.slice().sort((a, b) => a.name.localeCompare(b.name, 'es'));
    if (!tags.length) {
        const empty = document.createElement('small'); empty.textContent = 'Crea una etiqueta para empezar.'; notesFilterTags.append(empty); return;
    }
    tags.forEach((tag) => {
        const label = document.createElement('label'); label.className = 'notes-filter-tag';
        const input = document.createElement('input'); input.type = 'checkbox'; input.value = tag.id; input.checked = selectedFilterTagIds.has(tag.id);
        input.addEventListener('change', () => {
            if (input.checked) selectedFilterTagIds.add(tag.id); else selectedFilterTagIds.delete(tag.id);
            renderFolderContents();
        });
        const text = document.createElement('span'); text.textContent = tag.name; label.append(input, text); notesFilterTags.append(label);
    });
}

function renderNoteTagChips(note) {
    noteTagChips.replaceChildren();
    (note.tagIds || []).map((id) => notebook.tags.find((tag) => tag.id === id)).filter(Boolean).forEach((tag) => {
        const chip = document.createElement('span'); chip.textContent = tag.name; noteTagChips.append(chip);
    });
    noteTagsToggle.setAttribute('aria-pressed', String(Boolean(note.tagIds?.length)));
    noteTagsToggle.title = note.tagIds?.length ? `${note.tagIds.length} etiquetas asignadas` : 'Etiquetas';
}

function renderNoteTagOptions() {
    const note = getNote(activeNoteId); if (!note) return;
    note.tagIds = Array.isArray(note.tagIds) ? note.tagIds : [];
    noteTagOptions.replaceChildren();
    if (!notebook.tags.length) {
        const empty = document.createElement('small'); empty.textContent = 'Crea una etiqueta abajo para usarla en notas y carpetas.'; noteTagOptions.append(empty);
    }
    notebook.tags.slice().sort((a, b) => a.name.localeCompare(b.name, 'es')).forEach((tag) => {
        const label = document.createElement('label'); label.className = 'note-tag-option';
        const input = document.createElement('input'); input.type = 'checkbox'; input.checked = note.tagIds.includes(tag.id);
        input.addEventListener('change', async () => {
            const next = new Set(note.tagIds);
            if (input.checked) next.add(tag.id); else next.delete(tag.id);
            note.tagIds = [...next]; note.updatedAt = Date.now();
            renderNoteTagChips(note); renderNotesFilterTags();
            await saveNotebook(); noteSaveStatus.textContent = 'Guardado'; noteSaveStatus.dataset.state = 'saved';
        });
        const text = document.createElement('span'); text.textContent = tag.name; label.append(input, text); noteTagOptions.append(label);
    });
}

async function createNotebookTag(rawName) {
    const name = String(rawName || '').trim(); if (!name) return null;
    const existing = notebook.tags.find((tag) => tag.name.toLocaleLowerCase('es') === name.toLocaleLowerCase('es'));
    if (existing) return existing;
    const tag = { id: createNotebookId('tag'), name };
    notebook.tags.push(tag); await saveNotebook(); renderNotesFilterTags(); renderNoteTagOptions();
    return tag;
}

function releaseAttachmentUrls(container) {
    (attachmentUrls.get(container) || []).forEach((url) => URL.revokeObjectURL(url));
    attachmentUrls.delete(container);
}

async function renderNoteAttachments(container, note, editable, isCurrent) {
    const renderVersion = (attachmentRenderVersions.get(container) || 0) + 1;
    attachmentRenderVersions.set(container, renderVersion);
    releaseAttachmentUrls(container); container.replaceChildren();
    const attachments = Array.isArray(note.attachments) ? note.attachments.filter((item) => !item.inline) : [];
    container.hidden = !attachments.length;
    for (const attachment of attachments) {
        let stored;
        try { stored = await readNoteAttachment(attachment.id); } catch (_error) { stored = null; }
        if (attachmentRenderVersions.get(container) !== renderVersion || !container.isConnected || !isCurrent()) return;
        const card = document.createElement('div'); card.className = 'note-attachment-card';
        if (!stored?.blob) {
            const missing = document.createElement('span'); missing.className = 'note-attachment-missing'; missing.textContent = `${attachment.name || 'Archivo'} · no disponible`;
            card.append(missing); container.append(card); continue;
        }
        const url = URL.createObjectURL(stored.blob);
        const urls = attachmentUrls.get(container) || []; urls.push(url); attachmentUrls.set(container, urls);
        if ((attachment.type || stored.type || '').startsWith('image/')) {
            const image = document.createElement('img'); image.className = 'note-attachment-image'; image.src = url; image.alt = attachment.name || 'Imagen adjunta';
            card.append(image);
        } else {
            const icon = document.createElement('span'); icon.className = 'note-attachment-file-icon'; icon.textContent = '▤'; icon.setAttribute('aria-hidden', 'true'); card.append(icon);
        }
        const link = document.createElement('a'); link.className = 'note-attachment-link'; link.href = url; link.download = attachment.name || 'archivo'; link.title = attachment.name || 'Descargar archivo';
        const name = document.createElement('strong'); name.textContent = attachment.name || 'Archivo adjunto';
        const size = document.createElement('small'); size.textContent = formatAttachmentSize(attachment.size || stored.size || 0);
        link.append(name, size); card.append(link);
        if (editable) {
            const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'note-attachment-remove'; remove.setAttribute('aria-label', `Quitar ${attachment.name || 'archivo'}`); remove.title = 'Quitar adjunto'; remove.textContent = '×';
            remove.addEventListener('click', async () => {
                note.attachments = (note.attachments || []).filter((item) => item.id !== attachment.id);
                note.updatedAt = Date.now(); await deleteNoteAttachment(attachment.id); await saveNotebook();
                await renderNoteAttachments(container, note, editable, isCurrent);
                noteSaveStatus.textContent = 'Guardado'; noteSaveStatus.dataset.state = 'saved';
            });
            card.append(remove);
        }
        container.append(card);
    }
    container.hidden = !attachments.length;
}

function releaseInlineImageUrls(container) {
    (inlineImageUrls.get(container) || []).forEach((url) => URL.revokeObjectURL(url));
    inlineImageUrls.delete(container);
}

async function hydrateInlineNoteImages(container, note, isCurrent) {
    const renderVersion = (inlineImageRenderVersions.get(container) || 0) + 1;
    inlineImageRenderVersions.set(container, renderVersion);
    releaseInlineImageUrls(container);
    const attachments = new Map((note.attachments || []).filter((item) => item.inline).map((item) => [item.id, item]));
    const images = [...container.querySelectorAll('img[data-note-attachment-id]')];
    for (const image of images) {
        const id = image.getAttribute('data-note-attachment-id');
        const attachment = attachments.get(id);
        if (!attachment || !String(attachment.type || '').startsWith('image/')) { image.remove(); continue; }
        let stored;
        try { stored = await readNoteAttachment(id); } catch (_error) { stored = null; }
        if (inlineImageRenderVersions.get(container) !== renderVersion || !container.isConnected || !isCurrent()) return;
        if (!stored?.blob || !String(stored.type || attachment.type || '').startsWith('image/')) { image.alt = `${attachment.name || 'Imagen'} · no disponible`; continue; }
        image.classList.add('note-inline-image');
        image.alt = attachment.name || image.alt || 'Imagen en la nota';
        image.draggable = true;
        const url = URL.createObjectURL(stored.blob);
        image.src = url;
        const urls = inlineImageUrls.get(container) || []; urls.push(url); inlineImageUrls.set(container, urls);
    }
}

async function pruneOrphanedInlineAttachments(note, html) {
    if (!note || !Array.isArray(note.attachments)) return;
    const parsed = new DOMParser().parseFromString(String(html || ''), 'text/html');
    const used = new Set([...parsed.querySelectorAll('img[data-note-attachment-id]')].map((image) => image.getAttribute('data-note-attachment-id')));
    const removed = note.attachments.filter((item) => item.inline && !used.has(item.id));
    if (!removed.length) return;
    note.attachments = note.attachments.filter((item) => !removed.includes(item));
    await Promise.all(removed.map((item) => deleteNoteAttachment(item.id)));
}

function formatAttachmentSize(bytes) {
    const value = Number(bytes) || 0;
    if (value < 1024) return `${value} B`;
    if (value < 1024 * 1024) return `${(value / 1024).toFixed(0)} KB`;
    return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

async function attachFilesToActiveNote(files) {
    const note = getNote(activeNoteId); if (!note || !files?.length) return;
    note.attachments = Array.isArray(note.attachments) ? note.attachments : [];
    noteSaveStatus.textContent = 'Guardando adjuntos…'; noteSaveStatus.dataset.state = 'saving';
    try {
        for (const file of files) {
            const id = createNotebookId('attachment');
            await storeNoteAttachment({ id, name: file.name, type: file.type || 'application/octet-stream', size: file.size, blob: file, addedAt: Date.now() });
            note.attachments.push({ id, name: file.name, type: file.type || 'application/octet-stream', size: file.size, addedAt: Date.now() });
        }
        note.updatedAt = Date.now(); await saveNotebook();
        await renderNoteAttachments(noteAttachments, note, true, () => activeNoteId === note.id);
        noteSaveStatus.textContent = 'Guardado'; noteSaveStatus.dataset.state = 'saved';
    } catch (_error) {
        noteSaveStatus.textContent = 'No se pudieron guardar los adjuntos'; noteSaveStatus.dataset.state = 'error';
    }
}

function renderNoteCompareOptions() {
    noteCompareOptions.replaceChildren();
    const query = noteCompareSearch.value.trim().toLocaleLowerCase('es');
    const choices = getActiveNotes().filter((note) => note.id !== activeNoteId && (!query || `${note.title} ${notePlainText(note)}`.toLocaleLowerCase('es').includes(query)))
        .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    if (!choices.length) {
        const empty = document.createElement('p'); empty.className = 'note-task-empty'; empty.textContent = query ? 'No hay notas que coincidan.' : 'No hay otra nota disponible.'; noteCompareOptions.append(empty); return;
    }
    choices.forEach((note) => {
        const option = document.createElement('button'); option.type = 'button'; option.className = 'note-compare-option'; option.setAttribute('role', 'option'); option.setAttribute('aria-selected', String(note.id === secondaryNoteId));
        const title = document.createElement('strong'); title.textContent = note.title || 'Sin título';
        const detail = document.createElement('small'); detail.textContent = `${dateLabel(note.updatedAt || note.createdAt)} · ${getFolderPath(note.folderId).map((folder) => folder.name).join(' › ') || 'Recientes'}`;
        option.append(title, detail);
        option.addEventListener('click', async () => { await flushActiveNote(); secondaryNoteId = note.id; noteComparePopover.hidden = true; noteCompareToggle.setAttribute('aria-expanded', 'false'); renderSecondaryNote(); });
        noteCompareOptions.append(option);
    });
}

function renderSecondaryNote() {
    const note = getNote(secondaryNoteId);
    secondaryNotePane.hidden = !note || Boolean(note.deletedAt);
    noteEditor.classList.toggle('has-secondary-note', Boolean(note && !note.deletedAt));
    if (!note || note.deletedAt) { secondaryNoteId = null; releaseAttachmentUrls(secondaryNoteAttachments); secondaryNoteAttachments.replaceChildren(); return; }
    secondaryNoteTitle.value = note.title || '';
    releaseInlineImageUrls(secondaryNoteContent);
    secondaryNoteContent.innerHTML = note.contentFormat === 'html' ? sanitizeRichHtml(note.content) : plainTextToHtml(note.content);
    secondaryNoteContent.querySelectorAll('[data-note-sticky="true"]').forEach(fitStickyNoteHeight);
    hydrateInlineNoteImages(secondaryNoteContent, note, () => secondaryNoteId === note.id);
    renderNoteAttachments(secondaryNoteAttachments, note, false, () => secondaryNoteId === note.id);
}

function renderFolderContents() {
    if (!activeNoteId) syncEditorCreateActions(false);
    folderContents.replaceChildren();
    const renderedItems = document.createDocumentFragment();
    let folderCounts = null;
    const getFolderCounts = () => (folderCounts ||= buildFolderChildCounts());
    if (projectNotesMode && projectFolderChooser && !activeNoteId && !searchQuery.trim()) {
        folderViewEyebrow.textContent = 'TRABAJO';
        folderNameHeading.textContent = 'Elige una carpeta';
        document.getElementById('project-folder-selected').hidden = true;
        editFolderButton.hidden = true; deleteFolderButton.hidden = true; emptyTrashButton.hidden = true;
        document.getElementById('project-create-note').hidden = true;
        const counts = getFolderCounts();
        projectFolderIds.map(getFolder).filter(Boolean).forEach((folder) => renderedItems.append(createFolderCard(folder, counts)));
        folderContents.append(renderedItems);
        const hasFolders = folderContents.children.length > 0;
        folderEmpty.hidden = hasFolders;
        folderEmpty.querySelector('h3').textContent = 'No hay carpetas disponibles';
        folderEmpty.querySelector('p').textContent = 'Vuelve al trabajo y selecciona al menos una carpeta.';
        renderBreadcrumb(); updateNavState(); updateTrashCount();
        document.getElementById('project-folders-back').hidden = true;
        return;
    }
    const query = searchQuery.trim();
    const folder = viewMode === 'folder' ? getFolder(currentFolderId) : null;
    folderViewEyebrow.textContent = query ? 'BÚSQUEDA' : viewMode === 'trash' ? 'ELIMINADAS RECIENTEMENTE' : viewMode === 'folders' ? 'ORGANIZACIÓN' : viewMode === 'recent' ? 'ÚLTIMAS EDITADAS' : folder ? 'CARPETA' : 'MIS NOTAS';
    if (query) folderNameHeading.textContent = 'Resultados de búsqueda';
    else if (viewMode === 'trash') folderNameHeading.textContent = 'Papelera';
    else if (viewMode === 'folders') folderNameHeading.textContent = 'Carpetas';
    else if (viewMode === 'recent') folderNameHeading.textContent = 'Recientes';
    else if (folder) folderNameHeading.textContent = folder.name;
    else folderNameHeading.textContent = 'Recientes';

    const isFolderView = viewMode === 'folder' && folder;
    const projectFolderSelected = document.getElementById('project-folder-selected');
    const belongsToProject = projectNotesMode && Boolean(folder && projectFolderIds.includes(folder.id));
    projectFolderSelected.hidden = !isFolderView || !belongsToProject;
    editFolderButton.hidden = !isFolderView; deleteFolderButton.hidden = !isFolderView;
    emptyTrashButton.hidden = viewMode !== 'trash' || Boolean(query) || !getTrashedNotes().length;
    if (query) {
        const normalizedQuery = query.toLocaleLowerCase('es');
        const notes = getActiveNotes().filter((note) => isNoteInProject(note) && matchesSelectedDate(note) && matchesExactDate(note) && matchesSelectedTags(note));
        const titleMatches = notes.filter((note) => (note.title || '').toLocaleLowerCase('es').includes(normalizedQuery));
        const titleMatchIds = new Set(titleMatches.map((note) => note.id));
        const contentMatches = notes.filter((note) => !titleMatchIds.has(note.id) && notePlainText(note).toLocaleLowerCase('es').includes(normalizedQuery));
        const newestFirst = (a, b) => (b.updatedAt || 0) - (a.updatedAt || 0);
        titleMatches.sort(newestFirst).forEach((note) => renderedItems.append(createNoteCard(note)));
        if (titleMatches.length && contentMatches.length) {
            const separator = document.createElement('div');
            separator.className = 'search-result-separator';
            separator.setAttribute('role', 'separator');
            renderedItems.append(separator);
        }
        contentMatches.sort(newestFirst).forEach((note) => renderedItems.append(createNoteCard(note)));
    } else if (viewMode === 'trash') {
        getTrashedNotes().forEach((note) => renderedItems.append(createNoteCard(note, 'trash')));
    } else if (viewMode === 'folders') {
        const counts = getFolderCounts();
        getChildFolders(null).filter((item) => matchesSelectedDate(item) && matchesSelectedTags(item)).forEach((item) => renderedItems.append(createFolderCard(item, counts)));
    } else if (viewMode === 'folder' && folder) {
        const counts = getFolderCounts();
        getChildFolders(folder.id).filter((item) => matchesSelectedDate(item) && matchesSelectedTags(item)).forEach((item) => renderedItems.append(createFolderCard(item, counts)));
        getChildNotes(folder.id).filter((note) => isNoteInProject(note) && matchesSelectedDate(note) && matchesExactDate(note) && matchesSelectedTags(note)).forEach((note) => renderedItems.append(createNoteCard(note)));
    } else if (viewMode === 'recent') {
        getActiveNotes().filter((note) => isNoteInProject(note) && matchesSelectedDate(note) && matchesExactDate(note) && matchesSelectedTags(note)).sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || (b.updatedAt || 0) - (a.updatedAt || 0)).slice(0, 100)
            .forEach((note) => renderedItems.append(createNoteCard(note)));
    } else {
        getActiveNotes().filter((note) => isNoteInProject(note) && matchesSelectedDate(note) && matchesSelectedTags(note)).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)).forEach((note) => renderedItems.append(createNoteCard(note)));
    }
    folderContents.append(renderedItems);
    const hasContent = folderContents.children.length > 0;
    folderEmpty.hidden = hasContent;
    folderEmpty.querySelector('h3').textContent = query ? 'No encontramos notas' : viewMode === 'trash' ? 'La papelera está vacía' : viewMode === 'folders' ? 'Aún no hay carpetas' : viewMode === 'recent' ? 'Aún no hay notas recientes' : 'Este espacio está vacío';
    folderEmpty.querySelector('p').textContent = query ? 'Prueba con otras palabras.' : viewMode === 'trash' ? 'Las notas que elimines aparecerán aquí durante siete días.' : 'Crea una nota o una carpeta para empezar.';
    renderBreadcrumb(); updateNavState(); updateTrashCount();
    const projectBack = document.getElementById('project-folders-back');
    const projectRootId = currentProjectRootId();
    const isInsideProjectFolder = Boolean(projectRootId && currentFolderId && currentFolderId !== projectRootId);
    const canReturnToProjectChooser = Boolean(projectRootId && currentFolderId === projectRootId && projectFolderIds.length > 1);
    if (projectBack) {
        projectBack.hidden = !(projectNotesMode && !projectFolderChooser && !activeNoteId && (isInsideProjectFolder || canReturnToProjectChooser));
        projectBack.textContent = isInsideProjectFolder ? '← Carpeta anterior' : '← Carpetas del trabajo';
    }
    if (projectNotesMode && !projectFolderChooser) {
        document.getElementById('project-create-note').hidden = false;
    }
}

function renderFolderView() { renderFolderTree(); renderFolderContents(); }

function formatCreatedDate(timestamp) {
    return timestamp ? dateLabel(timestamp, { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
}

function renderNoteEditor() {
    const note = getNote(activeNoteId);
    if (!note || note.deletedAt) { activeNoteId = null; renderNotebook(); return; }
    syncEditorCreateActions(true);
    currentFolderId = note.folderId || null;
    noteTitleInput.value = note.title || '';
    releaseInlineImageUrls(noteContentInput);
    selectedNoteImage = null; noteImageFormatControl.hidden = true; noteImageFormatPopover.hidden = true;
    noteContentInput.innerHTML = note.contentFormat === 'html' ? sanitizeRichHtml(note.content) : plainTextToHtml(note.content);
    ensureStickyOnlyCaret(noteContentInput);
    noteContentInput.querySelectorAll('[data-note-sticky="true"]').forEach(fitStickyNoteHeight);
    requestAnimationFrame(updateFontSizeDisplay);
    hydrateInlineNoteImages(noteContentInput, note, () => activeNoteId === note.id);
    noteCreatedDate.textContent = formatCreatedDate(note.createdAt);
    noteSaveStatus.textContent = note._draft ? 'Sin cambios' : 'Guardado'; noteSaveStatus.dataset.state = note._draft ? 'idle' : 'saved';
    noteLocation.textContent = getFolderPath(note.folderId).map((item) => item.name).join('  ›  ') || 'Recientes';
    folderView.hidden = true; noteEditor.hidden = false;
    toggleNoteFocusButton.setAttribute('aria-pressed', String(focusMode));
    toggleNoteFocusButton.setAttribute('aria-label', focusMode ? 'Salir del enfoque de nota' : 'Enfocar nota');
    toggleNoteFocusButton.title = focusMode ? 'Salir del enfoque de nota' : 'Enfocar nota';
    toggleNoteFocusButton.innerHTML = focusMode
        ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3v5H3m13-5v5h5M3 16h5v5m13-5h-5v5"/></svg>'
        : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m13-5v3a2 2 0 0 1-2 2h-3"/></svg>';
    notesLayout.closest('.notes-app').classList.toggle('is-note-focus', focusMode);
    notifyWorkspaceNoteFocus(focusMode);
    renderFolderTree(); renderNoteTaskOptions(); renderNoteTagOptions(); renderNoteTagChips(note); renderNoteCompareOptions(); renderSecondaryNote();
    renderNoteAttachments(noteAttachments, note, true, () => activeNoteId === note.id);
    requestAnimationFrame(layoutFormatToolbar);
}

function ensureStickyOnlyCaret(editor) {
    if (!editor?.querySelector('[data-note-sticky="true"]')) return;
    const regularContent = editor.cloneNode(true);
    regularContent.querySelectorAll('[data-note-sticky="true"]').forEach((sticky) => sticky.remove());
    if (regularContent.textContent.trim()) return;
    if (editor.querySelector(':scope > br[data-note-empty-caret]')) return;
    const caretLine = document.createElement('br');
    caretLine.dataset.noteEmptyCaret = 'true';
    editor.insertBefore(caretLine, editor.firstChild);
}

function renderNotebook() {
    if (!isReady) return;
    syncNotesLayout();
    notesLayout.closest('.notes-app').classList.toggle('is-note-focus', focusMode && Boolean(activeNoteId));
    renderNotesFilterTags();
    if (activeNoteId) { renderNoteEditor(); return; }
    focusMode = false;
    notifyWorkspaceNoteFocus(false);
    releaseAttachmentUrls(noteAttachments); releaseAttachmentUrls(secondaryNoteAttachments);
    releaseInlineImageUrls(noteContentInput); releaseInlineImageUrls(secondaryNoteContent); selectedNoteImage = null; noteImageFormatControl.hidden = true; noteImageFormatPopover.hidden = true;
    noteAttachments.replaceChildren(); secondaryNoteAttachments.replaceChildren();
    noteEditor.classList.remove('has-secondary-note'); secondaryNotePane.hidden = true;
    noteEditor.hidden = true; folderView.hidden = false; renderFolderView();
}

function updateNavState() {
    document.querySelectorAll('[data-notes-view]').forEach((button) => {
        const active = !searchQuery && viewMode === button.dataset.notesView;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-current', active ? 'page' : 'false');
    });
}

function updateTrashCount() {
    const count = getTrashedNotes().length; trashCount.textContent = count ? String(count) : '';
}

async function flushActiveNote() {
    clearTimeout(activeSaveTimer);
    await pendingInlineImagePaste.catch(() => {});
    const note = getNote(activeNoteId); if (!note) return false;
    note.title = noteTitleInput.value.trim(); note.content = sanitizeRichHtml(noteContentInput.innerHTML); note.contentFormat = 'html';
    await pruneOrphanedInlineAttachments(note, note.content);
    if (note._draft && !noteHasSavedContent(note)) {
        notebook.notes = notebook.notes.filter((item) => item.id !== note.id);
        const hasSecondaryNote = Boolean(getNote(secondaryNoteId));
        activeNoteId = null; secondaryNoteId = null;
        if (hasSecondaryNote) {
            try { await saveNotebook(); noteSaveStatus.textContent = 'Guardado'; noteSaveStatus.dataset.state = 'saved'; }
            catch (_error) { noteSaveStatus.textContent = 'Error al guardar'; noteSaveStatus.dataset.state = 'error'; }
        } else {
            noteSaveStatus.textContent = 'Sin cambios'; noteSaveStatus.dataset.state = 'idle';
        }
        return false;
    }
    note.title = note.title || 'Sin título'; note.updatedAt = Date.now();
    noteTitleInput.value = note.title; noteSaveStatus.textContent = 'Guardando…'; noteSaveStatus.dataset.state = 'saving';
    try { await saveNotebook(); noteSaveStatus.textContent = 'Guardado'; noteSaveStatus.dataset.state = 'saved'; return true; }
    catch (_error) { noteSaveStatus.textContent = 'Error al guardar'; noteSaveStatus.dataset.state = 'error'; return false; }
}

async function flushSecondaryNote() {
    clearTimeout(activeSaveTimer);
    const note = getNote(secondaryNoteId);
    if (!note) return false;
    note.title = secondaryNoteTitle.value.trim() || 'Sin título';
    note.content = sanitizeRichHtml(secondaryNoteContent.innerHTML);
    note.contentFormat = 'html';
    note.updatedAt = Date.now();
    await pruneOrphanedInlineAttachments(note, note.content);
    await saveNotebook();
    noteSaveStatus.textContent = 'Guardado';
    noteSaveStatus.dataset.state = 'saved';
    return true;
}

function scheduleActiveNoteSave() {
    const note = getNote(activeNoteId); if (!note) return;
    note.title = noteTitleInput.value.trim(); note.content = sanitizeRichHtml(noteContentInput.innerHTML); note.contentFormat = 'html'; note.updatedAt = Date.now();
    if (selectedNoteImage && !noteContentInput.contains(selectedNoteImage)) { selectedNoteImage = null; noteImageFormatControl.hidden = true; noteImageFormatPopover.hidden = true; }
    if (note._draft && !noteHasSavedContent(note)) {
        clearTimeout(activeSaveTimer); noteSaveStatus.textContent = 'Sin cambios'; noteSaveStatus.dataset.state = 'idle'; return;
    }
    noteSaveStatus.textContent = 'Guardando…'; noteSaveStatus.dataset.state = 'saving'; clearTimeout(activeSaveTimer);
    activeSaveTimer = setTimeout(async () => {
        try { if (activeNoteId === note.id) note.content = sanitizeRichHtml(noteContentInput.innerHTML); await pruneOrphanedInlineAttachments(note, note.content); await saveNotebook(); noteSaveStatus.textContent = 'Guardado'; noteSaveStatus.dataset.state = 'saved'; }
        catch (_error) { noteSaveStatus.textContent = 'Error al guardar'; noteSaveStatus.dataset.state = 'error'; }
    }, 350);
}

function scheduleSecondaryNoteSave() {
    const note = getNote(secondaryNoteId); if (!note) return;
    note.title = secondaryNoteTitle.value.trim() || 'Sin título';
    note.content = sanitizeRichHtml(secondaryNoteContent.innerHTML); note.contentFormat = 'html'; note.updatedAt = Date.now();
    noteSaveStatus.textContent = 'Guardando…'; noteSaveStatus.dataset.state = 'saving'; clearTimeout(activeSaveTimer);
    activeSaveTimer = setTimeout(async () => {
        try { await pruneOrphanedInlineAttachments(note, note.content); await saveNotebook(); noteSaveStatus.textContent = 'Guardado'; noteSaveStatus.dataset.state = 'saved'; }
        catch (_error) { noteSaveStatus.textContent = 'Error al guardar'; noteSaveStatus.dataset.state = 'error'; }
    }, 350);
}

async function navigateToFolder(folderId) {
    await flushActiveNote(); currentFolderId = folderId; viewMode = 'folder'; activeNoteId = null; searchQuery = ''; notesSearch.value = '';
    if (projectNotesMode) projectFolderChooser = false;
    notesLayoutPrefs.foldersVisible = true; focusMode = false; secondaryNoteId = null;
    if (expandFolderPath(folderId)) await saveNotebook(); renderNotebook();
}

function expandFolderPath(folderId) {
    let changed = false;
    getFolderPath(folderId).forEach((folder) => { if (folder.collapsed) { folder.collapsed = false; changed = true; } });
    return changed;
}

async function openNote(noteId) {
    const note = getNote(noteId); if (!note || note.deletedAt) return;
    await flushActiveNote(); activeNoteId = noteId; currentFolderId = note.folderId || null; searchQuery = ''; notesSearch.value = '';
    focusMode = false; secondaryNoteId = null;
    if (expandFolderPath(note.folderId)) await saveNotebook(); renderNotebook(); noteTitleInput.focus();
}

async function createNote() {
    await flushActiveNote();
    const folderId = viewMode === 'folder' && getFolder(currentFolderId) ? currentFolderId : null;
    const now = Date.now();
    const note = { id: createNotebookId('note'), folderId, title: '', content: '', contentFormat: 'html', createdAt: now, updatedAt: now, pinned: false, deletedAt: null, linkedTaskKey: null, tagIds: [], attachments: [], _draft: true };
    notebook.notes.push(note); activeNoteId = note.id; secondaryNoteId = null; focusMode = false; searchQuery = ''; notesSearch.value = ''; renderNotebook(); noteTitleInput.focus(); noteTitleInput.select();
}

function renderFolderTagOptions() {
    folderTagOptions.replaceChildren();
    if (!notebook.tags.length) { const empty = document.createElement('small'); empty.textContent = 'Puedes crear etiquetas para clasificar las carpetas.'; folderTagOptions.append(empty); return; }
    notebook.tags.slice().sort((a, b) => a.name.localeCompare(b.name, 'es')).forEach((tag) => {
        const label = document.createElement('label'); label.className = 'folder-tag-option';
        const check = document.createElement('input'); check.type = 'checkbox'; check.value = tag.id; check.checked = selectedFolderTagIds.has(tag.id);
        check.addEventListener('change', () => check.checked ? selectedFolderTagIds.add(tag.id) : selectedFolderTagIds.delete(tag.id));
        const name = document.createElement('span'); name.textContent = tag.name; label.append(check, name); folderTagOptions.append(label);
    });
}

function updateFolderColorSelection(color) {
    const selected = FOLDER_COLOR_PALETTE.find((option) => option.color === color);
    folderColorInput.value = color;
    folderColorPreview.style.backgroundColor = color;
    folderColorLabel.textContent = selected?.name || 'Personalizado';
    folderColorToggle.setAttribute('aria-label', `Color de la carpeta: ${selected?.name || 'personalizado'}`);
    folderColorOptions.querySelectorAll('.folder-color-swatch').forEach((button) => {
        button.setAttribute('aria-pressed', String(button.dataset.color === color));
    });
}

function renderFolderColorOptions() {
    folderColorOptions.replaceChildren();
    FOLDER_COLOR_PALETTE.forEach((option) => {
        const swatch = document.createElement('button');
        swatch.type = 'button'; swatch.className = 'folder-color-swatch'; swatch.dataset.color = option.color;
        swatch.style.setProperty('--folder-swatch-color', option.color);
        swatch.title = option.name; swatch.setAttribute('aria-label', option.name); swatch.setAttribute('aria-pressed', 'false');
        swatch.addEventListener('click', () => {
            updateFolderColorSelection(option.color);
            folderColorOptions.hidden = true; folderColorToggle.setAttribute('aria-expanded', 'false');
            folderColorToggle.focus();
        });
        folderColorOptions.append(swatch);
    });
    updateFolderColorSelection(folderColorInput.value);
}

function openFolderDialog(folderId = null) {
    editingFolderId = folderId; const folder = folderId ? getFolder(folderId) : null;
    folderDialogEyebrow.textContent = folder ? 'EDITAR CARPETA' : 'NUEVA CARPETA';
    folderDialogTitle.textContent = folder ? 'Actualiza la carpeta' : '¿Cómo se va a llamar?';
    folderSubmitButton.textContent = folder ? 'Guardar cambios' : 'Crear carpeta';
    folderNameInput.value = folder?.name || ''; folderColorInput.value = isValidFolderColor(folder?.color) ? folder.color : DEFAULT_FOLDER_COLOR;
    selectedFolderTagIds = new Set(folder?.tagIds || []); renderFolderTagOptions(); renderFolderColorOptions(); newFolderTagName.value = '';
    folderColorOptions.hidden = true; folderColorToggle.setAttribute('aria-expanded', 'false');
    folderDialog.showModal(); requestAnimationFrame(() => folderNameInput.focus());
}

function askDeleteConfirmation(eyebrow, title, message, actionLabel) {
    return new Promise((resolve) => {
        deleteConfirmEyebrow.textContent = eyebrow; folderDeleteTitle.textContent = title; folderDeleteMessage.textContent = message;
        folderDeleteConfirm.textContent = actionLabel; folderDeleteResolver = resolve; folderDeleteDialog.showModal(); folderDeleteCancel.focus();
    });
}

function finishFolderDeleteConfirmation(confirmed) {
    const resolve = folderDeleteResolver; folderDeleteResolver = null; if (folderDeleteDialog.open) folderDeleteDialog.close(); resolve?.(confirmed);
}

async function deleteCurrentFolder() {
    const folder = getFolder(currentFolderId); if (!folder) return;
    const confirmed = await askDeleteConfirmation('ELIMINAR CARPETA', `¿Eliminar “${folder.name}”?`, 'Las notas de esta carpeta y sus subcarpetas se moverán a la papelera durante siete días.', 'Eliminar carpeta');
    if (!confirmed) return;
    const removedFolderIds = new Set([folder.id]); let foundChild = true;
    while (foundChild) { foundChild = false; notebook.folders.forEach((item) => { if (item.parentId && removedFolderIds.has(item.parentId) && !removedFolderIds.has(item.id)) { removedFolderIds.add(item.id); foundChild = true; } }); }
    const now = Date.now();
    notebook.notes.forEach((note) => {
        if (!removedFolderIds.has(note.folderId)) return;
        note.trashedFromFolderId = note.folderId; note.folderId = null; note.deletedAt = now; note.linkedTaskKey = null;
        Object.entries(taskNoteLinks).forEach(([key, noteId]) => { if (noteId === note.id) delete taskNoteLinks[key]; });
    });
    notebook.folders = notebook.folders.filter((item) => !removedFolderIds.has(item.id));
    currentFolderId = null; viewMode = 'folders'; activeNoteId = null; secondaryNoteId = null; await Promise.all([saveNotebook(), saveTaskLinks()]); renderNotebook();
}

async function permanentlyDeleteNote(note) {
    const confirmed = await askDeleteConfirmation('ELIMINAR DEFINITIVAMENTE', `¿Eliminar “${note.title || 'Sin título'}”?`, 'Esta nota se borrará para siempre y no se podrá recuperar.', 'Eliminar para siempre');
    if (!confirmed) return;
    notebook.notes = notebook.notes.filter((item) => item.id !== note.id);
    (note.attachments || []).forEach((attachment) => deleteNoteAttachment(attachment.id));
    Object.entries(taskNoteLinks).forEach(([key, noteId]) => { if (noteId === note.id) delete taskNoteLinks[key]; });
    if (secondaryNoteId === note.id) secondaryNoteId = null;
    await Promise.all([saveNotebook(), saveTaskLinks()]); renderNotebook();
}

async function emptyTrash() {
    const trashed = getTrashedNotes();
    if (!trashed.length) return;
    const confirmed = await askDeleteConfirmation('VACIAR PAPELERA', '¿Borrar todas las notas eliminadas?', 'Las notas y sus archivos adjuntos se eliminarán definitivamente y no se podrán recuperar.', 'Vaciar papelera');
    if (!confirmed) return;
    const ids = new Set(getTrashedNotes().map((note) => note.id));
    if (!ids.size) return;
    const removed = notebook.notes.filter((note) => ids.has(note.id));
    notebook.notes = notebook.notes.filter((note) => !ids.has(note.id));
    await Promise.all(removed.flatMap((note) => (note.attachments || []).map((attachment) => deleteNoteAttachment(attachment.id))));
    Object.entries(taskNoteLinks).forEach(([key, noteId]) => { if (ids.has(noteId)) delete taskNoteLinks[key]; });
    if (ids.has(activeNoteId)) activeNoteId = null;
    if (ids.has(secondaryNoteId)) secondaryNoteId = null;
    await Promise.all([saveNotebook(), saveTaskLinks()]);
    renderNotebook();
}

async function deleteActiveNote() {
    const note = getNote(activeNoteId); if (!note) return;
    if (note._draft && !noteHasSavedContent(note)) { await moveNoteToTrash(note); return; }
    const confirmed = await askDeleteConfirmation('MOVER A PAPELERA', `¿Eliminar “${note.title || 'Sin título'}”?`, 'Podrás recuperarla durante siete días desde la papelera.', 'Mover a papelera');
    if (!confirmed) return;
    await moveNoteToTrash(note);
}

async function moveNoteToTrash(note) {
    if (!note) return;
    clearTimeout(activeSaveTimer);
    if (note._draft && !noteHasSavedContent(note)) notebook.notes = notebook.notes.filter((item) => item.id !== note.id);
    else {
        note.trashedFromFolderId = note.folderId || null; note.folderId = null; note.deletedAt = Date.now(); note.updatedAt = Date.now();
    }
    Object.entries(taskNoteLinks).forEach(([key, linkedNoteId]) => { if (linkedNoteId === note.id) delete taskNoteLinks[key]; });
    note.linkedTaskKey = null;
    if (activeNoteId === note.id) activeNoteId = null;
    if (secondaryNoteId === note.id) secondaryNoteId = null;
    await Promise.all([saveNotebook(), saveTaskLinks()]); renderNotebook();
}

function readLocalTasks() {
    try { const parsed = JSON.parse(localStorage.getItem('mistareas') || '[]'); return Array.isArray(parsed) ? parsed : []; }
    catch (_error) { return []; }
}

function buildTaskOptions() {
    const options = [];
    const today = new Date(); today.setHours(0, 0, 0, 0);
    readLocalTasks().forEach((task) => {
        if (!task || task.id == null) return;
        const day = Number(task.dia); const month = Number(task.mes); const due = new Date(Number(task.anio) || today.getFullYear(), month, day);
        if (due.getDate() !== day || due.getMonth() !== month || due < today) return;
        const detail = `${dateLabel(due)} · Personal${task.completada ? ' · Completada' : ''}`;
        options.push({ key: `local:${task.id}`, title: task.titulo || 'Tarea personal', detail, label: `${task.titulo || 'Tarea personal'} · ${detail}`, sortAt: due.getTime() });
    });
    canvasTaskSnapshot.forEach((task) => {
        if (!task || task.id == null) return;
        const key = `${String(task.courseId || '')}:${String(task.id)}`;
        const due = Date.parse(task.dueAt || '');
        if (!Number.isFinite(due) || due <= Date.now() || canvasTaskDismissedIds.has(key)) return;
        const dueLabel = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(due));
        const detail = `${task.courseName || 'Canvas'} · ${dueLabel}${canvasTaskCompletedIds.has(key) ? ' · Completada' : ''}`;
        options.push({ key: `canvas:${key}`, title: task.title || 'Tarea Canvas', detail, label: `${task.title || 'Tarea Canvas'} · ${detail}`, sortAt: due });
    });
    return options.sort((a, b) => a.sortAt - b.sortAt || a.title.localeCompare(b.title, 'es'));
}

function renderNoteTaskOptions() {
    const note = getNote(activeNoteId);
    if (!note) return;
    const tasks = buildTaskOptions();
    const current = tasks.find((task) => task.key === note.linkedTaskKey);
    noteTaskLinkLabel.textContent = current ? `Tarea vinculada: ${current.label}` : note.linkedTaskKey ? 'Tarea vinculada; ya no aparece en las tareas disponibles' : 'Vincular nota con una tarea existente';
    noteTaskLinkToggle.title = noteTaskLinkLabel.textContent;
    noteTaskLinkToggle.setAttribute('aria-label', noteTaskLinkLabel.textContent);
    noteTaskLinkToggle.setAttribute('aria-pressed', String(Boolean(note.linkedTaskKey)));
    clearNoteTaskLink.hidden = !note.linkedTaskKey;
    noteTaskOptions.replaceChildren();
    const query = noteTaskSearch.value.trim().toLocaleLowerCase('es');
    const visibleTasks = tasks.filter((task) => !query || task.label.toLocaleLowerCase('es').includes(query));
    if (!visibleTasks.length) {
        const empty = document.createElement('p'); empty.className = 'note-task-empty';
        empty.textContent = tasks.length ? 'No hay tareas que coincidan.' : 'No hay tareas futuras disponibles en el widget.';
        noteTaskOptions.append(empty); return;
    }
    visibleTasks.forEach((task) => {
        const option = document.createElement('button'); option.type = 'button'; option.className = 'note-task-option';
        option.setAttribute('role', 'option'); option.setAttribute('aria-selected', String(task.key === note.linkedTaskKey));
        const title = document.createElement('strong'); title.textContent = task.title;
        const detail = document.createElement('small'); detail.textContent = task.detail;
        option.append(title, detail);
        option.addEventListener('click', async () => {
            await assignTaskToNote(note, task.key);
            noteTaskPopover.hidden = true; noteTaskLinkToggle.setAttribute('aria-expanded', 'false');
        });
        noteTaskOptions.append(option);
    });
}

async function assignTaskToNote(note, taskKey) {
    if (!note) return;
    Object.entries(taskNoteLinks).forEach(([key, noteId]) => {
        if (noteId === note.id || (taskKey && key === taskKey)) {
            delete taskNoteLinks[key];
            const previouslyLinked = getNote(noteId); if (previouslyLinked) previouslyLinked.linkedTaskKey = null;
        }
    });
    note.linkedTaskKey = taskKey || null;
    if (taskKey) taskNoteLinks[taskKey] = note.id;
    note.updatedAt = Date.now();
    await Promise.all([saveNotebook(), saveTaskLinks()]);
    noteSaveStatus.textContent = 'Guardado'; noteSaveStatus.dataset.state = 'saved';
    renderNoteTaskOptions();
}

function executeEditorCommand(command, value = null) {
    noteContentInput.focus(); document.execCommand(command, false, value); scheduleActiveNoteSave(); updateFormatButtonStates();
}

function editorForSelection(selection = window.getSelection()) {
    const anchor = selection?.anchorNode;
    if (anchor && noteContentInput.contains(anchor)) return noteContentInput;
    if (anchor && secondaryNoteContent.contains(anchor)) return secondaryNoteContent;
    return noteContentInput;
}

function getSelectedTextNodes(editor, range) {
    const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
    const selected = [];
    while (walker.nextNode()) {
        const node = walker.currentNode;
        if (!node.length || !range.intersectsNode(node)) continue;
        const start = range.startContainer === node ? range.startOffset : 0;
        const end = range.endContainer === node ? range.endOffset : node.length;
        if (end > start) selected.push({ node, start, end });
    }
    return selected;
}

function fontSizeForTextNode(node, editor) {
    const element = node?.parentElement || editor;
    return Math.round(parseFloat(getComputedStyle(element).fontSize) || parseFloat(getComputedStyle(editor).fontSize) || 14);
}

function changeSelectedFontSize(delta) {
    const selection = window.getSelection();
    if (!selection?.rangeCount || !selection.anchorNode) return;
    const editor = editorForSelection(selection);
    if (!editor.contains(selection.anchorNode)) return;
    const range = selection.getRangeAt(0).cloneRange();
    if (range.collapsed) { updateFontSizeDisplay(); return; }
    const selectedNodes = getSelectedTextNodes(editor, range);
    if (!selectedNodes.length) { updateFontSizeDisplay(); return; }
    const wrapped = [];
    for (const item of selectedNodes.slice().reverse()) {
        const currentSize = fontSizeForTextNode(item.node, editor);
        const nextSize = Math.max(10, Math.min(48, currentSize + delta));
        if (nextSize === currentSize) continue;
        const part = document.createRange();
        part.setStart(item.node, item.start);
        part.setEnd(item.node, item.end);
        const selectedText = part.extractContents();
        const span = document.createElement('span');
        span.style.fontSize = `${nextSize}px`;
        span.append(selectedText);
        part.insertNode(span);
        wrapped.unshift(span);
    }
    if (wrapped.length) {
        const updatedRange = document.createRange();
        updatedRange.setStartBefore(wrapped[0]);
        updatedRange.setEndAfter(wrapped[wrapped.length - 1]);
        setEditorSelectionRange(editor, updatedRange);
        if (editor === noteContentInput) scheduleActiveNoteSave(); else scheduleSecondaryNoteSave();
    }
    requestAnimationFrame(() => { updateFontSizeDisplay(); updateFormatButtonStates(); });
}

function updateFontSizeDisplay() {
    if (!noteFontSizeDisplay) return;
    const selection = window.getSelection();
    const anchor = selection?.anchorNode;
    const editor = editorForSelection(selection);
    let label = `${fontSizeForTextNode(anchor && editor.contains(anchor) ? anchor : null, editor)} px`;
    if (selection?.rangeCount && anchor && editor.contains(anchor)) {
        const range = selection.getRangeAt(0);
        if (!range.collapsed) {
            const sizes = new Set(getSelectedTextNodes(editor, range).map((item) => fontSizeForTextNode(item.node, editor)));
            if (sizes.size === 1) label = `${sizes.values().next().value} px`;
            else if (sizes.size > 1) label = '—';
        }
    }
    noteFontSizeDisplay.value = label;
    noteFontSizeDisplay.textContent = label;
    noteFontSizeDisplay.setAttribute('aria-label', label === '—' ? 'La selección tiene varios tamaños de letra' : `Tamaño de letra: ${label}`);
}

function handleQuoteEnter(event, editor, save) {
    if (event.key !== 'Enter' || event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) return;
    const selection = window.getSelection();
    if (!selection?.rangeCount || !selection.anchorNode || !editor.contains(selection.anchorNode)) return;
    let node = selection.anchorNode.nodeType === Node.ELEMENT_NODE ? selection.anchorNode : selection.anchorNode.parentElement;
    const quote = node?.closest('blockquote');
    if (!quote || !editor.contains(quote)) return;
    event.preventDefault();
    const range = selection.getRangeAt(0);
    const preceding = range.startContainer.nodeType === Node.ELEMENT_NODE
        ? range.startContainer.childNodes[range.startOffset - 1]
        : range.startOffset === 0 ? range.startContainer.previousSibling : null;
    const afterCaret = range.cloneRange();
    afterCaret.selectNodeContents(quote);
    try { afterCaret.setStart(range.startContainer, range.startOffset); } catch (_error) { afterCaret.collapse(false); }
    const isEmptyQuote = !quote.textContent.trim();
    const isBlankTrailingQuoteLine = preceding?.nodeName === 'BR' && !afterCaret.toString().trim();
    if (isEmptyQuote || isBlankTrailingQuoteLine) {
        if (isBlankTrailingQuoteLine) preceding.remove();
        const paragraph = document.createElement('p');
        const placeholder = document.createElement('br');
        paragraph.append(placeholder);
        quote.after(paragraph);
        const nextRange = document.createRange(); nextRange.setStart(paragraph, 0); nextRange.collapse(true);
        setEditorSelectionRange(editor, nextRange);
    } else {
        range.deleteContents();
        const lineBreak = document.createElement('br');
        range.insertNode(lineBreak);
        const nextRange = document.createRange(); nextRange.setStartAfter(lineBreak); nextRange.collapse(true);
        setEditorSelectionRange(editor, nextRange);
    }
    save();
    updateFontSizeDisplay();
}

function highlightTextColor(color) {
    const value = String(color || '').trim();
    const hex = value.match(/^#([\da-f]{6})$/i);
    const rgb = value.match(/^rgba?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)/i);
    const channels = hex
        ? [0, 2, 4].map((offset) => parseInt(hex[1].slice(offset, offset + 2), 16) / 255)
        : rgb ? rgb.slice(1, 4).map((channel) => Math.max(0, Math.min(255, Number(channel))) / 255) : null;
    if (!channels) return '#172121';
    const luminance = channels.map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
        .reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
    return luminance > 0.42 ? '#172121' : '#f5f7f7';
}

function isNoteHighlight(element) {
    return element instanceof HTMLElement && (
        (element.tagName === 'MARK' && (element.dataset.noteHighlight === 'true' || element.style.backgroundColor)) ||
        (element.tagName === 'SPAN' && (element.dataset.noteHighlight === 'true' || element.style.backgroundColor))
    );
}

function cssColorKey(value) {
    const probe = document.createElement('span');
    probe.style.color = value || '';
    return probe.style.color.toLowerCase();
}

function removeHighlightFromElement(element) {
    if (!element?.parentNode) return;
    const fontSize = element.style?.fontSize || '';
    const expectedTextColor = element.style?.backgroundColor ? cssColorKey(highlightTextColor(element.style.backgroundColor)) : '';
    const hasOwnedMarker = element.dataset?.noteHighlight === 'true';
    element.querySelectorAll('*').forEach((node) => {
        if (expectedTextColor && cssColorKey(node.style?.color) === expectedTextColor) node.style.removeProperty('color');
        if (expectedTextColor && node.tagName === 'FONT' && cssColorKey(node.getAttribute('color')) === expectedTextColor) node.removeAttribute('color');
    });
    element.style?.removeProperty('background-color');
    if (hasOwnedMarker || (expectedTextColor && cssColorKey(element.style?.color) === expectedTextColor)) element.style?.removeProperty('color');
    element.style?.removeProperty('--note-highlight-color');
    element.removeAttribute('data-note-highlight');
    if (element.tagName === 'MARK') {
        const hasOtherFormatting = Boolean(fontSize || element.className || element.getAttribute('style')?.trim() || [...element.attributes].some((attribute) => attribute.name !== 'style' && attribute.name !== 'class'));
        const replacement = hasOtherFormatting ? document.createElement('span') : document.createDocumentFragment();
        if (replacement instanceof HTMLElement) {
            if (fontSize) replacement.style.fontSize = fontSize;
            if (element.className) replacement.className = element.className;
            [...element.attributes].forEach((attribute) => {
                if (!['style', 'class', 'data-note-highlight'].includes(attribute.name)) replacement.setAttribute(attribute.name, attribute.value);
            });
            if (element.getAttribute('style')?.trim()) replacement.setAttribute('style', element.getAttribute('style'));
        }
        while (element.firstChild) replacement.append(element.firstChild);
        element.replaceWith(replacement);
    } else if (!element.getAttribute('style')?.trim() && !element.attributes.length) {
        element.replaceWith(...element.childNodes);
    }
}

function unwrapHighlights(root) {
    const visit = (node) => {
        [...node.childNodes].forEach((child) => {
            if (child.nodeType !== Node.ELEMENT_NODE) return;
            visit(child);
            if (isNoteHighlight(child)) removeHighlightFromElement(child);
        });
    };
    visit(root);
}

function findHighlightAtCaret(editor, range) {
    const findAncestor = (candidate) => {
        let node = candidate?.nodeType === Node.ELEMENT_NODE ? candidate : candidate?.parentElement;
        while (node && node !== editor) {
            if (isNoteHighlight(node)) return node;
            node = node.parentElement;
        }
        return null;
    };
    const container = range.startContainer;
    const direct = findAncestor(container);
    if (direct) return direct;
    if (container.nodeType !== Node.ELEMENT_NODE) return null;
    // A caret placed between nodes has no text-node ancestor; check both
    // adjacent sides so a caret at the start of a highlighted phrase works too.
    return findAncestor(container.childNodes[range.startOffset]) || findAncestor(container.childNodes[range.startOffset - 1]);
}

function applySelectionHighlight(color, rangeOverride = null) {
    const overrideIsInEditor = rangeOverride && noteContentInput.contains(rangeOverride.commonAncestorContainer);
    const range = overrideIsInEditor ? rangeOverride.cloneRange() : getEditorSelectionRange(noteContentInput);
    if (color === 'transparent') {
        if (range.collapsed) {
            const highlight = findHighlightAtCaret(noteContentInput, range);
            if (!highlight) return false;
            removeHighlightFromElement(highlight);
        } else {
            const highlightedNodes = [...noteContentInput.querySelectorAll('mark, span[style*="background-color"], span[data-note-highlight]')]
                .filter((element) => isNoteHighlight(element) && range.intersectsNode(element))
                .sort((a, b) => {
                    const depth = (node) => { let count = 0; while (node && node !== noteContentInput) { count++; node = node.parentElement; } return count; };
                    return depth(b) - depth(a);
                });
            if (!highlightedNodes.length) return false;
            highlightedNodes.forEach(removeHighlightFromElement);
            if (noteContentInput.contains(range.startContainer) && noteContentInput.contains(range.endContainer)) setEditorSelectionRange(noteContentInput, range);
        }
        scheduleActiveNoteSave();
        requestAnimationFrame(updateFontSizeDisplay);
        return true;
    }
    if (range.collapsed) return false;
    const fragment = range.extractContents();
    unwrapHighlights(fragment);
    const marker = document.createElement('mark');
    marker.style.backgroundColor = color;
    marker.style.color = highlightTextColor(color);
    marker.style.setProperty('--note-highlight-color', color);
    marker.setAttribute('data-note-highlight', 'true');
    marker.append(fragment);
    range.insertNode(marker);
    const selectedRange = document.createRange();
    selectedRange.selectNodeContents(marker);
    setEditorSelectionRange(noteContentInput, selectedRange);
    scheduleActiveNoteSave();
    requestAnimationFrame(updateFontSizeDisplay);
    return true;
}

function normalizeNoteHighlights(editor) {
    editor.querySelectorAll('span[style]').forEach((span) => {
        const highlight = span.style.backgroundColor;
        if (!highlight) return;
        if (highlight === 'transparent' || highlight === 'rgba(0, 0, 0, 0)') {
            removeHighlightFromElement(span);
            return;
        }
        const mark = document.createElement('mark');
        mark.style.backgroundColor = highlight;
        mark.style.color = highlightTextColor(highlight);
        mark.style.setProperty('--note-highlight-color', highlight);
        mark.setAttribute('data-note-highlight', 'true');
        if (span.style.fontSize) mark.style.fontSize = span.style.fontSize;
        while (span.firstChild) mark.append(span.firstChild);
        span.replaceWith(mark);
    });
}

function saveHighlightSelection() {
    const selection = window.getSelection();
    savedHighlightSelection = selection?.rangeCount && selection.anchorNode && selection.focusNode && noteContentInput.contains(selection.anchorNode) && noteContentInput.contains(selection.focusNode)
        ? selection.getRangeAt(0).cloneRange()
        : null;
}

function getLiveHighlightSelection() {
    const selection = window.getSelection();
    if (!selection?.rangeCount || !selection.anchorNode || !selection.focusNode || !noteContentInput.contains(selection.anchorNode) || !noteContentInput.contains(selection.focusNode)) return null;
    return selection.getRangeAt(0).cloneRange();
}

function closeHighlightPopover() {
    noteHighlightPopover.hidden = true;
    noteHighlightToggle.setAttribute('aria-expanded', 'false');
}

function toggleHighlightPopover() {
    if (!noteHighlightPopover.hidden) { closeHighlightPopover(); return; }
    saveHighlightSelection();
    noteHighlightPopover.hidden = false;
    noteHighlightToggle.setAttribute('aria-expanded', 'true');
    const anchor = noteHighlightToggle.getBoundingClientRect();
    const popup = noteHighlightPopover.getBoundingClientRect();
    const left = Math.max(12, Math.min(anchor.left, window.innerWidth - popup.width - 12));
    const above = anchor.top - popup.height - 8;
    const top = above >= 8 ? above : Math.min(window.innerHeight - popup.height - 8, anchor.bottom + 8);
    noteHighlightPopover.style.left = `${left}px`;
    noteHighlightPopover.style.top = `${Math.max(8, top)}px`;
}

function chooseHighlightColor(color) {
    syncHighlightColorState(color);
    const hasSelection = savedHighlightSelection && !savedHighlightSelection.collapsed;
    if (hasSelection) {
        applySelectionHighlight(color, savedHighlightSelection);
    }
    savedHighlightSelection = null;
    closeHighlightPopover();
}

function syncHighlightColorState(color = noteHighlightColor.value) {
    noteHighlightColor.value = color;
    noteHighlightToggle.style.setProperty('--note-highlight-color', color);
    document.querySelectorAll('[data-highlight-color]').forEach((button) => {
        const selected = button.dataset.highlightColor.toLowerCase() === String(color).toLowerCase();
        button.setAttribute('aria-pressed', String(selected));
    });
}

function layoutFormatToolbar() {
    if (!formatToolbar.clientWidth) return;
    const menuWasOpen = !formatOverflowMenu.hidden;
    originalFormatGroups.forEach((group) => formatToolbarItems.append(group));
    formatOverflowMenu.replaceChildren();
    formatOverflowWrap.hidden = true;
    formatOverflowMenu.hidden = true;
    formatOverflowToggle.setAttribute('aria-expanded', 'false');
    formatToolbarItems.style.width = '';
    formatToolbarItems.style.flex = '';

    const toolbarStyle = getComputedStyle(formatToolbar);
    const itemStyle = getComputedStyle(formatToolbarItems);
    const toolbarPadding = parseFloat(toolbarStyle.paddingLeft) + parseFloat(toolbarStyle.paddingRight);
    const toolbarGap = parseFloat(toolbarStyle.columnGap || toolbarStyle.gap) || 4;
    const groupGap = parseFloat(itemStyle.columnGap || itemStyle.gap) || 4;
    const widths = originalFormatGroups.map((group) => group.getBoundingClientRect().width);
    const fullWidth = widths.reduce((sum, width) => sum + width, 0) + groupGap * Math.max(0, widths.length - 1);
    const imageControlWidth = noteImageFormatControl.hidden ? 0 : noteImageFormatControl.getBoundingClientRect().width;
    const imageControlGap = imageControlWidth > 0 ? toolbarGap : 0;
    const availableWidth = Math.max(0, formatToolbar.clientWidth - toolbarPadding - imageControlWidth - imageControlGap);
    if (fullWidth <= availableWidth) return;

    formatOverflowWrap.hidden = false;
    const moreWidth = formatOverflowWrap.getBoundingClientRect().width || 34;
    const itemsWidth = Math.max(0, availableWidth - moreWidth - toolbarGap);
    formatToolbarItems.style.width = `${itemsWidth}px`;
    formatToolbarItems.style.flex = `0 1 ${itemsWidth}px`;
    while (formatToolbarItems.children.length > 0 && formatToolbarItems.scrollWidth > formatToolbarItems.clientWidth + 1) {
        formatOverflowMenu.prepend(formatToolbarItems.lastElementChild);
    }
    if (!formatOverflowMenu.children.length) {
        formatOverflowWrap.hidden = true;
        formatToolbarItems.style.width = '';
        formatToolbarItems.style.flex = '';
        return;
    }
    if (menuWasOpen && formatOverflowMenu.children.length) {
        formatOverflowMenu.hidden = false;
        formatOverflowToggle.setAttribute('aria-expanded', 'true');
    }
}

const formatToolbarObserver = new ResizeObserver(layoutFormatToolbar);
formatToolbarObserver.observe(formatToolbar);
window.addEventListener('resize', layoutFormatToolbar);

function updateFormatButtonStates() {
    updateFontSizeDisplay();
    const selection = window.getSelection(); if (!selection?.anchorNode || !noteContentInput.contains(selection.anchorNode)) return;
    const toggleCommands = new Set(['bold', 'italic', 'underline', 'strikeThrough', 'insertUnorderedList', 'insertOrderedList', 'justifyLeft', 'justifyCenter', 'justifyRight', 'justifyFull']);
    document.querySelectorAll('[data-editor-command]').forEach((button) => {
        const command = button.dataset.editorCommand; if (!toggleCommands.has(command)) return;
        try { button.setAttribute('aria-pressed', String(document.queryCommandState(command))); } catch (_error) { button.setAttribute('aria-pressed', 'false'); }
    });
}

function insertEditorLink() {
    const rawUrl = prompt('Pega el enlace que quieres insertar:'); if (!rawUrl?.trim()) return;
    const candidate = /^(https?:|mailto:)/i.test(rawUrl.trim()) ? rawUrl.trim() : `https://${rawUrl.trim()}`;
    try { const url = new URL(candidate); if (!['http:', 'https:', 'mailto:'].includes(url.protocol)) throw new Error('Enlace no permitido'); executeEditorCommand('createLink', url.href); }
    catch (_error) { alert('Escribe un enlace válido.'); }
}

document.querySelectorAll('[data-notes-view]').forEach((button) => button.addEventListener('click', async () => { await flushActiveNote(); searchQuery = ''; notesSearch.value = ''; setView(button.dataset.notesView); }));
notesSearch.addEventListener('input', async () => { await flushActiveNote(); searchQuery = notesSearch.value.trim(); activeNoteId = null; folderView.hidden = false; noteEditor.hidden = true; renderFolderContents(); });
notesFilterToggle.addEventListener('click', () => {
    notesFilterPopover.hidden = !notesFilterPopover.hidden;
    notesFilterToggle.setAttribute('aria-expanded', String(!notesFilterPopover.hidden));
    if (!notesFilterPopover.hidden) { renderNotesFilterTags(); notesFilterDate.focus(); }
});
notesFilterDate.addEventListener('change', () => { filterDateRange = notesFilterDate.value; renderFolderContents(); });
notesFilterExactDate.addEventListener('input', () => {
    const digits = notesFilterExactDate.value.replace(/\D/g, '').slice(0, 8);
    const formatted = digits.length <= 2 ? digits : digits.length <= 4 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
    if (notesFilterExactDate.value !== formatted) notesFilterExactDate.value = formatted;
    renderNotesFilterTags(); renderFolderContents();
});
notesFilterCreateTag.addEventListener('click', async () => {
    const tag = await createNotebookTag(notesFilterNewTag.value);
    if (tag) { notesFilterNewTag.value = ''; renderNotesFilterTags(); renderFolderContents(); }
});
notesFilterNewTag.addEventListener('keydown', (event) => { if (event.key === 'Enter') { event.preventDefault(); notesFilterCreateTag.click(); } });
notesFilterClear.addEventListener('click', () => {
    filterDateRange = 'all'; selectedFilterTagIds.clear(); notesFilterDate.value = 'all'; notesFilterExactDate.value = ''; renderNotesFilterTags(); renderFolderContents();
});
document.addEventListener('click', (event) => {
    if (!event.target.closest('.notes-filter-control')) { notesFilterPopover.hidden = true; notesFilterToggle.setAttribute('aria-expanded', 'false'); }
});
document.getElementById('create-folder').addEventListener('click', () => openFolderDialog());
createNoteButton.addEventListener('click', createNote);
document.getElementById('project-create-folder')?.addEventListener('click', () => openFolderDialog());
document.getElementById('project-create-note')?.addEventListener('click', createNote);
document.getElementById('project-folders-back')?.addEventListener('click', async () => {
    await flushActiveNote();
    activeNoteId = null; secondaryNoteId = null; searchQuery = ''; notesSearch.value = '';
    const rootId = currentProjectRootId();
    if (rootId && currentFolderId !== rootId) {
        const parentId = getFolder(currentFolderId)?.parentId || rootId;
        currentFolderId = folderIsWithin(getFolder(parentId), rootId) ? parentId : rootId;
        viewMode = 'folder'; projectFolderChooser = false;
    } else if (projectFolderIds.length > 1) {
        currentFolderId = null; viewMode = 'project-folders'; projectFolderChooser = true;
    }
    renderNotebook();
});
editFolderButton.addEventListener('click', () => openFolderDialog(currentFolderId));
deleteFolderButton.addEventListener('click', deleteCurrentFolder);
emptyTrashButton.addEventListener('click', emptyTrash);
document.getElementById('move-active-note').addEventListener('click', () => { if (activeNoteId) openMoveItemDialog('note', activeNoteId).catch((error) => console.error('No se pudo abrir el selector de carpeta:', error)); });
moveFolderSearch.addEventListener('input', () => { selectedMoveFolderId = undefined; renderMoveFolderOptions(); });
moveItemForm.addEventListener('submit', (event) => event.preventDefault());
moveItemConfirm.addEventListener('click', confirmMoveItem);
moveItemCancel.addEventListener('click', () => { movingItem = null; moveItemDialog.close(); });
moveItemDialog.addEventListener('close', () => { movingItem = null; selectedMoveFolderId = undefined; moveFolderBrowseId = null; moveFolderSearch.value = ''; });
document.getElementById('delete-note').addEventListener('click', deleteActiveNote);
let notePrintSourceWidth = 0;
let notePrintStickyStyles = [];
document.getElementById('download-note-pdf').addEventListener('click', async () => {
    await flushActiveNote();
    notePrintSourceWidth = noteContentInput.clientWidth;
    window.print();
});
window.addEventListener('beforeprint', () => {
    if (notePrintStickyStyles.length) return;
    const stickies = [...noteContentInput.querySelectorAll('.note-sticky-note[data-note-sticky="true"]')];
    const printableWidth = noteContentInput.getBoundingClientRect().width;
    if (!stickies.length || !notePrintSourceWidth || !printableWidth) return;
    const scale = Math.min(1, printableWidth / notePrintSourceWidth);
    let stickyBottom = 0;
    const editorTop = noteContentInput.getBoundingClientRect().top;
    notePrintStickyStyles = stickies.map((sticky) => {
        const original = { sticky, style: sticky.getAttribute('style') };
        const x = Number.parseFloat(sticky.dataset.noteStickyX);
        const y = Number.parseFloat(sticky.dataset.noteStickyY);
        const width = sticky.getBoundingClientRect().width;
        const height = sticky.getBoundingClientRect().height;
        const top = Number.isFinite(y) ? y : Math.max(0, sticky.getBoundingClientRect().top - editorTop);
        sticky.style.width = `${width * scale}px`;
        sticky.style.height = `${height * scale}px`;
        if (Number.isFinite(x) && Number.isFinite(y)) {
            sticky.style.left = `${x * scale}px`;
            sticky.style.top = `${y * scale}px`;
        }
        stickyBottom = Math.max(stickyBottom, (top + height) * scale + 2);
        return original;
    });
    noteContentInput.style.setProperty('--note-print-sticky-height', `${stickyBottom}px`);
});
window.addEventListener('afterprint', () => {
    notePrintStickyStyles.forEach(({ sticky, style }) => {
        if (!sticky.isConnected) return;
        if (style === null) sticky.removeAttribute('style'); else sticky.setAttribute('style', style);
    });
    notePrintStickyStyles = [];
    noteContentInput.style.removeProperty('--note-print-sticky-height');
    notePrintSourceWidth = 0;
});
document.getElementById('folder-cancel').addEventListener('click', () => folderDialog.close());
folderDeleteCancel.addEventListener('click', () => finishFolderDeleteConfirmation(false));
folderDeleteConfirm.addEventListener('click', () => finishFolderDeleteConfirmation(true));
folderDeleteDialog.addEventListener('close', () => { if (folderDeleteResolver) finishFolderDeleteConfirmation(false); });
document.getElementById('back-to-folder').addEventListener('click', async () => {
    await flushActiveNote(); activeNoteId = null;
    if (projectNotesMode) {
        const stillInProject = projectFolderIds.some((id) => currentFolderId === id || (currentFolderId && folderIsWithin(getFolder(currentFolderId), id)));
        if (!stillInProject) {
            if (projectFolderIds.length > 1) { currentFolderId = null; viewMode = 'project-folders'; projectFolderChooser = true; }
            else { currentFolderId = projectFolderIds[0] || null; viewMode = 'folder'; projectFolderChooser = false; }
        }
    }
    renderNotebook();
});

document.getElementById('create-folder-tag').addEventListener('click', async () => {
    const name = newFolderTagName.value.trim(); if (!name) return;
    const existing = notebook.tags.find((tag) => tag.name.toLocaleLowerCase('es') === name.toLocaleLowerCase('es'));
    const tag = existing || { id: createNotebookId('tag'), name };
    if (!existing) notebook.tags.push(tag);
    selectedFolderTagIds.add(tag.id); newFolderTagName.value = ''; renderFolderTagOptions(); await saveNotebook(); renderNotesFilterTags(); renderNoteTagOptions();
});
newFolderTagName.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') { event.preventDefault(); document.getElementById('create-folder-tag').click(); }
});

folderForm.addEventListener('submit', async (event) => {
    event.preventDefault(); const name = folderNameInput.value.trim(); if (!name) return;
    const color = isValidFolderColor(folderColorInput.value) ? folderColorInput.value : DEFAULT_FOLDER_COLOR; const folder = editingFolderId ? getFolder(editingFolderId) : null;
    if (folder) { folder.name = name; folder.color = color; folder.tagIds = [...selectedFolderTagIds]; folder.updatedAt = Date.now(); }
    else {
        const parentId = viewMode === 'folder' && getFolder(currentFolderId) ? currentFolderId : null;
        notebook.folders.push({ id: createNotebookId('folder'), parentId, name, color, tagIds: [...selectedFolderTagIds], createdAt: Date.now(), updatedAt: Date.now() });
    }
    editingFolderId = null; folderDialog.close(); await saveNotebook(); renderNotebook();
});

folderColorToggle.addEventListener('click', () => {
    folderColorOptions.hidden = !folderColorOptions.hidden;
    folderColorToggle.setAttribute('aria-expanded', String(!folderColorOptions.hidden));
});
document.addEventListener('click', (event) => {
    if (!event.target.closest('.folder-color-field')) { folderColorOptions.hidden = true; folderColorToggle.setAttribute('aria-expanded', 'false'); }
});

noteTitleInput.addEventListener('input', scheduleActiveNoteSave);
noteContentInput.addEventListener('input', (event) => {
    const sticky = event.target.closest?.('[data-note-sticky="true"]');
    if (sticky) fitStickyNoteHeight(sticky);
    scheduleActiveNoteSave();
});
noteContentInput.addEventListener('keydown', (event) => handleQuoteEnter(event, noteContentInput, scheduleActiveNoteSave));
secondaryNoteTitle.addEventListener('input', scheduleSecondaryNoteSave);
secondaryNoteContent.addEventListener('input', (event) => {
    const sticky = event.target.closest?.('[data-note-sticky="true"]');
    if (sticky) fitStickyNoteHeight(sticky);
    scheduleSecondaryNoteSave();
});
secondaryNoteContent.addEventListener('keydown', (event) => handleQuoteEnter(event, secondaryNoteContent, scheduleSecondaryNoteSave));
secondaryNoteContent.addEventListener('paste', (event) => queueInlineImagePaste(event, secondaryNoteContent, getNote(secondaryNoteId), false));
noteTaskLinkToggle.addEventListener('click', () => {
    noteTaskPopover.hidden = !noteTaskPopover.hidden;
    noteTaskLinkToggle.setAttribute('aria-expanded', String(!noteTaskPopover.hidden));
    if (!noteTaskPopover.hidden) {
        noteTaskSearch.value = ''; renderNoteTaskOptions();
        requestAnimationFrame(() => { positionNoteTaskPopover(); noteTaskSearch.focus(); });
    }
});
function positionNoteTaskPopover() {
    if (noteTaskPopover.hidden) return;
    const anchor = noteTaskLinkToggle.getBoundingClientRect();
    const margin = 12;
    const width = Math.max(220, Math.min(360, window.innerWidth - margin * 2));
    const left = Math.max(margin, Math.min(anchor.left, window.innerWidth - width - margin));
    noteTaskPopover.style.width = `${width}px`;
    noteTaskPopover.style.left = `${left}px`;
    noteTaskPopover.style.right = 'auto';
    noteTaskPopover.style.top = `${Math.max(margin, anchor.bottom + 7)}px`;
    const bounds = noteTaskPopover.getBoundingClientRect();
    if (bounds.bottom > window.innerHeight - margin) {
        noteTaskPopover.style.top = `${Math.max(margin, anchor.top - bounds.height - 7)}px`;
    }
}
window.addEventListener('resize', positionNoteTaskPopover);
window.addEventListener('scroll', positionNoteTaskPopover, true);
noteTaskSearch.addEventListener('input', () => { renderNoteTaskOptions(); requestAnimationFrame(positionNoteTaskPopover); });
clearNoteTaskLink.addEventListener('click', async () => {
    await assignTaskToNote(getNote(activeNoteId), '');
    noteTaskPopover.hidden = true; noteTaskLinkToggle.setAttribute('aria-expanded', 'false');
});
document.addEventListener('click', (event) => {
    if (!noteTaskLinkControl.contains(event.target)) {
        noteTaskPopover.hidden = true; noteTaskLinkToggle.setAttribute('aria-expanded', 'false');
        noteTaskPopover.style.removeProperty('top'); noteTaskPopover.style.removeProperty('left'); noteTaskPopover.style.removeProperty('right'); noteTaskPopover.style.removeProperty('width');
    }
});
noteTagsToggle.addEventListener('click', () => {
    noteTagsPopover.hidden = !noteTagsPopover.hidden;
    noteTagsToggle.setAttribute('aria-expanded', String(!noteTagsPopover.hidden));
    if (!noteTagsPopover.hidden) { renderNoteTagOptions(); noteNewTagName.focus(); }
});
noteCreateTagButton.addEventListener('click', async () => {
    const tag = await createNotebookTag(noteNewTagName.value);
    const note = getNote(activeNoteId);
    if (tag && note && !note.tagIds.includes(tag.id)) {
        note.tagIds.push(tag.id); note.updatedAt = Date.now(); noteNewTagName.value = '';
        await saveNotebook(); renderNoteTagOptions(); renderNoteTagChips(note); renderNotesFilterTags();
    }
});
noteNewTagName.addEventListener('keydown', (event) => { if (event.key === 'Enter') { event.preventDefault(); noteCreateTagButton.click(); } });
document.addEventListener('click', (event) => {
    if (!noteTagsControl.contains(event.target)) { noteTagsPopover.hidden = true; noteTagsToggle.setAttribute('aria-expanded', 'false'); }
});
noteCompareToggle.addEventListener('click', () => {
    noteComparePopover.hidden = !noteComparePopover.hidden;
    noteCompareToggle.setAttribute('aria-expanded', String(!noteComparePopover.hidden));
    if (!noteComparePopover.hidden) { noteCompareSearch.value = ''; renderNoteCompareOptions(); noteCompareSearch.focus(); }
});
noteCompareSearch.addEventListener('input', renderNoteCompareOptions);
closeSecondaryNoteButton.addEventListener('click', async () => {
    await flushActiveNote(); secondaryNoteId = null; renderSecondaryNote(); requestAnimationFrame(layoutFormatToolbar);
});
document.addEventListener('click', (event) => {
    if (!noteCompareControl.contains(event.target)) { noteComparePopover.hidden = true; noteCompareToggle.setAttribute('aria-expanded', 'false'); }
});
attachNoteFileButton.addEventListener('click', () => noteAttachmentInput.click());
noteAttachmentInput.addEventListener('change', async () => {
    await attachFilesToActiveNote([...noteAttachmentInput.files]); noteAttachmentInput.value = '';
});
toggleNoteFocusButton.addEventListener('click', () => {
    if (!activeNoteId) return;
    focusMode = !focusMode;
    notesLayout.closest('.notes-app').classList.toggle('is-note-focus', focusMode);
    renderNoteEditor();
});
document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
        if (!noteHighlightPopover.hidden) { event.preventDefault(); closeHighlightPopover(); }
        else if (!noteImageFormatPopover.hidden) { event.preventDefault(); noteImageFormatPopover.hidden = true; noteImageFormatToggle.setAttribute('aria-expanded', 'false'); }
        else if (!folderColorOptions.hidden) { event.preventDefault(); folderColorOptions.hidden = true; folderColorToggle.setAttribute('aria-expanded', 'false'); }
        else if (!notesFilterPopover.hidden) { notesFilterPopover.hidden = true; notesFilterToggle.setAttribute('aria-expanded', 'false'); }
        else if (!noteTaskPopover.hidden) { noteTaskPopover.hidden = true; noteTaskLinkToggle.setAttribute('aria-expanded', 'false'); }
        else if (!noteTagsPopover.hidden) { noteTagsPopover.hidden = true; noteTagsToggle.setAttribute('aria-expanded', 'false'); }
        else if (!noteComparePopover.hidden) { noteComparePopover.hidden = true; noteCompareToggle.setAttribute('aria-expanded', 'false'); }
        else if (focusMode) { focusMode = false; renderNotebook(); }
    }
});
formatOverflowToggle.addEventListener('click', () => {
    formatOverflowMenu.hidden = !formatOverflowMenu.hidden;
    formatOverflowToggle.setAttribute('aria-expanded', String(!formatOverflowMenu.hidden));
});
document.addEventListener('click', (event) => {
    if (!formatToolbar.contains(event.target) && !noteHighlightPopover.contains(event.target)) { formatOverflowMenu.hidden = true; formatOverflowToggle.setAttribute('aria-expanded', 'false'); }
    if (!noteHighlightToggle.closest('.note-highlight-control').contains(event.target) && !noteHighlightPopover.contains(event.target)) closeHighlightPopover();
});
formatOverflowMenu.addEventListener('click', (event) => {
    if (event.target.closest('.format-button')) { formatOverflowMenu.hidden = true; formatOverflowToggle.setAttribute('aria-expanded', 'false'); }
});
document.querySelectorAll('[data-editor-command]').forEach((button) => { button.addEventListener('mousedown', (event) => event.preventDefault()); button.addEventListener('click', () => executeEditorCommand(button.dataset.editorCommand)); });
document.querySelectorAll('[data-editor-block]').forEach((button) => { button.addEventListener('mousedown', (event) => event.preventDefault()); button.addEventListener('click', () => executeEditorCommand('formatBlock', button.dataset.editorBlock)); });
document.querySelectorAll('[data-editor-action]').forEach((button) => {
    button.addEventListener('mousedown', (event) => {
        event.preventDefault();
        if (['highlight', 'remove-highlight'].includes(button.dataset.editorAction)) saveHighlightSelection();
    });
    button.addEventListener('click', () => {
        if (button.dataset.editorAction === 'highlight') applySelectionHighlight(noteHighlightColor.value);
        else if (button.dataset.editorAction === 'remove-highlight') {
            const range = savedHighlightSelection || getLiveHighlightSelection();
            if (range) applySelectionHighlight('transparent', range);
            savedHighlightSelection = null;
        }
        else if (button.dataset.editorAction === 'link') insertEditorLink();
    });
});
noteHighlightToggle.addEventListener('mousedown', (event) => event.preventDefault());
noteHighlightToggle.addEventListener('click', toggleHighlightPopover);
noteHighlightRemove.addEventListener('mousedown', (event) => event.preventDefault());
noteHighlightRemove.addEventListener('click', () => {
    const liveRange = getLiveHighlightSelection();
    const range = liveRange && !liveRange.collapsed ? liveRange : (savedHighlightSelection || liveRange);
    if (range) applySelectionHighlight('transparent', range);
    savedHighlightSelection = null;
    closeHighlightPopover();
});
document.querySelectorAll('[data-highlight-color]').forEach((button) => {
    button.addEventListener('mousedown', (event) => event.preventDefault());
    button.addEventListener('click', () => chooseHighlightColor(button.dataset.highlightColor));
});
syncHighlightColorState();
document.querySelectorAll('[data-font-size-change]').forEach((button) => {
    button.addEventListener('mousedown', (event) => event.preventDefault());
    button.addEventListener('click', () => changeSelectedFontSize(Number(button.dataset.fontSizeChange)));
});
noteHighlightColor.addEventListener('pointerdown', saveHighlightSelection);
noteHighlightColor.addEventListener('change', () => {
    syncHighlightColorState();
    if (savedHighlightSelection && !savedHighlightSelection.collapsed) {
        applySelectionHighlight(noteHighlightColor.value, savedHighlightSelection);
    }
    savedHighlightSelection = null;
    closeHighlightPopover();
});
document.addEventListener('selectionchange', updateFormatButtonStates);
function getEditorSelectionRange(editor) {
    const selection = window.getSelection();
    if (selection?.rangeCount && editor.contains(selection.anchorNode) && editor.contains(selection.focusNode)) return selection.getRangeAt(0).cloneRange();
    const range = document.createRange(); range.selectNodeContents(editor); range.collapse(false); return range;
}

function setEditorSelectionRange(editor, range) {
    editor.focus();
    const selection = window.getSelection(); selection.removeAllRanges(); selection.addRange(range);
}

function refreshSelectedImageControls() {
    const wasHidden = noteImageFormatControl.hidden;
    const valid = selectedNoteImage && noteContentInput.contains(selectedNoteImage);
    noteContentInput.querySelectorAll('.note-inline-image.is-selected').forEach((image) => image.classList.remove('is-selected'));
    noteImageFormatControl.hidden = !valid;
    if (!valid) {
        noteImageFormatPopover.hidden = true;
        noteImageFormatToggle.setAttribute('aria-expanded', 'false');
        noteImageFormatToggle.setAttribute('aria-pressed', 'false');
        if (!wasHidden) requestAnimationFrame(layoutFormatToolbar);
        return;
    }
    selectedNoteImage.classList.add('is-selected');
    noteImageFormatToggle.setAttribute('aria-pressed', 'true');
    noteImageFormatPopover.querySelectorAll('[data-image-layout]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.imageLayout === (selectedNoteImage.dataset.noteImageLayout || 'inline'))));
    noteImageSize.value = ['small', 'medium', 'large', 'wide'].includes(selectedNoteImage.dataset.noteImageSize) ? selectedNoteImage.dataset.noteImageSize : 'medium';
    if (wasHidden) requestAnimationFrame(layoutFormatToolbar);
}

async function pasteInlineImages(event, editor, note, isPrimary) {
    if (!note) return;
    event.preventDefault();
    const clipboard = event.clipboardData;
    const imageFiles = [];
    for (const item of [...(clipboard?.items || [])]) {
        if (item.kind !== 'file' || !item.type.startsWith('image/')) continue;
        const file = item.getAsFile(); if (file) imageFiles.push(file);
    }
    if (!imageFiles.length) {
        for (const file of [...(clipboard?.files || [])]) if (file.type.startsWith('image/')) imageFiles.push(file);
    }

    const pastedHtml = clipboard?.getData('text/html') || '';
    const pastedText = clipboard?.getData('text/plain') || '';
    const initialRange = getEditorSelectionRange(editor);
    setEditorSelectionRange(editor, initialRange);
    if (pastedHtml) document.execCommand('insertHTML', false, sanitizeRichHtml(pastedHtml));
    else if (pastedText) document.execCommand('insertHTML', false, plainTextToHtml(pastedText));

    let range = getEditorSelectionRange(editor);
    note.attachments = Array.isArray(note.attachments) ? note.attachments : [];
    for (let index = 0; index < imageFiles.length; index++) {
        const file = imageFiles[index];
        const id = createNotebookId('attachment');
        const name = file.name || `Imagen ${index + 1}`;
        const type = file.type || 'image/png';
        try {
            await storeNoteAttachment({ id, name, type, size: file.size, blob: file, addedAt: Date.now() });
            const currentId = isPrimary ? activeNoteId : secondaryNoteId;
            if (currentId !== note.id) { await deleteNoteAttachment(id); continue; }
            if (!editor.contains(range.startContainer)) { range = document.createRange(); range.selectNodeContents(editor); range.collapse(false); }
            note.attachments.push({ id, name, type, size: file.size, addedAt: Date.now(), inline: true });
            const image = document.createElement('img');
            image.className = 'note-inline-image'; image.dataset.noteAttachmentId = id;
            image.dataset.noteImageLayout = 'inline'; image.dataset.noteImageSize = 'medium';
            image.alt = name; image.draggable = true; image.src = URL.createObjectURL(file);
            const urls = inlineImageUrls.get(editor) || []; urls.push(image.src); inlineImageUrls.set(editor, urls);
            range.deleteContents(); range.insertNode(image);
            range = document.createRange(); range.setStartAfter(image); range.collapse(true);
            setEditorSelectionRange(editor, range);
            range = getEditorSelectionRange(editor);
            if (isPrimary) selectedNoteImage = image;
        } catch (_error) {
            note.attachments = note.attachments.filter((item) => item.id !== id);
            await deleteNoteAttachment(id);
            noteSaveStatus.textContent = 'No se pudo pegar la imagen'; noteSaveStatus.dataset.state = 'error';
        }
    }
    if (isPrimary) { refreshSelectedImageControls(); scheduleActiveNoteSave(); }
    else scheduleSecondaryNoteSave();
}

function queueInlineImagePaste(event, editor, note, isPrimary) {
    const operation = pasteInlineImages(event, editor, note, isPrimary);
    pendingInlineImagePaste = Promise.all([pendingInlineImagePaste.catch(() => {}), operation.catch(() => {})]).then(() => {});
    return operation;
}

noteContentInput.addEventListener('paste', (event) => queueInlineImagePaste(event, noteContentInput, getNote(activeNoteId), true));
noteContentInput.addEventListener('click', (event) => {
    const image = event.target.closest?.('img[data-note-attachment-id]');
    selectedNoteImage = image && noteContentInput.contains(image) ? image : null;
    refreshSelectedImageControls();
});
noteImageFormatToggle.addEventListener('mousedown', (event) => event.preventDefault());
noteImageFormatToggle.addEventListener('click', () => {
    if (!selectedNoteImage || !noteContentInput.contains(selectedNoteImage)) return;
    noteImageFormatPopover.hidden = !noteImageFormatPopover.hidden;
    noteImageFormatToggle.setAttribute('aria-expanded', String(!noteImageFormatPopover.hidden));
    refreshSelectedImageControls();
});
noteImageFormatPopover.querySelectorAll('[data-image-layout]').forEach((button) => {
    button.addEventListener('mousedown', (event) => event.preventDefault());
    button.addEventListener('click', () => {
        if (!selectedNoteImage || !noteContentInput.contains(selectedNoteImage)) return;
        selectedNoteImage.dataset.noteImageLayout = button.dataset.imageLayout;
        refreshSelectedImageControls(); scheduleActiveNoteSave();
    });
});
noteImageSize.addEventListener('change', () => {
    if (!selectedNoteImage || !noteContentInput.contains(selectedNoteImage)) return;
    selectedNoteImage.dataset.noteImageSize = noteImageSize.value; scheduleActiveNoteSave();
});
document.addEventListener('click', (event) => {
    if (!noteImageFormatControl.contains(event.target)) { noteImageFormatPopover.hidden = true; noteImageFormatToggle.setAttribute('aria-expanded', 'false'); }
});

function insertDroppedPlainText(editor, text, clientX, clientY) {
    let range = document.caretRangeFromPoint?.(clientX, clientY);
    if (!range && document.caretPositionFromPoint) {
        const position = document.caretPositionFromPoint(clientX, clientY);
        if (position) { range = document.createRange(); range.setStart(position.offsetNode, position.offset); range.collapse(true); }
    }
    if (!range || !editor.contains(range.startContainer)) { range = document.createRange(); range.selectNodeContents(editor); range.collapse(false); }
    range.deleteContents();
    const fragment = document.createDocumentFragment();
    const lines = text.replace(/\r/g, '').split('\n');
    lines.forEach((line, index) => {
        if (line) fragment.append(document.createTextNode(line));
        if (index < lines.length - 1) fragment.append(document.createElement('br'));
    });
    const last = fragment.lastChild;
    range.insertNode(fragment);
    const caret = document.createRange();
    if (last?.parentNode) caret.setStartAfter(last); else caret.setStart(editor, editor.childNodes.length);
    caret.collapse(true); setEditorSelectionRange(editor, caret);
}

function createQuickNoteSticky(text) {
    const sticky = document.createElement('span');
    sticky.className = 'note-sticky-note';
    sticky.setAttribute('data-note-sticky', 'true');
    sticky.setAttribute('data-note-sticky-collapsed', 'false');
    sticky.setAttribute('data-note-sticky-color', 'yellow');
    sticky.setAttribute('contenteditable', 'false');
    const content = document.createElement('span');
    content.className = 'note-sticky-text';
    content.setAttribute('contenteditable', 'true');
    content.spellcheck = true;
    content.innerHTML = plainTextToHtml(text);
    sticky.append(createStickyChrome(false), content);
    return sticky;
}

function fitStickyNoteHeight(sticky) {
    if (!sticky?.isConnected || sticky.dataset.noteStickyCollapsed === 'true') return;
    const text = sticky.querySelector('.note-sticky-text');
    const header = sticky.querySelector('.note-sticky-header');
    if (!text || !header) return;
    const style = getComputedStyle(sticky);
    const available = sticky.clientHeight - header.offsetHeight - (parseFloat(style.paddingTop) || 0) - (parseFloat(style.paddingBottom) || 0);
    const overflow = text.scrollHeight - available;
    if (overflow > 1) sticky.style.height = `${Math.min(4000, sticky.offsetHeight + overflow + 4)}px`;
}

function getQuickNoteDropRange(editor, clientX, clientY) {
    let range = Number.isFinite(clientX) && Number.isFinite(clientY) ? document.caretRangeFromPoint?.(clientX, clientY) : null;
    if (!range && Number.isFinite(clientX) && Number.isFinite(clientY) && document.caretPositionFromPoint) {
        const position = document.caretPositionFromPoint(clientX, clientY);
        if (position) { range = document.createRange(); range.setStart(position.offsetNode, position.offset); range.collapse(true); }
    }
    if (range && editor.contains(range.startContainer)) {
        const sticky = (range.startContainer.nodeType === Node.ELEMENT_NODE ? range.startContainer : range.startContainer.parentElement)?.closest('[data-note-sticky="true"], [data-note-sticky-placeholder="true"]');
        if (sticky && editor.contains(sticky)) {
            range = document.createRange();
            const midpoint = sticky.getBoundingClientRect().left + sticky.getBoundingClientRect().width / 2;
            range.setStartBefore(sticky);
            if (clientX >= midpoint) range.setStartAfter(sticky);
            range.collapse(true);
        }
        return range;
    }

    range = document.createRange();
    range.selectNodeContents(editor);
    const bounds = editor.getBoundingClientRect();
    range.collapse(Number.isFinite(clientY) && clientY < bounds.top + bounds.height / 2);
    return range;
}

function isStickyDropOverContent(editor, clientX, clientY) {
    const hit = document.elementFromPoint(clientX, clientY);
    if (!hit || !editor.contains(hit) || hit.closest('[data-note-sticky="true"]')) return false;
    const image = hit.closest('img[data-note-attachment-id]');
    if (image && editor.contains(image)) {
        const rect = image.getBoundingClientRect();
        return clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom;
    }
    let range = document.caretRangeFromPoint?.(clientX, clientY);
    if (!range && document.caretPositionFromPoint) {
        const position = document.caretPositionFromPoint(clientX, clientY);
        if (position) { range = document.createRange(); range.setStart(position.offsetNode, position.offset); range.collapse(true); }
    }
    if (!range || !editor.contains(range.startContainer) || range.startContainer.nodeType !== Node.TEXT_NODE) return false;
    const text = range.startContainer.nodeValue || '';
    const offset = Math.min(text.length - 1, Math.max(0, range.startOffset));
    const candidates = [offset, offset - 1, offset + 1];
    for (const index of candidates) {
        if (index < 0 || index >= text.length || !text[index].trim()) continue;
        const characterRange = document.createRange();
        characterRange.setStart(range.startContainer, index); characterRange.setEnd(range.startContainer, index + 1);
        const rect = characterRange.getBoundingClientRect();
        if (rect.width && rect.height && clientX >= rect.left - 3 && clientX <= rect.right + 3 && clientY >= rect.top - 2 && clientY <= rect.bottom + 2) return true;
    }
    return false;
}

async function insertQuickNoteSticky(text, editor, isPrimary, clientX, clientY) {
    if (!text.trim() || !editor || (isPrimary ? !activeNoteId : !secondaryNoteId)) return false;
    const range = getQuickNoteDropRange(editor, clientX, clientY);
    const sticky = createQuickNoteSticky(text);
    range.insertNode(sticky);
    fitStickyNoteHeight(sticky);
    const caret = document.createRange(); caret.setStartAfter(sticky); caret.collapse(true);
    setEditorSelectionRange(editor, caret);
    if (isPrimary) scheduleActiveNoteSave(); else scheduleSecondaryNoteSave();
    try {
        const saved = await (isPrimary ? flushActiveNote() : flushSecondaryNote());
        if (!saved) return false;
        if (projectNotesMode && window.parent !== window) window.parent.postMessage({ type: 'WORKSPACE_QUICK_NOTE_DROPPED', text }, location.origin);
        return true;
    } catch (_error) {
        return false;
    }
}

const quickNoteWidgetDialog = document.getElementById('quick-note-widget-dialog');
const quickNoteWidgetOptions = document.getElementById('quick-note-widget-options');
const quickNoteWidgetStatus = document.getElementById('quick-note-widget-status');
let quickNoteWidgetSourceWindow = null;
function openQuickNoteWidgetPicker(text, sourceWindow) {
    quickNoteWidgetSourceWindow = sourceWindow;
    quickNoteWidgetOptions.replaceChildren();
    quickNoteWidgetStatus.textContent = '';
    const availableNotes = notebook.notes.filter((note) => !note.deletedAt).sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));
    if (!availableNotes.length) {
        const empty = document.createElement('p'); empty.className = 'quick-note-widget-empty'; empty.textContent = 'Todavía no hay notas disponibles.'; quickNoteWidgetOptions.append(empty);
    }
    availableNotes.forEach((note) => {
        const button = document.createElement('button'); button.type = 'button'; button.className = 'quick-note-widget-option';
        const title = document.createElement('strong'); title.textContent = note.title || 'Sin título';
        const location = document.createElement('small'); location.textContent = getFolderPath(note.folderId).map((folder) => folder.name).join(' › ') || 'Recientes';
        button.append(title, location);
        button.addEventListener('click', async () => {
            quickNoteWidgetOptions.querySelectorAll('button').forEach((item) => { item.disabled = true; });
            quickNoteWidgetStatus.textContent = 'Moviendo nota rápida…';
            try {
                if (activeNoteId) await flushActiveNote();
                if (activeNoteId === note.id) {
                    const inserted = await insertQuickNoteSticky(text, noteContentInput, true, NaN, NaN);
                    if (!inserted || !await flushActiveNote()) throw new Error('No se pudo guardar el sticky note.');
                } else {
                    const current = note.contentFormat === 'html' ? sanitizeRichHtml(note.content) : plainTextToHtml(note.content);
                    const content = document.createElement('div'); content.innerHTML = current;
                    content.append(createQuickNoteSticky(text));
                    note.content = sanitizeRichHtml(content.innerHTML);
                    note.contentFormat = 'html'; note.updatedAt = Date.now();
                    await saveNotebook();
                    renderNotebook();
                }
                quickNoteWidgetSourceWindow?.postMessage({ type: 'NOTES_WIDGET_QUICK_NOTE_MOVED' }, location.origin);
                quickNoteWidgetDialog.close();
            } catch (error) {
                quickNoteWidgetStatus.textContent = error.message || 'No se pudo mover la nota rápida.';
                quickNoteWidgetOptions.querySelectorAll('button').forEach((item) => { item.disabled = false; });
            }
        });
        quickNoteWidgetOptions.append(button);
    });
    quickNoteWidgetDialog.showModal();
}
const notesWidgetsFrame = document.querySelector('.notes-widgets-frame');
window.addEventListener('message', (event) => {
    if (event.source !== notesWidgetsFrame?.contentWindow || event.data?.type !== 'NOTES_WIDGET_MOVE_QUICK_NOTE') return;
    const text = typeof event.data.text === 'string' ? event.data.text.trim() : '';
    if (!text) return;
    openQuickNoteWidgetPicker(text, event.source);
});
document.getElementById('quick-note-widget-cancel').addEventListener('click', () => quickNoteWidgetDialog.close());
quickNoteWidgetDialog.addEventListener('click', (event) => { if (event.target === quickNoteWidgetDialog) quickNoteWidgetDialog.close(); });

async function handleWorkspaceQuickNoteMessage(event) {
    if (event.source !== window.parent || window.parent === window) return;
    if (!projectNotesMode || event.data?.type !== 'WORKSPACE_INSERT_QUICK_NOTE') return;
    const text = typeof event.data.text === 'string' ? event.data.text : '';
    if (!text.trim()) {
        window.parent.postMessage({ type: 'WORKSPACE_QUICK_NOTE_REJECTED' }, location.origin);
        return;
    }
    if (!activeNoteId) {
        window.parent.postMessage({ type: 'WORKSPACE_QUICK_NOTE_REJECTED' }, location.origin);
        return;
    }
    const x = Number.isFinite(event.data.clientX) ? event.data.clientX : NaN;
    const y = Number.isFinite(event.data.clientY) ? event.data.clientY : NaN;
    const secondaryRect = secondaryNotePane.getBoundingClientRect();
    const inSecondary = secondaryNoteId && !secondaryNotePane.hidden && x >= secondaryRect.left && x <= secondaryRect.right && y >= secondaryRect.top && y <= secondaryRect.bottom;
    const editor = inSecondary ? secondaryNoteContent : noteContentInput;
    const inserted = await insertQuickNoteSticky(text, editor, !inSecondary, x, y);
    if (!inserted) window.parent.postMessage({ type: 'WORKSPACE_QUICK_NOTE_REJECTED' }, location.origin);
}
window.addEventListener('message', handleWorkspaceQuickNoteMessage);

function handleScratchTextDrop(event, editor, isPrimary) {
    const data = event.dataTransfer;
    if (!data) return false;
    const types = [...data.types];
    if (types.includes('application/x-newtab-quick-note')) {
        const text = data.getData('application/x-newtab-quick-note');
        if (!text.trim()) return false;
        event.preventDefault();
        insertQuickNoteSticky(text, editor, isPrimary, event.clientX, event.clientY).catch(() => {});
        return true;
    }
    if (!types.includes('application/x-newtab-scratchpad')) return false;
    const text = data.getData('application/x-newtab-scratchpad');
    if (!text) return false;
    event.preventDefault();
    insertDroppedPlainText(editor, text, event.clientX, event.clientY);
    if (isPrimary) scheduleActiveNoteSave(); else scheduleSecondaryNoteSave();
    if (projectNotesMode && window.parent !== window) window.parent.postMessage({ type: 'WORKSPACE_SCRATCHPAD_DROPPED', text }, location.origin);
    return true;
}

noteContentInput.addEventListener('dragstart', (event) => {
    const image = event.target.closest?.('img[data-note-attachment-id]');
    if (!image || !noteContentInput.contains(image)) return;
    draggingNoteImage = image;
    if (event.dataTransfer) { event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', 'nota-imagen'); }
});
noteContentInput.addEventListener('dragover', (event) => { if (draggingNoteImage || [...(event.dataTransfer?.types || [])].some((type) => ['application/x-newtab-scratchpad', 'application/x-newtab-quick-note'].includes(type))) { event.preventDefault(); if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'; } });
noteContentInput.addEventListener('drop', (event) => {
    if (handleScratchTextDrop(event, noteContentInput, true)) return;
    if (!draggingNoteImage) return;
    event.preventDefault();
    let range = document.caretRangeFromPoint?.(event.clientX, event.clientY);
    if (!range && document.caretPositionFromPoint) {
        const position = document.caretPositionFromPoint(event.clientX, event.clientY);
        if (position) { range = document.createRange(); range.setStart(position.offsetNode, position.offset); range.collapse(true); }
    }
    if (!range || !noteContentInput.contains(range.startContainer) || draggingNoteImage.contains(range.startContainer)) {
        range = document.createRange(); range.selectNodeContents(noteContentInput); range.collapse(false);
    }
    range.insertNode(draggingNoteImage);
    range = document.createRange(); range.setStartAfter(draggingNoteImage); range.collapse(true);
    setEditorSelectionRange(noteContentInput, range);
    selectedNoteImage = draggingNoteImage; draggingNoteImage = null;
    refreshSelectedImageControls(); scheduleActiveNoteSave();
});
noteContentInput.addEventListener('dragend', () => { draggingNoteImage = null; });
secondaryNoteContent.addEventListener('dragover', (event) => { if ([...(event.dataTransfer?.types || [])].some((type) => ['application/x-newtab-scratchpad', 'application/x-newtab-quick-note'].includes(type))) { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; } });
secondaryNoteContent.addEventListener('drop', (event) => { handleScratchTextDrop(event, secondaryNoteContent, false); });
let stickyResizeStart = null;
function trackStickyResizeStart(event, editor, isPrimary) {
    if (event.target.closest?.('[data-note-sticky-drag="true"]')) return;
    const sticky = event.target.closest?.('[data-note-sticky="true"]');
    if (!sticky || !editor.contains(sticky)) return;
    stickyResizeStart = { sticky, width: sticky.offsetWidth, height: sticky.offsetHeight, isPrimary };
}
function saveStickyResize(event, editor, isPrimary) {
    const current = stickyResizeStart;
    stickyResizeStart = null;
    if (!current || current.isPrimary !== isPrimary || !editor.contains(current.sticky)) return;
    fitStickyNoteHeight(current.sticky);
    if (current.width === current.sticky.offsetWidth && current.height === current.sticky.offsetHeight) return;
    if (isPrimary) scheduleActiveNoteSave(); else scheduleSecondaryNoteSave();
}
noteContentInput.addEventListener('pointerdown', (event) => trackStickyResizeStart(event, noteContentInput, true));
secondaryNoteContent.addEventListener('pointerdown', (event) => trackStickyResizeStart(event, secondaryNoteContent, false));
noteContentInput.addEventListener('pointerup', (event) => saveStickyResize(event, noteContentInput, true));
secondaryNoteContent.addEventListener('pointerup', (event) => saveStickyResize(event, secondaryNoteContent, false));
function toggleQuickNoteSticky(event, editor, isPrimary) {
    const button = event.target.closest('[data-note-sticky-toggle]');
    if (!button || !editor.contains(button)) return;
    event.preventDefault();
    event.stopPropagation();
    const sticky = button.closest('[data-note-sticky="true"]');
    const collapsed = sticky.getAttribute('data-note-sticky-collapsed') !== 'true';
    sticky.setAttribute('data-note-sticky-collapsed', String(collapsed));
    button.innerHTML = collapsed ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 14 5-5 5 5"/></svg>';
    button.setAttribute('aria-expanded', String(!collapsed));
    button.setAttribute('aria-label', `${collapsed ? 'Expandir' : 'Colapsar'} nota rápida`);
    button.title = button.getAttribute('aria-label');
    if (isPrimary) scheduleActiveNoteSave(); else scheduleSecondaryNoteSave();
}
function showStickyTools(sticky, editor, isPrimary) {
    activeStickyForTools = { sticky, editor, isPrimary };
    stickyNoteTools.hidden = false;
    const rect = sticky.getBoundingClientRect();
    const popupRect = stickyNoteTools.getBoundingClientRect();
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - popupRect.width - 8);
    const top = rect.top - popupRect.height - 8 >= 8 ? rect.top - popupRect.height - 8 : Math.min(window.innerHeight - popupRect.height - 8, rect.bottom + 8);
    stickyNoteTools.style.left = `${left}px`;
    stickyNoteTools.style.top = `${Math.max(8, top)}px`;
    stickyNoteTools.querySelectorAll('[data-sticky-color]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.stickyColor === sticky.dataset.noteStickyColor)));
}
function hideStickyTools() {
    stickyNoteTools.hidden = true;
    activeStickyForTools = null;
}
function handleStickyClick(event, editor, isPrimary) {
    toggleQuickNoteSticky(event, editor, isPrimary);
    const sticky = event.target.closest?.('[data-note-sticky="true"]');
    if (sticky && editor.contains(sticky)) showStickyTools(sticky, editor, isPrimary);
    else if (activeStickyForTools?.editor === editor) hideStickyTools();
}
noteContentInput.addEventListener('click', (event) => handleStickyClick(event, noteContentInput, true));
secondaryNoteContent.addEventListener('click', (event) => handleStickyClick(event, secondaryNoteContent, false));
stickyNoteTools.addEventListener('pointerdown', (event) => event.preventDefault());
stickyNoteTools.addEventListener('click', (event) => {
    if (!activeStickyForTools) return;
    const { sticky, isPrimary } = activeStickyForTools;
    const colorButton = event.target.closest('[data-sticky-color]');
    if (colorButton && sticky.isConnected) {
        sticky.dataset.noteStickyColor = colorButton.dataset.stickyColor;
        stickyNoteTools.querySelectorAll('[data-sticky-color]').forEach((button) => button.setAttribute('aria-pressed', String(button === colorButton)));
        if (isPrimary) scheduleActiveNoteSave(); else scheduleSecondaryNoteSave();
        return;
    }
    if (event.target.closest('[data-sticky-action="delete"]')) {
        sticky.remove();
        if (isPrimary) scheduleActiveNoteSave(); else scheduleSecondaryNoteSave();
        hideStickyTools();
    }
});
function deleteSelectedStickyWithKey(event, editor, isPrimary) {
    if (!activeStickyForTools || activeStickyForTools.editor !== editor || !activeStickyForTools.sticky.isConnected) return;
    if (!['Enter', 'Delete', 'Backspace'].includes(event.key)) return;
    // Keep Enter/Delete available for editing the sticky text. These shortcuts
    // remove the sticky only while focus is on the sticky itself or its controls.
    if (!activeStickyForTools.sticky.contains(event.target)) return;
    if (event.target.closest?.('.note-sticky-text')) return;
    event.preventDefault();
    event.stopPropagation();
    activeStickyForTools.sticky.remove();
    hideStickyTools();
    if (isPrimary) scheduleActiveNoteSave(); else scheduleSecondaryNoteSave();
}
noteContentInput.addEventListener('keydown', (event) => deleteSelectedStickyWithKey(event, noteContentInput, true), true);
secondaryNoteContent.addEventListener('keydown', (event) => deleteSelectedStickyWithKey(event, secondaryNoteContent, false), true);
document.addEventListener('pointerdown', (event) => {
    if (stickyNoteTools.hidden || stickyNoteTools.contains(event.target) || event.target.closest?.('[data-note-sticky="true"]') || event.target.closest?.('.format-toolbar')) return;
    hideStickyTools();
});
window.addEventListener('resize', () => { if (activeStickyForTools?.sticky?.isConnected) showStickyTools(activeStickyForTools.sticky, activeStickyForTools.editor, activeStickyForTools.isPrimary); });
function beginStickyMove(event, editor, isPrimary) {
    const handle = event.target.closest?.('[data-note-sticky-drag="true"]');
    const sticky = handle?.closest('[data-note-sticky="true"]');
    if (!handle || !sticky || !editor.contains(sticky) || (event.button !== undefined && event.button !== 0)) return;
    event.preventDefault();
    event.stopPropagation();
    const rect = sticky.getBoundingClientRect();
    draggingQuickNoteSticky = {
        sticky, sourceEditor: editor, sourceIsPrimary: isPrimary,
        sourceParent: sticky.parentElement, sourceNextSibling: sticky.nextSibling,
        pointerId: event.pointerId, offsetX: event.clientX - rect.left,
        offsetY: event.clientY - rect.top, originalStyle: sticky.getAttribute('style'), handle
    };
    sticky.style.position = 'fixed';
    sticky.style.left = `${rect.left}px`;
    sticky.style.top = `${rect.top}px`;
    sticky.style.width = `${rect.width}px`;
    sticky.style.height = `${rect.height}px`;
    sticky.style.maxWidth = 'none';
    sticky.style.maxHeight = 'none';
    sticky.style.margin = '0';
    sticky.style.transform = 'rotate(-.7deg)';
    sticky.style.zIndex = '9999';
    sticky.style.pointerEvents = 'none';
    sticky.classList.add('is-being-dragged');
    document.body.append(sticky);
    document.documentElement.classList.add('is-moving-sticky-note');
    hideStickyTools();
    try { handle.setPointerCapture(event.pointerId); } catch (_error) {}
}

function finishStickyMove(event, canceled = false) {
    const drag = draggingQuickNoteSticky;
    if (!drag || (event.pointerId !== undefined && drag.pointerId !== event.pointerId)) return;
    draggingQuickNoteSticky = null;
    document.documentElement.classList.remove('is-moving-sticky-note');
    const target = !canceled ? document.elementFromPoint(event.clientX, event.clientY)?.closest?.('.note-content-input') : null;
    const editor = target === noteContentInput || target === secondaryNoteContent ? target : null;
    if (editor && editor.isConnected) {
        const wrapsContent = isStickyDropOverContent(editor, event.clientX, event.clientY);
        const bounds = editor.getBoundingClientRect();
        const stickyCenterX = event.clientX - drag.offsetX + drag.sticky.offsetWidth / 2 - bounds.left;
        const align = stickyCenterX > editor.clientWidth / 2 ? 'right' : 'left';
        if (drag.originalStyle === null) drag.sticky.removeAttribute('style');
        else drag.sticky.setAttribute('style', drag.originalStyle);
        drag.sticky.classList.remove('is-being-dragged');
        drag.sticky.removeAttribute('data-note-sticky-x'); drag.sticky.removeAttribute('data-note-sticky-y');
        drag.sticky.style.removeProperty('position'); drag.sticky.style.removeProperty('left'); drag.sticky.style.removeProperty('top');
        drag.sticky.style.removeProperty('right'); drag.sticky.style.removeProperty('bottom');
        drag.sticky.style.removeProperty('max-width'); drag.sticky.style.removeProperty('z-index');
        drag.sticky.style.removeProperty('pointer-events');
        if (wrapsContent) {
            drag.sticky.dataset.noteStickyLayout = 'wrap'; drag.sticky.dataset.noteStickyAlign = align;
            delete drag.sticky.dataset.noteStickyX; delete drag.sticky.dataset.noteStickyY;
            getQuickNoteDropRange(editor, event.clientX, event.clientY).insertNode(drag.sticky);
        } else {
            const x = Math.max(0, Math.min(Math.max(0, editor.clientWidth - drag.sticky.offsetWidth), event.clientX - bounds.left + editor.scrollLeft - drag.offsetX));
            const y = Math.max(0, event.clientY - bounds.top + editor.scrollTop - drag.offsetY);
            drag.sticky.dataset.noteStickyLayout = 'free'; drag.sticky.dataset.noteStickyX = String(x); drag.sticky.dataset.noteStickyY = String(y);
            delete drag.sticky.dataset.noteStickyAlign;
            drag.sticky.style.position = 'absolute'; drag.sticky.style.left = `${x}px`; drag.sticky.style.top = `${y}px`;
            editor.append(drag.sticky);
        }
        fitStickyNoteHeight(drag.sticky);
        const isPrimary = editor === noteContentInput;
        if (drag.sourceIsPrimary) scheduleActiveNoteSave(); else scheduleSecondaryNoteSave();
        if (isPrimary !== drag.sourceIsPrimary) {
            if (isPrimary) scheduleActiveNoteSave(); else scheduleSecondaryNoteSave();
        }
        showStickyTools(drag.sticky, editor, isPrimary);
    } else {
        if (drag.originalStyle === null) drag.sticky.removeAttribute('style');
        else drag.sticky.setAttribute('style', drag.originalStyle);
        drag.sticky.classList.remove('is-being-dragged');
        if (drag.sourceParent?.isConnected) drag.sourceParent.insertBefore(drag.sticky, drag.sourceNextSibling?.parentNode === drag.sourceParent ? drag.sourceNextSibling : null);
        showStickyTools(drag.sticky, drag.sourceEditor, drag.sourceIsPrimary);
    }
}

noteContentInput.addEventListener('pointerdown', (event) => {
    if (!event.target.closest?.('[data-note-sticky="true"]')) ensureStickyOnlyCaret(noteContentInput);
});
noteContentInput.addEventListener('pointerdown', (event) => beginStickyMove(event, noteContentInput, true));
secondaryNoteContent.addEventListener('pointerdown', (event) => beginStickyMove(event, secondaryNoteContent, false));
document.addEventListener('pointermove', (event) => {
    const drag = draggingQuickNoteSticky;
    if (!drag || event.pointerId !== drag.pointerId) return;
    drag.sticky.style.left = `${event.clientX - drag.offsetX}px`;
    drag.sticky.style.top = `${event.clientY - drag.offsetY}px`;
});
document.addEventListener('pointerup', (event) => finishStickyMove(event));
document.addEventListener('pointercancel', (event) => finishStickyMove(event, true));
window.addEventListener('pagehide', () => { flushActiveNote(); });
window.addEventListener('storage', (event) => { if (event.key === 'mistareas' && activeNoteId) renderNoteTaskOptions(); });

function normalizeNotebook(saved) {
    const folders = Array.isArray(saved?.folders) ? saved.folders : [];
    const notes = Array.isArray(saved?.notes) ? saved.notes : [];
    const tags = Array.isArray(saved?.tags) ? saved.tags : [];
    return {
        folders: folders.filter((folder) => folder && typeof folder.id === 'string' && typeof folder.name === 'string').map((folder) => ({ ...folder, parentId: folder.parentId || null, color: isValidFolderColor(folder.color) ? folder.color : DEFAULT_FOLDER_COLOR, tagIds: Array.isArray(folder.tagIds) ? folder.tagIds : [], createdAt: folder.createdAt || folder.updatedAt || Date.now(), updatedAt: folder.updatedAt || folder.createdAt || Date.now() })),
        notes: notes.filter((note) => note && typeof note.id === 'string').map((note) => ({ ...note, folderId: note.folderId || null, title: typeof note.title === 'string' ? note.title : 'Sin título', content: typeof note.content === 'string' ? note.content : '', createdAt: note.createdAt || note.updatedAt || Date.now(), updatedAt: note.updatedAt || note.createdAt || Date.now(), pinned: Boolean(note.pinned), deletedAt: note.deletedAt || null, linkedTaskKey: note.linkedTaskKey || null, tagIds: Array.isArray(note.tagIds) ? note.tagIds : [], attachments: Array.isArray(note.attachments) ? note.attachments.filter((item) => item && typeof item.id === 'string') : [] })),
        tags: tags.filter((tag) => tag && typeof tag.id === 'string' && typeof tag.name === 'string')
    };
}

function syncNotebookTaskLinksFromMap() {
    if (!notebook.notes.length) return;
    let changed = false;
    const reverse = new Map(Object.entries(taskNoteLinks).map(([key, noteId]) => [noteId, key]));
    notebook.notes.forEach((note) => {
        const linked = note.deletedAt ? null : (reverse.get(note.id) || null);
        if (note.linkedTaskKey !== linked) { note.linkedTaskKey = linked; changed = true; }
    });
    if (changed) saveNotebook().catch(() => {});
}

function loadInitialNotebook(saved) {
    notebook = normalizeNotebook(saved);
    syncNotebookTaskLinksFromMap();
    purgeExpiredNotes(false);
    cleanupOrphanedNoteAttachments();
    if (projectNotesMode) {
        document.documentElement.classList.add('project-notes-mode');
        document.body.classList.add('project-notes-mode');
        const projectToolbar = document.getElementById('project-notes-toolbar');
        projectToolbar.hidden = false;
        document.querySelector('.notes-main')?.append(projectToolbar);
        document.querySelector('.notes-header').hidden = true;
        document.querySelector('.notes-app-nav').hidden = true;
        document.querySelector('.notes-navigation').hidden = true;
        if (projectFolderIds.length === 1 && getFolder(projectFolderIds[0])) {
            projectFolderChooser = false; currentFolderId = projectFolderIds[0]; viewMode = 'folder';
        } else if (projectFolderIds.length > 1) {
            projectFolderChooser = true; currentFolderId = null; viewMode = 'project-folders';
        }
    }
    isReady = true;
    renderNotebook();
    const requestedNoteId = new URLSearchParams(location.search).get('noteId');
    if (requestedNoteId && getNote(requestedNoteId) && !getNote(requestedNoteId).deletedAt) openNote(requestedNoteId);
    if (projectNotesMode && window.parent !== window) window.parent.postMessage({ type: 'WORKSPACE_NOTES_READY' }, location.origin);
}

function loadTaskLinks(snapshot = {}) {
    taskNoteLinks = snapshot && typeof snapshot === 'object' && !Array.isArray(snapshot) ? { ...snapshot } : {};
    try { localStorage.setItem(TASK_NOTE_LINKS_KEY, JSON.stringify(taskNoteLinks)); } catch (_error) {}
    if (isReady) syncNotebookTaskLinksFromMap();
}

if (typeof chrome !== 'undefined' && chrome.storage?.local) {
    chrome.storage.local.get([NOTEBOOK_STORAGE_KEY, TASK_NOTE_LINKS_KEY, 'workspaceProjectsV1', 'canvasTaskSnapshot', 'canvasTaskCompletedIds', 'canvasTaskDismissedIds'], (saved) => {
        setWorkspaceFolderIds(saved.workspaceProjectsV1);
        loadTaskLinks(saved[TASK_NOTE_LINKS_KEY]); canvasTaskSnapshot = Array.isArray(saved.canvasTaskSnapshot) ? saved.canvasTaskSnapshot : [];
        canvasTaskCompletedIds = new Set(Array.isArray(saved.canvasTaskCompletedIds) ? saved.canvasTaskCompletedIds : []);
        canvasTaskDismissedIds = new Set(Array.isArray(saved.canvasTaskDismissedIds) ? saved.canvasTaskDismissedIds : []);
        loadInitialNotebook(saved[NOTEBOOK_STORAGE_KEY]);
    });
    chrome.storage.onChanged?.addListener((changes, areaName) => {
        if (areaName !== 'local') return;
        if (changes.workspaceProjectsV1) setWorkspaceFolderIds(changes.workspaceProjectsV1.newValue);
        if (changes[TASK_NOTE_LINKS_KEY]) loadTaskLinks(changes[TASK_NOTE_LINKS_KEY].newValue);
        let tasksChanged = false;
        if (changes.canvasTaskSnapshot) { canvasTaskSnapshot = Array.isArray(changes.canvasTaskSnapshot.newValue) ? changes.canvasTaskSnapshot.newValue : []; tasksChanged = true; }
        if (changes.canvasTaskCompletedIds) { canvasTaskCompletedIds = new Set(Array.isArray(changes.canvasTaskCompletedIds.newValue) ? changes.canvasTaskCompletedIds.newValue : []); tasksChanged = true; }
        if (changes.canvasTaskDismissedIds) { canvasTaskDismissedIds = new Set(Array.isArray(changes.canvasTaskDismissedIds.newValue) ? changes.canvasTaskDismissedIds.newValue : []); tasksChanged = true; }
        if (tasksChanged && activeNoteId) renderNoteTaskOptions();
        if (changes[NOTEBOOK_STORAGE_KEY] && isReady) {
            const activeId = activeNoteId;
            const activeDraft = notebook.notes.find((note) => note.id === activeId && note._draft) || null;
            notebook = normalizeNotebook(changes[NOTEBOOK_STORAGE_KEY].newValue);
            if (activeDraft && !getNote(activeDraft.id)) notebook.notes.push(activeDraft);
            if (activeId && getNote(activeId)) {
                const active = getNote(activeId);
                renderNoteTaskOptions(); renderNoteTagOptions(); renderNoteTagChips(active); renderNoteCompareOptions();
                renderSecondaryNote(); renderNotesFilterTags();
            }
            else renderNotebook();
            renderFolderTree();
        }
    });
} else {
    try { loadTaskLinks(JSON.parse(localStorage.getItem(TASK_NOTE_LINKS_KEY) || '{}')); } catch (_error) { loadTaskLinks({}); }
    try { loadInitialNotebook(JSON.parse(localStorage.getItem(NOTEBOOK_STORAGE_KEY) || '{}')); } catch (_error) { loadInitialNotebook({}); }
}

setInterval(() => purgeExpiredNotes(true), 60 * 60 * 1000);

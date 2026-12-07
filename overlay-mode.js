const pageParams = new URLSearchParams(location.search);
const pagePath = location.pathname;
if (pagePath.endsWith('/hello.html')) document.documentElement.classList.add('dashboard-widgets-pending');
if (pagePath.endsWith('/notes.html') && pageParams.has('projectId')) document.documentElement.classList.add('project-notes-mode');
if (pageParams.get('extensionOverlay') === '1') {
  document.documentElement.classList.add('extension-action-overlay');
}
if (pageParams.get('workspaceWidgets') === '1') {
  document.documentElement.classList.add('workspace-widgets-mode');
}

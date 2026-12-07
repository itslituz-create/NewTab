document.getElementById('back-to-work').addEventListener('click', async () => {
  const { activeWorkspaceFocusV1 } = await chrome.storage.local.get('activeWorkspaceFocusV1');
  if (!activeWorkspaceFocusV1?.projectId) { location.href = chrome.runtime.getURL('hello.html'); return; }
  location.href = chrome.runtime.getURL(`workspace.html?id=${encodeURIComponent(activeWorkspaceFocusV1.projectId)}`);
});

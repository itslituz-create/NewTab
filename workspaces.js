const PROJECTS_KEY = 'workspaceProjectsV1';
const SAVED_TABS_KEY = 'savedTabWorkspaces';
const grid = document.getElementById('workspaces-grid');
const dialog = document.getElementById('workspace-create-dialog');
const form = document.getElementById('workspace-create-form');
const folderOptions = document.getElementById('workspace-folder-options');
const groupSelect = document.getElementById('workspace-tab-group');
const status = document.getElementById('workspace-create-status');

function setStatus(message, error = false) { status.textContent = message; status.hidden = !message; status.classList.toggle('is-error', error); }
function extensionUrl(page) { return chrome.runtime.getURL(page); }
function openWorkspace(project) { location.assign(extensionUrl('workspace.html?id=' + encodeURIComponent(project.id))); }
function syncWorkspaceTask(project) {
  try {
    const tasks=JSON.parse(localStorage.getItem('mistareas')||'[]');
    let task=tasks.find(item=>item.workspaceProjectId===project.id);
    const due=project.deadline ? new Date(project.deadline) : null;
    if(!task && due && Number.isFinite(due.getTime())) {
      task={id:'project-task-'+project.id,workspaceProjectId:project.id,titulo:project.name,dia:due.getDate(),mes:due.getMonth(),anio:due.getFullYear(),fechaTexto:String(due.getDate()).padStart(2,'0')+'/'+String(due.getMonth()+1).padStart(2,'0'),completada:Boolean(project.completed)};
      tasks.push(task);
    } else if(task) {
      task.titulo=project.name;
      task.completada=Boolean(project.completed);
      if(due && Number.isFinite(due.getTime())) { task.dia=due.getDate(); task.mes=due.getMonth(); task.anio=due.getFullYear(); }
    }
    localStorage.setItem('mistareas',JSON.stringify(tasks));
  } catch(_error) {}
}
function renderProjects(projects) {
  grid.replaceChildren();
  const ordered = projects.slice().sort((a,b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));
  if (!ordered.length) { const empty = document.createElement('div'); empty.className = 'workspaces-empty'; empty.innerHTML = '<div><strong>Aún no tienes workspaces</strong>Crea uno para reunir tus notas, enlaces y tareas.</div>'; grid.append(empty); return; }
  ordered.forEach((project) => {
    const card = document.createElement('article'); card.className = 'workspace-card'; card.classList.toggle('is-completed',Boolean(project.completed)); card.tabIndex = 0; card.setAttribute('role','button'); card.setAttribute('aria-label','Abrir ' + project.name);
    const copy = document.createElement('div'); const title = document.createElement('h2'); title.textContent = project.name;
    const info = document.createElement('p'); const folderCount=(project.folderIds || []).length; info.textContent = folderCount + (folderCount === 1 ? ' carpeta de notas' : ' carpetas de notas'); copy.append(title,info);
    const footer = document.createElement('div'); footer.className = 'workspace-card-footer';
    const date = document.createElement('span'); date.textContent = project.deadline ? 'Límite · ' + new Intl.DateTimeFormat('es-MX',{day:'numeric',month:'short'}).format(new Date(project.deadline)) : 'Sin fecha límite';
    const complete = document.createElement('button'); complete.type='button'; complete.className='workspace-card-complete'; complete.textContent=project.completed?'Reabrir':'Completar'; complete.setAttribute('aria-pressed',String(Boolean(project.completed))); complete.setAttribute('aria-label',(project.completed?'Reabrir ':'Completar ')+project.name);
    const remove = document.createElement('button'); remove.type='button'; remove.className='workspace-card-delete'; remove.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg>'; remove.title='Eliminar workspace'; remove.setAttribute('aria-label','Eliminar ' + project.name);
    if(project.completed){const badge=document.createElement('span');badge.className='workspace-completed-badge';badge.textContent='Completado';copy.append(badge);}
    footer.append(date,complete); card.append(copy,footer,remove);
    const enter = () => openWorkspace(project); card.addEventListener('click',(event)=>{if(!event.target.closest('button')) enter();});
    card.addEventListener('keydown',(event)=>{if((event.key==='Enter'||event.key===' ') && event.target===card){event.preventDefault();enter();}});
    complete.addEventListener('click',async(event)=>{event.stopPropagation();const saved=await chrome.storage.local.get(PROJECTS_KEY);const items=Array.isArray(saved[PROJECTS_KEY])?saved[PROJECTS_KEY]:[];const target=items.find(item=>item.id===project.id);if(!target)return;target.completed=!target.completed;target.completedAt=target.completed?Date.now():null;target.updatedAt=Date.now();await chrome.storage.local.set({[PROJECTS_KEY]:items});syncWorkspaceTask(target);renderProjects(items);});
    remove.addEventListener('click',async(event)=>{event.stopPropagation(); const saved=await chrome.storage.local.get(PROJECTS_KEY); const items=Array.isArray(saved[PROJECTS_KEY])?saved[PROJECTS_KEY]:[]; const remaining=items.filter(item=>item.id!==project.id); await chrome.storage.local.set({[PROJECTS_KEY]:remaining}); try { const tasks=JSON.parse(localStorage.getItem('mistareas')||'[]').filter(task=>task.workspaceProjectId!==project.id); localStorage.setItem('mistareas',JSON.stringify(tasks)); } catch(_error) {} renderProjects(remaining);});
    grid.append(card);
  });
}

async function loadOptions() {
  const saved=await chrome.storage.local.get(['notebookWorkspace',SAVED_TABS_KEY,PROJECTS_KEY]);
  const folders=Array.isArray(saved.notebookWorkspace?.folders)?saved.notebookWorkspace.folders:[]; folderOptions.replaceChildren();
  if(!folders.length){const empty=document.createElement('p');empty.className='workspace-folder-empty';empty.textContent='Primero crea al menos una carpeta en Notas.';folderOptions.append(empty);} else {
    folders.slice().sort((a,b)=>a.name.localeCompare(b.name,'es')).forEach(folder=>{const label=document.createElement('label');label.className='workspace-folder-choice';const box=document.createElement('input');box.type='checkbox';box.value=folder.id;const name=document.createElement('span');name.textContent=folder.name;label.append(box,name);folderOptions.append(label);});
  }
  groupSelect.replaceChildren(new Option('Sin grupo de Tabs','')); (Array.isArray(saved[SAVED_TABS_KEY])?saved[SAVED_TABS_KEY]:[]).forEach(group=>groupSelect.add(new Option(group.name + ' (' + ((group.tabs||[]).length) + ')',group.id)));
  renderProjects(Array.isArray(saved[PROJECTS_KEY])?saved[PROJECTS_KEY]:[]);
}

document.getElementById('create-workspace-open').addEventListener('click',async()=>{setStatus(''); await loadOptions(); dialog.showModal();});
document.getElementById('workspace-dialog-close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
for(const id of ['workspace-day','workspace-month']) document.getElementById(id).addEventListener('input',event=>{event.target.value=event.target.value.replace(/\D/g,'').slice(0,2);});
form.addEventListener('submit',async event=>{
  event.preventDefault(); setStatus(''); const name=document.getElementById('workspace-name').value.trim(); const day=Number(document.getElementById('workspace-day').value); const month=Number(document.getElementById('workspace-month').value);
  const folderIds=[...folderOptions.querySelectorAll('input:checked')].map(input=>input.value);
  if(!name||!day||!month||!folderIds.length){setStatus(!folderIds.length?'Selecciona al menos una carpeta.':'Escribe el nombre y la fecha límite.',true);return;}
  if(!Number.isInteger(day)||day<1||day>31||!Number.isInteger(month)||month<1||month>12){setStatus('Escribe un día entre 1 y 31 y un mes entre 1 y 12.',true);return;}
  const nowDate=new Date(); let deadline=null; for(let year=nowDate.getFullYear();year<=nowDate.getFullYear()+8;year++){const candidate=new Date(year,month-1,day,23,59,59,999);if(candidate.getDate()===day&&candidate.getMonth()===month-1&&candidate>nowDate){deadline=candidate;break;}}
  if(!deadline){setStatus('Esa fecha no existe o no se encontró una fecha futura.',true);return;}
  const stored=await chrome.storage.local.get([SAVED_TABS_KEY,PROJECTS_KEY]); const groups=Array.isArray(stored[SAVED_TABS_KEY])?stored[SAVED_TABS_KEY]:[]; const linked=groups.find(group=>group.id===groupSelect.value)||null; const id='project-'+crypto.randomUUID(); const now=Date.now();
  const project={id,name,folderIds,deadline:deadline.toISOString(),createdAt:now,updatedAt:now,linkedTabGroupId:linked?.id||null,linkedTabGroupName:linked?.name||'',savedTabs:(linked?.tabs||[]).map(tab=>({title:tab.title,url:tab.url,pinned:Boolean(tab.pinned)})),links:(linked?.tabs||[]).map((tab,index)=>({id:'link-'+id+'-'+index,title:tab.title||tab.url,url:tab.url,done:false,addedAt:now})),visitedSites:[],openTabs:[],scratchpad:'',checklist:[]};
  const projects=Array.isArray(stored[PROJECTS_KEY])?stored[PROJECTS_KEY]:[]; projects.unshift(project);
  try { await chrome.storage.local.set({[PROJECTS_KEY]:projects}); const tasks=JSON.parse(localStorage.getItem('mistareas')||'[]').filter(task=>task.workspaceProjectId!==id); tasks.push({id:'project-task-'+id,workspaceProjectId:id,titulo:name,dia:deadline.getDate(),mes:deadline.getMonth(),anio:deadline.getFullYear(),fechaTexto:String(deadline.getDate()).padStart(2,'0')+'/'+String(deadline.getMonth()+1).padStart(2,'0'),completada:false}); localStorage.setItem('mistareas',JSON.stringify(tasks)); openWorkspace(project); } catch(error){setStatus(error.message||'No se pudo crear el workspace.',true);}
});
chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&changes[PROJECTS_KEY])renderProjects(Array.isArray(changes[PROJECTS_KEY].newValue)?changes[PROJECTS_KEY].newValue:[]);});
loadOptions().catch(error=>setStatus(error.message||'No se pudieron cargar los workspaces.',true));

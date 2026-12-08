let state = { drives: [], sessions: [], questionSets: { aptitude: [], language: [], prompt: [] }, banks: { aptitude: '', language: '', prompt: '' } };
'use strict';
const COMPANY_LOGO = `<img class="company-logo" alt="TurnB" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAALkAAAA2CAMAAACslchjAAAAXVBMVEVHcEyVl5qUlpmTlJiVl5oChYMBhIGAj5GUlpiVl5qVl5uUlpmSlJWVl5sChoSWmJsChoSUlplZjI0CgH5/kpQChoQBhIKVl5oChYMChYMChYOVl5qTlZgChIIChYMvRbDiAAAAHHRSTlMA+V0i7uo/A0SW06gH37M1+HkOBhZbIr7RnXdv5t0AzAAAA7FJREFUaN7tmumSqyAQhVVQ3HAhREx0fP/HvIyO0hhwmVFvpSrnXwjLl1OtdEMc56OP9oh7G5RfBXN/VRAEFbsZOofYXVd5EXngFwb5df24V3N4EuJ2XdeRf5nVFf4jYHPP34H8G95/VG/oeY/e1cFbev7NDtHJO5F/dVn1Bp53vb46Hf0JPKdYyVWwLmjGzfXk/mNQVhea6XzqzHKgUqEnsJ1fTt5lN9KLVc8a+O4HxoHEU+QRbHf+B7kxhoq7eSQkvwx3ldx5dqZAt3p+ADnhnDNi+w7JMERsAzkBplvIzZ6n4ZR5hQADqYQMDU+MnqGRvEmEVNIgrXM+DI6EfDXQWEQhW/UckNuipTGRo3hMvNokhb9ykjf0o1M/OZiXdHxJhVpn+YZFZawWwkm+hzzY4TmK1QsnNfWdyMFglEwfYqRNXJJQuNpuQb3tcV5XO+J8IzmB5FyBu9+DILlH5xsdDRfJq6xTYU5O9hyEndvonYVh047RAnn16Iy7/5Y43+25UENanOuWLKUXkJzdpBir7mojmiWLZ3gObRV8A/mP6XD3z3rVfrEF/LA4h+onmpHjWAgKm7BnyRULa2VxjucTXoyHLzVyNwk5Y6ih89+3lOXKau62sOk1x3mOoxAxuU8O2xQkxxEb01T1Y0S6Ql5kz3kheo7n2EstE7fRCEBKEOh8vZrzs4CcHuduQ2yW0GnLJDmdPaIrNVHhP29ney6YdWIwBxf7yGW029CPinPXW7BEtaaJndyve/ngrbhQWRzmOUX2ictN5HK3HBTctZoIlnNnxPk8WH5DDvKWZ7FaFB3leZIeSe7cAHr3uJ0Z5y8F1d/InQrmLvzc/PxY8tUM/bj8/GByAsj96jeewyevbC/0/LFGvhbnMTKter7nvF6r54yec0WOw6lrTi/0HL5bMrY5zpnao9tkHMaS9jLP2d3/WjtwMZ+3RCAFLIdnlEdue7LnjIzlXFasb//GOIetfdotk27t3OEMz8ezXFnPaYmLOVhs54q5Vq1jGlO9NjvD8/H8vJsni8GO/FwLdJNO8dyW5e45b5HNeAO5cwF58WR76lBtBZXIJu7Vnnf2ksh6fo5e4oV65+Yt5jLU2Xfe0j+kifZQuiI8OW+ZX4Ua7qD1BdSl1mxx3qiDYywarvX98Ty2DdY6g9uyNJpaxUAuqzeD6sxw7z+7Rwgnodc/ZUQilhJl2GfIoC//uStbGGyeWI3I+x2OBSZVFfvrXVXKpdINk/x+GfKizx95Pvqj/gGC2ZDgwWZdtwAAAABJRU5ErkJggg==">`;
// Question wording is an illustrative adaptation for layout review, not the final approved assessment text.
let view = 'overview', candidateSession = null, currentAttempt = null, answerFocus = false;
const app = document.querySelector('#app'), modal = document.querySelector('#modal');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function toast(message) {
    const el = document.querySelector('#toast');
    el.textContent = message; el.setAttribute?.('role','alert');
    el.classList.remove('hidden');
    if (typeof el.showPopover === 'function') { el.setAttribute('popover','manual'); if (!el.matches(':popover-open')) el.showPopover(); }
    else if (modal.open && el.parentElement !== modal && typeof modal.appendChild === 'function') modal.appendChild(el);
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => { el.hidePopover?.(); el.classList.add('hidden'); }, 5500);
}
function clock(n) { return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0'); }
function date(t) { return new Date(t).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); }
function finalize(s, reason) { if (s.closedAt)
    return; expire(); s.closedAt = Date.now(); s.attempts.forEach(a => { if (!a.submittedAt) {
    a.submittedAt = s.closedAt;
    a.reason = reason;
} }); if (state.activeId === s.id)
    state.activeId = null; save(); }
function nav(page) { view = page; render(); }
function dialog(title, body, footer = '', wide = false) { modal.className = wide ? 'wide' : ''; modal.innerHTML = `<div class="modal-head"><h2>${title}</h2><button class="quiet small" onclick="modal.close()" aria-label="Close dialog">✕</button></div><div class="modal-body">${body}</div>${footer ? `<div class="modal-foot">${footer}</div>` : ''}`; modal.showModal(); }
function confirmStop(id) { let s = state.sessions.find(x => x.id === id); dialog('End this test?', `<p><b>${esc(s.name)}</b></p><p class="sub">All active candidates will be submitted and locked, including those with partial or blank responses.</p><div class="notice">This closes the session for everyone. You cannot reopen it.</div>`, `<button onclick="modal.close()">Keep test running</button><button class="danger" onclick="stopSession('${id}')">Stop test for everyone</button>`); }
function stopSession(id) { let s = state.sessions.find(x => x.id === id); finalize(s, 'admin'); modal.close(); render(); toast('Test ended. All active attempts are saved and locked.'); }
function candidateHeader(s, a) { return `<header class="candidate-header${a ? ' candidate-header-timed' : ''}"><div class="tool-name">Talent Hub</div>${COMPANY_LOGO}</header>`; }
function words(s) { return s.trim() ? s.trim().split(/\s+/).length : 0; }
function renderDone(s, a) { let title = a.reason === 'timeout' ? 'Time is over.' : a.reason === 'admin' ? 'The test has ended.' : 'You’re all done.'; app.innerHTML = candidateHeader(s, null) + `<main class="candidate-main"><section class="done card"><div class="card-body"><div class="done-icon">✓</div><div class="eyebrow">RESPONSE RECEIVED</div><h1 style="margin-top:12px">${title}</h1><p class="sub">Your response has been saved. Thank you.</p><p class="muted" style="font-size:12px;margin:22px 0">${esc(a.name)} · ${esc(a.studentId)}<br>${esc(s.name)}</p><div class="notice">Your response is submitted and can no longer be edited.</div></div></section></main>`; }
// Drive scheduler prototype. Tests are scoped to a drive, with immutable question snapshots per link.
const TYPES = [{ id: 'aptitude', name: 'Aptitude', icon: '∑', description: 'Numerical ability, quantitative thinking and problem solving.' }, { id: 'language', name: 'Language & Reasoning', icon: 'Aa', description: 'Language skills, comprehension and logical reasoning.' }, { id: 'prompt', name: 'Prompt Engineering', icon: '⌘', description: 'A long-form challenge to evaluate structured thinking and prompting.' }, { id: 'sales', name: 'Sales Aptitude', description: 'Written sales scenarios evaluated through an Excel marks import.' }];
let filterName = '', filterStatus = 'all', filtersOpen = false, expandedDrive = null, editingGdEvaluator = null;
const typeInfo = id => TYPES.find(t => t.id === id);
function driveTests(id) { return state.sessions.filter(s => s.driveId === id); }
function driveStatus(d) { if (d.finishedAt) return 'Finished'; return driveTests(d.id).length || d.gd ? 'Live' : 'Not started'; }
function badge(status) { return `<span class="chip status-${status === 'Live' ? 'live' : status === 'Finished' ? 'finished' : 'not'}">${status}</span>`; }
// Shared decorative icons for the approved charcoal and teal interface.
function uiIcon(name) {
    const paths = {
        overview: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
        sessions: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 6 3 3 5-5"/>',
        question: '<path d="M6 3h8l4 4v14H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M14 3v5h5M8 12h7m-7 4h7"/><path d="M20 9v11a3 3 0 0 1-3 3" opacity=".45"/>',
        final: '<rect x="3" y="13" width="4" height="8" rx="1" fill="currentColor" stroke="none"/><rect x="10" y="4" width="4" height="17" rx="1" fill="currentColor" stroke="none"/><rect x="17" y="9" width="4" height="12" rx="1" fill="currentColor" stroke="none"/>',
        college: '<path d="m2 9 10-6 10 6H2Z" fill="currentColor" fill-opacity=".16"/><path d="M4 10v10m5-10v10m6-10v10m5-10v10M2 21h20M2 9h20M12 3V1"/><circle cx="12" cy="6" r=".8" fill="currentColor" stroke="none"/>',
        attended: '<circle cx="9" cy="7" r="4" fill="currentColor" stroke="none"/><path d="M1.5 21v-2.5a7.5 7.5 0 0 1 15 0V21Z" fill="currentColor" stroke="none"/><path d="M16 3.5a4 4 0 0 1 0 7.5m3 3a6 6 0 0 1 3.5 5.5V21H19" opacity=".65"/>',
        aptitude: '<path d="M6 2h8l5 5v14H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z" fill="currentColor" stroke="none"/><path d="M14 2v6h5" stroke="white" stroke-opacity=".6"/><path d="M8 11h6m-6 4h6m-6 3h4" stroke="white" stroke-width="1.5"/>',
        interview: '<circle cx="9" cy="6.5" r="4" fill="currentColor" stroke="none"/><path d="M2 21v-3a7 7 0 0 1 12-4.9" fill="currentColor" stroke="none"/><path d="m14 17 3 3 5-6" stroke-width="2.5"/>',
        selected: '<path d="m12 2 3 6.1 6.7 1-4.9 4.7 1.2 6.7-6-3.2-6 3.2 1.2-6.7-4.9-4.7 6.7-1Z" fill="currentColor" stroke="none"/>',
        hold: '<circle cx="12" cy="12" r="10" fill="currentColor" stroke="none"/><path d="M9 8v8m6-8v8" stroke="white" stroke-width="2"/>',
        arrow: '<path d="M4 12h16m-7-7 7 7-7 7"/>'
    };
    return '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (paths[name] || paths.overview) + '</svg>';
}
function shell(content) {
    const pages = [['overview', 'Overview'], ['sessions', 'Session scheduler'], ['question', 'Question overview'], ['final', 'Final scores']];
    return `<header class="masthead"><div class="tool-name">Talent Hub</div>${COMPANY_LOGO}</header><div class="shell ${view === 'overview' ? 'overview-shell' : ''}"><aside class="app-sidebar"><div class="navlabel">WORKSPACE</div><nav class="workspace-nav" aria-label="Workspace">${pages.map(([id, label]) => `<button class="nav ${view === id ? 'active' : ''}" onclick="nav('${id}')" ${view === id ? 'aria-current="page"' : ''}><span class="nav-icon nav-icon-${id}">${uiIcon(id)}</span><span class="nav-text">${label}</span></button>`).join('')}</nav><div class="aside-foot"><div class="profile"><button class="profile-signout" onclick="showUserManager()">Add/Delete User</button><div class="signed-in-email">${esc(signedInEmail)}</div><button class="profile-signout" onclick="logout()">Sign out</button></div></div></aside><div class="workspace"><header class="topbar"><div class="breadcrumb">Workspace &nbsp; / &nbsp; <b>${pages.find(p => p[0] === view)?.[1] || 'Session scheduler'}</b></div></header><main class="main">${content}<div class="footer-note">TurnB Talent Hub · Responses and question sets are stored securely on the server.</div></main></div></div>`;
}
function heading(title, subtitle, action = '') { return `<div class="eyebrow">RECRUITMENT WORKSPACE</div><div class="heading"><div><h1>${title}</h1><p class="sub">${subtitle}</p></div>${action}</div>`; }
function scheduler() { return heading('Session scheduler', 'One drive. Three assessments. Everything kept together.', `<button class="primary" onclick="startDrive()">＋ Start a drive</button>`) + `<div class="filterbar"><div class="field"><label for="driveSearch">Find a drive</label><input id="driveSearch" type="search" value="${esc(filterName)}" placeholder="Search college, year or drive name" oninput="filterName=this.value;updateDriveList()"></div><button onclick="filtersOpen=!filtersOpen;render()">☷ Filter${filterStatus !== 'all' ? ' · 1' : ''}</button></div>${filtersOpen ? `<div class="filters-panel row"><label for="statusFilter">Drive status</label><select id="statusFilter" onchange="filterStatus=this.value;updateDriveList()">${['all', 'Not started', 'Live', 'Finished'].map(v => `<option value="${v}" ${filterStatus === v ? 'selected' : ''}>${v === 'all' ? 'All statuses' : v}</option>`).join('')}</select><button class="quiet small" onclick="filterName='';filterStatus='all';render()">Clear filters</button></div>` : ''}<div id="driveList">${driveList()}</div>`; }
function updateDriveList() { document.querySelector('#driveList').innerHTML = driveList(); }
function firstRound(type) {
    return type === 'aptitude' || type === 'sales';
}
function writtenTest(type) {
    return type === 'prompt' || type === 'sales';
}
function roleName(drive) {
    return drive.role === 'sales' ? 'Sales Consultant' : 'Analytics Consultant';
}
function driveList() { let drives = state.drives.filter(d => d.name.toLowerCase().includes(filterName.toLowerCase()) && (filterStatus === 'all' || driveStatus(d) === filterStatus)); return drives.length ? drives.slice().sort((a, b) => b.createdAt - a.createdAt).map(d => `<details class="drive" ${expandedDrive === d.id ? 'open' : ''} ontoggle="if(this.open)expandedDrive='${d.id}'"><summary><span class="drive-folder-icon">${uiIcon('college')}</span><div class="drive-summary"><b>${esc(d.name)}</b><small>${roleName(d)} · Created ${date(d.createdAt)} · ${d.role === 'sales' ? (driveTests(d.id).some(t => t.type === 'sales') ? 'Sales Aptitude link generated' : 'Sales Aptitude link pending') : driveTests(d.id).length + ' of 3 test links generated'}</small></div>${badge(driveStatus(d))}</summary><div class="drive-tests"><section class="drive-members-panel"><div><h3>Drive members</h3><p class="sub">${(d.members||[]).length ? (d.members||[]).map(esc).join(', ') : 'Add members to assign GD evaluators and interviewers.'}</p></div><button class="small" onclick="manageDriveMembers('${d.id}')">＋ Add members</button></section><div class="drive-assessments-heading"><h3>Assessments</h3><small>${d.role === 'sales' ? 3 : 4} stages</small></div>${testRow(d, typeInfo(d.role === 'sales' ? 'sales' : 'aptitude'))}${gdRow(d)}${d.role === 'sales' ? qaRow(d) : TYPES.filter(t => !firstRound(t.id)).map(t => testRow(d, t)).join('')}<div class="drive-actions"><div class="drive-controls-label"><b>Drive controls</b><small>Actions apply to the entire recruitment drive.</small></div>${!d.finishedAt ? `<button class="danger drive-action-end" onclick="confirmEndDrive('${d.id}')">End drive</button>` : ''}<button class="danger drive-action-delete" onclick="confirmDeleteDrive('${d.id}')">Delete drive</button></div></div></details>`).join('') : '<div class="empty card"><strong>No matching drives</strong>Change your filters or start a new drive.</div>'; }
async function importAptitudeResults(driveId, input) {
    let file = input.files?.[0];
    if (!file) return;
    try {
        if (!file.name.toLowerCase().endsWith('.xlsx')) throw new Error('Choose the Aptitude tracker in .xlsx format.');
        if (!confirm('Import the Shortlist sheet into this drive? Imported marks and times will be preserved, and each candidate on that sheet will be marked shortlisted for GD. This can only be done once for this drive.')) return;
        await flushAdmin();
        let body = new FormData();
        body.append('file', file);
        let response = await fetch('/api/admin/drives/' + encodeURIComponent(driveId) + '/aptitude/import', { method: 'POST', credentials: 'same-origin', headers: { 'X-CSRF-Token': csrf }, body });
        let data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Aptitude results could not be imported.');
        await reloadAdmin();
        renderAdmin();
        toast(`${data.imported} historical Aptitude results imported and shortlisted for GD.`);
    } catch (error) { handleError(error); }
    finally { input.value = ''; }
}
function manageDriveMembers(id) {
    const d = state.drives.find(d => d.id === id);
    if (!d) return;
    dialog('Add drive members', '<p><b>'+esc(d.name)+'</b></p><p class="sub">Current members: '+((d.members||[]).map(esc).join(', ')||'None')+'</p><form id="membersForm"><div class="field"><label for="additionalMembers">New member names</label><textarea id="additionalMembers" rows="5" required placeholder="Enter one name per line"></textarea><small>Members become available in the GD evaluator and interviewer lists.</small></div></form>', '<button onclick="modal.close()">Cancel</button><button class="primary" type="submit" form="membersForm">Save members</button>');
    document.querySelector('#membersForm').onsubmit = async event => {
        event.preventDefault();
        const names = [...new Set(document.querySelector('#additionalMembers').value.split(/[\n,;]+/).map(v=>v.trim()).filter(Boolean))];
        if (!names.length) return toast('Enter at least one member name.');
        const button = modal.querySelector('button[type="submit"]'); button.disabled = true;
        try { await flushAdmin(); await api('/api/admin/drives/'+id+'/members','POST',{members:names}); await reloadAdmin(); modal.close(); renderAdmin(); toast('Drive members saved.'); }
        catch(error) { handleError(error); button.disabled = false; }
    };
}
function scheduleDate(value) { return new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'}).format(new Date(value))+' IST'; }
function scheduleInputNow() { return new Date(serverNow()+330*60000).toISOString().slice(0,16); }
function startDrive() { dialog('Start a drive', `<p class="sub">Create a dedicated section for a college or recruitment round.</p><form id="driveForm"><div class="field"><label for="driveRole">Job role</label><select class="type-select" id="driveRole" required autofocus><option value="" selected disabled>Choose a job role</option><option value="analytics">Analytics Consultant</option><option value="sales">Sales Consultant</option></select></div><div class="field"><label for="driveName">Drive name</label><input id="driveName" required maxlength="120" placeholder="e.g. ABC College · 2026"><small>Each drive has its own assessments and candidate records.</small></div><div class="field"><label for="driveMembers">Drive members</label><textarea id="driveMembers" rows="4" placeholder="Enter one member name per line"></textarea><small>These names will be available for GD evaluator and interviewer assignment.</small></div></form>`, `<button onclick="modal.close()">Cancel</button><button class="primary" type="submit" form="driveForm">Create drive</button>`); document.querySelector('#driveForm').onsubmit = async e => { e.preventDefault(); let name = document.querySelector('#driveName').value.trim(); let members = [...new Set(document.querySelector('#driveMembers').value.split(/[\n,;]+/).map(value => value.trim()).filter(Boolean))]; if (!name)
    return; if (state.drives.some(d => d.name.toLowerCase() === name.toLowerCase())) {
    toast('A drive with this name already exists. Choose a distinct name.');
    return;
} let d = { id: uuid(), role: document.querySelector('#driveRole').value, name, members, createdAt: Date.now(), finishedAt: null }; state.drives.unshift(d); expandedDrive = d.id; filterName = ''; filterStatus = 'all'; view = 'sessions'; if (!await save()) return; modal.close(); render(); toast('Drive created. Expand it to generate assessment links.'); }; }
function confirmEndDrive(id) { dialog('End this drive?', `<p class="sub">All open tests for this drive will close. Active responses, including blank responses, will be submitted and locked. Other drives will remain open.</p>`, `<button onclick="modal.close()">Cancel</button><button class="danger" onclick="endDrive('${id}')">End drive</button>`); }
function endDrive(id) { let d = state.drives.find(d => d.id === id); driveTests(id).forEach(s => finalize(s, 'admin')); d.finishedAt = Date.now(); save(); modal.close(); render(); toast('Drive finished. All its tests are closed.'); }
function startSession() { startDrive(); }
function active() { return state.sessions.find(s => !s.closedAt && s.question.trim()); }
const FORMATS = { single: 'Multiple choice', multiple: 'Multiple select', boolean: 'True / False', ranking: 'Ranking', text: 'Text response', matching: 'Match the following' };
function bankText(type) { return state.questionSets[type].map((q, i) => `Question ${i + 1}\n${q.text}\n${(q.options || []).map((o, j) => String.fromCharCode(65 + j) + '. ' + o).join('\n')}`).join('\n\n'); }
let draftQuestion = null, draftBank = null, draftIndex = -1, quizIndex = 0;
function keyReady(q) { if (q.type === 'text')
    return false; if (['single', 'multiple', 'boolean'].includes(q.type))
    return q.key?.length > 0; if (q.type === 'ranking')
    return q.key?.length === q.options.length && Array.from(q.key).every(i => Number.isInteger(i) && i >= 0 && i < q.options.length) && new Set(q.key).size === q.options.length; return q.pairs?.length > 0 && q.pairs.every(p => p.left && p.right); }
function shuffleSettings(q) {
    const fields = [['shuffleQuestion', 'Shuffle question'], ['shuffleChoices', 'Shuffle choices']];
    return '<div class="score-grid">' + fields.map(([key, label]) =>
        `<div class="field"><label for="${key}">${label}</label><select id="${key}" onchange="draftQuestion.${key}=this.value==='yes'"><option value="yes" ${q[key] !== false ? 'selected' : ''}>Yes</option><option value="no" ${q[key] === false ? 'selected' : ''}>No</option></select></div>`
    ).join('') + '</div>';
}
function drawQuestionEditor() { let q = draftQuestion; mountQuestionEditor(draftIndex < 0 ? 'Add question' : 'Edit question', `<div class="field"><label for="questionType">Question type</label><select class="type-select" id="questionType" onchange="changeQuestionType(this.value)">${Object.entries(FORMATS).map(([id, name]) => `<option value="${id}" ${q.type === id ? 'selected' : ''}>${name}</option>`).join('')}</select></div>${draftBank === 'aptitude' ? `<div class="field"><label for="questionDifficulty">Difficulty</label><select id="questionDifficulty" onchange="draftQuestion.difficulty=this.value"><option ${q.difficulty==='Easy'?'selected':''}>Easy</option><option ${q.difficulty==='Medium'?'selected':''}>Medium</option><option ${q.difficulty==='Hard'?'selected':''}>Hard</option></select></div>` : ''}<div class="field"><label for="questionText">Question / instructions</label><textarea id="questionText" class="question-editor" oninput="draftQuestion.text=this.value">${esc(q.text)}</textarea></div>${writtenTest(draftBank) ? '' : shuffleSettings(q) + editorFields(q)}${writtenTest(draftBank) ? '' : `<div class="score-grid"><div class="field"><label for="correctScore">Score for correct answer / maximum score</label><input id="correctScore" type="number" min="0" step="any" value="${q.correctScore}" oninput="draftQuestion.correctScore=Number(this.value)"></div><div class="field"><label for="wrongScore">Score for wrong answer</label><input id="wrongScore" type="number" max="0" step="any" value="${q.wrongScore}" oninput="draftQuestion.wrongScore=Number(this.value)"><small>Enter 0 for no penalty or a negative value.</small></div></div><p class="sub">Unanswered questions score 0. ${q.type === 'text' ? 'Text responses are marked manually.' : 'Automatic marking requires an answer key. You may save a draft without one.'}</p>`}${writtenTest(draftBank) ? '<div class="notice">Written responses are evaluated separately. No correct answer or automatic score is required.</div>' : ''}<div id="editorError" class="inline-error" role="alert"></div>`, `<button onclick="cancelInlineEdit()">Cancel</button><button class="primary" onclick="saveQuizQuestion()">Save question</button>`, true); }
function editorFields(q) { if (q.type === 'text')
    return '<div class="notice">Candidates receive a long-form response box. This question requires manual scoring.</div>'; if (q.type === 'matching')
    return `<div class="field"><label>Correct matching pairs</label><small>Each row defines a correct pair.</small>${(q.pairs || []).map((p, i) => `<div class="match-row"><input aria-label="Left item ${i + 1}" value="${esc(p.left)}" oninput="draftQuestion.pairs[${i}].left=this.value"><input aria-label="Matching right item ${i + 1}" value="${esc(p.right)}" oninput="draftQuestion.pairs[${i}].right=this.value"></div>`).join('')}<button class="small" onclick="draftQuestion.pairs.push({left:'',right:''});drawQuestionEditor()">＋ Add pair</button><button class="quiet small" onclick="if(draftQuestion.pairs.length>2){draftQuestion.pairs.pop();drawQuestionEditor()}">Remove last pair</button></div>`; let ranking = q.type === 'ranking'; return `<div class="field"><label>${ranking ? 'Items to rank' : 'Answer options'}</label><small>${ranking ? 'Set the correct position for each item. Use each position once.' : q.type === 'multiple' ? 'Tick every correct option. Candidates must select the complete correct set.' : 'Select the radio button beside the correct answer.'}</small>${q.options.map((o, i) => `<div class="editor-options">${ranking ? `<span>${i + 1}</span>` : `<input aria-label="Mark option ${i + 1} correct" type="${q.type === 'multiple' ? 'checkbox' : 'radio'}" name="correctOption" ${q.key.includes(i) ? 'checked' : ''} onchange="setCorrectOption(${i},this.checked)">`}<input aria-label="Option ${i + 1}" value="${esc(o)}" ${q.type === 'boolean' ? 'readonly' : ''} oninput="draftQuestion.options[${i}]=this.value">${ranking ? `<select class="type-select" aria-label="Correct position for item ${i + 1}" onchange="setRankKey(${i},this.value)"><option value="">—</option>${q.options.map((_, j) => `<option value="${j}" ${q.key[j] === i ? 'selected' : ''}>${j + 1}</option>`).join('')}</select>` : `<button class="quiet small" ${q.type === 'boolean' ? 'disabled' : ''} aria-label="Remove option ${i + 1}" onclick="removeOption(${i})">✕</button>`}</div>`).join('')}${q.type !== 'boolean' ? '<button class="small" onclick="draftQuestion.options.push(\'\');draftQuestion.key=[];drawQuestionEditor()">＋ Add option</button>' : ''}</div>`; }
function changeQuestionType(type) { draftQuestion.type = type; draftQuestion.key = []; if (type === 'boolean')
    draftQuestion.options = ['True', 'False'];
else if (type === 'matching')
    draftQuestion.pairs = draftQuestion.pairs || [{ left: '', right: '' }, { left: '', right: '' }];
else if (type !== 'text' && draftQuestion.options.length < 2)
    draftQuestion.options = ['', '']; drawQuestionEditor(); }
function setCorrectOption(i, checked) { let q = draftQuestion; if (q.type === 'multiple')
    q.key = checked ? [...new Set([...q.key, i])] : q.key.filter(k => k !== i);
else
    q.key = [i]; }
function setRankKey(item, position) { let q = draftQuestion; q.key = q.key.map(x => x === item ? null : x); if (position !== '')
    q.key[Number(position)] = item; }
function removeOption(i) { if (draftQuestion.options.length <= 2)
    return; draftQuestion.options.splice(i, 1); draftQuestion.key = []; drawQuestionEditor(); }
async function saveQuizQuestion() { if (managerReadOnly || managerDrive && driveTests(managerDrive).some(s => s.type === managerType && (s.attempts.length || s.closedAt))) {
    toast('This test has started or finished. Questions are locked.');
    return;
} let q = draftQuestion, error = ''; q.text = q.text.trim(); if (!q.text)
    error = 'Enter a question.';
else if (!Number.isFinite(q.correctScore) || q.correctScore < 0 || !Number.isFinite(q.wrongScore) || q.wrongScore > 0)
    error = 'Correct score must be zero or positive; wrong score must be zero or negative.';
else if (q.type === 'matching' && (q.pairs.length < 2 || q.pairs.some(p => !p.left.trim() || !p.right.trim())))
    error = 'Add at least two complete matching pairs.';
else if (q.type === 'matching' && new Set(q.pairs.map(p => p.right.trim())).size !== q.pairs.length)
    error = 'Use distinct right-hand matching items.';
else if (!['text', 'matching'].includes(q.type) && (q.options.length < 2 || q.options.some(o => !o.trim())))
    error = 'Complete at least two answer options.';
else if (q.type === 'ranking' && q.key.some(x => x != null) && (!keyReady(q) || new Set(q.key).size !== q.options.length || q.key.some(x => x == null)))
    error = 'Choose each ranking position exactly once, or leave the whole key blank.'; if (error) {
    document.querySelector('#editorError').textContent = error;
    return;
} if (draftIndex < 0)
    managerQuestions().push(q);
else
    managerQuestions()[draftIndex] = q; commitManagerQuestions(); const saved = save(); draftIndex = -2; refreshQuestionManager(); renderAdmin(); if (await saved) toast('Question saved.'); }
function answerPresent(q, v) { return q.type === 'text' ? !!String(v || '').trim() : Array.isArray(v) ? v.length > 0 : v !== undefined && v !== null && v !== ''; }
function currentQuiz() { let s = state.sessions.find(s => s.id === candidateSession); return { s, a: s?.attempts.find(a => a.id === currentAttempt) }; }
function renderCandidate() { let { s, a } = currentQuiz(); if (!s) {
    app.innerHTML = candidateHeader({}, null) + '<div class="empty">This test link is unavailable. Contact the recruitment team.</div>';
    return;
} if (a?.submittedAt) {
    renderDone(s, a);
    return;
} if (s.closedAt) {
    app.innerHTML = candidateHeader(s, null) + '<div class="empty"><h1>This test has ended.</h1><p>No further responses can be entered.</p><button onclick="goAdmin()">Administrator</button></div>';
    return;
 } if (!a && s.availableAt && serverNow() < s.availableAt) {
    app.innerHTML = candidateHeader(s, null) + '<main class="candidate-main"><section class="entry card scheduled-entry"><div class="card-body"><span class="chip">'+esc(typeInfo(s.type).name)+'</span><h1>Your test is scheduled</h1><p>'+esc(s.name)+'</p><div class="notice">You can start this test from <strong>'+esc(scheduleDate(s.availableAt))+'</strong>.</div><p class="sub">This page will update automatically when the test opens. Your timer starts only after you complete the instructions and click Start test.</p><button onclick="location.reload()">Refresh</button></div></section></main>';
    return;
} let qs = s.questions || []; if (!qs.length && !s.questionCount) {
    app.innerHTML = candidateHeader(s, null) + '<div class="empty"><h1>Questions are not ready yet.</h1><p>Ask the recruitment team to configure questions and generate a new test link.</p><button onclick="goAdmin(\'question\')">Administrator</button></div>';
    return;
} if (!a) {
    app.innerHTML = candidateHeader(s, null) + `<main class="candidate-main"><section class="entry card"><div class="card-body"><span class="chip">${typeInfo(s.type).name}</span><h1>Ready to begin?</h1><p>${esc(s.name)}</p><div class="notice">${s.questionCount || qs.length} questions · ${durationMinutes(s)} minutes from your own start. The administrator can end the test at any time. ${s.type === 'sales' ? 'Type your answers. Maximum 500 words per response.' : s.type === 'prompt' ? 'Your response is evaluated separately.' : 'Unanswered questions score 0.'}</div><form id="entryForm">${firstRound(s.type) ? '<div class="field"><label for="candidateName">Full name</label><input id="candidateName" required maxlength="100"></div>' : ''}<div class="field"><label for="studentId">Student ID</label><input id="studentId" required maxlength="60"></div><button class="primary" type="submit">Start test →</button></form></div></section></main>`;
    document.querySelector('#entryForm').onsubmit = startCandidate;
    return;
} quizIndex = Math.min(quizIndex, qs.length - 1); let q = qs[quizIndex]; const maths = s.type === 'sales' && salesMathsParts(q); app.innerHTML = candidateHeader(s, a) + `<main class="candidate-main"><div class="row between" style="margin-bottom:20px"><div><h1 style="font-size:24px">${typeInfo(s.type).name}</h1><p class="sub">${esc(s.name)}</p></div><div>${esc(a.name)} · ${esc(a.studentId)}</div></div><div class="quiz-layout"><section class="card"><div class="card-head"><h2>Question ${quizIndex + 1} of ${qs.length}</h2><span class="chip">${FORMATS[q.type]}</span></div><div class="card-body"><article class="question-item" style="margin:0">${questionContext(q)}${formattedQuestion(maths ? {...q, text: maths.stem} : q)}${writtenTest(s.type) ? '' : `<p class="sub">Correct +${q.correctScore} · Wrong ${q.wrongScore} · Unanswered 0${q.type === 'text' ? ' · Manually reviewed' : ''}</p>`}${maths ? salesMathsTable(maths.parts, a.responses?.[q.id]) : s.type === 'sales' ? salesAnswer(a.responses?.[q.id]) : candidateQuestion(q, a.responses?.[q.id])}</article><div class="row between" style="margin-top:20px"><button ${quizIndex === 0 ? 'disabled' : ''} onclick="quizIndex--;render()">← Previous</button><button ${quizIndex === qs.length - 1 ? 'disabled' : ''} onclick="quizIndex++;render()">Next →</button></div></div></section><section class="card quiz-side"><div class="timerbox"><div class="time-label">YOUR TIME REMAINING</div><div class="time" data-clock="${a.id}">${clock(timeLeft(a))}</div></div><div class="card-body"><b>Question navigator</b><p id="answeredCount" class="sub" style="margin-top:8px">${qs.filter(q => answerPresent(q, a.responses?.[q.id])).length} of ${qs.length} answered</p><div class="quiz-nav">${qs.map((x, i) => `<button class="${i === quizIndex ? 'current' : answerPresent(x, a.responses?.[x.id]) ? 'answered' : ''}" onclick="quizIndex=${i};render()">${i + 1}</button>`).join('')}</div><button class="primary" style="width:100%;margin-top:20px" onclick="confirmSubmit()">Submit test</button></div></section></div></main>`; }
function setQuizResponse(value) { let { s, a } = currentQuiz(); if (!a || a.submittedAt || s.closedAt) {
    render();
    return;
} let q = s.questions[quizIndex]; a.responses = a.responses || {}; if (value === undefined)
    delete a.responses[q.id];
else
    a.responses[q.id] = value; a.answer = s.questions.map((q, i) => `Question ${i + 1}: ${q.text}\nResponse: ${JSON.stringify(a.responses[q.id] ?? '')}`).join('\n\n'); save(); }
function selectQuizOption(i, checked) { let { s, a } = currentQuiz(), q = s.questions[quizIndex], v = a.responses?.[q.id] || []; setQuizResponse(q.type === 'multiple' ? (checked ? [...new Set([...v, i])] : v.filter(j => j !== i)) : [i]); render(); }
function moveRank(pos, dir) { let { s, a } = currentQuiz(), q = s.questions[quizIndex], v = [...(a.responses?.[q.id] || q.options.map((_, i) => i))]; [v[pos], v[pos + dir]] = [v[pos + dir], v[pos]]; setQuizResponse(v); render(); }
function confirmRank() { let { s, a } = currentQuiz(), q = s.questions[quizIndex]; setQuizResponse(a.responses?.[q.id] || q.options.map((_, i) => i)); render(); }
let managerType = null, managerDrive = null, managerReadOnly = false;
function questionContext(q) { if (!q.context && !q.table)
    return ''; return `<details class="shared-context" open><summary>Shared scenario & data table</summary><p>${esc(q.context || '')}</p>${q.table ? `<div class="data-table"><table><thead><tr>${q.table[0].map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${q.table.slice(1).map(row => `<tr>${row.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : ''}</details>`; }
function formattedQuestion(q) {
    const text = String(q.text || '').trim();
    const sentenceStem = 'Choose the most coherent order of these sentences.';
    if (text.startsWith(sentenceStem)) {
        const remainder = text.slice(sentenceStem.length);
        const labels = ['P', 'Q', 'R', 'S'];
        const positions = labels.map(label => remainder.indexOf(label + '.'));
        if (positions.every((position, i) => position >= 0 && (i === 0 || position > positions[i - 1]))) {
            const sentences = labels.map((label, i) => {
                const start = positions[i] + 2;
                const end = i + 1 < positions.length ? positions[i + 1] : remainder.length;
                return `<p class="question-sentence"><strong>${label}.</strong> ${esc(remainder.slice(start, end).trim())}</p>`;
            }).join('');
            return `<div class="formatted-question"><p>${esc(sentenceStem)}</p>${sentences}</div>`;
        }
    }
    const passageStart = 'When the company piloted a four-day in-office schedule last spring';
    const inferenceQuestion = 'Which of the following can most reasonably be inferred from the passage?';
    const passageIndex = text.indexOf(passageStart);
    const inferenceIndex = text.indexOf(inferenceQuestion);
    if (passageIndex >= 0 && inferenceIndex > passageIndex) {
        const intro = 'Read the passage and answer the question.';
        let passage = text.slice(passageIndex, inferenceIndex).trim();
        passage = passage.replace(/purpose does[’'”"]?[.!?]?$/i, 'purpose does.');
        return `<div class="formatted-question"><p>${esc(intro)}</p><p>${esc(passage)}</p><h3>${esc(inferenceQuestion)}</h3></div>`;
    }
    return `<h3>${esc(text)}</h3>`;
}
function driveQuestionSet(driveId, type) { let d = state.drives.find(d => d.id === driveId), s = driveTests(driveId).find(s => s.type === type); if (s?.questions)
    return s.questions; return d?.questionSets?.[type] || state.questionSets[type]; }
function managerQuestions() { return managerDrive ? driveQuestionSet(managerDrive, managerType) : state.questionSets[managerType]; }
function openQuestionManager(type, driveId = null) { managerType = type; managerDrive = driveId; draftIndex = -2; draftQuestion = null; let s = driveId ? driveTests(driveId).find(s => s.type === type) : null; let drive = state.drives.find(d => d.id === driveId); if (drive && !s?.questions) {
    drive.questionSets = drive.questionSets || {};
    if (!drive.questionSets[type])
        drive.questionSets[type] = JSON.parse(JSON.stringify(state.questionSets[type]));
} managerReadOnly = !!s && (s.attempts.length > 0 || !!s.closedAt) || !!drive?.finishedAt; modal.className = 'question-manager'; modal.innerHTML = `<header class="manager-header"><div class="row between"><div><h2>${typeInfo(type).name} · Questions</h2><p>${drive ? esc(drive.name) : 'Default question set for future drives'}</p></div><button class="quiet" aria-label="Close question manager" onclick="modal.close()">✕</button></div><div class="manager-toolbar"><span class="sub">${managerReadOnly ? 'Questions are locked because this test has started or finished.' : 'Edit questions inline below. Changes are saved per question.'}</span><button class="primary small" ${managerReadOnly ? 'disabled' : ''} onclick="editQuizQuestion('${type}',-1)">＋ Add question</button></div></header><div class="manager-scroll" id="questionManagerScroll"><div id="questionManagerList"></div></div><footer class="manager-footer">${drive ? 'Changes apply only to this drive and test.' : 'Default changes apply to future generated tests.'} Scroll inside this window to review all questions.</footer>`; refreshQuestionManager(); if (!modal.open)
    modal.showModal(); }
function refreshQuestionManager() { let el = document.querySelector('#questionManagerList'), scroller = document.querySelector('#questionManagerScroll'), top = scroller.scrollTop; el.innerHTML = `${managerType === 'language' ? '<div class="notice">20 Language Proficiency questions and 5 Data Interpretation questions. Supplied reference keys are admin-only. Data Interpretation reference inconsistencies are flagged below.</div>' : ''}${managerReadOnly ? '<div class="notice">Viewing the test snapshot. Return to Question overview to edit defaults for future tests.</div>' : ''}<div id="newQuestionEditor"></div>${managerQuestions().map((q, i) => adminQuestion(managerType, q, i)).join('') || '<div class="empty">No questions yet. Click Add question.</div>'}`; scroller.scrollTop = top; }
function adminQuestion(type, q, i) { let prompt = writtenTest(type), key = q.key || []; return `<article class="question-item" id="manager-question-${i}"><div class="row between"><div class="question-meta"><b>Q${i + 1}</b><span class="chip">${FORMATS[q.type]}</span><span class="source-label">${esc(q.source || typeInfo(type).name)}</span>${prompt ? '' : `<span class="chip ${keyReady(q) ? '' : 'review-required'}">${q.type === 'text' ? 'Manual review' : keyReady(q) ? 'Answer key set' : 'Answer key needed'}</span>`}</div><div class="row"><button class="small" ${managerReadOnly ? 'disabled' : ''} onclick="editQuizQuestion('${type}',${i})">Edit question</button><button class="danger small" ${managerReadOnly ? 'disabled' : ''} onclick="deleteQuizQuestion('${type}',${i})">Delete question</button></div></div>${questionContext(q)}${formattedQuestion(q)}${q.type === 'matching' ? (q.pairs || []).map(p => `<div class="option-preview">${esc(p.left)} → ${esc(p.right)}</div>`).join('') : (q.options || []).map((o, j) => `<div class="option-preview ${!prompt && key.includes(j) ? 'correct' : ''}">${String.fromCharCode(65 + j)}. ${esc(o)} ${!prompt && key.includes(j) && q.type !== 'ranking' ? '✓' : ''}</div>`).join('')}${q.referenceAnswer && !prompt ? `<div class="reference-note"><b>Source reference answer (admin only)</b><br>${esc(q.referenceAnswer)}</div>` : ''}${q.reviewNote ? `<div class="notice">${esc(q.reviewNote)}</div>` : ''}<div class="question-foot">${prompt ? 'Separate evaluation · No answer key or automatic scoring' : `Correct: +${q.correctScore} · Wrong: ${q.wrongScore} · Unanswered: 0`}</div></article>`; }
function editQuizQuestion(type, index) { if (!modal.open || !modal.className.includes('question-manager') || managerType !== type)
    openQuestionManager(type); if (managerReadOnly)
    return; if (draftIndex !== -2 && draftIndex !== index) {
    document.querySelector('#inlineUnsavedNotice')?.remove();
    toast('Save or cancel your current edit before editing another question.');
    return;
} draftBank = type; draftIndex = index; draftQuestion = index < 0 ? { id: uuid(), type: writtenTest(type) ? 'text' : 'single', text: '', options: writtenTest(type) ? [] : ['', '', '', ''], key: [], correctScore: writtenTest(type) ? 0 : 1, wrongScore: 0, difficulty: 'Medium' } : JSON.parse(JSON.stringify(managerQuestions()[index])); if(type==='aptitude'&&!draftQuestion.difficulty) draftQuestion.difficulty='Medium'; drawQuestionEditor(); }
function mountQuestionEditor(title, body, footer) { let target = draftIndex < 0 ? document.querySelector('#newQuestionEditor') : document.querySelector('#manager-question-' + draftIndex); if (writtenTest(draftBank)) {
    body = body.replace(/<div class="field"><label for="questionType">[\s\S]*?<\/select><\/div>/, '<div class="notice">Long-form text response · Evaluated separately</div>');
} if (draftQuestion.context || draftQuestion.table)
    body = `<div class="field"><label for="contextEdit">Shared scenario</label><textarea id="contextEdit" class="question-editor" oninput="draftQuestion.context=this.value">${esc(draftQuestion.context || '')}</textarea></div><p class="sub">The shared table is retained with this question.</p>` + body; if (!writtenTest(draftBank))
    body += `<div class="field"><label for="referenceEdit">Reference answer / marking notes (admin only)</label><textarea id="referenceEdit" class="question-editor" oninput="draftQuestion.referenceAnswer=this.value">${esc(draftQuestion.referenceAnswer || '')}</textarea></div>`; target.innerHTML = `<div class="inline-question-editor"><h3>${title}${draftIndex >= 0 ? ' · Q' + (draftIndex + 1) : ''}</h3>${body}<div class="modal-foot">${footer}</div></div>`; if (draftIndex < 0)
    document.querySelector('#questionManagerScroll').scrollTop = 0; }
function cancelInlineEdit() { draftIndex = -2; draftQuestion = null; refreshQuestionManager(); }
function commitManagerQuestions() { if (managerDrive) {
    let d = state.drives.find(d => d.id === managerDrive), s = driveTests(managerDrive).find(s => s.type === managerType);
    if (s) {
        s.question = managerQuestions().map((q, i) => `Question ${i + 1}\n${q.text}`).join('\n\n');
    }
    else {
        d.questionSets = d.questionSets || {};
        d.questionSets[managerType] = managerQuestions();
    }
}
else
    state.banks[managerType] = bankText(managerType); }
let responseImportPending = null;
async function importFilledAptitude(driveId, input) {
    const file=input.files[0];input.value='';if(!file)return;
    try {
        await reloadAdmin();
        const data=new FormData();data.append('file',file);
        const response=await fetch('/api/admin/drives/'+driveId+'/aptitude/responses-import',{method:'POST',credentials:'same-origin',headers:{'X-CSRF-Token':csrf},body:data});
        const result=await response.json();if(!response.ok)throw new Error(result.error||'Import preview failed.');
        responseImportPending={driveId,file,fingerprint:result.fingerprint};
        dialog('Preview Aptitude response import', '<p>'+result.records.length+' candidate rows · '+result.mapping.length+' questions · maximum '+result.maxScore+' marks.</p><p class="sub">Scores use the current Aptitude answer key and marking rules from Question Overview. Confirming saves this key to the drive and recalculates its historical response scores. Existing candidates are matched by student ID; identity, shortlist decisions, GD and later-round data are preserved. Imported answers replace historical answers and manual marks for matched candidates. New candidates are not automatically shortlisted.</p><details><summary>Question column mapping</summary>'+result.mapping.map(m=>'<p>'+esc(m.column)+' → '+esc(m.question)+'</p>').join('')+'</details>'+(result.errors.length?'<div class="inline-error"><b>Fix these worksheet errors before importing:</b>'+result.errors.map(e=>'<p>'+esc(e)+'</p>').join('')+'</div>':'')+'<div style="max-height:45vh;overflow:auto"><table><thead><tr><th>Name</th><th>Student ID</th><th>Score</th><th>Minutes</th><th>Action</th></tr></thead><tbody>'+result.records.map(r=>'<tr><td>'+esc(r.name)+'</td><td>'+esc(r.studentId)+'</td><td>'+r.score+'</td><td>'+r.minutes+'</td><td>'+r.action+'</td></tr>').join('')+'</tbody></table></div>','<button onclick="modal.close()">Cancel</button><button class="primary" id="confirm-response-import" '+(result.errors.length?'disabled':'')+' onclick="confirmFilledAptitude(this)">Confirm import</button>',true);
    } catch(e){handleError(e);}
}
async function confirmFilledAptitude(button) {
    if(!responseImportPending)return;button.disabled=true;
    try {const pending=responseImportPending,data=new FormData();data.append('file',pending.file);data.append('confirm','true');data.append('fingerprint',pending.fingerprint);
        const response=await fetch('/api/admin/drives/'+pending.driveId+'/aptitude/responses-import',{method:'POST',credentials:'same-origin',headers:{'X-CSRF-Token':csrf},body:data});
        const result=await response.json();if(!response.ok)throw new Error(result.error||'Import failed.');
        responseImportPending=null;modal.close();await reloadAdmin();render();toast(result.imported+' candidate responses imported and scored.');
    }catch(e){handleError(e);button.disabled=false;}
}
function testRow(d, t) {
    let s = driveTests(d.id).find(s => s.type === t.id), qs = driveQuestionSet(d.id, t.id);
    let questionSummary = s?.historicalImport ? 'Historical results · 15 minutes' : `${qs.length} questions · ${durationMinutes(s || t.id)} minutes`;
    let header = `<section class="test-row"><div class="row between"><div><h3>${t.name}</h3><p>${questionSummary}${s ? ` · ${s.attempts.length} candidates · ${s.attempts.filter(a => a.submittedAt).length} submitted` : ''}</p></div><div class="row">${s ? badge(s.closedAt ? 'Finished' : 'Live') : badge('Not started')}${s?.historicalImport ? '' : `<button class="small" onclick="openQuestionManager('${t.id}','${d.id}')">Update questions</button>`}</div></div>`;
    if(t.id === 'aptitude' && !d.finishedAt) header += `<div class="row" style="margin:12px 0"><button class="small candidate-review-action" onclick="document.getElementById('responses-import-${d.id}').click()">Import candidate responses</button><input id="responses-import-${d.id}" type="file" accept=".xlsx" hidden onchange="importFilledAptitude('${d.id}',this)"></div>`;
    if (s?.historicalImport) return header + `<div class="notice">${s.responseImport ? 'Candidate answers imported from Input Data and scored against the saved Aptitude answer key. Existing shortlist decisions are preserved.' : 'Historical Aptitude results imported from the Shortlist sheet. Recorded marks and completion times are preserved; all imported candidates are shortlisted.'}</div><div class="row" style="margin-top:12px"><button class="small" onclick="showResponses('${s.id}')">View responses</button></div></section>`;
    if (s) return header + `${s.availableAt ? `<p class="test-activation">Opens ${esc(scheduleDate(s.availableAt))}</p>` : ''}<div class="linkbox"><input aria-label="${t.name} test link" readonly value="${esc(testLink(s))}"><button class="small" onclick="copyLink('${s.id}')">Copy link</button></div><div class="row" style="margin-top:12px"><button class="small" onclick="openCandidate('${s.id}')">Candidate preview ↗</button><button class="small" onclick="showResponses('${s.id}')">View responses</button>${!s.closedAt ? `<button class="danger small" onclick="confirmStop('${s.id}')">Stop test</button>` : ''}</div></section>`;
    let importOption = t.id === 'aptitude' ? `<button class="small" onclick="document.getElementById('aptitude-import-${d.id}').click()">Import previous results</button><input id="aptitude-import-${d.id}" type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden onchange="importAptitudeResults('${d.id}',this)">` : '';
    return header + `<div class="row" style="margin-top:15px">${importOption}<button class="primary small" ${d.finishedAt ? 'disabled' : ''} onclick="generateTest('${d.id}','${t.id}')">Generate link for ${t.name}</button>${!qs.length ? '<span class="sub">Add questions before candidates can start.</span>' : ''}</div></section>`;
}
function gdComplete(d) { let members = d.gd?.pools?.flatMap(p => p.members) || []; return !!d.gd && members.every(key => ['initiative','content','communication','bodyLanguage'].every(field => Number.isFinite(d.gd.scores?.[key]?.[field]))); }
function confirmDeleteDrive(id) { let d=state.drives.find(x=>x.id===id); if(!d)return; let tests=driveTests(id), people=new Set(tests.flatMap(t=>t.attempts.map(a=>a.studentId))).size; dialog('Delete this drive and all its data?', `<div class="delete-question-confirm"><p><strong>${esc(d.name)}</strong></p><p>This permanently deletes this drive, its ${tests.length} assessment sessions, ${people} candidate records, all answers, marks, shortlist decisions and GD scores from the database.</p><p>This cannot be undone.</p></div>`, `<button onclick="modal.close()">Cancel</button><button class="danger" onclick="deleteDrive('${id}')">Delete drive and all data</button>`); }
async function deleteDrive(id) { try { await api('/api/admin/drives/'+id+'/delete','POST',{confirm:true}); await reloadAdmin(); expandedDrive=null; modal.close(); renderAdmin(); toast('Drive and associated data deleted.'); } catch(e) { handleError(e); } }
function gdSource(driveId) {
    const tests = driveTests(driveId);
    if (state.drives.find(d => d.id === driveId)?.role === 'sales') return tests.find(s => s.type === 'sales');
    const language = tests.find(s => s.type === 'language' && (s.shortlistAppliedAt || s.attempts?.some(a => a.shortlisted)));
    return language || tests.find(s => firstRound(s.type));
}
function gdShortlistedRoster(driveId) {
    const session = gdSource(driveId), selected = new Map();
    for (const a of session?.attempts || []) if (a.shortlisted) {
        const key = a.studentId.normalize('NFKC').toLowerCase(), prior = selected.get(key);
        if (!prior || (a.startedAt || 0) > (prior.startedAt || 0)) selected.set(key, { name: a.name, studentId: a.studentId, startedAt: a.startedAt || 0 });
    }
    return [...selected.entries()].sort((a, b) => a[1].name.localeCompare(b[1].name) || a[1].studentId.localeCompare(b[1].studentId));
}
function qaCandidates(drive) {
    const gd = drive.gd || {};
    const assigned = new Set((gd.pools || []).flatMap(pool => pool.members));
    return Object.entries(gd.candidates || {})
        .filter(([key]) => assigned.has(key) && gd.scores?.[key]?.shortlisted === true)
        .map(([key, person]) => ({
            key, name: person.name, studentId: person.studentId,
            score: Number.isFinite(drive.qaScores?.[key]) ? drive.qaScores[key] : null
        }))
        .sort((a, b) => a.name.localeCompare(b.name) || a.studentId.localeCompare(b.studentId));
}

function qaRow(drive) {
    const rows = qaCandidates(drive);
    const marked = rows.filter(row => row.score !== null).length;
    const summary = rows.length ? marked + ' of ' + rows.length + ' recommended candidates evaluated'
        : 'Recommend at least one candidate in Group Discussion to open the form.';
    return `<section class="test-row"><div class="row between"><div><h3>Q/A</h3><p>${summary}</p></div>
        <button class="primary small" onclick="openQaForm('${drive.id}')">Open evaluation form</button></div></section>`;
}

async function openQaForm(id) {
    try {
        await reloadAdmin();
        const drive = state.drives.find(d => d.id === id);
        if (drive?.role !== 'sales') return toast('Choose a Sales Consultant drive.');
        const rows = qaCandidates(drive);
        if (!rows.length) return toast('Recommend at least one candidate in GD and save the pool first.');
        const body = rows.map((row, i) => {
            const student = esc(row.name + ' · ' + row.studentId);
            return `<tr><td>${esc(row.name)}</td><td>${esc(row.studentId)}</td>
                <td><input id="qa-${i}" type="number" min="0" step="any" value="${row.score ?? ''}"
                    aria-label="Q/A marks for ${student}"></td>
                <td><div class="status-editor">
                    <button type="button" id="qa-save-${i}" class="status-icon" title="Save marks" aria-label="Save marks for ${student}"><svg viewBox="0 0 24 24"><path d="M4 3h13l4 4v14H3V3Zm3 0v7h10V3M7 21v-8h10v8"/></svg></button>
                    <button type="button" id="qa-edit-${i}" class="status-icon" title="Edit marks" aria-label="Edit marks for ${student}"><svg viewBox="0 0 24 24"><path d="m4 16-1 5 5-1L21 7l-5-5L4 16Zm10-12 5 5"/></svg></button>
                </div></td></tr>`;
        }).join('');
        dialog('Q/A evaluation', `<div id="qaForm"><table><thead><tr><th>Student name</th><th>Student ID</th><th>Q/A marks</th><th>Actions</th></tr></thead>
            <tbody>${body}</tbody></table><p class="inline-error" id="qaError" role="alert"></p></div>`,
            '<button onclick="modal.close()">Close</button><button class="primary" id="saveQa">Save all changes</button>', true);
        const errorBox = document.querySelector('#qaError');
        const saveAll = document.querySelector('#saveQa');
        let busy = false;
        const controls = rows.map((row, i) => ({
            row, editing: row.score === null,
            input: document.querySelector('#qa-' + i),
            save: document.querySelector('#qa-save-' + i),
            edit: document.querySelector('#qa-edit-' + i)
        }));
        function sync() {
            saveAll.disabled = busy;
            for (const c of controls) {
                c.input.disabled = busy || !c.editing;
                c.save.disabled = busy || !c.editing || (c.input.value === '' && c.row.score === null);
                c.edit.disabled = busy || c.editing;
            }
        }
        async function save(targets, closeAfter) {
            if (busy) return;
            errorBox.textContent = '';
            const changes = new Map();
            for (const {row, input, editing} of targets) {
                if (!editing) continue;
                if (!input.reportValidity()) return;
                const score = input.value === '' ? null : input.valueAsNumber;
                if (score !== row.score) changes.set(row.key, {previous: row.score, score});
            }
            busy = true;
            sync();
            try {
                if (changes.size) {
                    await api('/api/admin/drives/' + id + '/qa-scores', 'POST', {changes: Object.fromEntries(changes)});
                }
                for (const c of targets) {
                    if (changes.has(c.row.key)) c.row.score = changes.get(c.row.key).score;
                    c.editing = c.row.score === null;
                }
                if (changes.size) {
                    await reloadAdmin();
                    renderAdmin();
                    toast('Q/A marks saved.');
                }
                if (closeAfter && saveAll.isConnected) modal.close();
            } catch (error) {
                errorBox.textContent = error.message;
            } finally {
                busy = false;
                sync();
            }
        }
        for (const c of controls) {
            c.input.oninput = sync;
            c.input.onkeydown = event => {
                if (event.key === 'Enter') { event.preventDefault(); c.save.click(); }
            };
            c.edit.onclick = () => { c.editing = true; sync(); c.input.focus(); };
            c.save.onclick = () => save([c], false);
        }
        saveAll.onclick = () => save(controls, true);
        sync();
    } catch (error) { handleError(error); }
}

function gdRow(d) {
    let count = d.gd?.pools?.reduce((n, p) => n + p.members.length, 0), complete = gdComplete(d), source = gdSource(d.id);
    return `<section class="test-row gd-row"><div class="row between"><div><h3>Group Discussion (GD)</h3>${d.gd ? `<p>${count} shortlisted candidates · ${d.gd.pools.length} pools · requested pool size ${d.gd.poolSize} · ${complete ? 'Evaluations complete' : 'Evaluation in progress'}</p>` : ''}</div><div class="row">${badge(d.gd ? complete ? 'Finished' : 'Live' : 'Not started')}</div></div>${d.gd ? `<button class="primary small" onclick="openGdPools('${d.id}')">Open pools</button> <button class="small" onclick="askPoolSize('${d.id}')">Rebuild pools</button>` : `<button class="primary small" ${!source || d.finishedAt ? 'disabled' : ''} onclick="askPoolSize('${d.id}')">Generate pools</button>${!source && d.role === 'sales' ? '<small class="sub">Create a Sales Aptitude test first.</small>' : !source ? '<small class="sub">Import Aptitude results or create an Aptitude test first.</small>' : ''}`}</section>`;
}
function poolSizes(candidateCount, requestedSize) {
    if (!candidateCount) return [];
    let poolCount = Math.max(1, Math.floor(candidateCount / requestedSize));
    while (Math.ceil(candidateCount / poolCount) > 10) poolCount++;
    const base = Math.floor(candidateCount / poolCount), remainder = candidateCount % poolCount;
    return Array.from({ length: poolCount }, (_, i) => base + (i < remainder ? 1 : 0));
}
function askPoolSize(id) {
    const drive = state.drives.find(d => d.id === id), source = gdSource(id), roster = gdShortlistedRoster(id);
    if (!source) return toast('Add Aptitude results or create an Aptitude test first.');
    if (!roster.length) return toast('No shortlisted candidates are available for GD pools.');
    const sourceName = typeInfo(source.type).name;
    dialog(drive?.gd ? 'Rebuild GD pools' : 'Generate GD pools', `<p class="sub">${roster.length} candidates shortlisted in ${sourceName}. A pool can never exceed 10 candidates.</p><div class="field"><label for="gdPoolSize">Target candidates per pool</label><input id="gdPoolSize" type="number" min="1" max="10" step="1" value="${drive?.gd?.poolSize || 7}"></div>`, `<button onclick="modal.close()">Cancel</button><button class="primary" onclick="previewGdPools('${id}')">Preview pools</button>`);
}
function previewGdPools(id) {
    const input = document.querySelector('#gdPoolSize'), poolSize = Number(input?.value), roster = gdShortlistedRoster(id), source = gdSource(id);
    if (!Number.isInteger(poolSize) || poolSize < 1 || poolSize > 10) return toast('Pool size must be between 1 and 10.');
    if (!roster.length) return toast('No shortlisted candidates are available for GD pools.');
    const sizes = poolSizes(roster.length, poolSize);
    const rows = sizes.map((size, i) => `<div class="pool-preview-row"><b>Pool ${i < 26 ? String.fromCharCode(65 + i) : i + 1}</b><span>${size} candidates</span></div>`).join('');
    dialog('Review GD pool allocation', `<p class="sub">${roster.length} candidates shortlisted in ${typeInfo(source.type).name} will be distributed randomly and evenly. No pool exceeds 10 candidates.</p><div class="pool-preview-list">${rows}</div>`, `<button onclick="askPoolSize('${id}')">Edit pool size</button><button onclick="modal.close()">Cancel</button><button class="primary" onclick="confirmGdPools('${id}',${poolSize})">Confirm and open pools</button>`);
}
async function confirmGdPools(id, poolSize) {
    try { const result = await api('/api/admin/drives/' + id + '/gd/pools', 'POST', { poolSize }); await reloadAdmin(); Object.keys(gdPoolDrafts).filter(k=>k.startsWith(id+':')).forEach(k=>delete gdPoolDrafts[k]); modal.close(); openGdPools(id); toast(`${result.candidateCount} shortlisted candidates assigned to ${result.gd.pools.length} GD pools.`); }
    catch (e) { handleError(e); }
}
function gdMarkup(d) {
    const fields = [['initiative', 'Initiative'], ['content', 'Content'], ['communication', 'Communication'], ['bodyLanguage', 'Body Language']];
    const pools = d.gd.pools.map((pool, pi) => {
        const editing = editingGdEvaluator === `${d.id}:${pi}`;
        const evaluator = pool.evaluatorName || '';
        const draft = gdPoolDrafts[`${d.id}:${pi}`];
        const locked = !!pool.scoresSavedAt && !draft;
        return `<section class="gd-pool"><div class="gd-pool-heading"><div><h3>${esc(pool.name)} <small>${pool.members.length} candidates</small></h3>${evaluator ? `<p class="evaluator-label">Evaluator: <b>${esc(evaluator)}</b></p>` : '<p class="evaluator-label">Assign an evaluator before scoring this pool.</p>'}</div><div class="gd-evaluator-controls">${(d.members||[]).length ? `<select class="gd-evaluator-input" id="gd-evaluator-${pi}" ${evaluator && !editing ? 'disabled' : ''}><option value="">Select evaluator</option>${d.members.map(m=>`<option value="${esc(m)}" ${m===evaluator?'selected':''}>${esc(m)}</option>`).join('')}</select>` : `<input class="gd-evaluator-input" id="gd-evaluator-${pi}" maxlength="100" placeholder="Evaluator name" value="${esc(evaluator)}" ${evaluator && !editing ? 'disabled' : ''}>`}<button class="small" onclick="${evaluator && !editing ? `editGdEvaluator('${d.id}',${pi})` : `saveGdEvaluator('${d.id}',${pi})`}">${evaluator && !editing ? 'Change name' : 'Save evaluator'}</button></div></div><table><thead><tr><th>#</th><th>Name</th>${fields.map(([, label]) => `<th>${label} (5)</th>`).join('')}<th>Total (20)</th><th>Recommend</th></tr></thead><tbody>${pool.members.map((key, i) => {
            const member = d.gd.candidates?.[key] || { name: key, studentId: key }, scores = draft?.scores[key] || d.gd.scores?.[key] || {};
            const keyArg = encodeURIComponent(key).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16));
            return `<tr><td>${i + 1}</td><td>${esc(member.name)}<small>${esc(member.studentId)}</small></td>${fields.map(([field]) => `<td><input class="gd-score" type="text" inputmode="decimal" autocomplete="off" value="${scores[field] ?? ''}" ${!evaluator || locked ? 'disabled' : ''} aria-label="${esc(field)} score for ${esc(member.name)}" oninput="saveGdScore('${d.id}',decodeURIComponent('${keyArg}'),'${field}',this.value,this)"></td>`).join('')}<td class="gd-total">${scores.total ?? 0}</td><td><label class="shortlist-check"><input type="checkbox" ${scores.shortlisted ? 'checked' : ''} ${!evaluator || locked ? 'disabled' : ''} onchange="saveGdShortlist('${d.id}',decodeURIComponent('${keyArg}'),this.checked)"> Recommend</label></td></tr>`;
        }).join('') || '<tr><td colspan="8">No shortlisted candidates assigned to this pool.</td></tr>'}</tbody></table><div class="row" style="justify-content:flex-end;padding:16px;gap:10px"><button class="primary small" ${!evaluator || locked ? 'disabled' : ''} onclick="saveGdPool('${d.id}',${pi},this)">Save pool</button><button class="small" ${!evaluator || !locked ? 'disabled' : ''} onclick="editGdPool('${d.id}',${pi})">Edit scores</button>${draft ? `<button class="small" onclick="reloadGdPool('${d.id}',${pi})">Discard edits / reload pool</button>` : ''}<small>${draft ? 'Unsaved changes' : pool.scoresSavedAt ? 'Scores saved' : 'Save this pool when scoring is complete.'}</small></div></section>`;
    }).join('');
    return `<header class="results-header"><div class="row between"><div><h2>GD Evaluation · ${esc(d.name)}</h2><p class="sub">Enter each area out of 5. The total is calculated out of 20. Use Save pool to save scores and recommendations.</p></div><div class="row gd-export-actions"><button class="small" onclick="exportGd('${d.id}','roster')">Export pool list</button><button class="small" onclick="exportGd('${d.id}','scores')">Export pool scores</button><button class="small" onclick="refreshGdScores('${d.id}')">Refresh scores</button></div><button class="small danger" onclick="confirmClearGdPools('${d.id}')">Clear pools</button><button class="quiet" onclick="closeGdPools()" aria-label="Close GD evaluations">✕</button></div></header><div class="results-scroll gd-pools">${pools}</div><footer class="results-footer"><span class="sub">Scores and evaluator names are shared across administrator sessions. Closing this window only closes it on your device.</span></footer>`;
}
function openGdPools(id) { let d = state.drives.find(x => x.id === id); if (!d?.gd) return toast('Generate the GD pools first.'); stopGdRefresh(); editingGdEvaluator = null; gdDrive = id; modal.className = 'results-dialog gd-evaluation'; modal.innerHTML = gdMarkup(d); if (!modal.open) modal.showModal(); gdRefreshTimer = setInterval(() => { if (modal.open && modal.classList.contains('gd-evaluation') && gdDrive === id) refreshGdScores(id, true); else stopGdRefresh(); }, 10000); }
function confirmClearGdPools(id) {
    const d = state.drives.find(x => x.id === id);
    if (!d?.gd) return;
    dialog('Clear GD pools?', `<p>This will delete all ${d.gd.pools.length} pools, evaluator names and GD scores for <strong>${esc(d.name)}</strong>. You can generate new pools afterwards.</p>`, `<button onclick="openGdPools('${id}')">Keep pools</button><button class="danger" onclick="clearGdPools('${id}')">Clear pools and scores</button>`);
}
async function clearGdPools(id) {
    try {
        await api('/api/admin/drives/' + id + '/gd/clear', 'POST', {confirm:true});
        stopGdRefresh();
        gdPoolDrafts={};gdDrive = null;
        await reloadAdmin();
        modal.close();
        renderAdmin();
        toast('GD pools and scores cleared. You can generate new pools.');
    } catch (e) { handleError(e); }
}
let gdDrive = null, gdRefreshTimer = null;
function stopGdRefresh() { if (gdRefreshTimer) clearInterval(gdRefreshTimer); gdRefreshTimer = null; }
async function refreshGdScores(id, quiet = false) {
    if (Object.keys(gdPoolDrafts).some(k=>k.startsWith(id+':')) || editingGdEvaluator || id !== gdDrive || !modal.open || !modal.classList.contains('gd-evaluation') || document.activeElement?.classList?.contains('gd-score') || document.activeElement?.classList?.contains('gd-evaluator-input')) return;
    const previousScroll = document.querySelector('.gd-evaluation .gd-pools')?.scrollTop || 0;
    try {
        await reloadAdmin();
        if (id !== gdDrive || !modal.open || !modal.classList.contains('gd-evaluation')) return;
        const d = state.drives.find(x => x.id === id);
        if (d?.gd) { modal.innerHTML = gdMarkup(d); const scroller = document.querySelector('.gd-evaluation .gd-pools'); if (scroller) scroller.scrollTop = previousScroll; }
    } catch (e) { if (!quiet) handleError(e); }
}
function editGdEvaluator(id, poolIndex) { editingGdEvaluator = `${id}:${poolIndex}`; const d = state.drives.find(x => x.id === id); if (modal.open && d?.gd) { modal.innerHTML = gdMarkup(d); document.querySelector(`#gd-evaluator-${poolIndex}`)?.focus(); } }
async function saveGdEvaluator(id, poolIndex) { const input = document.querySelector(`#gd-evaluator-${poolIndex}`), evaluatorName = input?.value.trim(); if (!evaluatorName) return toast('Enter the evaluator name before continuing.'); try { await api('/api/admin/drives/' + id + '/gd/evaluator', 'POST', { poolIndex, evaluatorName }); if(gdPoolDrafts[`${id}:${poolIndex}`])gdPoolDrafts[`${id}:${poolIndex}`].evaluatorName=evaluatorName; editingGdEvaluator = null; await reloadAdmin(); const d = state.drives.find(x => x.id === id); if (modal.open && d?.gd) modal.innerHTML = gdMarkup(d); toast(`Evaluator saved for Pool ${poolIndex < 26 ? String.fromCharCode(65 + poolIndex) : poolIndex + 1}.`); } catch (e) { handleError(e); } }
let gdPoolDrafts = {};
function gdPoolDraft(id, pi) {
    const d=state.drives.find(d=>d.id===id), pool=d?.gd?.pools[pi];
    if(!pool)return null;
    return gdPoolDrafts[`${id}:${pi}`] ||= {members:[...pool.members],evaluatorName:pool.evaluatorName,
        baseline:JSON.parse(JSON.stringify(Object.fromEntries(pool.members.map(k=>[k,d.gd.scores?.[k]||{}])))),
        scores:JSON.parse(JSON.stringify(Object.fromEntries(pool.members.map(k=>[k,{...(d.gd.scores?.[k]||{}),shortlisted:!!d.gd.scores?.[k]?.shortlisted}]))))};
}
function editGdPool(id,pi){gdPoolDraft(id,pi);const d=state.drives.find(d=>d.id===id);modal.innerHTML=gdMarkup(d);}
function saveGdShortlist(id,key,value){const d=state.drives.find(d=>d.id===id), pi=d.gd.pools.findIndex(p=>p.members.includes(key));gdPoolDraft(id,pi).scores[key].shortlisted=value;}
function saveGdScore(id,key,field,raw,input){
    const d=state.drives.find(d=>d.id===id),pi=d.gd.pools.findIndex(p=>p.members.includes(key)),draft=gdPoolDraft(id,pi);
    draft.scores[key][field]=raw.trim()===''?null:Number(raw);
    const score=draft.scores[key], fields=['initiative','content','communication','bodyLanguage'];
    score.total=fields.reduce((n,f)=>n+(Number.isFinite(score[f])?score[f]:0),0);
    const valid=raw.trim()==='' || (Number.isFinite(Number(raw)) && Number(raw)>=0 && Number(raw)<=5);
    input?.setCustomValidity?.(valid?'':'Enter a score from 0 to 5.');
    const total=input?.closest('tr')?.querySelector('.gd-total');
    if(total)total.textContent=fields.reduce((n,f)=>n+(Number.isFinite(score[f])?score[f]:0),0);
}
async function saveGdPool(id,pi,button){
    const draft=gdPoolDraft(id,pi);if(!draft)return;
    button.disabled=true;
    const controls=[...(button.closest?.('.gd-pool')?.querySelectorAll('input,select,button')||[])];const disabledBefore=controls.map(el=>el.disabled);controls.forEach(el=>el.disabled=true);
    try{const result=await api('/api/admin/drives/'+id+'/gd/pool-scores','POST',{poolIndex:pi,...draft});
        state.drives.find(d=>d.id===id).gd=result.gd;
        if (state.drives.find(d=>d.id===id).role === 'sales') renderAdmin();
        delete gdPoolDrafts[`${id}:${pi}`];
        const scroll=document.querySelector('.gd-pools')?.scrollTop||0;modal.innerHTML=gdMarkup(state.drives.find(d=>d.id===id));
        const el=document.querySelector('.gd-pools');if(el)el.scrollTop=scroll;toast('Pool scores and recommendations saved.');
    }catch(e){controls.forEach((el,i)=>el.disabled=disabledBefore[i]);button.disabled=false;handleError(e);}
}
function questionOverview() { const importAction = `<label class="import-question-action">Import question sets<input type="file" accept="application/json,.json" onchange="importQuestionFile(this)"></label>`; return heading('Question overview', 'Manage the default question sets for your recruitment drives.', importAction) + `<div class="notice">Analytics Consultant drives start with Aptitude. Sales Consultant drives start with Sales Aptitude. Both roles include Group Discussion. Sales drives continue to a Q/A evaluation. Language & Reasoning and Prompt Engineering are available for Analytics drives.</div><div class="ready-grid question-banks">${TYPES.map(t => { let qs = state.questionSets[t.id], minutes = Number(state.durations?.[t.id] || durationMinutes(t.id)); return `<section class="card"><div class="card-body"><span class="chip">${qs.length} questions</span><h3>${t.name}</h3><p>${t.id === 'language' ? '20 Language Proficiency + 5 Data Interpretation questions' : t.description}</p><div class="duration-editor"><label for="duration-${t.id}">Test time (minutes)</label><div class="row"><input id="duration-${t.id}" type="number" min="1" max="180" step="1" value="${minutes}" aria-label="${t.name} timer in minutes"><button class="small" onclick="saveDuration('${t.id}')">Save time</button></div></div>${writtenTest(t.id) ? '<div class="bank-summary">Separate evaluation</div>' : `<div class="bank-summary">${qs.filter(keyReady).length} answer keys · ${qs.filter(q => q.type === 'text').length} written responses</div>`}<div class="row"><button class="primary small" onclick="openQuestionManager('${t.id}')">Update questions</button><button class="small" ${qs.length ? '' : 'disabled'} onclick="serverDownload('/api/admin/question-sets/${t.id}/export', '${t.name} Question Set.docx')">Export question set</button></div></div></section>`; }).join('')}</div>`; }
function saveDuration(type) { let input = document.getElementById('duration-' + type), minutes = Number(input?.value); if (!Number.isInteger(minutes) || minutes < 1 || minutes > 180) { toast('Enter a whole number from 1 to 180 minutes.'); return; } state.durations[type] = minutes; state.sessions.forEach(s => { if (s.type === type && !s.closedAt && !(s.attempts || []).length) s.durationMinutes = minutes; }); save(); render(); toast('Test time updated. It applies to candidates who start a test using this setting.'); }
async function createTest(driveId, type) {
    const input=document.querySelector('#testAvailableAt');
    if(!input?.value || !input.reportValidity())return;
    const availableAt=Date.parse(input.value+':00+05:30');
    if(!Number.isFinite(availableAt))return toast('Select a valid date and time.');
    try {
        await flushAdmin();
        const result=await api('/api/admin/drives/'+driveId+'/tests','POST',{type,availableAt});
        await reloadAdmin(); expandedDrive=driveId; modal.close(); renderAdmin();
        toast(result.existing?'The existing test link is ready to copy.':'Test link generated and saved.');
    } catch(e){handleError(e);}
}
function durationMinutes(value) { if (value && typeof value === 'object' && Number.isInteger(value.durationMinutes)) return value.durationMinutes; let type = typeof value === 'string' ? value : value?.type; if (type === 'sales') return state.durations?.sales || 30; return type === 'aptitude' ? 15 : type === 'language' ? 20 : 30; }
function elapsedMinutes(a) { if (Number.isFinite(a.importedElapsedMinutes)) return Math.max(0, a.importedElapsedMinutes); return a.submittedAt ? Math.max(0, (a.submittedAt - a.startedAt) / 60000) : null; }
function gradeAttempt(s, a) {
    if (s.type === 'sales') {
        return {total: a.salesScore ?? null, pending: a.salesScore == null ? 1 : 0, results: []};
    }
    if (Number.isFinite(a.importedScore)) return { total: a.importedScore, pending: 0, results: [] }; let total = 0, pending = 0; let results = (s.questions || []).map(q => { let v = a.responses?.[q.id], answered = answerPresent(q, v), manual = a.manualMarks?.[q.id]; if (manual !== undefined && Number.isFinite(manual)) {
    total += manual;
    return { id: q.id, score: manual, status: 'Manually marked' };
} if (!answered)
    return { id: q.id, score: 0, status: 'Unanswered' }; if (q.type === 'text' || !keyReady(q)) {
    pending++;
    return { id: q.id, score: null, status: 'Needs review' };
} let correct = false; if (q.type === 'matching')
    correct = q.pairs.every((p, i) => v[i] === i);
else if (q.type === 'ranking')
    correct = JSON.stringify(v) === JSON.stringify(q.key);
else
    correct = JSON.stringify([...v].sort()) === JSON.stringify([...q.key].sort()); let score = correct ? q.correctScore : q.wrongScore; total += score; return { id: q.id, score, status: correct ? 'Correct' : 'Wrong' }; }); return { total: Math.round(total * 1000000) / 1000000, pending, results }; }
let responseSession = null, responseFilters = { minMarks: '', minTime: '' }, reviewAttempt = null;
function scoreDistribution(test) {
    if (test.type === 'sales') {
        const marked = test.attempts.filter(a => Number.isFinite(a.salesScore)).length;
        const submitted = test.attempts.filter(a => a.submittedAt).length;
        return marked + ' of ' + submitted + ' submitted responses marked';
    }
    const thresholds = test.type === 'aptitude' ? [12, 18] : [10, 16];
    const labels = [`<${thresholds[0]}`, `${thresholds[0]}–${thresholds[1]}`, `>${thresholds[1]}`];
    const scores = test.attempts.filter(a => a.submittedAt).map(a => gradeAttempt(test, a).total);
    const counts = [scores.filter(n => n < thresholds[0]).length, scores.filter(n => n >= thresholds[0] && n <= thresholds[1]).length, scores.filter(n => n > thresholds[1]).length];
    const percents = counts.map(n => scores.length ? Math.round(100 * n / scores.length) : 0);
    return `<div class="score-distribution-title">Score distribution · ${scores.length} submitted</div><div class="score-distribution-bar" role="img" aria-label="Score distribution: ${labels.map((label, i) => label + ': ' + percents[i] + '% (' + counts[i] + ')').join(', ')}">${percents.map((pct, i) => `<span class="score-segment score-segment-${i}" style="width:${pct}%" title="${labels[i]}: ${pct}% (${counts[i]})"><b>${pct ? pct + '%' : ''}</b></span>`).join('')}</div><div class="score-distribution-labels">${labels.map((label, i) => `<span><i class="score-legend-swatch score-segment-${i}"></i><b>${label}</b><small>${percents[i]}% · ${counts[i]}</small></span>`).join('')}</div>`;
}
function languageScoreParts(test, grading) {
    const scores = new Map(grading.results.map(result => [result.id, result.score]));
    return [test.questions.slice(0,20), test.questions.slice(20,25)].map(group => {
        const values = group.map(q => scores.get(q.id));
        return values.some(v => v == null) ? null : Math.round(values.reduce((n,v) => n + v, 0) * 1000000) / 1000000;
    });
}
let responseColumnFilters = {};
let responseSelected = new Set();
function selectResponseRow(id, checked) { if(checked)responseSelected.add(id);else responseSelected.delete(id); syncResponseSelectionHeader(); }
function selectAllResponseRows(checked) {
 const test=state.sessions.find(s=>s.id===responseSession);
 responseRows(test).forEach(({a})=>{if(checked)responseSelected.add(a.id);else responseSelected.delete(a.id)});
 updateResponseTable();
}
function syncResponseSelectionHeader() {
 const test=state.sessions.find(s=>s.id===responseSession), box=document.querySelector('#response-select-all');
 if(!box||!['aptitude','sales','language'].includes(test?.type))return;
 const rows=responseRows(test), count=rows.filter(({a})=>responseSelected.has(a.id)).length;
 box.checked=rows.length>0&&count===rows.length;box.indeterminate=count>0&&count<rows.length;box.disabled=!rows.length;
}
function responseShortlistPayload(revert, aptitude) {
 if(aptitude&&responseSelected.size)return {value:!revert,attemptIds:[...responseSelected]};
 return revert&&!aptitude ? {value:false} : {...responseFilters,columnFilters:responseColumnFilters,value:!revert};
}
const RESPONSE_NUMBERS = new Set(['marks','minutes','languageScore','reasoningScore']);
function responseColumns(test) {
    return [['driveName','Drive name'],['name','Student name'],['studentId','Student ID'],['marks',test.type==='language'?'Total marks':'Marks obtained'],
        ...(test.type==='language'?[['languageScore','Language score (20)'],['reasoningScore','Reasoning score (5)']]:[]),
        ['minutes','Time taken (min)'],['shortlisted','Shortlisted'],...(firstRound(test.type)?[['remarks','Remarks']]:[])];
}
function responseCellValue(row,key,test) {
    if(key==='driveName')return state.drives.find(d=>d.id===test.driveId)?.name||test.name;
    if(key==='name'||key==='studentId')return row.a[key];
    if(key==='marks')return row.a.submittedAt?row.g.total:null;
    if(key==='minutes')return row.minutes;
    if(key==='shortlisted')return row.a.shortlisted?'Yes':'No';
    if(key==='remarks')return row.a.shortlistRemarks||'';
    return row.a.submittedAt?languageScoreParts(test,row.g)[key==='languageScore'?0:1]:null;
}
function responseColumnMatches(row,key,filter,test) {
    const value=responseCellValue(row,key,test);
    if(RESPONSE_NUMBERS.has(key))return responseNumberMatches(value,filter.op,filter.value,filter.upper);
    if(filter.values)return filter.values.includes(value);
    return String(value||'').toLocaleLowerCase().includes((filter.text||'').toLocaleLowerCase());
}
function responseHeader(test) {
    return responseColumns(test).map(([key,label])=>'<th scope="col"><button type="button" class="final-header-filter '+(responseColumnFilters[key]?'is-filtered':'')+'" aria-label="Filter '+esc(label)+'" aria-haspopup="dialog" aria-expanded="false" data-filter-key="'+key+'" data-filter-scope="response" onclick="openFinalColumnFilter(this.dataset.filterKey,this,this.dataset.filterScope)"><span>'+esc(label)+'</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 3h12L9.5 8v4l-3 1V8z" fill="none" stroke="currentColor" stroke-width="1.4"/></svg></button></th>').join('')+(test.type==='language'?'<th>Review</th>':'');
}
function setResponseColumnFilter(key,value) {
    if(value)responseColumnFilters[key]=value;else delete responseColumnFilters[key];
    closeFinalColumnFilter();updateResponseTable();
}
function responseFilterChips(test) {
    return responseColumns(test).filter(([key])=>responseColumnFilters[key]).map(([key,label])=>'<button class="final-filter-chip" data-filter-key="'+key+'" onclick="setResponseColumnFilter(this.dataset.filterKey,null)">'+esc(label)+': <b>'+esc(finalFilterDescription(key,responseColumnFilters[key]))+'</b><span>×</span></button>').join('');
}
function updateResponseTable() {
    const test = state.sessions.find(x => x.id === responseSession), rows = responseRows(test), error = filterValidation();
    document.querySelector('#response-filter-error').textContent = error;
    document.querySelector('#responseCount').textContent = rows.length + ' of ' + test.attempts.length + ' candidates · ' + test.attempts.filter(a => a.shortlisted).length + ' shortlisted';
    const drive = state.drives.find(x => x.id === test.driveId)?.name || test.name;
    const chart = document.querySelector('#score-distribution'); if (chart) chart.innerHTML = scoreDistribution(test);
    const target = document.querySelector('#responseTable');
    const chips=document.querySelector('#response-active-filters');if(chips)chips.innerHTML=responseFilterChips(test);
    const aptitude = firstRound(test.type), language = test.type === 'language';
    const head = (aptitude || language ? '<th scope="col" style="width:36px"><input id="response-select-all" type="checkbox" aria-label="Select or deselect all visible candidates" onchange="selectAllResponseRows(this.checked)"></th>' : '') + responseHeader(test);
    const body = rows.map(({a,g,minutes}) => {
        const parts = languageScoreParts(test,g);
        const review = !aptitude && !a.importedSource ? '<button class="small" ' + (!a.submittedAt?'disabled':'') + ' onclick="reviewAttempt=reviewAttempt===\'' + a.id + '\'?null:\'' + a.id + '\';updateResponseTable()">' + (reviewAttempt===a.id?'Close review':'Review marks') + '</button>' : '';
        return '<tr>' + (aptitude || language ? '<td><input type="checkbox" aria-label="Select '+esc(a.name)+'" '+(responseSelected.has(a.id)?'checked':'')+' onchange="selectResponseRow(\''+a.id+'\',this.checked)"></td>' : '') + '<td>' + esc(drive) + '</td><td>' + esc(a.name) + '</td><td>' + esc(a.studentId) + '</td><td><span class="marks-total">' + (a.submittedAt ? g.total ?? '—' : '—') + '</span>' + (test.type === 'sales' && g.pending && a.submittedAt ? '<small>Awaiting marks</small>' : g.pending && a.submittedAt ? '<small>' + g.pending + ' pending · provisional</small>' : '') + '</td>' + (language ? parts.map(value => '<td>' + (a.submittedAt ? value ?? '—' : '—') + '</td>').join('') : '') + '<td>' + (minutes === null ? '—' : minutes.toFixed(2)) + '</td><td>' + (a.shortlisted ? 'Shortlisted' : 'Not shortlisted') + '</td><td class="shortlist-remarks">' + (aptitude ? esc(a.shortlistRemarks || '') : review) + '</td></tr>' + (!aptitude && reviewAttempt === a.id ? '<tr class="review-marks"><td colspan="10">' + reviewMarks(test,a,g) + '</td></tr>' : '');
    }).join('');
    target.innerHTML = '<table><thead><tr>' + head + '</tr></thead><tbody>' + (body || '<tr><td colspan="'+(responseColumns(test).length+(language?1:0)+(aptitude||language?1:0))+'" class="results-empty">No candidates match these filters.</td></tr>') + '</tbody></table>';
    syncResponseSelectionHeader();
}
function readableAnswer(q, value) {
 if(!answerPresent(q,value))return 'Not answered';
 if(q.type==='text')return String(value);
 if(q.type==='matching')return (q.pairs||[]).map((p,i)=>p.left+' → '+(q.pairs[value[i]]?.right??'Not answered')).join('\n');
 if(Array.isArray(value))return value.map(i=>q.options?.[i]??'Not answered').join(q.type==='ranking'?' → ':'; ');
 return String(value);
}
function reviewMarks(s, a, g) { return `<p class="sub">Review answers and set individual marks. Manual marks replace automatic marks. Enter a value between each question’s wrong-answer score and maximum score.</p>${(s.questions || []).map((q, i) => { let result = g.results[i]; return `<section class="review-question"><div><h4>Q${i + 1} · ${esc(q.text)}</h4>${questionContext(q)}<p><b>Candidate answer</b><br>${esc(readableAnswer(q, a.responses?.[q.id]))}</p>${q.referenceAnswer ? `<p><b>Reference answer</b><br>${esc(q.referenceAnswer)}</p>` : ''}${q.reviewNote ? `<div class="notice">${esc(q.reviewNote)}</div>` : ''}<span class="chip">${result.status}</span></div><div><label for="mark-${a.id}-${q.id}">Marks (${q.wrongScore} to ${q.correctScore})</label><input id="mark-${a.id}-${q.id}" type="number" step="any" min="${q.wrongScore}" max="${q.correctScore}" value="${result.score ?? ''}" onchange="saveQuestionMark('${s.id}','${a.id}','${q.id}',this.value)"><small>Saved when changed</small>${a.manualMarks?.[q.id] !== undefined ? `<button class="quiet small" onclick="deleteManualMark('${s.id}','${a.id}','${q.id}')">Reset to automatic</button>` : ''}</div></section>`; }).join('')}`; }
function promptExportReady(s) { return !!s.closedAt || s.attempts.length > 0 && s.attempts.every(a => a.submittedAt); }
function showPromptResponses(s) {
 settlePromptSessions(); let ready=promptExportReady(s);
 modal.className='results-dialog';
 let candidates=s.attempts.map(a=>'<article class="question-item"><div class="row between"><div><b>'+esc(a.name)+'</b><p class="sub">'+esc(a.studentId)+' · '+(a.submittedAt?elapsedMinutes(a).toFixed(2)+' minutes':'In progress')+'</p></div><div class="row"><label class="prompt-score-control">Score / 10 <input type="number" min="0" max="10" step="0.5" value="'+(a.promptScore??'')+'" '+(!a.submittedAt?'disabled':'')+' onchange="savePromptScore(\''+s.id+'\',\''+a.id+'\',this.value)"></label><span class="chip">'+(a.submittedAt?'Submitted':'In progress')+'</span></div></div>'+(a.submittedAt?'<details><summary>Read response</summary><div class="detail-answer">'+esc(promptAnswerText(s,a))+'</div></details>':'')+'</article>').join('')||'<div class="empty">No candidates yet.</div>';
 modal.innerHTML='<header class="results-header"><div class="row between"><div><h2>Prompt Engineering · Responses</h2><p class="sub">'+esc(s.name)+' · 30-minute test · Separate evaluation</p></div><button class="quiet" onclick="modal.close()" aria-label="Close responses">✕</button></div><p class="sub">'+s.attempts.filter(a=>a.submittedAt).length+' of '+s.attempts.length+' registered candidates submitted. '+(ready?(s.closedAt?'Test has ended. Excel export is ready.':'All current responses are submitted. The test link remains open. Excel export is ready.'):'Excel export unlocks when all registered candidates submit or the admin stops the test.')+'</p></header><div class="prompt-result-list">'+candidates+'</div><footer class="results-footer"><span class="sub">Scores are saved per candidate out of 10. Export one workbook with a separate sheet for each candidate.</span><button class="primary small" '+(!ready||!s.attempts.length?'disabled':'')+' onclick="exportPromptWorkbook(\''+s.id+'\')">↓ Export prompt responses to Excel</button></footer>';
 if(!modal.open)modal.showModal();
}
function promptAnswerText(s, a) { if (a.responses && s.questions?.length)
    return s.questions.map((q, i) => `Question ${i + 1}\n${q.text}\n\nResponse\n${String(a.responses[q.id] || '(No answer entered)')}`).join('\n\n'); return a.answer || '(No answer entered)'; }
// Clearly labelled sample rows make the response table and exports reviewable without taking tests.
// Offline OOXML exports: a small ZIP store writer avoids network dependencies.
function overviewCounts(drive) {
 const tests=driveTests(drive.id), all=tests.flatMap(t=>t.attempts||[]), attended=new Set(all.filter(a=>a.startedAt||a.submittedAt).map(a=>a.studentId.normalize('NFKC').toLowerCase())).size;
 const aptitude=new Set(tests.filter(t=>firstRound(t.type)).flatMap(t=>(t.attempts||[]).filter(a=>a.shortlisted).map(a=>a.studentId.normalize('NFKC').toLowerCase()))).size, decisions=Object.values(drive.finalDecisions||{});
 return {attended,aptitude,interview:decisions.filter(d=>d.interviewShortlisted).length,selected:decisions.filter(d=>d.outcome==='selected').length,onHold:decisions.filter(d=>d.outcome==='on-hold').length};
}
function overviewSummary(totals) {
    const metrics = [
        ['college', totals.completedDrives, 'Completed Drives'],
        ['attended', totals.attended, 'Candidates attended'],
        ['interview', totals.interview, 'Interview shortlisted'],
        ['selected', totals.selected, 'Selected'],
        ['hold', totals.onHold, 'On hold']
    ];
    return `<ul class="overview-summary" aria-label="Recruitment totals">${metrics.map(([icon, value, label]) => `
        <li class="overview-summary-tile">
            <span class="overview-summary-icon overview-summary-${icon}">${uiIcon(icon)}</span>
            <div><span>${label}</span><strong>${value.toLocaleString()}</strong></div>
        </li>`).join('')}</ul>`;
}
function overviewCard(drive, count = overviewCounts(drive)) {
    const status = driveStatus(drive);
    const metrics = [
        ['attended', count.attended, 'Attended'],
        ['aptitude', count.aptitude, drive.role === 'sales' ? 'Sales Aptitude shortlist' : 'Aptitude shortlist'],
        ['interview', count.interview, 'Interview shortlisted'],
        ['selected', count.selected, 'Selected'],
        ['hold', count.onHold, 'On hold']
    ];
    const metricRows = metrics.map(([icon, value, label]) => {
        const undecided = !drive.finishedAt && (icon === 'selected' || icon === 'hold') && value === 0;
        return `<div class="overview-metric-row"><span class="overview-metric-icon metric-${icon}">${uiIcon(icon)}</span><div class="overview-metric-copy"><span>${label}</span><strong>${undecided ? '' : value}</strong></div></div>`;
    }).join('');
    return `<article class="overview-drive-card card"><div class="overview-card-head"><span class="overview-drive-icon">${uiIcon('college')}</span><div><strong>${esc(drive.name)}</strong><small>${roleName(drive)} · ${drive.finishedAt ? `Finished ${date(drive.finishedAt)}` : `Created ${date(drive.createdAt)}`}</small></div>${badge(status)}</div><div class="overview-metrics">${metricRows}</div><div class="overview-open"><button class="overview-score-link" onclick="showFinalScores('${drive.id}')">Open final scores</button><button class="overview-drive-link" onclick="openDriveScheduler('${drive.id}')"><span>Open drive</span><span class="overview-open-arrow">${uiIcon('arrow')}</span></button></div></article>`;
}
function overviewPage() {
    const totals = {completedDrives: 0, attended: 0, interview: 0, selected: 0, onHold: 0};
    const countsByDrive = new Map();
    for (const drive of state.drives) {
        const count = overviewCounts(drive);
        countsByDrive.set(drive.id, count);
        totals.completedDrives += Number(Boolean(drive.finishedAt));
        totals.attended += count.attended;
        totals.interview += count.interview;
        totals.selected += count.selected;
        totals.onHold += count.onHold;
    }
    const renderCard = drive => overviewCard(drive, countsByDrive.get(drive.id));
    const live = state.drives.filter(d => !d.finishedAt).sort((a, b) => b.createdAt - a.createdAt), finished = state.drives.filter(d => d.finishedAt).sort((a, b) => b.finishedAt - a.finishedAt);
    const liveCards = live.map(renderCard).join('') || '<div class="empty card">No live or upcoming drives yet. Start a drive to begin.</div>';
    const finishedCards = finished.map(renderCard).join('') || '<div class="empty card">No finished drives yet.</div>';
    return `<div class="heading overview-heading"><div><h1>Overview</h1></div><button class="primary" onclick="startDrive()">＋ Start a drive</button></div>${overviewSummary(totals)}<section class="overview-section"><div class="overview-section-heading"><h2>Live Drives</h2><span class="chip status-live">${live.length} drives</span></div><div class="overview-drive-grid">${liveCards}</div></section><section class="overview-section"><div class="overview-section-heading"><div><h2>Finished drives</h2><p class="sub">Drives ended by an administrator.</p></div><span class="chip status-finished">${finished.length} drives</span></div><div class="overview-drive-grid">${finishedCards}</div></section>`;
}
function openDriveScheduler(id) { expandedDrive = id; filterName = ''; filterStatus = 'all'; view = 'sessions'; renderAdmin(); }
function renderAdmin() { if (!['overview', 'sessions', 'question', 'final'].includes(view)) view = 'overview'; const content = view === 'overview' ? overviewPage() : view === 'question' ? questionOverview() : view === 'final' ? finalScoresPage() : scheduler(); app.innerHTML = shell(content); }
function responseNumberMatches(value, op, target, upper) {
    const present=typeof value==='number'&&Number.isFinite(value);
    if(op==='blank')return !present; if(op==='notblank')return present;
    if(target===''||target==null)return true; if(!present)return false;
    const n=Number(target);
    return ({gte:()=>value>=n,gt:()=>value>n,lte:()=>value<=n,lt:()=>value<n,eq:()=>value===n,between:()=>value>=n&&value<=Number(upper)})[op||'gte']?.()||false;
}
function responseRows(s) { return sortTableRows(s.attempts.map(a=>({a,g:gradeAttempt(s,a),minutes:elapsedMinutes(a)})).filter(r=>{
    const f=responseFilters,aptitude=firstRound(s.type);
    return responseNumberMatches(r.a.submittedAt?r.g.total:null,aptitude?f.marksOp:'gte',f.minMarks,f.maxMarks)&&responseNumberMatches(r.minutes,aptitude?f.timeOp:'gte',f.minTime,f.maxTime)&&Object.entries(responseColumnFilters).every(([key,filter])=>responseColumnMatches(r,key,filter,s));
}).sort((x,y)=>Number(!!y.a.submittedAt)-Number(!!x.a.submittedAt)||(y.g.total-x.g.total)||((x.minutes??Infinity)-(y.minutes??Infinity))),'response', (row,key)=>responseCellValue(row,key,s)); }
function filterValidation() {
    const aptitude=firstRound(state.sessions.find(s=>s.id===responseSession)?.type),f=responseFilters;
    for(const [key,op,upper] of [['minMarks',aptitude?(f.marksOp||'gte'):'gte','maxMarks'],['minTime',aptitude?(f.timeOp||'gte'):'gte','maxTime']]){
        if(['blank','notblank'].includes(op))continue;
        if(f[key]!==''&&f[key]!=null&&!Number.isFinite(Number(f[key])))return 'Enter valid numeric filter values.';
        if(op==='between'&&(f[key]===''||f[upper]===''||f[upper]==null||!Number.isFinite(Number(f[upper]))||Number(f[upper])<Number(f[key])))return 'Enter a valid range: the upper value must be at least the lower value.';
        if(key==='minTime'&&f[key]!==''&&Number(f[key])<0)return 'Time must be zero or positive.';
    } return '';
}
function responseFilterControl(key,label,aptitude) {
    const opKey=key==='minMarks'?'marksOp':'timeOp',upperKey=key==='minMarks'?'maxMarks':'maxTime';
    return '<div class="response-number-filter"><label for="filter-'+key+'">'+label+'</label>'+(aptitude?'<select aria-label="'+label+' comparison" data-filter-key="'+key+'" onchange="changeResponseOperator(this.dataset.filterKey,this.value)">'+Object.entries(FINAL_OPERATORS).map(([op,text])=>'<option value="'+op+'">'+text+'</option>').join('')+'</select>':'')+'<div class="response-filter-values"><input id="filter-'+key+'" type="number" step="any" aria-label="'+label+' value" oninput="responseFilters.'+key+'=this.value;updateResponseTable()"><input id="filter-'+upperKey+'" type="number" step="any" hidden placeholder="Upper value" aria-label="'+label+' upper value" oninput="responseFilters.'+upperKey+'=this.value;updateResponseTable()"></div></div>';
}
function changeResponseOperator(key,op) {
    const opKey=key==='minMarks'?'marksOp':'timeOp',upperKey=key==='minMarks'?'maxMarks':'maxTime';
    responseFilters[opKey]=op;
    document.querySelector('#filter-'+key).hidden=['blank','notblank'].includes(op);
    document.querySelector('#filter-'+upperKey).hidden=op!=='between'; updateResponseTable();
}
function clearResponseFilters() { responseFilters={minMarks:'',minTime:''};responseColumnFilters={};closeFinalColumnFilter();updateResponseTable(); }
function deleteQuizQuestion(type, index) { if (!modal.open || !modal.className.includes('question-manager') || managerType !== type)
    openQuestionManager(type); if (managerReadOnly)
    return; if (draftIndex !== -2) {
    toast('Save or cancel your current edit before deleting a question.');
    return;
} let q = managerQuestions()[index]; if (!q)
    return; document.querySelector('#manager-question-' + index).innerHTML = `<div class="delete-question-confirm"><h3>Delete question ${index + 1}?</h3><p class="sub">${esc(q.text.slice(0, 200))}</p><p class="sub">${managerDrive ? 'This removes the question from this drive’s test.' : 'This removes the question from the default set. Existing generated tests retain their own copy.'}</p><div class="row"><button class="small" onclick="refreshQuestionManager()">Keep question</button><button class="danger small" onclick="confirmDeleteQuestion(${index})">Delete question</button></div></div>`; }
function confirmDeleteQuestion(index) { let s = managerDrive ? driveTests(managerDrive).find(s => s.type === managerType) : null; if (managerReadOnly || s && (s.attempts.length || s.closedAt)) {
    toast('This test has started or finished. Questions are locked.');
    return;
} managerQuestions().splice(index, 1); commitManagerQuestions(); save(); refreshQuestionManager(); renderAdmin(); toast('Question deleted.'); }
function confirmSubmit() { expire(); settlePromptSessions(); let { s, a } = currentQuiz(); if (!a || a.submittedAt || s.closedAt) {
    render();
    return;
} let answered = [], unanswered = []; s.questions.forEach((q, i) => (answerPresent(q, a.responses?.[q.id]) ? answered : unanswered).push({ q, number: i + 1 })); let section = (name, items, open) => `<details class="submission-group" ${open ? 'open' : ''}><summary>${name} · ${items.length} question${items.length === 1 ? '' : 's'}</summary><div class="submission-number-list">${items.length ? items.map(x => 'Q' + x.number).join(', ') : 'None'}</div><div class="submission-list">${items.map(({ q, number }) => `<p><b>Q${number}</b> · ${esc(q.text)}</p>`).join('')}</div></details>`; dialog('Are you sure you want to submit?', `<p class="sub">Review your progress before submitting. You cannot edit your answers afterwards.</p><div class="submit-summary"><div><strong>${answered.length}</strong><small>Answered</small></div><div><strong>${unanswered.length}</strong><small>Unanswered</small></div><div><strong class="time" data-clock="${a.id}">${clock(timeLeft(a))}</strong><small>Time remaining</small></div></div>${section('Answered', answered, false)}${section('Unanswered', unanswered, true)}<div class="notice">${writtenTest(s.type) ? 'Your response is evaluated separately.' : 'Unanswered questions score 0.'} Choose Continue test to keep working, or Submit test to finish.</div>`, `<button onclick="modal.close()">Continue test</button><button class="primary" onclick="submitAnswer()">Submit test</button>`, true); modal.classList.add('submission-review'); }
function salesActions(id) {
    return `<button class="small" onclick="serverDownload('/api/admin/tests/${id}/sales-responses','Sales Aptitude.xlsx')">Export candidate responses</button>
        <button class="small" onclick="document.getElementById('salesMarksFile').click()">Import candidate marks</button>
        <input id="salesMarksFile" type="file" hidden accept=".xlsx" onchange="importSalesMarks('${id}',this)">`;
}
async function importSalesMarks(id, input) {
    const file = input.files[0];
    input.value = '';
    if (!file) return;
    try {
        await flushAdmin();
        const data = new FormData();
        data.append('file', file);
        const response = await fetch('/api/admin/tests/' + id + '/sales-marks', {
            method: 'POST', credentials: 'same-origin', headers: {'X-CSRF-Token': csrf}, body: data
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Marks import failed.');
        await reloadAdmin();
        if (modal.open && responseSession === id && document.querySelector('#responseTable')) updateResponseTable();
        toast(result.updated + ' scores imported. ' + result.skipped + ' blank marks skipped.');
    } catch (error) {
        handleError(error);
    }
}
function openResultsTable(id) { expire(); settlePromptSessions(); let s = state.sessions.find(s => s.id === id); if (s.type === 'prompt') {
    showPromptResponses(s);
    return;
} responseSession = id; responseSelected = new Set(); responseFilters = { minMarks: '', minTime: '' }; responseColumnFilters = {}; reviewAttempt = null; modal.className = 'results-dialog'; modal.innerHTML = `<header class="results-header"><div class="row between"><div><h2>${typeInfo(s.type).name} · Responses</h2><p class="sub">${esc(state.drives.find(d => d.id === s.driveId)?.name || s.name)} · ${durationMinutes(s)}-minute test</p></div><button class="quiet" onclick="modal.close()" aria-label="Close responses">✕</button></div><p class="sub">${s.type === 'sales' ? 'Export all submitted responses, fill in Marks and upload the workbook. Blank marks keep existing scores.' : 'Filter by marks and time taken. Totals with pending questions are provisional.'}</p></header><section class="results-controls response-controls"><div id="score-distribution" class="score-distribution"></div>${['aptitude','sales','language'].includes(s.type) ? '<div class="shortlist-actions"><button class="primary small" onclick="shortlistFilteredCandidates()">Shortlist filtered candidates</button><button class="small" onclick="shortlistFilteredCandidates(true)">Revert shortlisting</button>'+ (s.type==='sales' ? salesActions(s.id) : s.type==='aptitude'?(!state.drives.find(d=>d.id===s.driveId)?.finishedAt?'<button class="small" onclick="openAddCandidate()">＋ Add candidate</button>':'')+'<button class="small candidate-review-action" data-test-id="'+s.id+'" onclick="openAptitudeReview(this.dataset.testId)">View candidate responses</button>':'')+'</div>' : ''}<div id="response-filter-error" class="filter-error" role="alert"></div></section><div id="response-active-filters" class="final-active-filters"></div><div class="results-scroll response-results-scroll" id="responseTable" onscroll="closeFinalColumnFilter()"></div><footer class="results-footer"><div><span id="responseCount" class="sub"></span><div class="bulk-note">Shortlisting applies to completed candidates with final marks. Shortlist and revert affect checked candidates first, otherwise filtered rows; with neither, all candidates.</div></div><div class="export-actions"><button class="small" onclick="clearResponseFilters()">Clear filters</button><button class="small" onclick="exportResponsesExcel()">↓ Export filtered to Excel</button></div></footer>`; updateResponseTable(); if (!modal.open)
    modal.showModal(); }
// Server adapter for the approved two-page UI. No assessment keys or candidate records ship in JS.
let adminMutationEpoch = 0, adminReloadSequence = 0;
let csrf = '', revision = 0, serverOffset = 0, adminPending = null, adminSaving = null, adminBlocked = false;
let candidateDirty = false, candidateSaving = null, saveDelay = null;
let lastPoll = -Infinity, candidatePolling = false, candidateClock = null;
function serverNow() {
    if (view === 'candidate' && candidateClock)
        return candidateClock.serverMs + performance.now() - candidateClock.sampleMs;
    return Date.now() + serverOffset;
}
function uuid() { return crypto.randomUUID(); }
function timeLeft(a) { return Math.max(0, Math.ceil((a.deadline - serverNow()) / 1000)); }
function expire() { return false; } // The server alone expires and finalizes attempts.
function settlePromptSessions() { }
function render() { if (view === 'candidate')
    renderCandidate();
else
    renderAdmin(); }
function statusMessage(message, error = false) { let el = document.querySelector('#connectionStatus'); if (el) { el.textContent = message; el.style.color = error ? '#af403c' : '#087e78'; } }
async function api(path, method = 'GET', body) { if(method !== 'GET' && path.startsWith('/api/admin/')) adminMutationEpoch++; let response = await fetch(path, { method, credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf }, body: body === undefined ? undefined : JSON.stringify(body) }); let data = await response.json(); if(method !== 'GET' && path.startsWith('/api/admin/')) adminMutationEpoch++; if (!response.ok) {
    let e = new Error(data.error || 'Request failed.');
    e.status = response.status;
    throw e;
} if (data.serverNow) {
    serverOffset = data.serverNow - Date.now();
    if (path.startsWith('/api/candidate/') && (!candidateClock || data.serverNow >= candidateClock.serverMs))
        candidateClock = {serverMs: data.serverNow, sampleMs: performance.now()};
} return data; }
function hydrate(value) { state = value; state.questionSets.sales ??= []; state.durations = { aptitude: 15, language: 20, prompt: 30, sales: 30, ...(value.durations || {}) }; state.banks = {}; TYPES.forEach(t => state.banks[t.id] = bankText(t.id)); state.sessions.forEach(s => { s.question = s.questions?.map(q => q.text).join('\n\n') || ''; s.attempts = s.attempts || []; }); }
function editableState() { return { drives: state.drives, sessions: state.sessions, questionSets: state.questionSets, durations: state.durations }; }
function save() { if (view === 'candidate') {
    candidateDirty = true;
    statusMessage('Saving your response…');
    clearTimeout(saveDelay);
    saveDelay = setTimeout(() => flushCandidate().catch(handleError), 1000);
    return;
} if (adminBlocked) {
    statusMessage('Unsaved changes. Reload the page before editing further.', true);
    return;
} adminPending = JSON.parse(JSON.stringify(editableState())); return flushAdmin().then(() => true, error => { handleError(error); return false; }); }
async function flushAdmin() { if (adminSaving)
    return adminSaving; adminSaving = (async () => { while (adminPending) {
    let snapshot = adminPending;
    adminPending = null;
    statusMessage('Saving changes…');
    try {
        let result = await api('/api/admin/state', 'PUT', { revision, state: snapshot });
        revision = result.revision;
        if (!adminPending) {
            hydrate(result.state);
            if (!modal.open)
                renderAdmin();
            statusMessage('All changes saved');
        }
    }
    catch (e) {
        adminPending = null;
        if(e.status===409){
            const latest=await api('/api/admin/state');revision=latest.revision;hydrate(latest.state);adminBlocked=false;
            if(!modal.open)renderAdmin();
            e.message='Another administrator saved a change. The latest data has been loaded; please retry your change.';
        }else adminBlocked = true;
        statusMessage('Changes were not saved. ' + e.message + ' Reload before continuing.', true);
        throw e;
    }
} })(); try {
    await adminSaving;
}
finally {
    adminSaving = null;
} }
function handleError(error) { statusMessage(error.message || 'Connection unavailable. Retry without closing this page.', true); toast(error.message || 'Connection unavailable. Please retry.'); }
async function reloadAdmin() { await flushAdmin(); if (adminBlocked)
    throw new Error('Reload this page before continuing.'); const sequence=++adminReloadSequence, epoch=adminMutationEpoch; let data = await api('/api/admin/state'); if(sequence!==adminReloadSequence || epoch!==adminMutationEpoch || adminPending || data.revision<revision)return; revision = data.revision; hydrate(data.state); }
function goAdmin(page = 'sessions') { if (view === 'candidate') {
    location.href = '/';
    return;
} candidateSession = null; currentAttempt = null; view = page; history.replaceState(null, '', '/'); render(); }
function openCandidate(id) { if (!id) {
    toast('Open a generated test link from the session scheduler.');
    return;
} window.open('/test/' + encodeURIComponent(id), '_blank', 'noopener'); }
function testLink(s) { return location.origin + '/test/' + encodeURIComponent(s.id); }
async function copyLink(id) { try {
    await navigator.clipboard.writeText(testLink(state.sessions.find(s => s.id === id)));
    toast('Candidate link copied.');
}
catch {
    toast('Select the link and copy it manually.');
} }
async function lookupCandidateIdentity() {
    const s = state.sessions[0], input = document.querySelector('#studentId');
    if (!s || firstRound(s.type) || !input?.value.trim()) return null;
    const requestedId = input.value.trim();
    try {
        const result = await api('/api/candidate/' + s.id + '/identity', 'POST', {studentId: requestedId});
        if (input.value.trim() !== requestedId) return null;
        input.value = result.studentId;
        return result;
    } catch (e) { return null; }
}
async function startCandidate(event) {
    event.preventDefault();
    const s = state.sessions[0], nameInput = document.querySelector('#candidateName'), idInput = document.querySelector('#studentId');
    let name = nameInput?.value.trim() || '', studentId = idInput?.value.trim() || '';
    if (!studentId || /[\u0000-\u001f]/.test(name + studentId)) return toast('Enter a valid Student ID.');
    if (firstRound(s.type) && !name) return toast('Enter your full name.');
    if (!firstRound(s.type)) {
        const identity = await lookupCandidateIdentity();
        if (!identity) return toast('Student ID not found. Please enter the correct student ID used for the first round.');
        name = identity.name; studentId = identity.studentId;
    }
    modal.className = 'candidate-confirm';
    modal.innerHTML = `<div class="modal-head"><h2>Confirm your details</h2><button class="quiet small" onclick="modal.close()" aria-label="Close dialog">✕</button></div><div class="modal-body"><p>Please check your details before starting the test.</p><div class="candidate-detail"><span>Full name</span><strong>${esc(name)}</strong></div><div class="candidate-detail"><span>Student ID</span><strong>${esc(studentId)}</strong></div><p class="sub">Review the instructions before the test. The timer starts only when you click Start test.</p></div><div class="modal-foot"><button id="editCandidateDetails">Edit details</button><button class="primary" id="confirmCandidateDetails">Continue to test</button></div>`;
    document.querySelector('#editCandidateDetails').onclick = () => modal.close();
    document.querySelector('#confirmCandidateDetails').onclick = () => showCandidateInstructions({name, studentId});
    if (!modal.open) modal.showModal();
}
function showCandidateInstructions(details) { const s=state.sessions[0], rules=s.scoringRules||{}; const correct=rules.correct??1, wrong=rules.wrong??0; dialog('Test instructions', `<p><b>${s.questionCount||s.questions.length} questions</b> · ${durationMinutes(s)} minutes.</p><ul>${s.type === 'sales' ? '<li>Type a separate answer in the text box for each question. Maximum 500 words per answer.</li><li>Use Previous, Next, or the question navigator to review your responses.</li>' : `<li>Correct answer: ${correct} mark${correct===1?'':'s'}; incorrect answer: ${wrong}.</li><li>Unanswered questions score 0. Use Previous, Next, or the question navigator to move between questions.</li>`}<li>Submit using Submit test. When the allotted time ends, the form will be submitted automatically and all filled responses will be saved.</li><li>Do not switch tabs during the assessment. Any misconduct may result in rejection.</li></ul>`, `<button onclick="modal.close()">Back</button><button class="primary" id="startCandidateTest">Start test</button>`); document.querySelector('#startCandidateTest').onclick=()=>beginConfirmedCandidate(details); }
async function beginConfirmedCandidate(details) { let s = state.sessions[0], button = document.querySelector('#startCandidateTest'); button.disabled = true; try {
    let result = await api('/api/candidate/' + s.id + '/start', 'POST', details);
    modal.close();
    absorbCandidate(result);
    quizIndex = 0;
    render();
    statusMessage('Connected · Responses save automatically');
}
catch (e) {
    handleError(e);
    button.disabled = false;
} }
function absorbCandidate(result) { let incoming = result.test, old = currentQuiz().a, next = incoming.attempts?.[0]; if (next && old && next.id === old.id && !next.submittedAt) {
    if ((next.sequence || 0) < (old.sequence || 0))
        return old;
    if (candidateDirty || candidateSaving) {
        next.responses = old.responses;
        next.answer = old.answer;
    }
} state.sessions = [incoming]; candidateSession = incoming.id; currentAttempt = next?.id || null; if (next?.submittedAt) {
    candidateDirty = false;
    if (modal.open)
        modal.close();
} return next; }
async function flushCandidate(submit = false) { clearTimeout(saveDelay); if (candidateSaving) {
    await candidateSaving;
    if (submit || candidateDirty)
        return flushCandidate(submit);
    return;
} let { s, a } = currentQuiz(); if (!a || a.submittedAt)
    return; if (!candidateDirty && !submit)
    return; candidateSaving = (async () => { let responses = JSON.parse(JSON.stringify(a.responses || {})); candidateDirty = false; try {
    let result = await api('/api/candidate/' + s.id + '/answer', 'POST', { responses, sequence: (a.sequence || 0) + 1, submit });
    let next = absorbCandidate(result);
    if (next?.submittedAt) {
        render();
        statusMessage('Response submitted and locked');
    }
    else
        statusMessage(candidateDirty ? 'Saving latest changes…' : 'Response saved');
}
catch (e) {
    candidateDirty = true;
    throw e;
} })(); try {
    await candidateSaving;
}
finally {
    candidateSaving = null;
} if (candidateDirty && !submit) {
    clearTimeout(saveDelay);
    saveDelay = setTimeout(() => flushCandidate().catch(handleError), 1000);
} }
async function submitAnswer() { let { a } = currentQuiz(); if (!a || a.submittedAt)
    return; try {
    statusMessage('Submitting your test…');
    await flushCandidate(true);
    if (modal.open)
        modal.close();
    render();
}
catch (e) {
    handleError(e);
} }
async function showResponses(id) { try {
    await reloadAdmin();
    let s = state.sessions.find(s => s.id === id);
    if (s.type === 'prompt') {
        showPromptResponses(s);
        return;
    }
    openResultsTable(id);
}
catch (e) {
    handleError(e);
} }
async function savePromptScore(testId, attemptId, value) { let score=value===''?null:Number(value); if(score!==null&&(!Number.isFinite(score)||score<0||score>10))return toast('Enter a Prompt Engineering score from 0 to 10.'); try { await api('/api/admin/tests/'+testId+'/prompt-score','POST',{attemptId,score}); let test=state.sessions.find(x=>x.id===testId), attempt=test?.attempts.find(x=>x.id===attemptId); if(attempt)attempt.promptScore=score; toast('Prompt Engineering score saved.'); } catch(e) { handleError(e); } }
async function setShortlist(id, value) { try {
    await api('/api/admin/tests/' + responseSession + '/shortlist', 'POST', { attemptId: id, value });
    await reloadAdmin();
    updateResponseTable();
}
catch (e) {
    handleError(e);
} }
async function shortlistFilteredCandidates(revert = false) { if (!revert && filterValidation())
    return toast(filterValidation()); try {
    const aptitude=['aptitude','sales','language'].includes(state.sessions.find(s=>s.id===responseSession)?.type);
    const payload=responseShortlistPayload(revert,aptitude);
    let result = await api('/api/admin/tests/' + responseSession + '/shortlist', 'POST', payload);
    await reloadAdmin();
    updateResponseTable();
    toast(revert ? result.changed + ' candidate shortlist statuses reverted.' : result.changed + ' filtered candidates shortlisted.' + (result.skipped ? ' ' + result.skipped + ' skipped while test or marking is incomplete.' : ''));
}
catch (e) {
    handleError(e);
} }
async function saveQuestionMark(sid, aid, qid, value) { if (value === '' || !Number.isFinite(Number(value)))
    return toast('Enter valid marks.'); try {
    await api('/api/admin/tests/' + sid + '/marks', 'POST', { attemptId: aid, questionId: qid, score: Number(value) });
    await reloadAdmin();
    updateResponseTable();
}
catch (e) {
    handleError(e);
} }
async function deleteManualMark(sid, aid, qid) { try {
    await api('/api/admin/tests/' + sid + '/marks', 'POST', { attemptId: aid, questionId: qid, score: null });
    await reloadAdmin();
    updateResponseTable();
}
catch (e) {
    handleError(e);
} }
async function serverDownload(path, fallback) { try {
    await flushAdmin();
    let response = await fetch(path, { credentials: 'same-origin' });
    if (!response.ok) {
        let data = await response.json();
        throw new Error(data.error || 'Export failed.');
    }
    let blob = await response.blob(), url = URL.createObjectURL(blob), a = document.createElement('a'), header = response.headers.get('Content-Disposition') || '', match = header.match(/filename\*=UTF-8''([^;]+)|filename="?([^";]+)"?/i);
    a.download = match ? decodeURIComponent(match[1] || match[2]) : fallback;
    a.href = url;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
}
catch (e) {
    handleError(e);
} }
function exportResponsesExcel() { if (filterValidation())
    return toast(filterValidation()); serverDownload('/api/admin/tests/' + responseSession + '/excel?' + new URLSearchParams({...responseFilters,columnFilters:JSON.stringify(responseColumnFilters)}), 'candidate-results.xlsx'); }
async function postDownload(path, body, fallback) { try { await flushAdmin(); let response=await fetch(path,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf},body:JSON.stringify(body)}); if(!response.ok){let data=await response.json();throw new Error(data.error||'Export failed.');} let blob=await response.blob(),url=URL.createObjectURL(blob),a=document.createElement('a'); a.download=fallback;a.href=url;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}catch(e){handleError(e);} }
function exportPromptWorkbook(id) { serverDownload('/api/admin/tests/' + id + '/prompt-excel', 'Prompt Responses.xlsx'); }
function generateTest(driveId, type) { let d = state.drives.find(d => d.id === driveId); if (!d || d.finishedAt || driveTests(driveId).some(s => s.type === type))
    return; if (!driveQuestionSet(driveId, type).length) {
    toast('Add questions using Update questions before generating a test link.');
    return;
} dialog('Generate ' + typeInfo(type).name + ' link', `<p><b>${esc(d.name)}</b></p><p class="sub">Each candidate receives ${durationMinutes(type)} minutes from their own start. Questions lock when the first candidate starts.</p><div class="field"><label for="testAvailableAt">Test activation date and time (India · IST)</label><input id="testAvailableAt" type="datetime-local" required value="${scheduleInputNow()}"><small>Candidates can open the link early, but can only begin from this time. Each candidate’s timer starts when they begin.</small></div>`, `<button onclick="modal.close()">Cancel</button><button class="primary" onclick="createTest('${driveId}','${type}')">Generate test link</button>`); }
function salesMathsParts(q) {
    if (q.id !== 'sales-maths-v2') return null;
    const [stem, ...parts] = q.text.split(/\r?\n(?=\([abc]\)\s)/);
    return parts.length === 3 ? {stem, parts} : null;
}
// Keep one readable answer for existing reports and Excel. Indent continuation
// lines so a typed "(b)" or "(c)" cannot be confused with the next row.
function salesMathsValues(value = '') {
    const match = value.match(/^\(a\) ([\s\S]*?)\n\(b\) ([\s\S]*?)\n\(c\)(?: ([\s\S]*))?$/);
    return match ? match.slice(1).map(v => (v || '').replace(/\n\t/g, '\n')) : [value, '', ''];
}
function salesMathsTable(parts, value) {
    const answers = salesMathsValues(value);
    return '<table class="sales-maths"><thead><tr><th scope="col">Question</th><th scope="col">Your answer</th></tr></thead><tbody>' +
        parts.map((part, i) => `<tr><th scope="row"><label for="maths-${i}">${esc(part)}</label></th>
            <td><textarea id="maths-${i}" rows="3" aria-describedby="salesCount" oninput="saveSalesMaths(${i})">&#10;${esc(answers[i])}</textarea></td></tr>`).join('') +
        '</tbody></table><p class="sub" id="salesCount" role="status">' + words(answers.join(' ')) + ' words · Maximum 500 words</p>';
}
function saveSalesMaths(index) {
    const {s, a} = currentQuiz(), q = s.questions[quizIndex];
    const inputs = [0, 1, 2].map(i => document.querySelector('#maths-' + i));
    const answers = inputs.map(input => input.value);
    const total = words(answers.join(' '));
    const value = total ? answers.map((v, i) => '(' + 'abc'[i] + ') ' + v.replace(/\n/g, '\n\t')).join('\n') : '';
    const count = document.querySelector('#salesCount');
    if (total > 550 || value.length > 32767) {
        inputs[index].value = salesMathsValues(a.responses?.[q.id])[index];
        count.textContent = 'That edit exceeded the response limit. Your previous answer is retained.';
        return;
    }
    setQuizResponse(value || undefined);
    count.textContent = total + ' words · Maximum 500 words' + (total > 500 ? ' · Please shorten your answer.' : '');
    document.querySelector('#answeredCount').textContent =
        s.questions.filter(item => answerPresent(item, a.responses[item.id])).length + ' of ' + s.questions.length + ' answered';
}
function salesAnswer(value = '') {
    return `<label for="salesAnswer">Your response</label>
        <textarea id="salesAnswer" rows="10" maxlength="32767" aria-describedby="salesCount"
            oninput="saveSalesAnswer(this)">${esc(value)}</textarea>
        <p class="sub" id="salesCount" role="status">${words(value)} words · Maximum 500 words</p>`;
}
function saveSalesAnswer(input) {
    const {s, a} = currentQuiz();
    const count = document.querySelector('#salesCount');
    const q = s.questions[quizIndex];
    if (words(input.value) > 550) {
        input.value = a.responses[q.id] || '';
        count.textContent = 'That edit exceeded the word limit. Your previous answer is retained. Please shorten your response.';
        return;
    }
    setQuizResponse(input.value);
    const total = words(input.value);
    count.textContent = total + ' words · Maximum 500 words' + (total > 500 ? ' · Please shorten your answer.' : '');
    document.querySelector('#answeredCount').textContent =
        s.questions.filter(item => answerPresent(item, a.responses[item.id])).length + ' of ' + s.questions.length + ' answered';
}
function candidateQuestion(q, v) { if (q.type === 'text')
    return `<textarea aria-label="Your response" oninput="setQuizResponse(this.value)">${esc(v || '')}</textarea>`; if (q.type === 'matching')
    return q.leftItems.map((left, i) => `<div class="match-row"><span>${esc(left)}</span><select class="type-select" aria-label="Match for ${esc(left)}" onchange="setMatchResponse(${i},this.value)"><option value="">Choose a match</option>${q.rightChoices.map(choice => `<option value="${choice.id}" ${v?.[i] === choice.id ? 'selected' : ''}>${esc(choice.label)}</option>`).join('')}</select></div>`).join(''); if (q.type === 'ranking') {
    let order = v || q.options.map((_, i) => i);
    return '<p class="sub">Use the arrows to arrange the items, then confirm your order.</p>' + order.map((idx, pos) => `<div class="rank-row"><b>${pos + 1}</b><span>${esc(q.options[idx])}</span><button ${pos === 0 ? 'disabled' : ''} aria-label="Move item up" onclick="moveRank(${pos},-1)">↑</button><button ${pos === order.length - 1 ? 'disabled' : ''} aria-label="Move item down" onclick="moveRank(${pos},1)">↓</button></div>`).join('') + '<button class="small" onclick="confirmRank()">Confirm order</button>';
} return q.options.map((o, i) => `<label class="answer-option"><span>${i < 26 ? String.fromCharCode(65 + i) : 'A' + String.fromCharCode(65 + i - 26)}.</span><input type="${q.type === 'multiple' ? 'checkbox' : 'radio'}" name="responseOption" ${v?.includes(i) ? 'checked' : ''} onchange="selectQuizOption(${i},this.checked)"><span>${esc(o)}</span></label>`).join('') + '<button class="quiet small" onclick="setQuizResponse(undefined);render()">Clear answer</button>'; }
function setMatchResponse(i, value) { let { s, a } = currentQuiz(), q = s.questions[quizIndex], v = [...(a.responses?.[q.id] || [])]; v[i] = value || null; setQuizResponse(v); render(); }
let signedInEmail='', authMode='password', authError='';
function loginView() { if(authMode==='sso'){app.innerHTML=`<header class="masthead"><div class="tool-name">Talent Hub</div>${COMPANY_LOGO}</header><main class="candidate-main"><section class="entry card"><div class="card-body"><div class="eyebrow">ADMINISTRATOR</div><h1>Sign in</h1><p class="inline-error">${esc(authError)}</p><a class="primary microsoft-signin" href="/auth/microsoft">Sign in with Microsoft</a></div></section></main>`;return;} app.innerHTML = `<header class="masthead"><div class="tool-name">Talent Hub</div>${COMPANY_LOGO}</header><main class="candidate-main"><section class="entry card"><div class="card-body"><div class="eyebrow">ADMINISTRATOR</div><h1>Sign in</h1><form id="loginForm"><div class="field"><label for="loginEmail">Email</label><input id="loginEmail" type="email" autocomplete="username" required value="turnbrecruitment@gmail.com"></div><div class="field"><label for="loginPassword">Password</label><input id="loginPassword" type="password" autocomplete="current-password" required></div><button class="primary" type="submit">Sign in</button><p class="inline-error" id="loginError" role="alert"></p></form></div></section></main>`; document.querySelector('#loginForm').onsubmit = async (event) => { event.preventDefault(); let button = event.target.querySelector('button'); button.disabled = true; try {
    let result = await api('/api/auth/login', 'POST', { email: document.querySelector('#loginEmail').value, password: document.querySelector('#loginPassword').value });
    csrf = result.csrf;
    await reloadAdmin();
    view = 'sessions';
    renderAdmin();
    statusMessage('Signed in');
}
catch (e) {
    document.querySelector('#loginError').textContent = e.message;
    button.disabled = false;
} }; }
async function logout() { try {
    await flushAdmin();
    await api('/api/auth/logout', 'POST', {});
    location.reload();
}
catch (e) {
    handleError(e);
} }
async function importQuestionFile(input) { let file = input.files?.[0]; if (!file)
    return; try {
    if (file.size > 4000000)
        throw new Error('Question file is too large.');
    let value = JSON.parse(await file.text()), sets = value.questionSets;
    if (!sets || !TYPES.filter(t => t.id !== 'sales').every(t => Array.isArray(sets[t.id])))
        throw new Error('Choose the private question import JSON prepared for this app.');
    if (!confirm('Replace the supplied default question sets? Existing tests keep their own questions.'))
        return;
    state.questionSets = { sales: state.questionSets.sales, ...sets };
    TYPES.forEach(t => state.banks[t.id] = bankText(t.id));
    save();
    await flushAdmin();
    renderAdmin();
    toast('Question sets imported into the database.');
}
catch (e) {
    handleError(e);
}
finally {
    input.value = '';
} }
async function bootstrap() { try {
    let auth = await api('/api/auth/session');
    csrf = auth.csrf; signedInEmail=auth.email||'';authMode=auth.authMode||'password';authError=auth.error||'';
    let match = location.pathname.match(/^\/test\/([a-zA-Z0-9_-]+)$/);
    if (match) {
        view = 'candidate';
        candidateSession = match[1];
        let data = await api('/api/candidate/' + candidateSession);
        absorbCandidate(data);
        render();
        statusMessage('Connected · Timer starts when you click Start test');
    }
    else if (auth.admin) {
        await reloadAdmin();
        view = 'overview';
        render();
        statusMessage('Connected');
    }
    else
        loginView();
}
catch (e) {
    app.innerHTML = '<main class="candidate-main"><section class="entry card"><div class="card-body"><h1>Application unavailable</h1><p id="startupError"></p><button onclick="location.reload()">Retry</button></div></section></main>';
    document.querySelector('#startupError').textContent = e.message;
    handleError(e);
} }
function updateCandidateCountdown(attempt) {
    const remaining = timeLeft(attempt);
    document.querySelectorAll('[data-clock]').forEach(el => {
        el.textContent = clock(remaining);
        el.classList.toggle('warning', remaining < 300);
    });
    return remaining;
}
async function pollCandidate() {
    if (view !== 'candidate') return;
    const {s, a} = currentQuiz();
    const remaining = a ? updateCandidateCountdown(a) : null;
    if (!s || a?.submittedAt || candidatePolling) return;
    const now = performance.now();
    if (now - lastPoll < (remaining === 0 ? 1000 : 5000)) return;
    lastPoll = now;
    candidatePolling = true;
    try {
        // A local zero prompts a status check. Only the server can expire the attempt.
        const data = await api('/api/candidate/' + s.id);
        if (view !== 'candidate' || candidateSession !== s.id || currentAttempt !== (a?.id ?? null)) return;
        const next = absorbCandidate(data);
        if (next?.submittedAt || data.test.closedAt ||
            (!a && document.querySelector('.scheduled-entry') && (!data.test.availableAt || serverNow() >= data.test.availableAt)))
            render();
        else if (next)
            updateCandidateCountdown(next);
        if (!next?.submittedAt && !data.test.closedAt && !candidateDirty && !candidateSaving)
            statusMessage('Connected · Response saved');
    } catch (e) {
        statusMessage('Connection interrupted. Keep this page open; retrying automatically.', true);
    } finally {
        candidatePolling = false;
    }
}
setInterval(pollCandidate, 1000);
window.addEventListener('online', () => { if (view === 'candidate')
    flushCandidate().catch(handleError); });
window.addEventListener('beforeunload', event => { if (candidateDirty || adminPending || adminSaving) {
    event.preventDefault();
    event.returnValue = '';
} });
bootstrap();

let finalDriveYear = '', finalDriveMonth = '';
let finalDriveFilter = '', finalScoreFilters = {}, finalDriveCurrent = '';
const FINAL_COLUMNS = [
 ['name','Candidate name'],['studentId','Student ID'],['aptitudeScore','Aptitude score'],['aptitudeShortlisted','Shortlisted in Aptitude'],
 ['gdScore','GD score (20)'],['gdRecommended','GD recommend'],['gdEvaluator','GD evaluator'],['languageScore','Language score (20)'],['reasoningScore','Reasoning score (5)'],['interviewShortlisted','Interview shortlisted'],
 ['interviewRemarks','Remarks'],['promptScore','Prompt Engineering (10)'],['interviewer','Interviewer'],['interviewComments','Interview comments'],['outcome','Final status']
];
function driveCreationParts(drive) {
 const value = new Date(drive.createdAt);
 if (!drive.createdAt || !Number.isFinite(value.getTime())) return {};
 const parts = new Intl.DateTimeFormat('en-GB', {timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit'}).formatToParts(value);
 return Object.fromEntries(parts.filter(p=>p.type==='year'||p.type==='month').map(p=>[p.type,p.value]));
}
function filteredFinalDrives() {
 return state.drives.filter(d=>{
  const created=driveCreationParts(d);
  return d.name.toLocaleLowerCase().includes(finalDriveFilter.trim().toLocaleLowerCase()) && (!finalDriveYear||created.year===finalDriveYear) && (!finalDriveMonth||created.month===finalDriveMonth);
 });
}
function finalScoresPage() {
 const years=[...new Set(state.drives.map(d=>driveCreationParts(d).year).filter(Boolean))].sort().reverse();
 const months=['January','February','March','April','May','June','July','August','September','October','November','December'];
 return heading('Final scores','Review scores, shortlist interview candidates and record final decisions.','')+
 `<div class="filterbar final-drive-filters"><div class="field"><label for="finalDriveFilter">Find a drive</label><input id="finalDriveFilter" type="search" value="${esc(finalDriveFilter)}" placeholder="Search college, year or drive name" oninput="finalDriveFilter=this.value;updateFinalDriveList()"></div><div class="field creation-filter"><label for="finalDriveYear">Created year</label><select id="finalDriveYear" onchange="finalDriveYear=this.value;updateFinalDriveList()"><option value="">All years</option>${years.map(y=>`<option value="${y}" ${finalDriveYear===y?'selected':''}>${y}</option>`).join('')}</select></div><div class="field creation-filter"><label for="finalDriveMonth">Created month</label><select id="finalDriveMonth" onchange="finalDriveMonth=this.value;updateFinalDriveList()"><option value="">All months</option>${months.map((m,i)=>{const v=String(i+1).padStart(2,'0');return `<option value="${v}" ${finalDriveMonth===v?'selected':''}>${m}</option>`}).join('')}</select></div></div><div id="finalDriveList">${finalDriveList()}</div>`;
}
function finalDriveList() {
 const drives=filteredFinalDrives();
 return `<p class="final-drive-count" role="status">${drives.length} of ${state.drives.length} drives</p>`+(drives.map(d=>'<button class="final-drive card" onclick="showFinalScores(\''+d.id+'\')"><span><strong>'+esc(d.name)+'</strong><small>'+combinedDriveScores(d.id).length+' candidates</small></span><span>View final scores →</span></button>').join('')||'<div class="empty">No drives match your search.</div>');
}
function updateFinalDriveList() { document.querySelector('#finalDriveList').innerHTML=finalDriveList(); }
function gdRecommendation(scores, assigned) { return assigned?scores?.shortlisted===true:null; }
function combinedDriveScores(driveId) {
 let candidates=new Map(),drive=state.drives.find(d=>d.id===driveId);
 const qaScores = new Map(drive?.role === 'sales' ? qaCandidates(drive).map(row => [row.key, row.score]) : []);
 for(const [key,member] of Object.entries(drive?.gd?.candidates||{})){const scores=drive.gd.scores?.[key]||{};candidates.set(key,{name:member.name,studentId:member.studentId,latest:-1,qaScore:qaScores.get(key) ?? null,gdScore:Number.isFinite(scores.total)?scores.total:null,gdRecommended:gdRecommendation(scores,(drive.gd.pools||[]).some(p=>p.members.includes(key)))});}
 for(let test of state.sessions.filter(x=>x.driveId===driveId))for(let attempt of test.attempts||[]){let key=attempt.studentId.normalize('NFKC').toLowerCase(),row=candidates.get(key);if(!row){row={name:attempt.name,studentId:attempt.studentId,latest:-1,gdScore:null,gdRecommended:null};candidates.set(key,row);}if((attempt.startedAt||0)>=row.latest){row.name=attempt.name;row.studentId=attempt.studentId;row.latest=attempt.startedAt||0;}const stage=firstRound(test.type)?'aptitude':test.type;if(!['aptitude','language','prompt'].includes(stage))continue;let old=row[stage];if(!old||(attempt.startedAt||0)>(old.attempt.startedAt||0)||((attempt.startedAt||0)===(old.attempt.startedAt||0)&&attempt.id>old.attempt.id))row[stage]={test,attempt};}
 return [...candidates.values()].map(row=>{let d=drive?.finalDecisions?.[row.studentId.normalize('NFKC').toLowerCase()]||{};return {...row,aptitudeScore:finalScoreValue(row.aptitude),languageScore:finalLanguagePart(row.language,0),reasoningScore:finalLanguagePart(row.language,1),promptScore:row.prompt?.attempt.promptScore??null,interviewShortlisted:d.interviewShortlisted===true,interviewRemarks:d.interviewRemarks||'',interviewer:d.interviewer||'',interviewComments:d.interviewComments||'',gdEvaluator:drive?.gd?.pools?.find(p=>p.members.includes(row.studentId.normalize('NFKC').toLowerCase()))?.evaluatorName||'',interviewSaved:Object.prototype.hasOwnProperty.call(d,'interviewShortlisted'),outcomeSaved:Object.prototype.hasOwnProperty.call(d,'outcome'),outcome:d.outcome||'none'};}).sort((a,b)=>a.name.localeCompare(b.name)||a.studentId.localeCompare(b.studentId));
}
function finalLanguagePart(result,index) { return result?.attempt.submittedAt?languageScoreParts(result.test,gradeAttempt(result.test,result.attempt))[index]:null; }
function finalScoreValue(result) { return result?.attempt.submittedAt?gradeAttempt(result.test,result.attempt).total:null; }
function finalScoreCell(result) { if(!result)return '—';if(!result.attempt.submittedAt)return 'In progress';let score=gradeAttempt(result.test,result.attempt);if(result.test.type==='sales')return score.total ?? 'Awaiting marks';return score.total+(score.pending?'<small>'+score.pending+' pending · provisional</small>':'');}
function finalValue(row,key) { if(key==='aptitudeShortlisted')return row.aptitude?.attempt.shortlisted?'Yes':'No';if(key==='gdRecommended')return row.gdRecommended==null?'':row.gdRecommended?'Yes':'No';if(key==='interviewShortlisted')return row.interviewSaved===false?'Choose':row.interviewShortlisted?'Yes':'No';if(key==='outcome')return ({none:'None',selected:'Selected','on-hold':'On hold',rejected:'Rejected'}[row.outcome]||'None');return row[key]==null?'—':String(row[key]); }
const FINAL_NUMBER_KEYS = new Set(['aptitudeScore', 'gdScore', 'qaScore', 'languageScore', 'reasoningScore', 'promptScore']);
const FINAL_OPERATORS = {gte: 'Greater than or equal to', gt: 'Greater than', lte: 'Less than or equal to', lt: 'Less than', eq: 'Equal to', between: 'Between', blank: 'Is blank', notblank: 'Is not blank'};
function finalRowsFiltered(rows) {
    const filters = finalScoreFilters[finalDriveCurrent] || {};
    return sortTableRows(rows.filter(row => finalColumns().every(([key]) => {
        const filter = filters[key];
        if (!filter) return true;
        if (typeof filter === 'string') return finalValue(row, key) === filter;
        if (FINAL_NUMBER_KEYS.has(key)) {
            const value = row[key], present = typeof value === 'number' && Number.isFinite(value);
            if (filter.op === 'blank') return !present;
            if (filter.op === 'notblank') return present;
            if (!present) return false;
            const target = Number(filter.value);
            switch (filter.op) {
                case 'gte': return value >= target;
                case 'gt': return value > target;
                case 'lte': return value <= target;
                case 'lt': return value < target;
                case 'eq': return value === target;
                case 'between': return value >= target && value <= Number(filter.upper);
                default: return false;
            }
        }
        if (filter.values) return filter.values.includes(finalValue(row, key));
        return finalValue(row, key).toLocaleLowerCase().includes((filter.text || '').toLocaleLowerCase());
    })), 'final', (row,key)=>FINAL_NUMBER_KEYS.has(key)?row[key]:finalValue(row,key));
}
function finalFilterDescription(key, filter) {
    if (typeof filter === 'string') return filter;
    if (filter.values) return filter.values.length ? filter.values.join(', ') : 'No values selected';
    if (filter.text) return 'Contains “' + filter.text + '”';
    if (filter.op === 'blank' || filter.op === 'notblank') return FINAL_OPERATORS[filter.op];
    if (filter.op === 'between') return filter.value + ' – ' + filter.upper;
    return ({gte:'≥',gt:'>',lte:'≤',lt:'<',eq:'='}[filter.op] || '') + ' ' + filter.value;
}
let finalSelected = new Set();
function finalSelectionKey(row){return row.studentId.normalize('NFKC').toLowerCase();}
function selectFinalRow(encoded,checked){const key=decodeURIComponent(encoded).normalize('NFKC').toLowerCase();if(checked)finalSelected.add(key);else finalSelected.delete(key);syncFinalSelectionHeader();}
function selectAllFinalRows(checked){finalRowsFiltered(combinedDriveScores(finalDriveCurrent)).forEach(row=>{if(checked)finalSelected.add(finalSelectionKey(row));else finalSelected.delete(finalSelectionKey(row));});rerenderFinalTable();}
function syncFinalSelectionHeader(){const box=document.querySelector('#final-select-all');if(!box)return;const rows=finalRowsFiltered(combinedDriveScores(finalDriveCurrent)),count=rows.filter(r=>finalSelected.has(finalSelectionKey(r))).length;box.checked=rows.length>0&&count===rows.length;box.indeterminate=count>0&&count<rows.length;box.disabled=!rows.length;}
function finalActionRows(){const rows=combinedDriveScores(finalDriveCurrent);return finalSelected.size?rows.filter(r=>finalSelected.has(finalSelectionKey(r))):finalRowsFiltered(rows);}
function finalColumns() {
    if (state.drives.find(d => d.id === finalDriveCurrent)?.role !== 'sales') return FINAL_COLUMNS;
    return FINAL_COLUMNS
        .filter(([key]) => key !== 'reasoningScore' && key !== 'promptScore')
        .map(([key, label]) => key === 'languageScore' ? ['qaScore', 'Q/A score']
            : [key, label.replace('Aptitude', 'Sales Aptitude')]);
}
function finalHeader() {
    const filters = finalScoreFilters[finalDriveCurrent] || {};
    return '<thead><tr><th style="width:36px"><input id="final-select-all" type="checkbox" aria-label="Select or deselect all visible candidates" onchange="selectAllFinalRows(this.checked)"></th>' + finalColumns().map(([key, label]) => `<th scope="col" class="final-col-${key}"><button type="button" class="final-header-filter ${filters[key] ? 'is-filtered' : ''}" aria-label="Filter ${esc(label)}" aria-haspopup="dialog" aria-expanded="false" onclick="openFinalColumnFilter('${key}',this)"><span>${esc(label)}</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 3h12L9.5 8v4l-3 1V8z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg></button>${key==='interviewShortlisted'?'<small style="display:block;margin-top:4px;color:#c33232;font-size:11px;font-weight:400;line-height:1.35">Use the save icon to save the selections</small>':''}</th>`).join('') + '<th>Full responses</th></tr></thead>';
}
function finalFilterOutside(event) {
    if (!event.target.closest('#final-column-filter, .final-header-filter')) closeFinalColumnFilter();
}
function closeFinalColumnFilter() {
    document.removeEventListener?.('pointerdown', finalFilterOutside);
    modal.removeEventListener?.('close', closeFinalColumnFilter);
    document.querySelector('#final-column-filter')?.remove();
    document.querySelectorAll('.final-header-filter[aria-expanded="true"]').forEach(button => button.setAttribute('aria-expanded', 'false'));
}
function finalFilterInputMode() {
    const op = document.querySelector('#final-filter-operator').value;
    const noValue = op === 'blank' || op === 'notblank';
    document.querySelector('#final-filter-number-field').hidden = noValue;
    document.querySelector('#final-filter-number').required = !noValue;
    document.querySelector('#final-filter-upper-field').hidden = op !== 'between';
    document.querySelector('#final-filter-upper').required = op === 'between';
}
function openFinalColumnFilter(key, button, scope = 'final') {
    const wasOpen = button.getAttribute('aria-expanded') === 'true';
    closeFinalColumnFilter();
    if (wasOpen) return;
    const columns = scope === 'response' ? responseColumns(state.sessions.find(s=>s.id===responseSession)) : scope === 'aptitude' ? APTITUDE_REVIEW_COLUMNS : finalColumns();
    const numeric = scope === 'response' ? RESPONSE_NUMBERS.has(key) : scope === 'aptitude' ? APTITUDE_REVIEW_NUMBERS.has(key) : FINAL_NUMBER_KEYS.has(key);
    const setFilter = scope === 'response' ? 'setResponseColumnFilter' : scope === 'aptitude' ? 'setAptitudeReviewFilter' : 'setFinalScoreFilter';
    const label = columns.find(column => column[0] === key)?.[1];
    if (!label) return;
    const filter = (scope === 'response' ? responseColumnFilters[key] : scope === 'aptitude' ? aptitudeReviewFilters[key] : finalScoreFilters[finalDriveCurrent]?.[key]) || {};
    const panel = document.createElement('section');
    panel.id = 'final-column-filter';
    panel.className = 'final-column-filter';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Filter ' + label);
    let fields;
    if (numeric) {
        fields = `<label for="final-filter-operator">Number filter</label><select id="final-filter-operator" onchange="finalFilterInputMode()">${Object.entries(FINAL_OPERATORS).map(([op, name]) => `<option value="${op}" ${(filter.op || 'gte') === op ? 'selected' : ''}>${name}</option>`).join('')}</select><div id="final-filter-number-field"><label for="final-filter-number">${key === 'minutes' ? 'Minutes' : 'Score'}</label><input id="final-filter-number" type="number" step="any" required placeholder="${key === 'minutes' ? 'Enter minutes' : 'Enter score'}" value="${esc(filter.value ?? '')}"></div><div id="final-filter-upper-field" hidden><label for="final-filter-upper">${key === 'minutes' ? 'Maximum minutes' : 'Maximum score'}</label><input id="final-filter-upper" type="number" step="any" value="${esc(filter.upper ?? '')}"></div>`;
    } else if (['name','studentId','gdEvaluator','interviewRemarks','interviewComments','interviewer','driveName','remarks'].includes(key)) {
        fields = `<label for="final-filter-text">Contains</label><input id="final-filter-text" type="search" placeholder="Search ${esc(label.toLowerCase())}" value="${esc(filter.text || '')}">`;
    } else {
        const choices = key === 'outcome' ? ['None', 'Selected', 'On hold', 'Rejected'] : ['Yes', 'No'];
        const selected = filter.values || choices;
        fields = '<div class="final-filter-values">' + choices.map(value => `<label><input type="checkbox" name="final-filter-value" value="${esc(value)}" ${selected.includes(value) ? 'checked' : ''}>${esc(value)}</label>`).join('') + '</div>';
    }
    panel.innerHTML = `<div class="final-filter-heading"><strong>${esc(label)}</strong><button type="button" class="quiet small" aria-label="Close filter" onclick="closeFinalColumnFilter()">✕</button></div><div class="column-sort-actions" role="group" aria-label="Sort ${esc(label)}"><button type="button" class="small" onclick="setTableSort('${scope}','${key}','asc')">↑ ${numeric?'Smallest to largest':'Sort A to Z'}</button><button type="button" class="small" onclick="setTableSort('${scope}','${key}','desc')">↓ ${numeric?'Largest to smallest':'Sort Z to A'}</button><button type="button" class="quiet small" onclick="setTableSort('${scope}','${key}',null)">Reset sorting</button></div><form id="final-column-filter-form">${fields}<p id="final-filter-error" class="inline-error" role="alert"></p><div class="final-filter-actions"><button type="button" class="small" onclick="${setFilter}('${key}',null)">Clear</button><button type="submit" class="primary small">Apply filter</button></div></form>`;
    modal.appendChild(panel);
    document.addEventListener('pointerdown', finalFilterOutside);
    modal.addEventListener('close', closeFinalColumnFilter);
    panel.onkeydown = event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeFinalColumnFilter(); button.focus(); } };
    button.setAttribute('aria-expanded', 'true');
    const anchor = button.getBoundingClientRect(), bounds = modal.getBoundingClientRect();
    const width = Math.min(290, bounds.width - 24);
    panel.style.width = width + 'px';
    panel.style.left = Math.max(12, Math.min(anchor.left - bounds.left, bounds.width - width - 12)) + 'px';
    panel.style.top = Math.max(12, Math.min(anchor.bottom - bounds.top + 6, bounds.height - panel.offsetHeight - 12)) + 'px';
    if (numeric) finalFilterInputMode();
    panel.querySelector('form').onsubmit = event => {
        event.preventDefault();
        let value;
        if (numeric) {
            const op = document.querySelector('#final-filter-operator').value;
            const number = document.querySelector('#final-filter-number').value;
            const upper = document.querySelector('#final-filter-upper').value;
            if (!['blank','notblank'].includes(op) && (number.trim() === '' || !Number.isFinite(Number(number)) || op === 'between' && (upper.trim() === '' || !Number.isFinite(Number(upper)) || Number(upper) < Number(number)))) {
                document.querySelector('#final-filter-error').textContent = 'Enter a valid score range. The maximum must be at least the minimum.';
                return;
            }
            value = {op, value: number, upper};
        } else if (['name','studentId','gdEvaluator','interviewRemarks','interviewComments','interviewer','driveName','remarks'].includes(key)) {
            const text = document.querySelector('#final-filter-text').value.trim();
            value = text ? {text} : null;
        } else {
            const options = [...panel.querySelectorAll('input[name="final-filter-value"]')];
            const selected = options.filter(input => input.checked).map(input => input.value);
            value = selected.length === options.length ? null : {values: selected};
        }
        if (scope === 'response') setResponseColumnFilter(key,value); else if (scope === 'aptitude') setAptitudeReviewFilter(key, value); else setFinalScoreFilter(key, value);
    };
    panel.querySelector('input,select')?.focus();
}
function finalTable(rows, driveId) {
    const sales = state.drives.find(d => d.id === driveId)?.role === 'sales';
    const visible = finalRowsFiltered(rows), filters = finalScoreFilters[driveId] || {};
    const chips = finalColumns().filter(([key]) => filters[key]).map(([key, label]) => `<button class="final-filter-chip" onclick="setFinalScoreFilter('${key}',null)" aria-label="Remove ${esc(label)} filter">${esc(label)}: <b>${esc(finalFilterDescription(key, filters[key]))}</b><span aria-hidden="true">×</span></button>`).join('');
    const body = visible.map(row => {
        const student = encodeURIComponent(row.studentId).replace(/'/g, '%27');
        const status = ['none','selected','on-hold','rejected'].includes(row.outcome) ? row.outcome : 'none';
        const draft = finalInterviewDrafts[row.studentId.normalize('NFKC').toLowerCase()] || {value:row.interviewShortlisted,remarks:row.interviewRemarks,manual:row.interviewManual};
        return `<tr><td><input type="checkbox" aria-label="Select ${esc(row.name)}" ${finalSelected.has(finalSelectionKey(row))?'checked':''} onchange="selectFinalRow('${student}',this.checked)"></td><td class="final-candidate-name">${esc(row.name)}</td><td class="final-student-id">${esc(row.studentId)}</td><td class="final-number">${finalScoreCell(row.aptitude)}</td><td>${finalBooleanBadge(row.aptitude?.attempt.shortlisted)}</td><td class="final-number">${row.gdScore ?? '—'}</td><td>${row.gdRecommended==null?'':finalBooleanBadge(row.gdRecommended)}</td><td>${esc(row.gdEvaluator)}</td>${sales ? `<td class="final-number">${row.qaScore ?? '—'}</td>` : `<td class="final-number">${row.languageScore ?? '—'}</td><td class="final-number">${row.reasoningScore ?? '—'}</td>`}<td class="final-interview-shortlisted">${statusEditor(row,'interview',driveId)}</td><td class="interview-remarks"><textarea maxlength="2000" aria-label="Interview shortlist remarks for ${esc(row.name)}" placeholder="" oninput="draftFinalInterview('${student}','remarks',this.value,this)" onblur="saveManualInterview('${driveId}','${student}',this)">${esc(draft.remarks || '')}</textarea></td>${sales ? '' : `<td><label class="final-prompt-score"><input aria-label="Prompt Engineering score for ${esc(row.name)}" type="number" min="0" max="10" step="0.5" value="${row.promptScore ?? ''}" onchange="savePromptScoreForDrive('${driveId}','${student}',this.value)"><span>/ 10</span></label></td>`}<td>${(state.drives.find(d=>d.id===driveId)?.members||[]).length ? `<select class="interviewer-select" aria-label="Interviewer for ${esc(row.name)}"  onchange="saveInterviewer('${driveId}','${student}',this.value)"><option value="">Select interviewer</option>${(state.drives.find(d=>d.id===driveId).members||[]).map(m=>`<option value="${esc(m)}" ${row.interviewer===m?'selected':''}>${esc(m)}</option>`).join('')}</select>` : `<input class="interviewer-input" maxlength="100" aria-label="Interviewer for ${esc(row.name)}" value="${esc(row.interviewer)}" onchange="saveInterviewer('${driveId}','${student}',this.value)">`}</td><td class="interview-comments"><textarea maxlength="10000" aria-label="Interview comments for ${esc(row.name)}" onchange="saveInterviewComments('${driveId}','${student}',this.value)">${esc(row.interviewComments||'')}</textarea></td><td>${statusEditor(row,'outcome',driveId)}</td><td><button class="small" onclick="openCandidateResponses('${driveId}','${student}')">View full responses</button></td></tr>`;
    }).join('');
    return `<div class="final-score-toolbar"><span class="sub"><strong>${visible.length}</strong> of ${rows.length} candidates shown</span><div class="row"><button class="primary small" onclick="shortlistFilteredFinal()" ${finalActionRows().length ? '' : 'disabled'}>Shortlist filtered for interview</button><button class="small" onclick="revertFilteredFinal()" ${finalActionRows().length ? '' : 'disabled'}>Revert interview shortlist</button><button class="small" onclick="clearFinalScoreFilters()">Clear filters</button><div class="final-export-control"><button class="small" onclick="toggleFinalExportMenu()" ${visible.length ? '' : 'disabled'}>↓ Export to Excel ▾</button><div id="final-export-menu" class="final-export-menu" hidden><small>Current filtered view</small><button onclick="exportFinalScores('all')">Export all candidate details</button><button onclick="exportFinalScores('interview')">Export interview</button></div></div></div></div>${chips ? '<div class="final-active-filters final-filter-summary">'+chips+(visible.length<rows.length?'<span class="final-filter-reminder">Clear filters to see the full candidate details</span>':'')+'</div>' : ''}<div class="results-scroll" onscroll="closeFinalColumnFilter()"><table class="final-scores-table">${finalHeader()}<tbody>${body || '<tr><td colspan="'+(finalColumns().length+2)+'" class="results-empty">No candidates match these filters.</td></tr>'}</tbody></table></div>`;
}
function finalBooleanBadge(value) { return '<span class="final-boolean '+(value?'is-yes':'is-no')+'">'+(value?'Yes':'No')+'</span>'; }
async function setFinalScoreFilter(key, value) {
    const id=finalDriveCurrent,filters=finalScoreFilters[id] ||= {};
    if(value)filters[key]=value;else delete filters[key];
    try{await reloadAdmin();if(finalDriveCurrent===id && modal.classList.contains('final-scores-dialog'))rerenderFinalTable();}catch(e){handleError(e);}
}
function clearFinalScoreFilters() { finalScoreFilters[finalDriveCurrent]={};rerenderFinalTable(); }
function rerenderFinalTable() { const old=document.querySelector('#final-score-content .results-scroll'),top=old?.scrollTop||0,left=old?.scrollLeft||0;closeFinalColumnFilter(); let d=state.drives.find(x=>x.id===finalDriveCurrent),rows=combinedDriveScores(finalDriveCurrent),el=document.querySelector('#final-score-content');if(d&&el){el.innerHTML=finalTable(rows,d.id);const next=document.querySelector('#final-score-content .results-scroll');if(next){next.scrollTop=top;next.scrollLeft=left;}syncFinalSelectionHeader();} }
async function savePromptScoreForDrive(driveId,encodedStudentId,value) { let studentId=decodeURIComponent(encodedStudentId),test=state.sessions.find(x=>x.driveId===driveId&&x.type==='prompt'),attempt=test?.attempts.filter(a=>a.studentId.normalize('NFKC').toLowerCase()===studentId.normalize('NFKC').toLowerCase()).sort((a,b)=>(b.startedAt||0)-(a.startedAt||0))[0];if(!attempt)return toast('No Prompt Engineering response found for this candidate.');await savePromptScore(test.id,attempt.id,value);rerenderFinalTable(); }
async function saveFinalDecision(driveId,encodedStudentId,outcome) { try { let studentId=decodeURIComponent(encodedStudentId);await api('/api/admin/drives/'+driveId+'/candidate-decision','POST',{studentId,outcome});let d=state.drives.find(x=>x.id===driveId);d.finalDecisions||={};let entry=d.finalDecisions[studentId.normalize('NFKC').toLowerCase()]||={};entry.outcome=outcome==='none'?null:outcome;rerenderFinalTable(); }catch(e){handleError(e);} }
async function shortlistFilteredFinal() {
    try{if(!await flushFinalInterviewDrafts())return;const id=finalDriveCurrent,rows=finalActionRows();
        if(!rows.length)return toast('No candidates match the current filters.');
        const result=await api('/api/admin/drives/'+id+'/final-shortlist','POST',{studentIds:rows.map(r=>r.studentId),value:true});
        await reloadAdmin();rerenderFinalTable();toast(result.changed+' candidates shortlisted for interview.');
    }catch(e){handleError(e);}
}
async function revertFilteredFinal() {
 try{if(!await flushFinalInterviewDrafts())return;const id=finalDriveCurrent,rows=finalActionRows();if(!rows.length)return toast('No candidates selected or matching the current filters.');
 const result=await api('/api/admin/drives/'+id+'/final-shortlist','POST',{studentIds:rows.map(r=>r.studentId),value:null});
 rows.forEach(row=>{delete finalStatusDrafts['interview:'+finalSelectionKey(row)];});await reloadAdmin();rerenderFinalTable();toast(result.changed+' interview shortlist statuses reset to Choose.');}catch(e){handleError(e);}
}
function toggleFinalExportMenu(){const menu=document.querySelector('#final-export-menu');menu.hidden=!menu.hidden;}
async function exportFinalScores(mode='all') {
    try{if(finalCommentSaving)await finalCommentSaving;}catch(e){return handleError(e);}
    try { if(!await flushFinalInterviewDrafts())return; } catch(e){return handleError(e);}
    let rows=finalRowsFiltered(combinedDriveScores(finalDriveCurrent));
    if(mode==='interview')rows=rows.filter(row=>row.interviewShortlisted);
    if(!rows.length)return toast(mode==='interview'?'No interview-shortlisted candidates in the current view.':'No candidates match the current filters.');
    const menu=document.querySelector('#final-export-menu');if(menu)menu.hidden=true;
    postDownload('/api/admin/drives/'+finalDriveCurrent+'/final/export',{studentIds:rows.map(r=>r.studentId),mode},mode==='interview'?'interview-shortlist.xlsx':'final-scores.xlsx');
}
async function showFinalScores(driveId) { stopGdRefresh();try{await reloadAdmin();let d=state.drives.find(x=>x.id===driveId);if(!d)return toast('Drive not found.');finalDriveCurrent=driveId;finalSelected=new Set();finalScoreFilters[driveId]=defaultFinalScoreFilters(driveId);finalInterviewDrafts={};finalStatusDrafts={};let rows=combinedDriveScores(driveId);modal.className='results-dialog final-scores-dialog';modal.innerHTML='<header class="results-header"><div class="row between"><h2>Final scores · '+esc(d.name)+'</h2><button class="quiet" onclick="modal.close()" aria-label="Close final scores">✕</button></div></header><div id="final-score-content">'+finalTable(rows,driveId)+'</div><footer class="results-footer"><span class="sub">'+rows.length+' candidates · '+(d.role === 'sales' ? 'Enter Q/A marks in the drive evaluation form.' : 'Prompt Engineering scores can also be entered in Prompt Engineering responses.')+'</span></footer>';syncFinalSelectionHeader();if(!modal.open)modal.showModal();}catch(e){handleError(e);} }

function exportGd(id, mode) {
    serverDownload('/api/admin/drives/' + id + '/gd/export?mode=' + mode, 'gd-' + mode + '.xlsx');
}
let finalInterviewDrafts = {};
function draftFinalInterview(encodedId, field, value, control) {
    const studentId = decodeURIComponent(encodedId), key = studentId.normalize('NFKC').toLowerCase();
    const row = combinedDriveScores(finalDriveCurrent).find(r => r.studentId.normalize('NFKC').toLowerCase() === key);
    if (!row) return;
    const draft = finalInterviewDrafts[key] ||= {value:row.interviewShortlisted, remarks:row.interviewRemarks || '', manual:row.interviewManual===true};
    draft[field] = value; if(field==='value') draft.manual=true; const rowEl=control?.closest('tr'); if(rowEl){const input=rowEl.querySelector('.interviewer-select,.interviewer-input');if(input)input.disabled=false;}
}
async function saveManualInterview(driveId, encodedId, button) {
    const studentId = decodeURIComponent(encodedId), key = studentId.normalize('NFKC').toLowerCase(), draft = finalInterviewDrafts[key];
    if (!draft) return toast('No interview shortlist changes to save.');
    button.disabled = true;
    try {
        const result = await api('/api/admin/drives/' + driveId + '/candidate-decision', 'POST', {studentId, interviewRemarks:draft.remarks});
        const drive = state.drives.find(d => d.id === driveId);
        drive.finalDecisions ||= {};
        drive.finalDecisions[key] = result.decision;
        delete finalInterviewDrafts[key];
        rerenderFinalTable();
        toast('Interview shortlist saved.');
    } catch(e) { handleError(e); button.disabled = false; }
}
let candidateResponseReport = null, candidateReportReturn = null;
function closeCandidateReport() {
    if(!candidateReportReturn){modal.close();return;}
    const prior=candidateReportReturn;candidateReportReturn=null;
    modal.removeEventListener('cancel',candidateReportCancel);
    modal.className=prior.className;modal.innerHTML=prior.html;modal.scrollTop=prior.scroll;
    const table=modal.querySelector('.results-scroll');if(table){table.scrollTop=prior.top;table.scrollLeft=prior.left;}
}
function candidateReportCancel(event){if(candidateReportReturn){event.preventDefault();closeCandidateReport();}}

let candidateResponseActive = 'aptitude';
function selectCandidateResponseModule(type) {
    candidateResponseActive = type;
    const section = (candidateResponseReport?.sections || []).find(item => item.type === type);
    const content = document.querySelector('.candidate-report-content');
    if (!content || !candidateResponseReport) return;
    content.innerHTML = renderCandidateResponseSection(section);
    document.querySelectorAll('.candidate-report-module').forEach(button => {
        button.classList.toggle('active', button.dataset.module === type);
    });
}
function renderCandidateResponseSection(section) {
    if (!section) return '<div class="candidate-report-empty">No round details are available.</div>';
    const score = section.score === null || section.score === undefined ? '—' : esc(section.score);
    let body = '';
    if (section.type === 'qa') {
        const message = !section.recommend ? 'No current GD recommendation.'
            : section.hasAttempt ? 'The evaluator recorded the Q/A score above.' : 'Awaiting evaluation.';
        body = '<p class="sub">' + message + '</p>';
    } else if (!section.hasAttempt) {
        body = '<div class="candidate-report-empty"><span class="candidate-report-empty-icon">○</span><strong>No response recorded</strong><p>This candidate has no saved result for this round.</p></div>';
    } else if (section.type === 'gd') {
        const criteria = (section.criteria || []).map(item => '<div class="candidate-gd-criterion"><span>'+esc(item.label)+'</span><strong>'+esc(item.score ?? '—')+' <small>/ 5</small></strong></div>').join('');
        body = '<div class="candidate-gd-card"><div class="candidate-gd-grid">'+criteria+'</div><div class="candidate-gd-meta"><span>Evaluator</span><strong>'+esc(section.evaluator || '—')+'</strong><span>Recommendation</span><strong>'+(section.recommend ? 'Recommended' : 'Not recommended')+'</strong></div></div>';
    } else if (section.assessmentType === 'sales') {
        body = section.questions.map((q, i) => `<article class="candidate-report-question"><h4>Question ${i + 1}</h4>
            <p style="white-space:pre-wrap">${esc(q.text)}</p><p style="white-space:pre-wrap">${esc(q.response || 'No response')}</p></article>`).join('');
    } else if (section.type === 'prompt') {
        body = '<article class="candidate-prompt-answer">'+esc(section.response || 'No response recorded')+'</article>';
    } else {
        body = (section.questions || []).map((q, i) => {
            const hasSelection = (q.choices || []).some(choice => choice.selected);
            const choices = (q.choices || []).length
                ? '<div class="candidate-report-choices">'+q.choices.map(choice => '<div class="candidate-report-choice'+(choice.correct&&hasSelection?' is-correct':'')+(choice.selected&&!choice.correct?' is-incorrect':'')+(choice.selected?' is-selected':'')+'"><span class="candidate-choice-mark">'+(choice.correct?'✓':choice.selected?'×':'')+'</span><span>'+esc(choice.text)+'</span>'+(choice.selected?'<small>Candidate choice</small>':'')+'</div>').join('')+'</div>'
                : '<div class="candidate-report-answer-grid"><div><span>Candidate response</span><p>'+esc(Array.isArray(q.response)?q.response.join('; '):q.response||'No response')+'</p></div><div><span>Reference answer</span><p>'+esc(Array.isArray(q.correctAnswer)?q.correctAnswer.join('; '):q.correctAnswer||'—')+'</p></div></div>';
            const table = Array.isArray(q.table) && q.table.length ? '<div class="candidate-report-table"><table><thead><tr>'+q.table[0].map(cell=>'<th scope="col">'+esc(cell)+'</th>').join('')+'</tr></thead><tbody>'+q.table.slice(1).map(row=>'<tr>'+row.map(cell=>'<td>'+esc(cell)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>' : '';
            return '<article class="candidate-report-question"><div class="candidate-question-top"><h4>Question '+(i+1)+'</h4><span>'+esc(q.score ?? 0)+' marks</span></div>'+(q.context?'<p class="candidate-question-context">'+esc(q.context)+'</p>':'')+'<p class="candidate-question-text">'+esc(q.text)+'</p>'+table+choices+'</article>';
        }).join('') || '<div class="candidate-report-empty">No question responses recorded.</div>';
    }
    return '<div class="candidate-report-round-head"><div><span class="candidate-report-kicker">ROUND DETAILS</span><h3>'+esc(section.title)+'</h3></div><div class="candidate-report-total"><strong>'+score+'</strong><span>'+(section.maxScore == null ? '' : '/ '+esc(section.maxScore)+' ')+'marks</span></div></div><div class="candidate-report-round-body">'+body+'</div>';
}
async function openCandidateResponses(driveId, encodedStudent) {
    const studentId = decodeURIComponent(encodedStudent);
    try {
        if(!await flushFinalInterviewDrafts())return;
        closeFinalColumnFilter();
        const data = await api('/api/admin/drives/' + driveId + '/candidate-responses?studentId=' + encodeURIComponent(studentId));
        const previousTable=modal.querySelector('.results-scroll');
        candidateReportReturn=modal.open?{className:modal.className,html:modal.innerHTML,scroll:modal.scrollTop,top:previousTable?.scrollTop||0,left:previousTable?.scrollLeft||0}:null;
        candidateResponseReport = data;
        candidateResponseActive = 'aptitude';
        const sections = data.sections || [];
        const modules = sections.map(section => {
            const score = section.score === null || section.score === undefined ? '—' : esc(section.score);
            return `<button type="button" class="candidate-report-module module-${esc(section.type)}${section.type === 'aptitude' ? ' active' : ''}" data-module="${esc(section.type)}"><span class="candidate-module-icon">${({aptitude:'◈',gd:'◎',language:'▤',prompt:'✳'}[section.type]||'◦')}</span><span class="candidate-module-copy"><strong>${esc(section.title)}</strong><small>${section.type === 'qa' ? (section.hasAttempt ? 'Marks saved' : 'No marks') : (section.hasAttempt ? 'Response saved' : 'No response')}</small></span><span class="candidate-module-score"><strong>${score}</strong>${section.maxScore == null ? '' : `<small>/ ${esc(section.maxScore)}</small>`}</span></button>`;
        }).join('');
        const identity = '<div class="candidate-report-identity"><span class="candidate-report-drive">'+esc(data.driveName || 'Recruitment drive')+'</span><h3>'+esc(data.name || studentId)+'</h3><span>Student ID · '+esc(studentId)+'</span></div>';
        const body = '<div class="candidate-report-layout"><aside class="candidate-report-sidebar"><div class="candidate-sidebar-label">ASSESSMENT MODULES</div>'+modules+'</aside><div class="candidate-report-main">'+identity+'<div class="candidate-report-content">'+renderCandidateResponseSection(sections.find(section => section.type === candidateResponseActive))+'</div></div></div>';
        dialog('Candidate performance report', body, '<button onclick="closeCandidateReport()">Close</button>', true);
        modal.querySelector('.modal-head button').onclick=closeCandidateReport;
        modal.addEventListener('cancel',candidateReportCancel);
        modal.classList.add('candidate-report', 'full-candidate-report');
        modal.querySelectorAll('.candidate-report-module').forEach(button => button.addEventListener('click', () => selectCandidateResponseModule(button.dataset.module)));
    } catch (e) { handleError(e); }
}
async function saveInterviewer(driveId, encodedId, interviewer) {
    const studentId = decodeURIComponent(encodedId), key = studentId.normalize('NFKC').toLowerCase(); const draft=finalInterviewDrafts[key];
    try {
        const result = await api('/api/admin/drives/' + driveId + '/candidate-decision', 'POST', {studentId,interviewer});
        const drive = state.drives.find(d => d.id === driveId);
        drive.finalDecisions ||= {};
        drive.finalDecisions[key] = result.decision;
        delete finalInterviewDrafts[key];
        toast('Interviewer saved.');
    } catch(e) { handleError(e); }
}

const APTITUDE_REVIEW_COLUMNS = [['name','Student name'],['studentId','Student ID'],['marks','Marks obtained'],['minutes','Time taken (minutes)'],['aptitudeShortlisted','Aptitude shortlisted']];
const APTITUDE_REVIEW_NUMBERS = new Set(['marks','minutes']);
let aptitudeReviewId = '', aptitudeReviewFilters = {}, aptitudeReviewDrafts = {};
function aptitudeReviewRows() {
    const test = state.sessions.find(s => s.id === aptitudeReviewId);
    return sortTableRows((test?.attempts || []).map(a => ({a, name:a.name, studentId:a.studentId, marks:a.submittedAt ? gradeAttempt(test,a).total : null, minutes:elapsedMinutes(a), aptitudeShortlisted:a.shortlisted?'Yes':'No', grading:gradeAttempt(test,a)})).filter(row => APTITUDE_REVIEW_COLUMNS.every(([key]) => {
        const filter = aptitudeReviewFilters[key], value = row[key];
        if (!filter) return true;
        if (filter.values) return filter.values.includes(value);
        if (APTITUDE_REVIEW_NUMBERS.has(key)) {
            const present = Number.isFinite(value);
            if (filter.op === 'blank') return !present;
            if (filter.op === 'notblank') return present;
            if (!present) return false;
            const n = Number(filter.value);
            return ({gte:()=>value>=n,gt:()=>value>n,lte:()=>value<=n,lt:()=>value<n,eq:()=>value===n,between:()=>value>=n&&value<=Number(filter.upper)}[filter.op] || (()=>false))();
        }
        return String(value).toLocaleLowerCase().includes((filter.text || '').toLocaleLowerCase());
    })), 'aptitude', (row,key)=>row[key]);
}
async function openAptitudeReview(id) {
    try {
        stopGdRefresh(); await reloadAdmin();
        aptitudeReviewId = id; aptitudeReviewFilters = {}; aptitudeReviewDrafts = {};
        modal.className = 'results-dialog aptitude-review-dialog';
        modal.innerHTML = '<header class="results-header"><div class="row between"><div><h2>Aptitude · Candidate responses</h2><p class="sub">Review question marks. Manual shortlists are saved with Save updates.</p></div><div class="row"><button class="primary small" id="save-aptitude-review" onclick="saveAptitudeReview()" disabled>Save updates</button><button class="small" onclick="closeAptitudeReview()">Back to responses</button></div></div><p id="aptitude-review-validation" class="inline-error" role="alert"></p></header><div class="final-score-toolbar"><span id="aptitude-review-count" class="sub"></span><button class="small" onclick="aptitudeReviewFilters={};renderAptitudeReview()">Clear filters</button></div><div class="results-scroll" id="aptitude-review-content" onscroll="closeFinalColumnFilter()"></div>';
        renderAptitudeReview(); if (!modal.open) modal.showModal();
    } catch(e) { handleError(e); }
}
function renderAptitudeReview() {
    closeFinalColumnFilter();
    const test = state.sessions.find(s => s.id === aptitudeReviewId), rows = aptitudeReviewRows();
    const headers = APTITUDE_REVIEW_COLUMNS.map(([key,label]) => '<th><button class="final-header-filter '+(aptitudeReviewFilters[key]?'is-filtered':'')+'" aria-haspopup="dialog" aria-label="Filter '+esc(label)+'" onclick="openFinalColumnFilter(\''+key+'\',this,\'aptitude\')"><span>'+esc(label)+'</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 3h12L9.5 8v4l-3 1V8z" fill="none" stroke="currentColor" stroke-width="1.4"/></svg></button></th>').join('') + test.questions.map((q,i)=>'<th class="aptitude-question-heading"><span>Q'+(i+1)+'</span><div>'+esc(q.text)+'</div></th>').join('') + '<th>Manual shortlist</th><th>Remarks</th>';
    const body = rows.map(row => {
        const a=row.a, draft=aptitudeReviewDrafts[a.id] || {shortlisted:!!a.manualShortlisted,remarks:a.shortlistRemarks||''};
        const editable=!!a.submittedAt&&!row.grading.pending, marks=new Map(row.grading.results.map(r=>[r.id,r.score]));
        return '<tr><td>'+esc(row.name)+'</td><td>'+esc(row.studentId)+'</td><td>'+ (row.marks??'—')+'</td><td>'+(row.minutes==null?'—':row.minutes.toFixed(2))+'</td><td>'+row.aptitudeShortlisted+'</td>'+test.questions.map(q=>'<td class="final-number">'+(a.submittedAt?marks.get(q.id)??'—':'—')+'</td>').join('')+'<td><label class="shortlist-check"><input type="checkbox" '+(draft.shortlisted?'checked':'')+' '+(!editable?'disabled':'')+' onchange="draftAptitudeReview(\''+a.id+'\',\'shortlisted\',this.checked)"> Shortlist</label></td><td><textarea class="aptitude-review-remarks" maxlength="2000" aria-label="Manual shortlist remarks for '+esc(a.name)+'" '+(!editable?'disabled':'')+' oninput="draftAptitudeReview(\''+a.id+'\',\'remarks\',this.value)">'+esc(draft.remarks)+'</textarea></td></tr>';
    }).join('');
    document.querySelector('#aptitude-review-count').textContent = rows.length + ' of ' + test.attempts.length + ' candidates';
    document.querySelector('#aptitude-review-content').innerHTML='<table class="aptitude-review-table"><thead><tr>'+headers+'</tr></thead><tbody>'+(body||'<tr><td colspan="'+(test.questions.length+7)+'" class="results-empty">No candidates match these filters.</td></tr>')+'</tbody></table>';
    validateAptitudeReview();
}
function setAptitudeReviewFilter(key, filter) {
    if(filter) aptitudeReviewFilters[key]=filter; else delete aptitudeReviewFilters[key];
    renderAptitudeReview();
}
function draftAptitudeReview(id, field, value) {
    const test=state.sessions.find(s=>s.id===aptitudeReviewId), a=test.attempts.find(a=>a.id===id);
    const draft=aptitudeReviewDrafts[id] ||= {shortlisted:!!a.manualShortlisted,remarks:a.shortlistRemarks||''};
    draft[field]=value; validateAptitudeReview();
}
function validateAptitudeReview() {
    const drafts=Object.values(aptitudeReviewDrafts);
    const button=document.querySelector('#save-aptitude-review');
    if(button)button.disabled=!drafts.length;
    const error=document.querySelector('#aptitude-review-validation');
    if(error)error.textContent='';
    return true;
}
async function saveAptitudeReview() {
    if(!validateAptitudeReview())return;
    const changes=Object.entries(aptitudeReviewDrafts).map(([attemptId,d])=>({attemptId,...d}));
    if(!changes.length)return;
    const button=document.querySelector('#save-aptitude-review'); button.disabled=true;
    try {
        await api('/api/admin/tests/'+aptitudeReviewId+'/manual-shortlist','POST',{changes});
        aptitudeReviewDrafts={}; await reloadAdmin(); renderAptitudeReview(); toast('Manual shortlist updates saved.');
    } catch(e) { handleError(e); validateAptitudeReview(); }
}
function closeAptitudeReview() {
    if(Object.keys(aptitudeReviewDrafts).length&&!confirm('Discard unsaved manual shortlist changes?'))return;
    closeFinalColumnFilter(); aptitudeReviewDrafts={}; openResultsTable(aptitudeReviewId);
}
modal.addEventListener?.('cancel',event=>{
    if(modal.classList.contains('aptitude-review-dialog')&&Object.keys(aptitudeReviewDrafts).length&&!confirm('Discard unsaved manual shortlist changes?'))event.preventDefault();
});

async function flushFinalInterviewDrafts() { return true; }

let finalRefreshBusy=false;
setInterval(async()=>{
    if(finalRefreshBusy || finalCommentSaving || adminPending || adminSaving || Object.keys(finalInterviewDrafts).length || Object.keys(finalStatusDrafts).length || !modal.open || !modal.classList.contains('final-scores-dialog'))return;
    if(['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName) && modal.contains?.(document.activeElement))return;
    if(document.querySelector('#final-column-filter'))return;
    finalRefreshBusy=true;
    const id=finalDriveCurrent;
    try{await reloadAdmin();if(modal.open && modal.classList.contains('final-scores-dialog') && id===finalDriveCurrent){
        const el=document.querySelector('.results-scroll'),top=el?.scrollTop||0,left=el?.scrollLeft||0;
        rerenderFinalTable();const next=document.querySelector('.results-scroll');if(next){next.scrollTop=top;next.scrollLeft=left;}
    }}catch(e){statusMessage(e.message,true);}finally{finalRefreshBusy=false;}
},10000);

function closeGdPools(){
    if(Object.keys(gdPoolDrafts).some(k=>k.startsWith(gdDrive+':')) && !confirm('This pool has unsaved changes. Close the window? Your entries remain on this device until you save or reload.'))return;
    stopGdRefresh();modal.close();
}

async function reloadGdPool(id,pi){
    if(!confirm('Discard unsaved edits in this pool and load its saved scores?'))return;
    try{await reloadAdmin();delete gdPoolDrafts[`${id}:${pi}`];modal.innerHTML=gdMarkup(state.drives.find(d=>d.id===id));}catch(e){handleError(e);}
}

function defaultFinalScoreFilters(driveId){
    const filters={aptitudeShortlisted:{values:['Yes']}};
    if(combinedDriveScores(driveId).some(row=>row.interviewShortlisted))filters.interviewShortlisted={values:['Yes']};
    return filters;
}
let finalCommentSaving=null;
async function saveInterviewComments(driveId,encodedId,value){
    const studentId=decodeURIComponent(encodedId);
    finalCommentSaving=(async()=>{try{
        const result=await api('/api/admin/drives/'+driveId+'/candidate-decision','POST',{studentId,interviewComments:value});
        const drive=state.drives.find(d=>d.id===driveId);drive.finalDecisions||={};drive.finalDecisions[studentId.normalize('NFKC').toLowerCase()]=result.decision;
    }catch(e){handleError(e);throw e;}})();
    try{await finalCommentSaving;}catch(e){}finally{finalCommentSaving=null;}
}

async function showUserManager(){
    try{const data=await api('/api/admin/users');
        dialog('Add/Delete User', `<div class="field"><label for="new-admin-email">TurnB email address</label><input id="new-admin-email" type="email" autocomplete="off"></div><button class="primary small" onclick="updateAdminUser('add',document.querySelector('#new-admin-email').value)">Add user</button><div class="admin-user-list">${data.users.map(email=>`<div class="row between"><span>${esc(email)}</span><button class="small danger" ${email===signedInEmail?'disabled':''} data-email="${esc(email)}" onclick="updateAdminUser('delete',this.dataset.email)">Delete</button></div>`).join('')}</div>`);
    }catch(e){handleError(e);}
}
async function updateAdminUser(action,email){if(action==='delete'&&!confirm('Remove '+email+' from Talent Hub?'))return;
    try{await api('/api/admin/users','POST',{action,email});await showUserManager();toast(action==='add'?'User added.':'User access removed.');}catch(e){handleError(e);}}
let finalStatusDrafts={};
function statusEditor(row,field,driveId){
    const student=encodeURIComponent(row.studentId).replace(/'/g,'%27'),key=field+':'+row.studentId.normalize('NFKC').toLowerCase(),draft=finalStatusDrafts[key];
    const saved=field==='interview'?row.interviewSaved:row.outcomeSaved;
    const value=draft?.value ?? (field==='interview'?(saved?(row.interviewShortlisted?'yes':'no'):''):row.outcome);
    const locked=saved&&!draft;
    const choices=field==='interview'?{'':'Choose',no:'No',yes:'Yes'}:{none:'None',selected:'Selected','on-hold':'On hold',rejected:'Rejected'};
    return `<div class="status-editor"><select aria-label="${field==='interview'?'Interview shortlisted':'Final status'} for ${esc(row.name)}" class="final-status-select outcome-${field==='outcome'?esc(value):'none'}" ${locked?'disabled':''} onchange="draftStatus('${student}','${field}',this.value)">${Object.entries(choices).map(([v,label])=>`<option value="${v}" ${v===value?'selected':''}>${label}</option>`).join('')}</select><button class="status-icon" title="Save status" aria-label="Save ${field} status for ${esc(row.name)}" ${!draft||!draft.value?'disabled':''} onclick="saveStatus('${driveId}','${student}','${field}',this)"><svg viewBox="0 0 24 24"><path d="M4 3h13l4 4v14H3V3Zm3 0v7h10V3M7 21v-8h10v8"/></svg></button><button class="status-icon" title="Edit status" aria-label="Edit ${field} status for ${esc(row.name)}" ${!locked?'disabled':''} onclick="editStatus('${student}','${field}')"><svg viewBox="0 0 24 24"><path d="m4 16-1 5 5-1L21 7l-5-5L4 16Zm10-12 5 5"/></svg></button></div>`;
}
function draftStatus(encodedId,field,value){const id=decodeURIComponent(encodedId).normalize('NFKC').toLowerCase();finalStatusDrafts[field+':'+id]={value};rerenderFinalTable();}
function editStatus(encodedId,field){const id=decodeURIComponent(encodedId),row=combinedDriveScores(finalDriveCurrent).find(r=>r.studentId.normalize('NFKC').toLowerCase()===id.normalize('NFKC').toLowerCase());if(row)draftStatus(encodedId,field,field==='interview'?(row.interviewShortlisted?'yes':'no'):row.outcome);}
async function saveStatus(driveId,encodedId,field,button){const studentId=decodeURIComponent(encodedId),key=field+':'+studentId.normalize('NFKC').toLowerCase(),draft=finalStatusDrafts[key];if(!draft?.value)return;button.disabled=true;
    try{const body=field==='interview'?{studentId,interviewShortlisted:draft.value==='yes',interviewManual:true}:{studentId,outcome:draft.value};const result=await api('/api/admin/drives/'+driveId+'/candidate-decision','POST',body);const drive=state.drives.find(d=>d.id===driveId);drive.finalDecisions||={};drive.finalDecisions[studentId.normalize('NFKC').toLowerCase()]=result.decision;delete finalStatusDrafts[key];rerenderFinalTable();toast('Status saved.');}catch(e){button.disabled=false;handleError(e);}}

// Column sorting is local to each table and never changes saved candidate data.
const tableSorts = {};
function tableSortId(scope) { return scope+':'+(scope==='final'?finalDriveCurrent:scope==='aptitude'?aptitudeReviewId:responseSession); }
function sortTableRows(rows,scope,valueFor) {
 const sort=tableSorts[tableSortId(scope)]; if(!sort)return rows;
 const numeric=(scope==='final'?FINAL_NUMBER_KEYS:scope==='aptitude'?APTITUDE_REVIEW_NUMBERS:RESPONSE_NUMBERS).has(sort.key);
 return rows.map((row,index)=>({row,index})).sort((a,b)=>{
  const x=valueFor(a.row,sort.key),y=valueFor(b.row,sort.key);
  const blank=v=>v==null||v===''||v==='—'||(numeric&&!Number.isFinite(v));
  if(blank(x)||blank(y))return blank(x)===blank(y)?a.index-b.index:blank(x)?1:-1;
  const comparison=numeric?x-y:String(x).localeCompare(String(y),undefined,{numeric:true,sensitivity:'base'});
  return (sort.direction==='desc'?-comparison:comparison)||a.index-b.index;
 }).map(item=>item.row);
}
function setTableSort(scope,key,direction) {
 const id=tableSortId(scope); if(direction)tableSorts[id]={key,direction};else delete tableSorts[id];
 closeFinalColumnFilter();
 if(scope==='final')rerenderFinalTable();else if(scope==='aptitude')renderAptitudeReview();else updateResponseTable();
}

function openAddCandidate() {
 const test=state.sessions.find(s=>s.id===responseSession);if(!test||test.type!=='aptitude')return;
 dialog('Add candidate', `<p class="sub">${esc(state.drives.find(d=>d.id===test.driveId)?.name||test.name)}</p><form id="addCandidateForm"><div class="field"><label for="addedName">Candidate name</label><input id="addedName" required maxlength="100"></div><div class="field"><label for="addedStudentId">Student ID</label><input id="addedStudentId" required maxlength="60"></div><div class="field"><label for="addedScore">Aptitude score</label><input id="addedScore" type="number" step="any" required></div><div class="field"><label for="addedMinutes">Time taken (minutes)</label><input id="addedMinutes" type="number" min="0" max="1440" step="any" required></div><p class="sub">The candidate will be shortlisted by default. Use this student ID for the later tests in this drive.</p><p id="addCandidateError" role="alert" style="color:var(--red)"></p></form>`, `<button onclick="openResultsTable('${test.id}')">Cancel</button><button class="primary" type="submit" form="addCandidateForm">Add candidate</button>`);
 document.querySelector('#addCandidateForm').onsubmit=async e=>{e.preventDefault();const button=modal.querySelector('[type="submit"]');button.disabled=true;try{await api('/api/admin/tests/'+test.id+'/candidates','POST',{name:document.querySelector('#addedName').value.trim(),studentId:document.querySelector('#addedStudentId').value.trim(),score:Number(document.querySelector('#addedScore').value),minutes:Number(document.querySelector('#addedMinutes').value)});await reloadAdmin();openResultsTable(test.id);toast('Candidate added and shortlisted.');}catch(error){document.querySelector('#addCandidateError').textContent=error.message;button.disabled=false;}};
}

const UFS = ['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];
const STAGES = { 1: 'Contato inicial', 2: 'Proposta enviada', 3: 'Em negociação', 4: 'Fechado', 5: 'Perdido' };
const STAGES_REVERSE = { 'Contato inicial': 1, 'Proposta enviada': 2, 'Em negociação': 3, 'Fechado': 4, 'Perdido': 5 };
const STAGE_COLORS = { 1: '#22d3ee', 2: '#fb923c', 3: '#a78bfa', 4: '#34d399', 5: '#f87171' };
const STORAGE_KEY = 'crm_leads_v1';

let leads = [];
let editId = null;
let toastTimer;

// ── Storage ──

function load() {
  try { leads = JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch (e) { leads = []; }
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(leads));
}

// ── Navigation ──

function navigateTo(page) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  const view = document.getElementById('view-' + page);
  const navItem = document.querySelector(`.nav-item[data-page="${page}"]`);
  if (view) view.classList.add('active');
  if (navItem) navItem.classList.add('active');

  const pipelineBtns = document.getElementById('btnNewLead');
  const exportBtn    = document.getElementById('btnExportTopbar');
  const isHome = page === 'pipeline';
  if (pipelineBtns) pipelineBtns.style.display = isHome ? '' : 'none';
  if (exportBtn)    exportBtn.style.display    = isHome ? '' : 'none';

  if (page === 'relatorios') renderRelatorios();
  if (page === 'config')     updateConfigPage();
}

// ── Populate UF selects ──

function populateUF() {
  const selModal  = document.getElementById('f_uf');
  const selFilter = document.getElementById('filterUF');
  const optionsHtml = UFS.map(u => `<option value="${u}">${u}</option>`).join('');
  selModal.innerHTML  += optionsHtml;
  selFilter.innerHTML += optionsHtml;
}

// ── Metrics ──

function updateMetrics() {
  const total     = leads.length;
  const ativos    = leads.filter(l => l.stage < 4).length;
  const fechados  = leads.filter(l => l.stage == 4).length;
  const today     = todayStr();
  const pendentes = leads.filter(l => l.followup && l.followup < today && l.stage < 4).length;
  const conv      = total > 0 ? Math.round((fechados / total) * 100) : 0;
  const hasOverdue = pendentes > 0;

  document.getElementById('metrics').innerHTML = `
    <div class="metric-card" style="--c-line:linear-gradient(90deg,var(--cyan),transparent);--c-line-glow:0 0 8px rgba(34,211,238,.3);--c-corner:rgba(34,211,238,.04);--c-border-h:rgba(34,211,238,.2);--c-shadow:rgba(34,211,238,.06);--c-icon-bg:rgba(34,211,238,.08);--c-icon-border:rgba(34,211,238,.15);--c-icon:var(--cyan);">
      <div class="metric-row">
        <span class="metric-label">total_leads</span>
        <div class="metric-icon"><svg viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg></div>
      </div>
      <div class="metric-value">${String(total).padStart(2,'0')}</div>
      <div class="metric-sub">cadastrados no sistema</div>
    </div>
    <div class="metric-card" style="--c-line:linear-gradient(90deg,var(--purple),transparent);--c-line-glow:0 0 8px rgba(167,139,250,.3);--c-corner:rgba(167,139,250,.04);--c-border-h:rgba(167,139,250,.2);--c-shadow:rgba(167,139,250,.06);--c-icon-bg:rgba(167,139,250,.08);--c-icon-border:rgba(167,139,250,.15);--c-icon:var(--purple);">
      <div class="metric-row">
        <span class="metric-label">em_prospecção</span>
        <div class="metric-icon"><svg viewBox="0 0 24 24"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg></div>
      </div>
      <div class="metric-value">${String(ativos).padStart(2,'0')}</div>
      <div class="metric-sub">leads ativos</div>
    </div>
    <div class="metric-card" style="
      --c-line:linear-gradient(90deg,${hasOverdue ? 'var(--orange)' : 'var(--border2)'},transparent);
      --c-line-glow:${hasOverdue ? '0 0 8px rgba(251,146,60,.3)' : 'none'};
      --c-corner:${hasOverdue ? 'rgba(251,146,60,.04)' : 'transparent'};
      --c-border-h:${hasOverdue ? 'rgba(251,146,60,.2)' : 'var(--border2)'};
      --c-shadow:${hasOverdue ? 'rgba(251,146,60,.06)' : 'transparent'};
      --c-icon-bg:${hasOverdue ? 'rgba(251,146,60,.08)' : 'var(--surface2)'};
      --c-icon-border:${hasOverdue ? 'rgba(251,146,60,.15)' : 'var(--border)'};
      --c-icon:${hasOverdue ? 'var(--orange)' : 'var(--text3)'};
      --c-value:${hasOverdue ? 'var(--orange)' : 'var(--text)'};
    ">
      <div class="metric-row">
        <span class="metric-label">follow_up</span>
        <div class="metric-icon"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg></div>
      </div>
      <div class="metric-value">${String(pendentes).padStart(2,'0')}</div>
      <div class="metric-sub">vencidos</div>
    </div>
    <div class="metric-card" style="--c-line:linear-gradient(90deg,var(--green),transparent);--c-line-glow:0 0 8px rgba(52,211,153,.3);--c-corner:rgba(52,211,153,.04);--c-border-h:rgba(52,211,153,.2);--c-shadow:rgba(52,211,153,.06);--c-icon-bg:rgba(52,211,153,.08);--c-icon-border:rgba(52,211,153,.15);--c-icon:var(--green);">
      <div class="metric-row">
        <span class="metric-label">tx_fechamento</span>
        <div class="metric-icon"><svg viewBox="0 0 24 24"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg></div>
      </div>
      <div class="metric-value">${conv}%</div>
      <div class="metric-sub">${fechados} fechado${fechados !== 1 ? 's' : ''}</div>
    </div>
  `;
}

// ── Render pipeline table ──

function render() {
  updateMetrics();
  const q     = document.getElementById('search').value.toLowerCase().trim();
  const sf    = document.getElementById('filterStage').value;
  const uf    = document.getElementById('filterUF').value;
  const today = todayStr();

  const filtered = leads.filter(l => {
    const matchQ  = !q || l.name.toLowerCase().includes(q) || (l.cnpj||'').includes(q) || (l.city||'').toLowerCase().includes(q) || (l.email||'').toLowerCase().includes(q);
    const matchS  = !sf || String(l.stage) === sf;
    const matchUF = !uf || l.uf === uf;
    return matchQ && matchS && matchUF;
  });

  const countEl = document.getElementById('tableCount');
  if (countEl) {
    countEl.innerHTML = filtered.length === leads.length
      ? `<strong>${leads.length}</strong> registro${leads.length !== 1 ? 's' : ''}`
      : `<strong>${filtered.length}</strong> / ${leads.length} registros`;
  }

  const tbody = document.getElementById('tbody');

  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr><td colspan="8">
        <div class="empty">
          <div class="empty-icon">
            <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          </div>
          <p>${leads.length === 0 ? 'Nenhum registro encontrado.' : 'Nenhum resultado para os filtros.'}</p>
          <small>${leads.length === 0 ? '> clique em "Novo lead" para iniciar' : '> ajuste os filtros e tente novamente'}</small>
        </div>
      </td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(l => {
    const overdue     = l.followup && l.followup < today && l.stage < 4;
    const followupFmt = l.followup ? l.followup.split('-').reverse().join('/') : '—';
    const contact     = l.email || l.phone || '—';
    const initial     = l.name.charAt(0).toUpperCase();

    return `<tr>
      <td class="td-name">
        <div class="lead-cell">
          <div class="lead-av">${initial}</div>
          <span class="lead-av-name" title="${esc(l.name)}">${esc(l.name)}</span>
        </div>
      </td>
      <td class="td-mono" title="${esc(l.cnpj||'')}">${l.cnpj||'—'}</td>
      <td class="td-mono">${l.uf||'—'}</td>
      <td class="td-mono" title="${esc(l.city||'')}">${l.city||'—'}</td>
      <td class="td-mono" title="${esc(l.email||'')}${l.phone?' · '+l.phone:''}">${esc(contact)}</td>
      <td><span class="badge badge-${l.stage}">${STAGES[l.stage]}</span></td>
      <td class="${overdue?'overdue':'td-mono'}">${followupFmt}</td>
      <td>
        <div class="row-actions">
          ${l.notes?`<button class="icon-btn" onclick="viewNotes(${l.id})" title="Ver notas">
            <svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
          </button>`:''}
          <button class="icon-btn" onclick="openModal(${l.id})" title="Editar">
            <svg viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button class="icon-btn danger" onclick="deleteLead(${l.id})" title="Remover">
            <svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
          </button>
        </div>
      </td>
    </tr>`;
  }).join('');
}

// ── Relatórios ──

function renderRelatorios() {
  const container = document.getElementById('relatorios-content');
  if (!container) return;

  if (leads.length === 0) {
    container.innerHTML = `
      <div class="report-card">
        <div class="report-empty">
          <div class="empty-icon" style="margin:0 auto 14px">
            <svg viewBox="0 0 24 24" width="20" height="20" stroke="var(--text2)" fill="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
          </div>
          <p>Nenhum dado disponível</p>
          <small>> adicione leads no pipeline para ver relatórios</small>
        </div>
      </div>`;
    return;
  }

  const today    = todayStr();
  const total    = leads.length;
  const fechados = leads.filter(l => l.stage == 4).length;
  const perdidos = leads.filter(l => l.stage == 5).length;
  const ativos   = leads.filter(l => l.stage < 4).length;
  const conv     = total > 0 ? Math.round((fechados / total) * 100) : 0;

  // leads por estágio
  const byStageCounts = [1,2,3,4,5].map(s => ({
    label: STAGES[s],
    count: leads.filter(l => l.stage === s).length,
    color: STAGE_COLORS[s],
  }));
  const maxStage = Math.max(...byStageCounts.map(s => s.count), 1);

  // top UFs
  const ufMap = {};
  leads.forEach(l => { if (l.uf) ufMap[l.uf] = (ufMap[l.uf] || 0) + 1; });
  const topUFs = Object.entries(ufMap).sort((a,b) => b[1]-a[1]).slice(0, 7);
  const maxUF  = topUFs.length > 0 ? topUFs[0][1] : 1;

  // follow-ups
  const overdueFU = leads
    .filter(l => l.followup && l.followup < today && l.stage < 4)
    .sort((a,b) => a.followup.localeCompare(b.followup))
    .slice(0, 5);
  const upcomingFU = leads
    .filter(l => l.followup && l.followup >= today && l.stage < 4)
    .sort((a,b) => a.followup.localeCompare(b.followup))
    .slice(0, 5);

  const fuList = [...overdueFU.map(l => ({ ...l, _od: true })), ...upcomingFU];

  container.innerHTML = `
    <!-- summary metrics -->
    <div class="metrics" style="margin-bottom:12px">
      <div class="metric-card" style="--c-line:linear-gradient(90deg,var(--cyan),transparent);--c-icon-bg:rgba(34,211,238,.08);--c-icon-border:rgba(34,211,238,.15);--c-icon:var(--cyan);">
        <div class="metric-row"><span class="metric-label">total_leads</span>
          <div class="metric-icon"><svg viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg></div>
        </div>
        <div class="metric-value">${String(total).padStart(2,'0')}</div>
        <div class="metric-sub">cadastrados</div>
      </div>
      <div class="metric-card" style="--c-line:linear-gradient(90deg,var(--purple),transparent);--c-icon-bg:rgba(167,139,250,.08);--c-icon-border:rgba(167,139,250,.15);--c-icon:var(--purple);">
        <div class="metric-row"><span class="metric-label">ativos</span>
          <div class="metric-icon"><svg viewBox="0 0 24 24"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg></div>
        </div>
        <div class="metric-value">${String(ativos).padStart(2,'0')}</div>
        <div class="metric-sub">em andamento</div>
      </div>
      <div class="metric-card" style="--c-line:linear-gradient(90deg,var(--green),transparent);--c-icon-bg:rgba(52,211,153,.08);--c-icon-border:rgba(52,211,153,.15);--c-icon:var(--green);">
        <div class="metric-row"><span class="metric-label">fechados</span>
          <div class="metric-icon"><svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg></div>
        </div>
        <div class="metric-value">${String(fechados).padStart(2,'0')}</div>
        <div class="metric-sub">${conv}% de conversão</div>
      </div>
      <div class="metric-card" style="--c-line:linear-gradient(90deg,var(--red),transparent);--c-icon-bg:rgba(248,113,113,.08);--c-icon-border:rgba(248,113,113,.15);--c-icon:var(--red);">
        <div class="metric-row"><span class="metric-label">perdidos</span>
          <div class="metric-icon"><svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></div>
        </div>
        <div class="metric-value">${String(perdidos).padStart(2,'0')}</div>
        <div class="metric-sub">descartados</div>
      </div>
    </div>

    <!-- charts row -->
    <div class="report-row">
      <div class="report-card no-mb">
        <div class="report-card-title">// funil_por_estágio</div>
        <div class="bar-chart">
          ${byStageCounts.map(s => `
            <div class="bar-row">
              <span class="bar-label">${s.label}</span>
              <div class="bar-track">
                <div class="bar-fill" style="width:${maxStage>0?Math.round((s.count/maxStage)*100):0}%;background:${s.color};box-shadow:0 0 6px ${s.color}40"></div>
              </div>
              <span class="bar-count">${s.count}</span>
            </div>`).join('')}
        </div>
      </div>

      <div class="report-card no-mb">
        <div class="report-card-title">// distribuição_por_uf</div>
        ${topUFs.length === 0
          ? `<p style="font-size:12px;color:var(--text3);font-family:var(--mono);">> nenhum estado cadastrado</p>`
          : `<div class="bar-chart">
              ${topUFs.map(([uf, count]) => `
                <div class="bar-row">
                  <span class="bar-label">${uf}</span>
                  <div class="bar-track">
                    <div class="bar-fill" style="width:${Math.round((count/maxUF)*100)}%;background:var(--cyan);box-shadow:0 0 6px rgba(34,211,238,.3)"></div>
                  </div>
                  <span class="bar-count">${count}</span>
                </div>`).join('')}
            </div>`}
      </div>
    </div>

    <!-- follow-ups -->
    <div class="report-card">
      <div class="report-card-title">// follow_ups · vencidos e próximos</div>
      ${fuList.length === 0
        ? `<p style="font-size:12px;color:var(--text3);font-family:var(--mono);">> nenhum follow-up agendado</p>`
        : `<div class="followup-list">
            ${fuList.map(l => `
              <div class="followup-item">
                <div class="followup-dot" style="background:${l._od ? 'var(--red)' : 'var(--green)'};box-shadow:0 0 5px ${l._od ? 'var(--red)' : 'var(--green)'}"></div>
                <span class="followup-name" title="${esc(l.name)}">${esc(l.name)}</span>
                <span class="followup-badge"><span class="badge badge-${l.stage}">${STAGES[l.stage]}</span></span>
                <span class="followup-date ${l._od ? 'overdue' : ''}">${l.followup.split('-').reverse().join('/')}</span>
              </div>`).join('')}
          </div>`}
    </div>
  `;
}

// ── Configurações ──

function updateConfigPage() {
  const count = leads.length;
  const bytes = new Blob([localStorage.getItem(STORAGE_KEY) || '']).size;
  const kb    = (bytes / 1024).toFixed(1);

  const el1 = document.getElementById('storageInfo');
  if (el1) el1.textContent = `${count} lead${count !== 1 ? 's' : ''} · ${kb} KB em uso`;

  const el2 = document.getElementById('configLeadCount');
  if (el2) el2.textContent = count;

  const el3 = document.getElementById('configStorageSize');
  if (el3) el3.textContent = kb + ' KB';

  updateThemeSwitch(document.documentElement.getAttribute('data-theme') || 'dark');
}

// ── Modal ──

function openModal(id) {
  editId = id || null;
  document.getElementById('modalTitle').textContent = id ? 'Editar lead' : 'Novo lead';
  const fields = ['name','cnpj','uf','city','email','phone','stage','followup','notes'];
  if (id) {
    const l = leads.find(x => x.id === id);
    fields.forEach(f => { const el = document.getElementById('f_'+f); if (el) el.value = l[f]||''; });
  } else {
    fields.forEach(f => { const el = document.getElementById('f_'+f); if (el) el.value = f==='stage'?'1':''; });
  }
  document.getElementById('overlay').classList.add('open');
  setTimeout(() => document.getElementById('f_name').focus(), 50);
}

function closeModal() { document.getElementById('overlay').classList.remove('open'); }

function handleOverlayClick(e) { if (e.target === document.getElementById('overlay')) closeModal(); }

function saveLead() {
  const name = document.getElementById('f_name').value.trim();
  if (!name) { document.getElementById('f_name').focus(); toast('informe o nome do hospital / empresa.'); return; }

  const lead = {
    id:        editId || Date.now(),
    name,
    cnpj:      document.getElementById('f_cnpj').value.trim(),
    uf:        document.getElementById('f_uf').value,
    city:      document.getElementById('f_city').value.trim(),
    email:     document.getElementById('f_email').value.trim(),
    phone:     document.getElementById('f_phone').value.trim(),
    stage:     Number(document.getElementById('f_stage').value),
    followup:  document.getElementById('f_followup').value,
    notes:     document.getElementById('f_notes').value.trim(),
    updatedAt: new Date().toISOString(),
  };

  if (editId) { leads = leads.map(l => l.id === editId ? lead : l); }
  else        { leads.unshift(lead); }

  save(); closeModal(); render();
  toast(editId ? 'lead atualizado com sucesso.' : 'lead salvo com sucesso.');
}

function deleteLead(id) {
  if (!confirm('Remover este lead? Esta ação não pode ser desfeita.')) return;
  leads = leads.filter(l => l.id !== id);
  save(); render();
  toast('lead removido.');
}

// ── Notes viewer ──

function viewNotes(id) {
  const l = leads.find(x => x.id === id);
  document.getElementById('notesTitle').textContent = l.name;
  document.getElementById('notesContent').textContent = l.notes || '—';
  document.getElementById('notesOverlay').classList.add('open');
}
function closeNotes() { document.getElementById('notesOverlay').classList.remove('open'); }

// ── Export CSV ──

function exportCSV() {
  if (leads.length === 0) { toast('nenhum lead para exportar.'); return; }
  const headers = ['Nome','CNPJ','UF','Município','E-mail','Telefone','Estágio','Follow-up','Notas'];
  const rows = leads.map(l => [
    l.name, l.cnpj||'', l.uf||'', l.city||'', l.email||'', l.phone||'',
    STAGES[l.stage]||'', l.followup||'', (l.notes||'').replace(/\n/g,' '),
  ]);
  const csv = [headers,...rows].map(r => r.map(v => `"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');
  const blob = new Blob(['﻿'+csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `leads_${todayStr()}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast('CSV exportado com sucesso.');
}

// ── Import CSV ──

function importCSV() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.csv,text/csv';
  input.onchange = function (e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function (evt) {
      try {
        const imported = parseCSV(evt.target.result);
        if (imported.length === 0) { toast('nenhum lead válido encontrado no arquivo.'); return; }
        leads.unshift(...imported);
        save(); render();
        toast(`${imported.length} lead(s) importado(s) com sucesso.`);
        navigateTo('pipeline');
      } catch (_) {
        toast('erro ao processar o arquivo CSV.');
      }
    };
    reader.readAsText(file, 'UTF-8');
  };
  input.click();
}

function parseCSVLine(line) {
  const result = [];
  let cur = '', inQ = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (inQ && line[i+1] === '"') { cur += '"'; i++; }
      else inQ = !inQ;
    } else if (c === ',' && !inQ) { result.push(cur); cur = ''; }
    else cur += c;
  }
  result.push(cur);
  return result;
}

function parseCSV(text) {
  const lines = text.replace(/^﻿/, '').trim().split(/\r?\n/);
  if (lines.length < 2) return [];
  return lines.slice(1).map((line, i) => {
    const f = parseCSVLine(line);
    if (!f[0]) return null;
    return {
      id:        Date.now() + i + Math.floor(Math.random() * 9999),
      name:      f[0] || '',
      cnpj:      f[1] || '',
      uf:        f[2] || '',
      city:      f[3] || '',
      email:     f[4] || '',
      phone:     f[5] || '',
      stage:     STAGES_REVERSE[f[6]] || 1,
      followup:  f[7] || '',
      notes:     f[8] || '',
      updatedAt: new Date().toISOString(),
    };
  }).filter(Boolean);
}

// ── Clear all data ──

function clearAllData() {
  if (!confirm('Remover TODOS os leads? Esta ação não pode ser desfeita.')) return;
  leads = [];
  save(); render();
  updateConfigPage();
  toast('todos os dados foram removidos.');
}

// ── Keyboard shortcuts ──

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeModal(); closeNotes(); }
});

// ── Theme ──

function setTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('crm_theme', theme);
  updateThemeIcon(theme);
  updateThemeSwitch(theme);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'dark';
  setTheme(current === 'dark' ? 'light' : 'dark');
}

function updateThemeIcon(theme) {
  const icon = document.getElementById('themeIcon');
  if (!icon) return;
  if (theme === 'light') {
    icon.innerHTML = `<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>`;
  } else {
    icon.innerHTML = `<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>`;
  }
}

function updateThemeSwitch(theme) {
  document.getElementById('themeDark')?.classList.toggle('active', theme !== 'light');
  document.getElementById('themeLight')?.classList.toggle('active', theme === 'light');
}

// ── Helpers ──

function todayStr() { return new Date().toISOString().slice(0,10); }

function esc(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = '> ' + msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

// ── Background particle network ──

function initBackground() {
  const canvas = document.getElementById('bg-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  let W = 0, H = 0;
  let mouseX = -9999, mouseY = -9999;

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  document.addEventListener('mousemove', e => { mouseX = e.clientX; mouseY = e.clientY; });
  document.addEventListener('mouseleave', () => { mouseX = -9999; mouseY = -9999; });

  const COUNT    = 72;
  const MAX_DIST = 145;
  const REPEL    = 95;

  const pts = Array.from({ length: COUNT }, () => ({
    x:  Math.random() * window.innerWidth,
    y:  Math.random() * window.innerHeight,
    vx: (Math.random() - .5) * .38,
    vy: (Math.random() - .5) * .38,
    r:  Math.random() * 1.3 + .4,
    pulse: Math.random() * Math.PI * 2,  // phase offset for glow pulse
  }));

  function frame() {
    ctx.clearRect(0, 0, W, H);

    const isLight  = document.documentElement.getAttribute('data-theme') === 'light';
    const rgb      = isLight ? '2,132,199'   : '34,211,238';
    const dotAlpha = isLight ? 0.65 : 0.55;
    const lineMax  = isLight ? 0.22 : 0.16;

    for (const p of pts) {
      // mouse repulsion
      const dxm = p.x - mouseX, dym = p.y - mouseY;
      const dm2 = dxm * dxm + dym * dym;
      if (dm2 < REPEL * REPEL && dm2 > 1) {
        const dm = Math.sqrt(dm2);
        const f  = (REPEL - dm) / REPEL;
        p.vx += (dxm / dm) * f * 0.07;
        p.vy += (dym / dm) * f * 0.07;
      }

      // friction + speed cap
      p.vx *= 0.992;
      p.vy *= 0.992;
      const spd = Math.hypot(p.vx, p.vy);
      if (spd > 0.55) { p.vx = p.vx / spd * 0.55; p.vy = p.vy / spd * 0.55; }

      p.x += p.vx;
      p.y += p.vy;
      p.pulse += 0.018;

      // bounce off edges
      if (p.x < 0) { p.x = 0; p.vx =  Math.abs(p.vx); }
      if (p.x > W) { p.x = W; p.vx = -Math.abs(p.vx); }
      if (p.y < 0) { p.y = 0; p.vy =  Math.abs(p.vy); }
      if (p.y > H) { p.y = H; p.vy = -Math.abs(p.vy); }
    }

    // connections
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i], b = pts[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        const d  = Math.sqrt(dx * dx + dy * dy);
        if (d < MAX_DIST) {
          const alpha = lineMax * (1 - d / MAX_DIST);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = `rgba(${rgb},${alpha.toFixed(3)})`;
          ctx.lineWidth = 0.65;
          ctx.stroke();
        }
      }
    }

    // dots with subtle glow pulse
    for (const p of pts) {
      const glowR = p.r + Math.sin(p.pulse) * 0.5;
      const grd = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, glowR * 3.5);
      grd.addColorStop(0,   `rgba(${rgb},${dotAlpha})`);
      grd.addColorStop(0.4, `rgba(${rgb},${(dotAlpha * .35).toFixed(3)})`);
      grd.addColorStop(1,   `rgba(${rgb},0)`);
      ctx.beginPath();
      ctx.arc(p.x, p.y, glowR * 3.5, 0, Math.PI * 2);
      ctx.fillStyle = grd;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(p.x, p.y, glowR, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${rgb},${dotAlpha})`;
      ctx.fill();
    }

    requestAnimationFrame(frame);
  }

  frame();
}

// ── Custom cursor ──

function initCursor() {
  const dot  = document.getElementById('cursor-dot');
  const ring = document.getElementById('cursor-ring');
  if (!dot || !ring) return;

  let mx = -9999, my = -9999;   // dot position (exact)
  let rx = -9999, ry = -9999;   // ring position (lerped)
  let active = false;            // true while mouse is over the page

  // ── Move ──
  document.addEventListener('mousemove', e => {
    mx = e.clientX;
    my = e.clientY;
    if (!active) {
      rx = mx; ry = my;  // snap ring to avoid lerp from off-screen
      active = true;
    }
  });

  // ── Hover state (closest() because cursor:none makes getComputedStyle useless) ──
  document.addEventListener('mouseover', e => {
    if (!active) return;
    const hit = !!e.target.closest(
      'button, a, select, input, textarea, ' +
      '.nav-item, .icon-btn, .theme-opt, .metric-card, tr, .badge, label'
    );
    ring.classList.toggle('is-hover', hit);
  });

  // ── Click ──
  document.addEventListener('mousedown', () => {
    ring.classList.add('is-click');
    ring.classList.remove('is-hover');
  });
  document.addEventListener('mouseup', () => ring.classList.remove('is-click'));

  // ── Mouse exits window: snap everything off-screen instantly ──
  document.addEventListener('mouseleave', () => {
    active = false;
    mx = -9999; my = -9999;
    rx = -9999; ry = -9999;   // critical: stop the ring from sliding off visibly
    ring.classList.remove('is-hover', 'is-click');
  });

  // ── Animation loop ──
  function tick() {
    if (active) {
      // lerp ring toward dot while on-page
      rx += (mx - rx) * 0.12;
      ry += (my - ry) * 0.12;
    }
    // when off-page, rx/ry == -9999, no lerp needed

    dot.style.transform  = `translate(calc(${mx}px - 50%), calc(${my}px - 50%))`;
    ring.style.transform = `translate(calc(${rx}px - 50%), calc(${ry}px - 50%))`;
    requestAnimationFrame(tick);
  }
  tick();
}

// ── Init ──

(function init() {
  const saved = localStorage.getItem('crm_theme') || 'dark';
  document.documentElement.setAttribute('data-theme', saved);
  updateThemeIcon(saved);
  updateThemeSwitch(saved);
  // ── CNPJ mask (aqui dentro para garantir que o elemento existe) ──
  const cnpjInput = document.getElementById('f_cnpj');
  if (cnpjInput) {
    cnpjInput.addEventListener('input', function () {
      let v = this.value.replace(/\D/g,'').slice(0,14);
      if (v.length > 12)     v = v.slice(0,2)+'.'+v.slice(2,5)+'.'+v.slice(5,8)+'/'+v.slice(8,12)+'-'+v.slice(12);
      else if (v.length > 8) v = v.slice(0,2)+'.'+v.slice(2,5)+'.'+v.slice(5,8)+'/'+v.slice(8);
      else if (v.length > 5) v = v.slice(0,2)+'.'+v.slice(2,5)+'.'+v.slice(5);
      else if (v.length > 2) v = v.slice(0,2)+'.'+v.slice(2);
      this.value = v;
    });
  }

  populateUF();
  load();
  render();
  initBackground();
  initCursor();
})();

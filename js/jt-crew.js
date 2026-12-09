// ================================================================ 3.0.14 JOBTRACK CREW CHANGES
// A crew change says who goes off and who comes on, from a date. The job keeps its crew history (on and off dates per person).
// People going off can still finish and send their own reports for days up to their last day, for 3 days.
const jtSince = (c, j) => c.on_date ? `since ${fd(c.on_date)}` : j.started ? `since ${fd(j.started)}` : 'from the start';
const jtCrewName = c => `${esc(c.name)}`;
// 32e: the wells someone works on (HSE and lead marked)
const jtCrewWells = (j, c) => (c.wells || []).map(id => { const w = (j.wells || []).find(x => x.id === id); if (!w) return '';
  const hse = (c.hse_wells || []).includes(id), lead = !!c.profile_id && w.own_lead === c.profile_id;
  return `<span class="jt-wchip${hse || lead ? ' key' : ''}${w.finished_on ? ' fin' : ''}">${esc(w.name)}${lead ? ' · lead' : ''}${hse ? ' · HSE' : ''}</span>`; }).join('');
const jtCrewSub = c => esc([c.role, c.company && c.company !== 'GANKCO' ? c.company : ''].filter(Boolean).join(' · ')) + (c.profile_id ? '' : `${c.role || (c.company && c.company !== 'GANKCO') ? ' · ' : ''}not in Nest`);

// the job page's crew panel: on board now, earlier crew, and the changes
function jtCrewPanel(j, manage) {
  const hist = j.crew_hist || [], changes = j.crew_changes || [];
  return `<section class="panel jt-crewp"><header><h2>Crew</h2><span class="meta">${plural(j.crew.length, 'person', 'people')} on board</span>${manage ? `<span class="right">
      <button class="btn small" id="jt-copy">${ico('copy')}Copy from another job</button><button class="btn small" id="jt-crew">${ico('edit')}Edit crew</button>
      ${j.crew.length ? `<button class="btn small tagbtn" id="jt-crewchg">${ico('move')}Crew change</button>` : ''}</span>` : ''}</header>
    ${j.crew.length ? `<div class="jt-sec">On board now</div><ul class="list">${j.crew.map(c => `<li><div style="flex:1"><div class="name">${jtCrewName(c)}${c.profile_id && c.profile_id === j.lead_id ? ' ' + chip('out', j.teams ? 'Job lead' : 'Lead') : ''}${c.is_hse ? ' ' + chip('ok', j.teams ? 'HSE (job)' : 'HSE') : ''}</div>
        <div class="sub">${jtCrewSub(c)}</div>${(c.wells || []).length ? `<div class="jt-wchips">${jtCrewWells(j, c)}</div>` : ''}</div><div class="end sub">${esc(jtSince(c, j))}</div></li>`).join('')}</ul>` : '<div class="empty">No crew yet.</div>'}
    ${hist.length ? `<div class="jt-sec">Earlier crew</div><ul class="list jt-crewold">${hist.map(c => `<li><div style="flex:1"><div class="name">${jtCrewName(c)}${c.was_lead ? ' <span class="sub">· lead</span>' : ''}${c.is_hse ? ' <span class="sub">· HSE</span>' : ''}</div>
        <div class="sub">${jtCrewSub(c)}</div></div><div class="end sub">${c.on_date ? fd(c.on_date) : j.started ? fd(j.started) : 'Start'} – ${fd(c.off_date)}</div></li>`).join('')}</ul>` : ''}
    ${changes.length ? `<div class="body jt-chglog">${changes.slice(0, 6).map(x => `<div>${ico('clock')}<span><b>${fd(x.change_date)}</b> · crew change by ${esc(x.by_name || '')}${x.note ? ' · ' + esc(x.note) : ''}
        <span class="sub">${[x.off_names ? 'off: ' + esc(x.off_names) : '', x.on_names ? 'on: ' + esc(x.on_names) : '', x.new_lead ? 'new lead: ' + esc(x.new_lead) : '', x.new_hse ? 'HSE: ' + esc(x.new_hse) : ''].filter(Boolean).join(' · ')}</span></span></div>`).join('')}
        ${changes.length > 6 ? `<div class="sub">…and ${plural(changes.length - 6, 'earlier change')}</div>` : ''}</div>` : ''}
    <div class="body muted small">Everyone can look at this job; the people on its crew work on it. Use <b>Crew change</b> when people go off or come on, so their dates are kept. <b>Edit crew</b> is for corrections.
      ${j.teams ? 'Each well’s team, lead and HSE person are set with <b>Team</b> on the well (Wells, above). The job’s lead and HSE person cover any well without its own.'
        : j.crew.some(c => c.is_hse) ? `The HSE person fills the HSE Daily Report, which fills the HSE part of each daily report.${j.hse_id ? '' : ' They’re not on Nest, so the lead fills it.'}` : 'Tick the HSE person on board (Edit crew): they fill the HSE Daily Report.'}</div></section>`;
}

// the crew change box
function jtCrewChangeForm(j) {
  const people = (S.jt.cfg.people || []).filter(p => p.role);
  const lead = j.crew.find(c => c.profile_id && c.profile_id === j.lead_id), hse = j.crew.find(c => c.is_hse);
  const openW = (j.wells || []).filter(w => !w.finished_on), wsel = openW.length > 1 || (j.teams && openW.length);
  const inRow = () => `<div class="jt-crewrow jt-inrow${wsel ? ' withwell' : ''}"><select name="pid">${opt('', 'Typed in (not in Nest)', '')}${people.filter(p => !j.crew.some(c => c.profile_id === p.id)).map(p => opt(p.id, p.name, '')).join('')}</select>
    <input name="name" placeholder="Name"><input name="role" placeholder="Role (e.g. TTSC Engineer)"><input name="company" placeholder="Company" value="GANKCO">
    ${wsel ? `<select name="well" title="The well they join">${opt('', 'No well yet', '')}${openW.map(w => opt(w.id, w.name, '')).join('')}</select>` : ''}
    <button type="button" class="btn small" data-rmin title="Remove">${ico('trash')}</button></div>`;
  return modal({ title: 'Crew change · ' + j.job_no, wide: true, submit: 'Save crew change',
    sub: 'Who goes off and who comes on, from a date. The people going off can still finish and send their own reports for days up to their last day, for 3 days. Everyone is told.',
    body: `<div class="row2"><label class="f">Date of the change<input type="date" name="date" value="${localISO(0)}" max="${localISO(1)}" required><span class="hint">Their last day on board is the day before. It can be an earlier day if you’re entering it late.</span></label>
        <label class="f">Note (optional)<input name="note" placeholder="e.g. 28-day rotation"></label></div>
      <div class="pjf-sec">Going off</div>
      <div class="jt-offs">${j.crew.map(c => `<label class="check jt-offrow"><input type="checkbox" name="off_${c.id}"> <b>${esc(c.name)}</b> <span class="sub">${jtCrewSub(c)}</span>
        ${c === lead ? chip('out', 'Lead') : ''}${c.is_hse ? chip('ok', 'HSE') : ''}</label>`).join('')}</div>
      <div class="pjf-sec">Coming on</div>
      <div id="jt-ins">${inRow()}</div><button type="button" class="btn small" id="jt-addin">${ico('plus')}Add someone</button>
      <div class="pjf-sec">Handover</div>
      <div class="row2"><label class="f">Lead engineer after the change<select name="lead"></select><span class="hint" id="jt-leadhint"></span></label>
        <label class="f">HSE person after the change<select name="hse"></select><span class="hint" id="jt-hsehint"></span></label></div>
      <div class="notice" id="jt-wlost" hidden></div>`,
    onOpen: d => {
      const offs = () => j.crew.filter(c => $(`[name=off_${c.id}]`, d).checked);
      const ins = () => $$('.jt-inrow', d).map((r, i) => ({ r, pid: $('[name=pid]', r).value, name: $('[name=name]', r).value.trim() || (people.find(p => p.id === $('[name=pid]', r).value)?.name || ''), role: $('[name=role]', r).value.trim(), company: $('[name=company]', r).value.trim(), well: $('[name=well]', r)?.value || '' }))
        .filter(x => x.pid || x.name);
      const draw = () => {
        const off = offs(), on = ins(); const stay = j.crew.filter(c => !off.includes(c));
        const ls = $('[name=lead]', d), hs = $('[name=hse]', d); const lv = ls.value, hv = hs.value;
        const leadOff = lead && off.includes(lead), hseOff = hse && off.includes(hse);
        ls.innerHTML = `${leadOff ? '<option value="">Choose the new lead…</option>' : opt('', lead ? `${lead.name} (stays)` : 'No change', '')}`
          + stay.filter(c => c.profile_id && c !== lead).map(c => opt(c.profile_id, `${c.name} (stays on)`, lv)).join('')
          + on.filter(x => x.pid).map(x => opt(x.pid, `${x.name} (coming on)`, lv)).join('');
        hs.innerHTML = `${hseOff ? '<option value="">Choose who takes over…</option>' : opt('', hse ? `${hse.name} (stays)` : 'No HSE person (the lead fills it)', '')}`
          + stay.filter(c => c !== hse).map(c => opt('c:' + c.id, `${c.name} (stays on)`, hv)).join('')
          + on.map((x, i) => opt('n:' + i, `${x.name} (coming on)`, hv)).join('') + (hseOff ? opt('none', 'No HSE person (the lead fills it)', hv) : '');
        $('#jt-leadhint', d).textContent = leadOff ? 'The lead is going off: choose who leads from the date of the change. They must be on Nest.' : 'Leave it unless the lead changes.';
        $('#jt-hsehint', d).textContent = hseOff ? 'The HSE person is going off: choose who fills the HSE Daily Report.' : 'Leave it unless the HSE person changes.';
        $$('.jt-offrow', d).forEach(l => l.classList.toggle('on', $('input', l).checked));
        // 32e: a well whose own lead or HSE person goes off uses the job's until its team is set again
        const lost = openW.map(w => [w, w.own_lead && off.some(c => c.profile_id === w.own_lead), w.own_hse && off.some(c => c.id === w.own_hse)]).filter(x => x[1] || x[2]);
        const wl = $('#jt-wlost', d); wl.hidden = !lost.length;
        wl.innerHTML = lost.map(([w, l, h]) => `<b>${esc(w.name)}</b> loses its ${l && h ? 'lead and HSE person' : l ? 'lead' : 'HSE person'}.`).join(' ') + (lost.length ? ' The job’s lead and HSE person cover it until you set its <b>Team</b> again.' : '');
      };
      const wire = () => { $$('[data-rmin]', d).forEach(b => b.onclick = () => { b.closest('.jt-inrow').remove(); draw(); });
        $$('.jt-inrow select, .jt-inrow input', d).forEach(i => { i.oninput = draw; i.onchange = draw; }); };
      $('#jt-addin', d).onclick = () => { $('#jt-ins', d).insertAdjacentHTML('beforeend', inRow()); wire(); draw(); };
      $$('.jt-offrow input', d).forEach(c => c.onchange = draw);
      wire(); draw();
      d._get = { offs, ins };
    },
    onSubmit: async (x, d) => {
      const off = d._get.offs(), on = d._get.ins();
      if (!off.length && !on.length) throw new Error('Tick who is going off, or add who is coming on.');
      if (on.some(r => !r.role)) throw new Error('Give each person coming on their role.');
      if (lead && off.includes(lead) && !x.lead) throw new Error('The lead engineer is going off: choose the new lead.');
      if (hse && off.includes(hse) && !x.hse) throw new Error('The HSE person is going off: choose who takes over.');
      const p = { date: x.date, note: x.note, off: off.map(c => c.id), on: on.map(r => ({ profile_id: r.pid || null, name: r.pid ? null : r.name, role: r.role, company: r.company, wells: r.well ? [+r.well] : [] })),
        lead_id: x.lead || null, hse: x.hse || null };
      await q(sb.rpc('jt_crew_change', { p_job: j.id, p }));
      await jtLoad(true);
      toast(`Crew change saved${off.length ? ` · ${plural(off.length, 'person', 'people')} off` : ''}${on.length ? ` · ${plural(on.length, 'person', 'people')} on` : ''}`);
      render({ quiet: true });
    } });
}

// a daily report: who was on board that day (shown in Nest, not printed)
const jtCrewOnHtml = r => (r.crew_on || []).length ? `<div class="jt-crewon">${ico('users')}<span><b>Crew on board</b> · ${r.crew_on.map(c => esc(c.name) + (c.lead ? ' (lead)' : c.hse ? ' (HSE)' : '')).join(', ')}</span></div>` : '';

// a ticket: the crew on board in its dates, by role, to check personnel and feeding against (nothing changes by itself)
function jtTicketCrewHtml(j, t) {
  if (!t.date_from || !t.date_to) return '';
  const a = t.date_from, b = t.date_to, start = j.started || a;
  const span = (on, off) => { const s = on && on > a ? on : a, e = off && off < b ? off : b; return s > e ? null : [s, e, Math.round((new Date(e) - new Date(s)) / 864e5) + 1]; };
  const rows = [...j.crew.map(c => ({ ...c, on: c.on_date || start, off: null })), ...(j.crew_hist || []).map(c => ({ ...c, on: c.on_date || start, off: c.off_date }))]
    .map(c => ({ c, s: span(c.on, c.off) })).filter(x => x.s);
  if (!rows.length) return '';
  const by = {}; rows.forEach(x => (by[x.c.role || 'No role'] ||= []).push(x));
  const sd = d => new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const total = rows.reduce((s, x) => s + x.s[2], 0);
  return `<section class="panel jt-tkcrew"><header><h2>Crew on board, ${sd(a)} – ${sd(b)}</h2><span class="meta">To check personnel and feeding against · nothing changes by itself</span></header>
    <ul class="list">${Object.entries(by).map(([role, xs]) => `<li><div style="flex:1"><div class="name">${esc(role)}</div><div class="sub">${xs.map(x => `${esc(x.c.name)} ${sd(x.s[0])}–${sd(x.s[1])}`).join(' · ')}</div></div>
      <div class="end">${plural(xs.reduce((s, x) => s + x.s[2], 0), 'day')}</div></li>`).join('')}</ul>
    <div class="body muted small">Person-days on board: <b>${fq(total)}</b>. From the job’s crew and its crew changes; the HSE report’s POB is the day-by-day count.</div></section>`;
}

// ================================================================ 32e TEAMS AND FINISHED WELLS
// Each well can have its own team, lead and HSE person; a well with none uses the job's lead and HSE person.
// A finished well leaves the which-well lists and the 4pm reminder; its reports stay on the job.
function jtWellsPanel(j, manage) {
  const admin = jtAdmin(), open = j.wells.filter(w => !w.finished_on), done = j.wells.filter(w => w.finished_on);
  const byId = Object.fromEntries(j.crew.map(c => [c.id, c]));
  const writer = (j.can_write || j.my_off_until) && !S.viewAs && j.status !== 'closed';
  const loose = j.teams ? j.crew.filter(c => !(c.wells || []).length && !c.is_hse && !(c.profile_id && c.profile_id === j.lead_id)) : [];   // the job's lead and HSE person cover the wells
  const row = w => {
    const fin = !!w.finished_on, team = (w.team || []).map(id => byId[id]).filter(Boolean);
    const people = !fin && (j.teams || w.own_lead || w.own_hse) ? `<div class="jt-wteam">
        <span class="jt-wkey">${ico('users')}<span>${team.length ? `<b>${plural(team.length, 'person', 'people')}</b>: ${team.map(c => esc(c.name)).join(', ')}` : '<span class="muted">No team yet</span>'}</span></span>
        <span class="jt-wkey">Lead <b>${esc(w.lead_name || '—')}</b>${w.own_lead || !w.lead_name ? '' : ' <span class="muted">(the job’s)</span>'}</span>
        <span class="jt-wkey">HSE <b>${esc(w.hse_name || '—')}</b>${w.own_hse || !w.hse_name ? '' : ' <span class="muted">(the job’s)</span>'}</span></div>` : '';
    const btns = [
      !fin && writer ? `<a class="btn small" href="#/jt/report/new?job=${j.id}&well=${w.id}">${ico('plus')}New report</a>` : '',
      manage && !fin ? `<button class="btn small" data-wteam="${w.id}">${ico('users')}Team</button>` : '',
      w.can_finish && !S.viewAs && j.status !== 'closed' ? (fin ? `<button class="btn small" data-wopen="${w.id}">Reopen</button>` : `<button class="btn small" data-wfin="${w.id}">${ico('check')}Mark finished</button>`) : '',
      j.can_write && !S.viewAs && j.status !== 'closed' ? `<button class="btn small" data-wedit="${w.id}">Rename</button>` : '',
      admin && !S.viewAs ? `<button class="btn small danger" data-wdel="${w.id}" title="Remove the well">${ico('trash')}</button>` : ''].filter(Boolean).join('');
    return `<li class="jt-wellrow${fin ? ' fin' : ''}"><div class="jt-wmain"><div class="name">${esc(w.name)} ${fin ? chip('muted', 'Finished ' + fd(w.finished_on)) : ''}</div>
      <div class="sub">${esc(w.field || j.field || '')} · ${plural(j.reports.filter(r => r.well_id === w.id).length, 'report')}${fin && w.finished_by_name ? ` · marked by ${esc(w.finished_by_name)}` : ''}</div>${people}</div>
      ${btns ? `<div class="jt-wbtns">${btns}</div>` : ''}</li>`;
  };
  return `<section class="panel"><header><h2>Wells</h2><span class="meta">${plural(open.length, 'well')} running${done.length ? ` · ${done.length} finished` : ''}</span>${j.can_write && j.status !== 'closed' && !S.viewAs ? `<span class="right"><button class="btn small" id="jt-addwell">${ico('plus')}Add well</button></span>` : ''}</header>
      ${loose.length ? `<div class="body"><div class="notice">Not on a well yet: <b>${loose.map(c => esc(c.name)).join(', ')}</b>.${manage ? ' Add them with <b>Team</b> on their well.' : ''}</div></div>` : ''}
      ${j.wells.length ? `<ul class="list jt-wells">${[...open, ...done].map(row).join('')}</ul>` : `<div class="empty">Add the first well. Engineers can add the next one as the crew moves.</div>`}
      ${j.wells.length ? `<div class="body muted small">${j.teams ? 'Each well’s lead and HSE person get its notices and reminders. A well without its own uses the job’s lead and HSE person.'
        : manage && j.wells.length > 1 ? 'Running wells at the same time with separate teams? Press <b>Team</b> on each well to choose who works on it, its lead and its HSE person.' : ''}
        Press <b>Mark finished</b> when a well’s work is done: it leaves the which-well lists and the 4pm reminder, and its reports stay here.</div>` : ''}</section>`;
}

// a well's team, lead and HSE person (the job's lead or an operations manager)
function jtWellTeamForm(j, w) {
  const team = new Set(w.team || []), jobHse = j.crew.find(c => c.is_hse);
  const other = c => (c.wells || []).filter(id => id !== w.id).map(id => j.wells.find(x => x.id === id)?.name).filter(Boolean);
  return modal({ title: 'Team · ' + w.name, wide: true, submit: 'Save team',
    sub: 'Tick who works on this well. Someone on more than one well (a supervisor, the crane) counts in man-hours on the first well they were put on. The well’s lead gets its notices; its HSE person fills its HSE report and gets the 4pm reminder. Moving people between wells is done here.',
    body: `<div class="jt-teamlist">${j.crew.map(c => `<label class="check jt-teamrow"><input type="checkbox" value="${c.id}" ${team.has(c.id) ? 'checked' : ''}>
        <span><b>${esc(c.name)}</b> <span class="sub">${jtCrewSub(c)}${other(c).length ? ` · also on ${esc(other(c).join(', '))}` : ''}</span></span></label>`).join('') || '<div class="empty">Add people to the crew first.</div>'}</div>
      <div class="row2 mt"><label class="f">Lead of ${esc(w.name)}<select name="lead"></select><span class="hint">Leave it on the job’s lead if nobody on the team leads it. Leads need a Nest account.</span></label>
        <label class="f">HSE person for ${esc(w.name)}<select name="hse"></select><span class="hint">Leave it on the job’s HSE person if they cover this well too.</span></label></div>`,
    onOpen: d => {
      const ls = $('[name=lead]', d), hs = $('[name=hse]', d);
      ls.dataset.v = w.own_lead || ''; hs.dataset.v = w.own_hse ? String(w.own_hse) : '';
      const draw = () => {
        const ids = $$('.jt-teamrow input', d).filter(i => i.checked).map(i => +i.value), on = j.crew.filter(c => ids.includes(c.id));
        if (!on.some(c => c.profile_id === ls.dataset.v)) ls.dataset.v = '';
        if (!on.some(c => String(c.id) === hs.dataset.v)) hs.dataset.v = '';
        ls.innerHTML = opt('', `The job’s lead (${j.lead_name || 'none'})`, ls.dataset.v) + on.filter(c => c.profile_id).map(c => opt(c.profile_id, c.name, ls.dataset.v)).join('');
        hs.innerHTML = opt('', jobHse ? `The job’s HSE person (${jobHse.name})` : 'The job’s lead (no HSE person on the job)', hs.dataset.v)
          + on.map(c => opt(String(c.id), c.name + (c.profile_id ? '' : ' (not on Nest: the lead fills it)'), hs.dataset.v)).join('');
        $$('.jt-teamrow', d).forEach(l => l.classList.toggle('on', $('input', l).checked));
      };
      ls.onchange = () => { ls.dataset.v = ls.value; }; hs.onchange = () => { hs.dataset.v = hs.value; };
      $$('.jt-teamrow input', d).forEach(i => i.onchange = draw); draw();
    },
    onSubmit: async (x, d) => {
      const ids = $$('.jt-teamrow input', d).filter(i => i.checked).map(i => +i.value);
      await q(sb.rpc('jt_well_team_set', { p_well: w.id, p: { crew: ids, lead_id: x.lead || null, hse: x.hse ? +x.hse : null } }));
      toast(`${w.name}: team saved`); render({ quiet: true });
    } });
}

// mark a well finished (its lead, the job's lead or an operations manager)
function jtWellFinishForm(j, w) {
  const reps = j.reports.filter(r => r.well_id === w.id), hs = (j.hse || []).filter(h => h.well_id === w.id);
  const last = [...reps, ...hs].map(r => r.report_date).sort().pop() || '';
  const unsent = [...reps, ...hs].filter(r => ['draft', 'returned'].includes(r.status)).length;
  const day = last > localISO(0) ? last : localISO(0);
  return modal({ title: 'Mark ' + w.name + ' finished', submit: 'Mark finished',
    sub: 'When the work on this well is done. It leaves the which-well lists and the 4pm HSE reminder, and its team can move to another well. Its reports stay on the job, to open and download. You can reopen it at any time.',
    body: `<label class="f">Last day of work on ${esc(w.name)}<input type="date" name="date" value="${day}" ${last ? `min="${last}"` : ''} max="${localISO(1)}" required>${last ? `<span class="hint">Its last report is for ${fd(last)}.</span>` : ''}</label>
      ${unsent ? `<div class="notice">${plural(unsent, 'report')} on this well ${unsent === 1 ? 'isn’t' : 'aren’t'} sent yet. ${unsent === 1 ? 'It' : 'They'} can still be finished and sent afterwards.</div>` : ''}`,
    onSubmit: async x => { await q(sb.rpc('jt_well_finish', { p_well: w.id, p_date: x.date })); toast(`${w.name} marked finished`); render({ quiet: true }); } });
}

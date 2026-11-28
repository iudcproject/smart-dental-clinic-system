import { apiRequest } from '../core/app-shell.js';

let activeUser = null;
let allPatientsCache = [];
let allDentalRecordsCache = [];
let allServicesCache = [];

export function initRecordsCatalogTabs(user) {
  activeUser = user;
  bindPatientModal();
  bindDentalModal();
  bindDoctorModal();
  bindServiceModal();
}

// --- 0. إدارة المرضى ---
function renderPatientsRows(rows) {
  const tbody = document.getElementById('patients-tbody');
  if (!tbody) return;

  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: var(--text-muted); padding: var(--space-6);">لا يوجد مرضى مطابقون حالياً.</td></tr>`;
    return;
  }

  tbody.innerHTML = rows.map((p) => {
    const joinedDate = p.created_at ? String(p.created_at).split('T')[0].split(' ')[0] : '-';
    return `
      <tr>
        <td><span style="padding: 2px 8px; background: var(--surface-subtle); border-radius: 6px; font-weight: 700;">#${p.id}</span></td>
        <td><strong>${ClinicUI.escapeHtml(p.name)}</strong></td>
        <td dir="ltr">${ClinicUI.escapeHtml(p.email)}</td>
        <td dir="ltr">${ClinicUI.escapeHtml(p.phone || '-')}</td>
        <td>
          <div style="display: flex; flex-wrap: wrap; gap: 4px; font-size: 12px;">
            <span style="padding: 2px 8px; border-radius: 999px; background: rgba(13, 148, 136, 0.14); color: var(--text-brand); font-weight: 700;">المواعيد: ${p.appointments_count || 0}</span>
            <span style="padding: 2px 8px; border-radius: 999px; background: rgba(56, 189, 248, 0.16); color: var(--text-primary); font-weight: 700;">السجلات: ${p.records_count || 0}</span>
          </div>
        </td>
        <td>${joinedDate}</td>
        <td>
          <div style="display: flex; flex-wrap: wrap; gap: 6px;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="navigateToPatientAppointments(${p.id})">المواعيد (${p.appointments_count || 0})</button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="navigateToPatientDentalRecords(${p.id})">السجل الطبي (${p.records_count || 0})</button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="openEditPatient(${p.id})">تعديل</button>
            <button type="button" class="btn btn-destructive btn-sm" onclick="deletePatient(${p.id})">حذف</button>
          </div>
        </td>
      </tr>`;
  }).join('');
}

window.filterPatientsTable = () => {
  const query = (document.getElementById('patients-search-input')?.value || '').trim().toLowerCase();
  if (!query) return renderPatientsRows(allPatientsCache);
  const filtered = allPatientsCache.filter((p) =>
    String(p.name || '').toLowerCase().includes(query) ||
    String(p.email || '').toLowerCase().includes(query) ||
    String(p.phone || '').toLowerCase().includes(query) ||
    String(p.id || '').includes(query)
  );
  renderPatientsRows(filtered);
};

export async function loadPatientsTable() {
  const tbody = document.getElementById('patients-tbody');
  if (!tbody) return;
  tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; padding: var(--space-6);">جاري تحميل قائمة المرضى...</td></tr>`;

  try {
    const data = await apiRequest('/api/patients');
    allPatientsCache = data.patients || [];
    window.filterPatientsTable();
  } catch (e) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: var(--status-error-text);">تعذر تحميل بيانات المرضى.</td></tr>`;
  }
}

function bindPatientModal() {
  const modal = document.getElementById('modal-patient');
  document.getElementById('open-add-patient-modal')?.addEventListener('click', () => {
    document.getElementById('patient-modal-title').textContent = 'إضافة مريض جديد';
    document.getElementById('edit-patient-id').value = '';
    document.getElementById('add-patient-form').reset();
    const passInput = document.getElementById('pat-pass');
    passInput.required = true;
    passInput.placeholder = '6 أحرف على الأقل';
    document.getElementById('pat-pass-hint').textContent = '(مطلوبة عند إنشاء حساب مريض جديد)';
    modal.style.display = 'block';
  });

  document.getElementById('close-patient-modal')?.addEventListener('click', () => {
    modal.style.display = 'none';
  });

  document.getElementById('add-patient-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const editId = document.getElementById('edit-patient-id').value;
    const payload = {
      name: document.getElementById('pat-name').value,
      email: document.getElementById('pat-email').value,
      phone: document.getElementById('pat-phone').value,
      password: document.getElementById('pat-pass').value
    };

    try {
      const res = await apiRequest(editId ? `/api/patients/${editId}` : '/api/patients', {
        method: editId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      ClinicUI.showToast(res.message || (editId ? 'تم تحديث بيانات المريض بنجاح' : 'تمت إضافة المريض بنجاح'));
      modal.style.display = 'none';
      e.target.reset();
      loadPatientsTable();
    } catch (err) {
      ClinicUI.showToast(err.message, 'error');
    }
  });
}

window.openEditPatient = (patientOrId) => {
  const p = typeof patientOrId === 'object' && patientOrId !== null
    ? patientOrId
    : allPatientsCache.find((item) => Number(item.id) === Number(patientOrId));
  if (!p) return;

  document.getElementById('patient-modal-title').textContent = `تعديل بيانات المريض (#${p.id})`;
  document.getElementById('edit-patient-id').value = p.id;
  document.getElementById('pat-name').value = p.name || '';
  document.getElementById('pat-email').value = p.email || '';
  document.getElementById('pat-phone').value = p.phone || '';
  const passInput = document.getElementById('pat-pass');
  passInput.value = '';
  passInput.required = false;
  passInput.placeholder = 'اتركه فارغاً للإبقاء على كلمة المرور الحالية';
  document.getElementById('pat-pass-hint').textContent = '(اختياري عند التعديل)';
  document.getElementById('modal-patient').style.display = 'block';
};

window.deletePatient = async (id) => {
  if (!confirm('هل أنت متأكد من حذف هذا المريض؟ سيتم حذف جميع مواعيده وسجلاته الطبية المرتبطة به نهائياً.')) return;
  try {
    const res = await apiRequest(`/api/patients/${id}`, { method: 'DELETE' });
    ClinicUI.showToast(res.message || 'تم حذف المريض بنجاح');
    loadPatientsTable();
  } catch (err) {
    ClinicUI.showToast(err.message, 'error');
  }
};

let eligibleAppointmentsCache = [];

function recalculateDentalTotalCost() {
  const base = Number(document.getElementById('dental-base-cost')?.value || 0);
  const hasExtra = document.getElementById('dental-has-extra')?.value === 'yes';
  const extra = hasExtra ? Math.max(0, Number(document.getElementById('dental-extra-cost')?.value || 0)) : 0;
  const total = base + extra;

  const totalInput = document.getElementById('dental-cost');
  const totalDisplay = document.getElementById('dental-total-display');
  if (totalInput) totalInput.value = String(total);
  if (totalDisplay) totalDisplay.textContent = `${total} دينار`;
}

async function populateDentalDropdowns({ selectedPatientId = '', selectedApptId = '', selectedServiceId = '' } = {}) {
  const patientSelect = document.getElementById('dental-patient-id');
  const apptSelect = document.getElementById('dental-appointment-id');
  const serviceSelect = document.getElementById('dental-service-id');

  try {
    const [patData, apptData, srvData] = await Promise.all([
      apiRequest('/api/patients'),
      apiRequest('/api/appointments'),
      apiRequest('/api/services')
    ]);

    allPatientsCache = patData.patients || [];
    if (patientSelect) {
      patientSelect.innerHTML = allPatientsCache.length
        ? allPatientsCache.map((p) => `<option value="${p.id}" ${String(p.id) === String(selectedPatientId) ? 'selected' : ''}>#${p.id} - ${ClinicUI.escapeHtml(p.name)} ${p.phone ? `(${ClinicUI.escapeHtml(p.phone)})` : ''}</option>`).join('')
        : '<option value="">لا يوجد مرضى مسجلون</option>';
    }

    eligibleAppointmentsCache = (apptData.appointments || []).filter(
      (a) => a.status === 'confirmed' || a.status === 'completed'
    );
    if (apptSelect) {
      const apptOpts = eligibleAppointmentsCache.map((a) => {
        const statusLabel = a.status === 'confirmed' ? 'مقبول' : 'منتهٍ';
        return `<option value="${a.id}" ${String(a.id) === String(selectedApptId) ? 'selected' : ''}>#${a.id} - ${ClinicUI.escapeHtml(a.patient_name)} | ${a.date} (${a.start_time}) [${statusLabel}]</option>`;
      }).join('');
      apptSelect.innerHTML = `<option value="">-- توثيق مباشر بدون موعد محدد --</option>${apptOpts}`;
    }

    allServicesCache = srvData.services || [];
    if (serviceSelect) {
      const srvOpts = allServicesCache.map(
        (s) => `<option value="${s.id}" ${String(s.id) === String(selectedServiceId) ? 'selected' : ''}>${ClinicUI.escapeHtml(s.name)} (${s.price || 0} دينار)</option>`
      ).join('');
      serviceSelect.innerHTML = `<option value="">-- اختر الخدمة العلاجية --</option>${srvOpts}<option value="custom">✏️ إجراء مخصص (تحديد يدوي)</option>`;
    }
  } catch {
    if (patientSelect) patientSelect.innerHTML = '<option value="">تعذر تحميل قائمة المرضى</option>';
  }
}

window.navigateToPatientAppointments = (patientId) => {
  const apptNavBtn = document.querySelector('#dash-nav-menu .dash-nav-btn[data-tab="appointments"]');
  if (apptNavBtn) apptNavBtn.click();
  setTimeout(() => {
    const tbody = document.getElementById('appointments-tbody');
    if (!tbody) return;
    const targetPatient = allPatientsCache.find((p) => Number(p.id) === Number(patientId));
    if (!targetPatient) return;
    Array.from(tbody.querySelectorAll('tr')).forEach((tr) => {
      const text = tr.textContent || '';
      tr.style.display = text.includes(targetPatient.name) ? '' : 'none';
    });
    ClinicUI.showToast(`تم عرض مواعيد المريض: ${targetPatient.name}`, 'info');
  }, 280);
};

window.navigateToPatientDentalRecords = (patientId) => {
  const dentalNavBtn = document.querySelector('#dash-nav-menu .dash-nav-btn[data-tab="dental"]');
  if (dentalNavBtn) dentalNavBtn.click();
  setTimeout(() => {
    const filtered = allDentalRecordsCache.filter((r) => Number(r.patient_id) === Number(patientId));
    const targetPatient = allPatientsCache.find((p) => Number(p.id) === Number(patientId));
    const tbody = document.getElementById('dental-records-tbody');
    if (!tbody) return;
    if (!filtered.length) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted); padding: var(--space-6);">لا توجد سجلات طبية مسجلة لهذا المريض حالياً. <button type="button" class="btn btn-secondary btn-sm" style="margin-inline-start: 8px;" onclick="loadDentalRecordsTable()">عرض جميع السجلات</button></td></tr>`;
    } else {
      tbody.innerHTML = filtered.map((r) => `
        <tr>
          <td><strong>${ClinicUI.escapeHtml(r.patient_name || '')}</strong></td>
          <td>${ClinicUI.escapeHtml(r.doctor_name || '')}</td>
          <td><span style="padding: 2px 6px; background: var(--surface-subtle); border-radius: 4px; font-weight: 600;">سن ${ClinicUI.escapeHtml(String(r.tooth_number))}</span></td>
          <td>
            <div style="font-weight: 600; margin-bottom: 2px;">${ClinicUI.escapeHtml(r.diagnosis || '')}</div>
            ${r.treatment ? `<div style="font-size: 13px; color: var(--text-secondary);">الإجراء: ${ClinicUI.escapeHtml(r.treatment)} (${r.cost || 0} د.أ)</div>` : ''}
          </td>
          <td>${r.created_at ? r.created_at.split('T')[0] : '-'}</td>
          <td>
            <div style="display: flex; flex-wrap: wrap; gap: 6px;">
              <button type="button" class="btn btn-primary btn-sm" onclick="openDentalRecordDetails(${r.id})">التفاصيل</button>
              ${activeUser?.role !== 'patient' ? `
                <button type="button" class="btn btn-secondary btn-sm" onclick="openEditDentalRecord(${r.id})">تعديل</button>
                <button type="button" class="btn btn-destructive btn-sm" onclick="deleteDentalRecord(${r.id})">حذف</button>
              ` : ''}
            </div>
          </td>
        </tr>`).join('');
    }
    if (targetPatient) {
      ClinicUI.showToast(`تم الانتقال إلى السجلات الطبية للمريض: ${targetPatient.name}`, 'info');
    }
  }, 280);
};

// --- 1. السجلات الطبية ---
export async function loadDentalRecordsTable() {
  const tbody = document.getElementById('dental-records-tbody');
  if (!tbody) return;
  const addBtn = document.getElementById('open-add-dental-modal');
  if (addBtn) addBtn.style.display = activeUser?.role === 'patient' ? 'none' : 'inline-flex';

  tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; padding: var(--space-6);">جاري تحميل السجلات الطبية...</td></tr>`;
  try {
    const endpoint = activeUser?.role === 'patient' ? `/api/dental/records/${activeUser.id}` : '/api/dental/records';
    const data = await apiRequest(endpoint);
    const records = data.records || [];
    allDentalRecordsCache = records;

    if (!records.length) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted); padding: var(--space-6);">لا توجد سجلات طبية مسجلة حالياً.</td></tr>`;
      return;
    }

    tbody.innerHTML = records.map((r) => `
      <tr>
        <td><strong>${ClinicUI.escapeHtml(r.patient_name || '')}</strong></td>
        <td>${ClinicUI.escapeHtml(r.doctor_name || '')}</td>
        <td><span style="padding: 2px 6px; background: var(--surface-subtle); border-radius: 4px; font-weight: 600;">سن ${ClinicUI.escapeHtml(String(r.tooth_number))}</span></td>
        <td>
          <div style="font-weight: 600; margin-bottom: 2px;">${ClinicUI.escapeHtml(r.diagnosis || '')}</div>
          ${r.treatment ? `<div style="font-size: 13px; color: var(--text-secondary);">الإجراء: ${ClinicUI.escapeHtml(r.treatment)} (${r.cost || 0} د.أ)</div>` : ''}
          ${r.notes ? `<div style="font-size: 12px; color: var(--text-brand); background: var(--surface-brand-tint, #eff6ff); padding: 4px 8px; border-radius: 4px; margin-top: 4px;"><strong>🤖 التعليمات:</strong> ${ClinicUI.escapeHtml(r.notes)}</div>` : ''}
        </td>
        <td>${r.created_at ? r.created_at.split('T')[0] : '-'}</td>
        <td>
          ${activeUser?.role !== 'patient' ? `
            <div style="display: flex; gap: 6px;">
              <button type="button" class="btn btn-secondary btn-sm" onclick="openEditDentalRecord(${r.id})">تعديل</button>
              <button type="button" class="btn btn-destructive btn-sm" onclick="deleteDentalRecord(${r.id})">حذف</button>
            </div>` : `<span style="color: var(--text-muted); font-size: 12px;">معتمد</span>`}
        </td>
      </tr>`).join('');
  } catch (e) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--status-error-text);">تعذر تحميل السجلات الطبية.</td></tr>`;
  }
}

function bindDentalModal() {
  const modal = document.getElementById('modal-dental');
  document.getElementById('open-add-dental-modal')?.addEventListener('click', async () => {
    document.getElementById('dental-modal-title').textContent = 'إضافة سجل طبي جديد / توثيق مخصص';
    document.getElementById('edit-dental-id').value = '';
    document.getElementById('add-dental-form').reset();
    document.getElementById('dental-base-cost').value = '0';
    document.getElementById('dental-has-extra').value = 'no';
    document.getElementById('dental-extra-cost-group').style.display = 'none';
    document.getElementById('dental-extra-note-group').style.display = 'none';
    document.getElementById('dental-custom-treatment-group').style.display = 'none';
    document.getElementById('dental-linked-appt-info').style.display = 'none';
    await populateDentalDropdowns();
    recalculateDentalTotalCost();
    modal.style.display = 'block';
  });
  document.getElementById('close-dental-modal')?.addEventListener('click', () => { modal.style.display = 'none'; });

  document.getElementById('dental-appointment-id')?.addEventListener('change', (e) => {
    const apptId = Number(e.target.value);
    const infoBox = document.getElementById('dental-linked-appt-info');
    if (!apptId) {
      if (infoBox) infoBox.style.display = 'none';
      return;
    }
    const appt = eligibleAppointmentsCache.find((item) => Number(item.id) === apptId);
    if (!appt) return;

    document.getElementById('dental-patient-id').value = String(appt.patient_id);
    if (infoBox) {
      infoBox.innerHTML = `المريض: <strong>${ClinicUI.escapeHtml(appt.patient_name)}</strong> | الطبيب: ${ClinicUI.escapeHtml(appt.doctor_name)} | التاريخ: ${appt.date} (${appt.start_time})`;
      infoBox.style.display = 'block';
    }
    if (appt.service_id) {
      const srvSelect = document.getElementById('dental-service-id');
      srvSelect.value = String(appt.service_id);
      srvSelect.dispatchEvent(new Event('change'));
    }
    if (appt.notes && !document.getElementById('dental-diagnosis').value.trim()) {
      document.getElementById('dental-diagnosis').value = appt.notes;
    }
  });

  document.getElementById('dental-service-id')?.addEventListener('change', (e) => {
    const val = e.target.value;
    const customGroup = document.getElementById('dental-custom-treatment-group');
    const treatmentInput = document.getElementById('dental-treatment');
    const baseCostInput = document.getElementById('dental-base-cost');

    if (val === 'custom') {
      customGroup.style.display = 'block';
      treatmentInput.value = '';
      baseCostInput.value = '0';
      recalculateDentalTotalCost();
      return;
    }

    customGroup.style.display = 'none';
    const srv = allServicesCache.find((s) => String(s.id) === String(val));
    if (srv) {
      treatmentInput.value = srv.name;
      baseCostInput.value = String(srv.price || 0);
    } else {
      treatmentInput.value = '';
      baseCostInput.value = '0';
    }
    recalculateDentalTotalCost();
  });

  document.getElementById('dental-has-extra')?.addEventListener('change', (e) => {
    const isYes = e.target.value === 'yes';
    document.getElementById('dental-extra-cost-group').style.display = isYes ? 'block' : 'none';
    document.getElementById('dental-extra-note-group').style.display = isYes ? 'block' : 'none';
    if (!isYes) {
      document.getElementById('dental-extra-cost').value = '0';
      document.getElementById('dental-extra-note').value = '';
    }
    recalculateDentalTotalCost();
  });

  document.getElementById('dental-extra-cost')?.addEventListener('input', recalculateDentalTotalCost);

  document.getElementById('generate-ai-care')?.addEventListener('click', async () => {
    const diagnosis = document.getElementById('dental-diagnosis').value.trim();
    const treatment = document.getElementById('dental-treatment').value.trim();
    const tooth = document.getElementById('dental-tooth').value.trim();
    if (!diagnosis && !treatment) {
      return ClinicUI.showToast('يرجى كتابة التشخيص أو اختيار الخدمة العلاجية أولاً ليقوم الذكاء الاصطناعي بتوليد التعليمات', 'warning');
    }

    ClinicUI.showToast('جاري توليد تعليمات ما بعد العلاج بالذكاء الاصطناعي...', 'info');
    try {
      const data = await apiRequest('/api/ai/care-instructions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ diagnosis, treatment, tooth_number: tooth })
      });
      document.getElementById('dental-care').value = data.instructions || data.care_instructions || '';
      ClinicUI.showToast('تم توليد التعليمات بالذكاء الاصطناعي بنجاح');
    } catch {
      document.getElementById('dental-care').value = `تعليمات العناية بالسن رقم ${tooth || 'المعالج'}: تجنب الأكل الساخن أو القاسي لمدة 24 ساعة، واستخدام مسكن الألم عند الحاجة.`;
      ClinicUI.showToast('تم إدراج تعليمات العناية القياسية', 'info');
    }
  });

  document.getElementById('add-dental-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const editId = document.getElementById('edit-dental-id').value;
    const rawServiceId = document.getElementById('dental-service-id').value;
    const hasExtra = document.getElementById('dental-has-extra').value === 'yes';

    const payload = {
      patient_id: document.getElementById('dental-patient-id').value,
      appointment_id: document.getElementById('dental-appointment-id').value || null,
      service_id: rawServiceId && rawServiceId !== 'custom' ? rawServiceId : null,
      tooth_number: document.getElementById('dental-tooth').value,
      diagnosis: document.getElementById('dental-diagnosis').value,
      treatment: document.getElementById('dental-treatment').value,
      cost: document.getElementById('dental-base-cost').value,
      extra_cost: hasExtra ? document.getElementById('dental-extra-cost').value : 0,
      extra_cost_note: hasExtra ? document.getElementById('dental-extra-note').value : '',
      notes: document.getElementById('dental-care').value
    };
    try {
      const res = await apiRequest(editId ? `/api/dental/records/${editId}` : '/api/dental/records', {
        method: editId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      ClinicUI.showToast(res.message || (editId ? 'تم تحديث السجل الطبي بنجاح' : 'تم حفظ السجل الطبي بنجاح'));
      modal.style.display = 'none';
      e.target.reset();
      loadDentalRecordsTable();
      if (document.getElementById('tab-patients')?.classList.contains('active')) {
        loadPatientsTable();
      }
    } catch (err) {
      ClinicUI.showToast(err.message, 'error');
    }
  });
}

window.openEditDentalRecord = async (recordOrId) => {
  const r = typeof recordOrId === 'object' && recordOrId !== null
    ? recordOrId
    : allDentalRecordsCache.find((item) => Number(item.id) === Number(recordOrId));
  if (!r) return;

  await populateDentalDropdowns({
    selectedPatientId: r.patient_id,
    selectedApptId: r.appointment_id || '',
    selectedServiceId: r.service_id || (r.treatment ? 'custom' : '')
  });

  document.getElementById('dental-modal-title').textContent = 'تعديل السجل الطبي وتشخيص السن';
  document.getElementById('edit-dental-id').value = r.id;
  document.getElementById('dental-patient-id').value = String(r.patient_id || '');
  document.getElementById('dental-appointment-id').value = r.appointment_id ? String(r.appointment_id) : '';
  document.getElementById('dental-tooth').value = r.tooth_number || '';
  document.getElementById('dental-diagnosis').value = r.diagnosis || '';
  document.getElementById('dental-treatment').value = r.treatment || '';

  const extraVal = Number(r.extra_cost || 0);
  const baseVal = Math.max(0, Number(r.cost || 0) - extraVal);
  document.getElementById('dental-base-cost').value = String(baseVal);

  if (r.service_id) {
    document.getElementById('dental-service-id').value = String(r.service_id);
    document.getElementById('dental-custom-treatment-group').style.display = 'none';
  } else {
    document.getElementById('dental-service-id').value = 'custom';
    document.getElementById('dental-custom-treatment-group').style.display = 'block';
  }

  document.getElementById('dental-has-extra').value = extraVal > 0 ? 'yes' : 'no';
  document.getElementById('dental-extra-cost').value = String(extraVal);
  document.getElementById('dental-extra-note').value = r.extra_cost_note || '';
  document.getElementById('dental-extra-cost-group').style.display = extraVal > 0 ? 'block' : 'none';
  document.getElementById('dental-extra-note-group').style.display = extraVal > 0 ? 'block' : 'none';
  document.getElementById('dental-care').value = r.notes || '';
  recalculateDentalTotalCost();
  document.getElementById('modal-dental').style.display = 'block';
};

window.deleteDentalRecord = async (id) => {
  if (!confirm('هل أنت متأكد من حذف هذا السجل الطبي؟')) return;
  try {
    await apiRequest(`/api/dental/records/${id}`, { method: 'DELETE' });
    ClinicUI.showToast('تم حذف السجل الطبي بنجاح');
    loadDentalRecordsTable();
  } catch (err) {
    ClinicUI.showToast(err.message, 'error');
  }
};

// --- 2. الأطباء ---
export async function loadDoctorsTable() {
  const tbody = document.getElementById('doctors-tbody');
  try {
    const data = await apiRequest('/api/admin/doctors');
    const docs = data.doctors || [];
    tbody.innerHTML = docs.length ? docs.map((d) => `
      <tr>
        <td><strong>${ClinicUI.escapeHtml(d.name)}</strong></td>
        <td>${ClinicUI.escapeHtml(d.specialty)}</td>
        <td dir="ltr">${ClinicUI.escapeHtml(d.email)}</td>
        <td dir="ltr">${ClinicUI.escapeHtml(d.phone || '-')}</td>
        <td><button type="button" class="btn btn-destructive btn-sm" onclick="deleteDoctor(${d.id})">حذف</button></td>
      </tr>`).join('') : `<tr><td colspan="5" style="text-align: center; color: var(--text-muted);">لا يوجد أطباء مضافين حالياً.</td></tr>`;
  } catch (e) {}
}

function bindDoctorModal() {
  const modal = document.getElementById('modal-doctor');
  document.getElementById('open-add-doctor-modal')?.addEventListener('click', () => { modal.style.display = 'block'; });
  document.getElementById('close-doc-modal')?.addEventListener('click', () => { modal.style.display = 'none'; });

  document.getElementById('add-doctor-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/doctors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: document.getElementById('doc-name').value,
          email: document.getElementById('doc-email').value,
          password: document.getElementById('doc-pass').value,
          specialty: document.getElementById('doc-spec').value,
          phone: document.getElementById('doc-phone').value
        })
      });
      ClinicUI.showToast('تمت إضافة الطبيب بنجاح');
      modal.style.display = 'none';
      e.target.reset();
      loadDoctorsTable();
    } catch (err) {
      ClinicUI.showToast(err.message, 'error');
    }
  });
}

window.deleteDoctor = async (id) => {
  if (!confirm('هل أنت متأكد من حذف هذا الطبيب؟')) return;
  try {
    await apiRequest(`/api/admin/doctors/${id}`, { method: 'DELETE' });
    ClinicUI.showToast('تم حذف الطبيب بنجاح');
    loadDoctorsTable();
  } catch (err) {
    ClinicUI.showToast(err.message, 'error');
  }
};

// --- 3. الخدمات العلاجية ---
export async function loadServicesTable() {
  const tbody = document.getElementById('services-tbody');
  try {
    const data = await apiRequest('/api/services');
    const servs = data.services || [];
    allServicesCache = servs;
    tbody.innerHTML = servs.length ? servs.map((s) => `
      <tr>
        <td><strong>${ClinicUI.escapeHtml(s.name)}</strong></td>
        <td style="color: var(--text-secondary); max-width: 300px;">${ClinicUI.escapeHtml(s.description || '-')}</td>
        <td><span style="font-weight: 600; color: var(--text-brand);">${s.price || 0} دينار</span></td>
        <td>${s.duration || 30} دقيقة</td>
        <td>
          <div style="display: flex; gap: 8px;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="openEditService(${s.id})">تعديل</button>
            <button type="button" class="btn btn-destructive btn-sm" onclick="deleteService(${s.id})">حذف</button>
          </div>
        </td>
      </tr>`).join('') : `<tr><td colspan="5" style="text-align: center; color: var(--text-muted); padding: 2rem;">لا توجد خدمات مضافة.</td></tr>`;
  } catch (e) {}
}

function bindServiceModal() {
  const modal = document.getElementById('modal-service');
  document.getElementById('open-add-service-modal')?.addEventListener('click', () => {
    document.getElementById('service-modal-title').textContent = 'إضافة خدمة علاجية جديدة';
    document.getElementById('edit-service-id').value = '';
    document.getElementById('add-service-form').reset();
    document.getElementById('serv-price').value = '0';
    document.getElementById('serv-duration').value = '30';
    modal.style.display = 'block';
  });
  document.getElementById('close-serv-modal')?.addEventListener('click', () => { modal.style.display = 'none'; });

  document.getElementById('add-service-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const editId = document.getElementById('edit-service-id').value;
    try {
      await apiRequest(editId ? `/api/services/${editId}` : '/api/services', {
        method: editId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: document.getElementById('serv-name').value,
          description: document.getElementById('serv-desc').value,
          price: document.getElementById('serv-price').value,
          duration: document.getElementById('serv-duration').value
        })
      });
      ClinicUI.showToast(editId ? 'تم تحديث الخدمة بنجاح' : 'تمت إضافة الخدمة بنجاح');
      modal.style.display = 'none';
      e.target.reset();
      loadServicesTable();
    } catch (err) {
      ClinicUI.showToast(err.message, 'error');
    }
  });
}

window.openEditService = (serviceOrId) => {
  const s = typeof serviceOrId === 'object' && serviceOrId !== null
    ? serviceOrId
    : allServicesCache.find((item) => Number(item.id) === Number(serviceOrId));
  if (!s) return;

  document.getElementById('service-modal-title').textContent = 'تعديل الخدمة العلاجية';
  document.getElementById('edit-service-id').value = s.id;
  document.getElementById('serv-name').value = s.name || '';
  document.getElementById('serv-desc').value = s.description || '';
  document.getElementById('serv-price').value = s.price || 0;
  document.getElementById('serv-duration').value = s.duration || 30;
  document.getElementById('modal-service').style.display = 'block';
};

window.deleteService = async (id) => {
  if (!confirm('هل أنت متأكد من حذف هذه الخدمة؟')) return;
  try {
    await apiRequest(`/api/services/${id}`, { method: 'DELETE' });
    ClinicUI.showToast('تم حذف الخدمة بنجاح');
    loadServicesTable();
  } catch (err) {
    ClinicUI.showToast(err.message, 'error');
  }
};
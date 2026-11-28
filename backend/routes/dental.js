const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { isAuthenticated, isDoctorOrAdmin } = require('../middleware/auth');

// جلب جميع السجلات الطبية (للأطباء ومدير النظام)
router.get('/records', isDoctorOrAdmin, (req, res) => {
  try {
    const records = db.prepare(`
      SELECT dr.*, p.name as patient_name, u.name as doctor_name 
      FROM dental_records dr
      JOIN users p ON dr.patient_id = p.id
      JOIN users u ON dr.doctor_id = u.id
      ORDER BY dr.id DESC
    `).all();

    res.json({ records });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// جلب سجلات الأسنان لمريض معين
router.get('/records/:patientId', isAuthenticated, (req, res) => {
  try {
    const { patientId } = req.params;
    const user = req.session.user;

    if (user.role === 'patient' && String(user.id) !== String(patientId)) {
      return res.status(403).json({ error: 'غير مصرح لك بالاطلاع على سجلات مريض آخر' });
    }

    const records = db.prepare(`
      SELECT dr.*, u.name as doctor_name 
      FROM dental_records dr
      JOIN users u ON dr.doctor_id = u.id
      WHERE dr.patient_id = ?
      ORDER BY dr.created_at DESC
    `).all(patientId);

    res.json({ records });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// إضافة سجل سن/علاج جديد لمريض (للطبيب والأدمن فقط)
router.post('/records', isDoctorOrAdmin, (req, res) => {
  try {
    const user = req.session.user;
    const {
      patient_id,
      appointment_id,
      service_id,
      tooth_number,
      diagnosis,
      treatment,
      cost,
      extra_cost,
      extra_cost_note,
      notes
    } = req.body;

    if (!patient_id || !tooth_number || !diagnosis) {
      return res.status(400).json({ error: 'الحقول الأساسية مطلوبة (المريض، رقم السن، التشخيص)' });
    }

    let basePrice = Number(cost) || 0;
    let finalTreatment = String(treatment || '').trim();
    const parsedServiceId = service_id ? Number(service_id) : null;

    if (parsedServiceId) {
      const srv = db.prepare('SELECT name, price FROM dental_services WHERE id = ?').get(parsedServiceId);
      if (srv) {
        basePrice = Number(srv.price || 0);
        if (!finalTreatment) finalTreatment = srv.name;
      }
    }

    const parsedExtraCost = Math.max(0, Number(extra_cost) || 0);
    const totalCost = basePrice + parsedExtraCost;
    const parsedApptId = appointment_id ? Number(appointment_id) : null;
    const cleanExtraNote = String(extra_cost_note || '').trim();

    const saveTransaction = db.transaction(() => {
      const info = db.prepare(`
        INSERT INTO dental_records (patient_id, doctor_id, appointment_id, service_id, tooth_number, diagnosis, treatment, cost, extra_cost, extra_cost_note, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        patient_id,
        user.id,
        parsedApptId,
        parsedServiceId,
        tooth_number,
        diagnosis,
        finalTreatment,
        totalCost,
        parsedExtraCost,
        cleanExtraNote,
        notes || ''
      );

      if (parsedApptId) {
        const appt = db.prepare('SELECT id, status FROM appointments WHERE id = ?').get(parsedApptId);
        if (appt && appt.status !== 'completed') {
          db.prepare('UPDATE appointments SET status = ?, visit_completed = 1, procedure_done = 1 WHERE id = ?')
            .run('completed', parsedApptId);
        }
        db.prepare('INSERT INTO notifications (user_id, title, message) VALUES (?, ?, ?)').run(
          patient_id,
          'تم توثيق زيارتك وإضافة السجل الطبي',
          `تم تسجيل السجل الطبي (${finalTreatment || diagnosis}) بتكلفة إجمالية ${totalCost} دينار.`
        );
      }

      return info.lastInsertRowid;
    });

    const recordId = saveTransaction();
    const newRecord = db.prepare(`
      SELECT dr.*, p.name as patient_name, u.name as doctor_name 
      FROM dental_records dr
      JOIN users p ON dr.patient_id = p.id
      JOIN users u ON dr.doctor_id = u.id
      WHERE dr.id = ?
    `).get(recordId);

    res.status(201).json({ message: 'تم حفظ السجل الطبي وترحيله للمالية بنجاح', record: newRecord });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// حذف سجل سن/علاج (للطبيب والأدمن فقط)
router.delete('/records/:id', isDoctorOrAdmin, (req, res) => {
  try {
    const { id } = req.params;
    db.prepare('DELETE FROM dental_records WHERE id = ?').run(id);
    res.json({ message: 'تم حذف السجل بنجاح' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// تعديل سجل سن/علاج (للطبيب والأدمن فقط)
router.put('/records/:id', isDoctorOrAdmin, (req, res) => {
  try {
    const { id } = req.params;
    const {
      patient_id,
      appointment_id,
      service_id,
      tooth_number,
      diagnosis,
      treatment,
      cost,
      extra_cost,
      extra_cost_note,
      notes
    } = req.body;

    if (!patient_id || !tooth_number || !diagnosis) {
      return res.status(400).json({ error: 'الحقول الأساسية مطلوبة (المريض، رقم السن، التشخيص)' });
    }

    let basePrice = Number(cost) || 0;
    let finalTreatment = String(treatment || '').trim();
    const parsedServiceId = service_id ? Number(service_id) : null;

    if (parsedServiceId) {
      const srv = db.prepare('SELECT name, price FROM dental_services WHERE id = ?').get(parsedServiceId);
      if (srv) {
        basePrice = Number(srv.price || 0);
        if (!finalTreatment) finalTreatment = srv.name;
      }
    }

    const parsedExtraCost = Math.max(0, Number(extra_cost) || 0);
    const totalCost = basePrice + parsedExtraCost;
    const parsedApptId = appointment_id ? Number(appointment_id) : null;
    const cleanExtraNote = String(extra_cost_note || '').trim();

    db.prepare(`
      UPDATE dental_records 
      SET patient_id = ?, appointment_id = ?, service_id = ?, tooth_number = ?, diagnosis = ?, treatment = ?, cost = ?, extra_cost = ?, extra_cost_note = ?, notes = ?
      WHERE id = ?
    `).run(
      patient_id,
      parsedApptId,
      parsedServiceId,
      tooth_number,
      diagnosis,
      finalTreatment,
      totalCost,
      parsedExtraCost,
      cleanExtraNote,
      notes || '',
      id
    );

    const updatedRecord = db.prepare(`
      SELECT dr.*, p.name as patient_name, u.name as doctor_name 
      FROM dental_records dr
      JOIN users p ON dr.patient_id = p.id
      JOIN users u ON dr.doctor_id = u.id
      WHERE dr.id = ?
    `).get(id);

    res.json({ message: 'تم تحديث السجل الطبي بنجاح', record: updatedRecord });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
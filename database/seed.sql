-- Seed data demo SIMKLAB
-- Jalankan SETELAH database/schema.sql:
--   mysql -u <user> -p sistem_klinik < database/seed.sql
--
-- Script bersifat idempoten: aman dijalankan ulang tanpa menggandakan data.
-- Kata sandi akun admin: Fas170398

USE `sistem_klinik`;

START TRANSACTION;

-- 1. Pengguna aplikasi: satu akun sesuai kredensial yang diminta.
INSERT INTO users (id, nip, name, email, role, password, createdAt)
VALUES (
  'usr-admin-001', '199803172025211031', 'Admin Klinik', 'admin@klinik.com', 'admin',
  '$2a$10$c9IffTUNAwcIbKsuw6VoLeRHuL/8D61IdIgrsicdso5sJzPDJoVoy', '2026-12-14 08:00:00'
)
ON DUPLICATE KEY UPDATE
  nip = VALUES(nip), name = VALUES(name), email = VALUES(email),
  role = VALUES(role), password = VALUES(password);

-- 2. Master data klinik.
INSERT INTO clinic_settings (id, name, address, phone, email, operationalHours, description, createdAt, updatedAt)
VALUES ('clinic-001', 'Klinik Sehat Demo', 'Jl. Kesehatan No. 10, Jakarta', '021-5550100', 'info@kliniksehat.demo', 'Senin-Sabtu 08:00-20:00', 'Data demo untuk seluruh alur klinik.', NOW(), NOW())
ON DUPLICATE KEY UPDATE name=VALUES(name), address=VALUES(address), phone=VALUES(phone), email=VALUES(email), operationalHours=VALUES(operationalHours), description=VALUES(description);

INSERT INTO doctors (id, name, specialization, phone, email, status, createdAt)
VALUES ('doc-001', 'dr. Andi Pratama', 'Dokter Umum', '081234567801', 'andi.pratama@kliniksehat.demo', 'Aktif', NOW())
ON DUPLICATE KEY UPDATE name=VALUES(name), specialization=VALUES(specialization), phone=VALUES(phone), email=VALUES(email), status=VALUES(status);

INSERT INTO doctor_schedules (id, doctorId, day, startTime, endTime)
VALUES
  ('ds-001', 'doc-001', 'Senin', '08:00:00', '14:00:00'),
  ('ds-002', 'doc-001', 'Rabu',  '08:00:00', '14:00:00'),
  ('ds-003', 'doc-001', 'Jumat', '08:00:00', '14:00:00')
ON DUPLICATE KEY UPDATE doctorId=VALUES(doctorId), day=VALUES(day), startTime=VALUES(startTime), endTime=VALUES(endTime);

INSERT INTO services (id, name, category, price, duration, description, status, applicableSpecializations)
VALUES
  ('svc-konsultasi', 'Konsultasi Dokter Umum', 'Konsultasi', 75000.00, 20, 'Konsultasi dan pemeriksaan dokter umum.', 'Aktif', '["Dokter Umum"]'),
  ('svc-lab-darah', 'Pemeriksaan Darah Lengkap', 'Laboratorium', 120000.00, 30, 'Hematologi rutin.', 'Aktif', '["Dokter Umum"]'),
  ('svc-rontgen', 'Rontgen Thorax', 'Radiologi', 180000.00, 30, 'Foto thorax PA.', 'Aktif', '["Dokter Umum"]')
ON DUPLICATE KEY UPDATE name=VALUES(name), category=VALUES(category), price=VALUES(price), duration=VALUES(duration), description=VALUES(description), status=VALUES(status), applicableSpecializations=VALUES(applicableSpecializations);

INSERT INTO medical_codes (id, `system`, code, name, category, isActive, createdAt, updatedAt)
VALUES
  ('icd10-j06', 'icd10', 'J06.9', 'Infeksi saluran pernapasan atas akut, tidak spesifik', 'Penyakit pernapasan', 1, NOW(), NOW()),
  ('icd9-897', 'icd9cm', '89.7', 'Pemeriksaan fisik umum', 'Pemeriksaan', 1, NOW(), NOW())
ON DUPLICATE KEY UPDATE name=VALUES(name), category=VALUES(category), isActive=VALUES(isActive), updatedAt=NOW();

INSERT INTO medicines (id, code, name, genericName, brandName, category, form, strength, unit, `group`, stock, minStock, maxStock, price, buyPrice, sellPrice, manufacturer, supplier, batchNumber, expiryDate, location, barcode, description, status, isActive, requiresPrescription, createdAt, updatedAt)
VALUES
  ('med-para-500', 'OBT-001', 'Paracetamol 500 mg', 'Paracetamol', 'Paracetamol', 'Analgesik', 'Tablet', '500 mg', 'tablet', 'Obat Bebas', 250, 50, 500, 1000.00, 650.00, 1000.00, 'PT Farma Demo', 'Apotek Sehat', 'PARA-2026-01', '2028-12-31', 'Rak A1', '899000000001', 'Pereda demam dan nyeri ringan.', 'Tersedia', 1, 0, NOW(), NOW()),
  ('med-amox-500', 'OBT-002', 'Amoxicillin 500 mg', 'Amoxicillin', 'Amoxicillin', 'Antibiotik', 'Kapsul', '500 mg', 'kapsul', 'Obat Keras', 150, 30, 300, 2500.00, 1800.00, 2500.00, 'PT Farma Demo', 'Apotek Sehat', 'AMOX-2026-01', '2028-12-31', 'Rak B2', '899000000002', 'Antibiotik, gunakan sesuai resep dokter.', 'Tersedia', 1, 1, NOW(), NOW())
ON DUPLICATE KEY UPDATE name=VALUES(name), stock=VALUES(stock), minStock=VALUES(minStock), maxStock=VALUES(maxStock), sellPrice=VALUES(sellPrice), status=VALUES(status), updatedAt=NOW();

INSERT INTO medicine_batches (id, medicineId, batchNumber, expiryDate, quantity, initialQuantity, buyPrice, supplier, notes, receivedAt, createdAt, updatedAt)
VALUES
  ('batch-para-001', 'med-para-500', 'PARA-2026-01', '2028-12-31', 250, 250, 650.00, 'Apotek Sehat', 'Stok awal demo.', NOW(), NOW(), NOW()),
  ('batch-amox-001', 'med-amox-500', 'AMOX-2026-01', '2028-12-31', 150, 150, 1800.00, 'Apotek Sehat', 'Stok awal demo.', NOW(), NOW(), NOW())
ON DUPLICATE KEY UPDATE quantity=VALUES(quantity), initialQuantity=VALUES(initialQuantity), updatedAt=NOW();

INSERT INTO stock_movements (medicineId, batchId, quantityChange, reason, referenceId, notes, createdAt)
SELECT 'med-para-500', 'batch-para-001', 250, 'purchase', 'po-001', 'Stok awal seed.', NOW()
WHERE NOT EXISTS (SELECT 1 FROM stock_movements WHERE medicineId='med-para-500' AND referenceId='po-001' AND reason='purchase');
INSERT INTO stock_movements (medicineId, batchId, quantityChange, reason, referenceId, notes, createdAt)
SELECT 'med-amox-500', 'batch-amox-001', 150, 'purchase', 'po-001', 'Stok awal seed.', NOW()
WHERE NOT EXISTS (SELECT 1 FROM stock_movements WHERE medicineId='med-amox-500' AND referenceId='po-001' AND reason='purchase');

INSERT INTO medical_equipments (id, code, name, category, brand, model, quantity, `condition`, location, purchaseDate, lastMaintenanceDate, nextMaintenanceDate, notes, status, createdAt, updatedAt)
VALUES ('equip-001', 'ALT-001', 'Nebulizer', 'Terapi', 'Omron', 'NE-C803', 2, 'Baik', 'Ruang Tindakan', '2026-01-10', '2026-10-10', '2027-04-10', 'Alat demo untuk tindakan terapi.', 'Aktif', NOW(), NOW())
ON DUPLICATE KEY UPDATE quantity=VALUES(quantity), `condition`=VALUES(`condition`), status=VALUES(status), updatedAt=NOW();

INSERT INTO suppliers (id, code, name, contactPerson, phone, email, address, status, notes, createdAt, updatedAt)
VALUES ('sup-001', 'SUP-001', 'PT Apotek Sehat', 'Siti Supplier', '081234567899', 'supplier@apoteksehat.demo', 'Jakarta', 'aktif', 'Pemasok obat demo.', NOW(), NOW())
ON DUPLICATE KEY UPDATE name=VALUES(name), contactPerson=VALUES(contactPerson), phone=VALUES(phone), email=VALUES(email), status=VALUES(status), updatedAt=NOW();

INSERT INTO purchase_orders (id, poNumber, supplierId, supplierName, status, orderDate, expectedDate, items, totalAmount, notes, createdAt, updatedAt)
VALUES ('po-001', 'PO-DEMO-001', 'sup-001', 'PT Apotek Sehat', 'selesai', '2026-12-14', '2026-12-14', '[{"medicineId":"med-para-500","medicineName":"Paracetamol 500 mg","quantity":250,"unitPrice":650},{"medicineId":"med-amox-500","medicineName":"Amoxicillin 500 mg","quantity":150,"unitPrice":1800}]', 432500.00, 'Pengadaan awal data demo.', NOW(), NOW())
ON DUPLICATE KEY UPDATE status=VALUES(status), items=VALUES(items), totalAmount=VALUES(totalAmount), updatedAt=NOW();

INSERT INTO beds (id, bedNumber, ward, status, lastCleanedAt, assignedPatientId)
VALUES ('bed-001', 'A-01', 'Anggrek', 'occupied', NOW(), 'pat-001')
ON DUPLICATE KEY UPDATE status=VALUES(status), lastCleanedAt=VALUES(lastCleanedAt), assignedPatientId=VALUES(assignedPatientId);

-- 3. Pasien, pendaftaran, triase, dan rekam medis.
INSERT INTO patients (id, noRM, nik, name, birthDate, gender, address, phone, email, bloodType, allergies, emergencyContact, emergencyPhone, createdAt, updatedAt)
VALUES ('pat-001', 'RM-000001', '3173011703980001', 'Budi Santoso', '1998-03-17', 'Laki-laki', 'Jl. Melati No. 17, Jakarta', '081234567890', 'budi.santoso@example.com', 'O', 'Tidak ada', 'Sari Santoso', '081234567891', NOW(), NOW())
ON DUPLICATE KEY UPDATE name=VALUES(name), phone=VALUES(phone), email=VALUES(email), address=VALUES(address), updatedAt=NOW();

INSERT INTO appointments (id, patientId, patientName, doctorId, doctorName, serviceId, serviceName, date, time, status, queueNumber, notes, createdAt)
VALUES ('appt-001', 'pat-001', 'Budi Santoso', 'doc-001', 'dr. Andi Pratama', 'svc-konsultasi', 'Konsultasi Dokter Umum', '2026-12-14', '09:00:00', 'Selesai', 1, 'Pasien dengan demam dan batuk.', NOW())
ON DUPLICATE KEY UPDATE status=VALUES(status), notes=VALUES(notes);

INSERT INTO appointment_services (appointmentId, serviceId)
VALUES ('appt-001', 'svc-konsultasi')
ON DUPLICATE KEY UPDATE serviceId=VALUES(serviceId);

INSERT INTO appointment_triage (appointmentId, bloodPressure, heartRate, temperature, bloodGlucose, oxygenSaturation, weight, height, respiratoryRate, complaints, notes, nurseName, recordedAt)
VALUES ('appt-001', '120/80', '82', '38.1', '105', '98', '68', '170', '20', 'Demam dan batuk sejak dua hari.', 'Kondisi umum baik.', 'Perawat Demo', NOW())
ON DUPLICATE KEY UPDATE bloodPressure=VALUES(bloodPressure), heartRate=VALUES(heartRate), temperature=VALUES(temperature), complaints=VALUES(complaints), recordedAt=VALUES(recordedAt);

INSERT INTO medical_records (id, patientId, appointmentId, doctorId, doctorName, date, diagnosis, symptoms, treatment, soap, diagnosisCodes, procedureCodes, clinicalHistory, clinicalDecision, status, notes, createdAt, updatedAt)
VALUES ('mr-001', 'pat-001', 'appt-001', 'doc-001', 'dr. Andi Pratama', '2026-12-14', 'ISPA akut', 'Demam, batuk, pilek', 'Istirahat cukup, cairan, obat simptomatik.', '{"subjective":"Batuk dan demam 2 hari","objective":"Suhu 38.1 C","assessment":"ISPA akut","plan":"Terapi simptomatik dan kontrol bila memburuk"}', '["J06.9"]', '["89.7"]', '["Tidak ada riwayat penyakit berat"]', 'rawat-jalan', 'selesai', 'Kontrol 3 hari jika keluhan berlanjut.', NOW(), NOW())
ON DUPLICATE KEY UPDATE diagnosis=VALUES(diagnosis), symptoms=VALUES(symptoms), treatment=VALUES(treatment), status=VALUES(status), updatedAt=NOW();

INSERT INTO vital_signs (medicalRecordId, bloodPressure, heartRate, temperature, bloodGlucose, oxygenSaturation, weight, height, respiratoryRate)
VALUES ('mr-001', '120/80', '82', '38.1', '105', '98', '68', '170', '20')
ON DUPLICATE KEY UPDATE bloodPressure=VALUES(bloodPressure), heartRate=VALUES(heartRate), temperature=VALUES(temperature);

INSERT INTO prescriptions (id, medicalRecordId, medicineId, medicineName, dosage, frequency, duration, quantity, notes)
VALUES ('rx-001', 'mr-001', 'med-para-500', 'Paracetamol 500 mg', '500 mg', '3 x sehari', '3 hari', 9, 'Diminum setelah makan bila demam.')
ON DUPLICATE KEY UPDATE dosage=VALUES(dosage), frequency=VALUES(frequency), duration=VALUES(duration), quantity=VALUES(quantity), notes=VALUES(notes);

INSERT INTO medical_record_equipments (id, medicalRecordId, equipmentId, equipmentName, usageNotes)
VALUES ('mre-001', 'mr-001', 'equip-001', 'Nebulizer', 'Siap digunakan apabila pasien mengalami sesak.')
ON DUPLICATE KEY UPDATE usageNotes=VALUES(usageNotes);

INSERT INTO clinical_documents (id, patientId, patientName, medicalRecordId, type, title, content, status, signedBy, signedAt, createdAt, updatedAt)
VALUES ('clinical-doc-001', 'pat-001', 'Budi Santoso', 'mr-001', 'ringkasan-medis', 'Ringkasan Medis Budi Santoso', 'Pasien datang dengan demam dan batuk. Diagnosis kerja ISPA akut.', 'signed', 'dr. Andi Pratama', NOW(), NOW(), NOW())
ON DUPLICATE KEY UPDATE content=VALUES(content), status=VALUES(status), signedBy=VALUES(signedBy), signedAt=VALUES(signedAt), updatedAt=NOW();

INSERT INTO informed_consents (id, patientId, patientName, medicalRecordId, consentType, procedureName, procedureCode, doctorId, doctorName, diagnosis, indication, risks, alternatives, prognosis, grantedBy, decision, status, signedAt, signedLocation, notes, createdAt, updatedAt)
VALUES ('consent-001', 'pat-001', 'Budi Santoso', 'mr-001', 'tindakan-medis', 'Pemeriksaan laboratorium darah', '89.7', 'doc-001', 'dr. Andi Pratama', 'ISPA akut', 'Evaluasi infeksi', 'Nyeri ringan saat pengambilan darah', 'Menunda pemeriksaan', 'Baik', 'pasien', 'setuju', 'signed', NOW(), 'Klinik Sehat Demo', 'Persetujuan tindakan demo.', NOW(), NOW())
ON DUPLICATE KEY UPDATE decision=VALUES(decision), status=VALUES(status), signedAt=VALUES(signedAt), updatedAt=NOW();

INSERT INTO pharmacy_requests (id, patientId, patientName, medicalRecordId, requestedBy, doctorId, doctorName, status, verificationNotes, dispensingNotes, requestedAt, fulfilledAt, notes, updatedAt)
VALUES ('pharm-001', 'pat-001', 'Budi Santoso', 'mr-001', 'dr. Andi Pratama', 'doc-001', 'dr. Andi Pratama', 'fulfilled', 'Resep tervalidasi.', 'Obat diserahkan kepada pasien.', NOW(), NOW(), 'Resep dari MR-001.', NOW())
ON DUPLICATE KEY UPDATE status=VALUES(status), dispensingNotes=VALUES(dispensingNotes), fulfilledAt=VALUES(fulfilledAt), updatedAt=NOW();

INSERT INTO pharmacy_request_items (id, pharmacyRequestId, medicineId, medicineName, dosage, frequency, duration, quantity, notes)
VALUES ('pri-001', 'pharm-001', 'med-para-500', 'Paracetamol 500 mg', '500 mg', '3 x sehari', '3 hari', 9, 'Setelah makan.')
ON DUPLICATE KEY UPDATE quantity=VALUES(quantity), notes=VALUES(notes);

-- 4. Pemeriksaan penunjang: laboratorium dan radiologi.
INSERT INTO lab_orders (id, patientId, patientName, medicalRecordId, doctorId, doctorName, priority, status, notes, reviewedAt, reviewedByDoctorId, reviewedByDoctorName, requestedAt, updatedAt)
VALUES ('lab-ord-001', 'pat-001', 'Budi Santoso', 'mr-001', 'doc-001', 'dr. Andi Pratama', 'routine', 'reviewed', 'Darah lengkap untuk evaluasi demam.', NOW(), 'doc-001', 'dr. Andi Pratama', NOW(), NOW())
ON DUPLICATE KEY UPDATE status=VALUES(status), reviewedAt=VALUES(reviewedAt), updatedAt=NOW();

INSERT INTO lab_order_tests (id, labOrderId, testName)
VALUES ('lot-001', 'lab-ord-001', 'Darah Lengkap')
ON DUPLICATE KEY UPDATE testName=VALUES(testName);

INSERT INTO lab_results (id, patientId, labOrderId, testName, resultValue, unit, notes, reviewedAt, reviewedByDoctorId, reviewedByDoctorName, performedAt, createdAt)
VALUES ('lab-res-001', 'pat-001', 'lab-ord-001', 'Leukosit', '9.2', '10^3/uL', 'Dalam batas normal.', NOW(), 'doc-001', 'dr. Andi Pratama', NOW(), NOW())
ON DUPLICATE KEY UPDATE resultValue=VALUES(resultValue), notes=VALUES(notes), reviewedAt=VALUES(reviewedAt);

INSERT INTO radiology_orders (id, patientId, patientName, medicalRecordId, doctorId, doctorName, study, priority, status, indication, findings, impression, reviewedAt, reviewedByDoctorId, reviewedByDoctorName, requestedAt, updatedAt)
VALUES ('rad-001', 'pat-001', 'Budi Santoso', 'mr-001', 'doc-001', 'dr. Andi Pratama', 'Thorax PA', 'routine', 'reviewed', 'Batuk menetap.', 'Paru dalam batas normal.', 'Tidak ada kelainan radiologis akut.', NOW(), 'doc-001', 'dr. Andi Pratama', NOW(), NOW())
ON DUPLICATE KEY UPDATE status=VALUES(status), findings=VALUES(findings), impression=VALUES(impression), reviewedAt=VALUES(reviewedAt), updatedAt=NOW();

-- 5. Rawat inap, tagihan, pembayaran, serta asuransi.
INSERT INTO inpatient_admissions (id, patientId, patientName, bedId, bedNumber, ward, admittedAt, expectedDischarge, status, attendingDoctorId, attendingDoctorName, notes, medicalRecordId, updatedAt)
VALUES ('adm-001', 'pat-001', 'Budi Santoso', 'bed-001', 'A-01', 'Anggrek', '2026-12-14 10:00:00', '2026-12-15 10:00:00', 'ongoing', 'doc-001', 'dr. Andi Pratama', 'Observasi singkat.', 'mr-001', NOW())
ON DUPLICATE KEY UPDATE status=VALUES(status), notes=VALUES(notes), updatedAt=NOW();

INSERT INTO doctor_visit_notes (id, admissionId, doctorId, doctorName, date, note, updatedAt)
VALUES ('dvn-001', 'adm-001', 'doc-001', 'dr. Andi Pratama', NOW(), 'Pasien stabil, lanjut observasi dan terapi simptomatik.', NOW())
ON DUPLICATE KEY UPDATE note=VALUES(note), updatedAt=NOW();

INSERT INTO billing_records (id, medicalRecordId, patientId, patientName, serviceCost, medicineCost, labCost, inpatientCost, equipmentCost, adminCost, discount, insuranceCoverage, total, paidAmount, insurancePaidAmount, status, notes, createdAt, updatedAt)
VALUES ('bill-001', 'mr-001', 'pat-001', 'Budi Santoso', 75000.00, 9000.00, 120000.00, 150000.00, 0.00, 5000.00, 0.00, 100000.00, 359000.00, 259000.00, 100000.00, 'paid', 'Tagihan layanan demo.', NOW(), NOW())
ON DUPLICATE KEY UPDATE total=VALUES(total), paidAmount=VALUES(paidAmount), insurancePaidAmount=VALUES(insurancePaidAmount), status=VALUES(status), updatedAt=NOW();

INSERT INTO insurance_profiles (id, patientId, patientName, provider, policyNumber, planName, validUntil, rateMultiplier, coverageNotes, lastVerifiedAt, createdAt, updatedAt)
VALUES ('ins-prof-001', 'pat-001', 'Budi Santoso', 'BPJS Kesehatan', '0001234567890', 'Kelas 1', '2027-12-31', 1.0000, 'Menanggung layanan sesuai ketentuan.', NOW(), NOW(), NOW())
ON DUPLICATE KEY UPDATE provider=VALUES(provider), policyNumber=VALUES(policyNumber), validUntil=VALUES(validUntil), updatedAt=NOW();

INSERT INTO insurance_bridge_members (id, participantNumber, name, facility, status, coverageLevel, lastClaimDate)
VALUES ('bridge-001', '0001234567890', 'Budi Santoso', 'Klinik Sehat Demo', 'aktif', 'Kelas 1', '2026-12-14')
ON DUPLICATE KEY UPDATE name=VALUES(name), facility=VALUES(facility), status=VALUES(status), coverageLevel=VALUES(coverageLevel), lastClaimDate=VALUES(lastClaimDate);

INSERT INTO insurance_claims (id, billingRecordId, medicalRecordId, patientId, patientName, provider, policyNumber, claimedAmount, approvedAmount, status, paymentId, submittedAt, verifiedAt, approvedAt, paidAt, notes, createdAt, updatedAt)
VALUES ('claim-001', 'bill-001', 'mr-001', 'pat-001', 'Budi Santoso', 'bpjs', '0001234567890', 100000.00, 100000.00, 'paid', 'pay-001', NOW(), NOW(), NOW(), NOW(), 'Klaim demo disetujui.', NOW(), NOW())
ON DUPLICATE KEY UPDATE claimedAmount=VALUES(claimedAmount), approvedAmount=VALUES(approvedAmount), status=VALUES(status), paidAt=VALUES(paidAt), updatedAt=NOW();

INSERT INTO payment_records (id, medicalRecordId, patientId, amount, method, paymentSource, insuranceClaimId, notes, createdAt, paidAt)
VALUES ('pay-001', 'mr-001', 'pat-001', 259000.00, 'tunai', 'patient', 'claim-001', 'Pelunasan pasien setelah manfaat asuransi.', NOW(), NOW())
ON DUPLICATE KEY UPDATE amount=VALUES(amount), method=VALUES(method), paymentSource=VALUES(paymentSource), paidAt=VALUES(paidAt);

-- 6. Rujukan, notifikasi, dokumen, survei, dan jejak audit.
-- Token reset ini hanya untuk lingkungan demo; berlaku satu jam setelah seed dijalankan.
INSERT INTO password_reset_requests (id, userId, email, token, expiresAt, used, createdAt)
VALUES ('reset-demo-001', 'usr-admin-001', 'admin@klinik.com', 'DEMO-RESET-2026', DATE_ADD(NOW(), INTERVAL 1 HOUR), 0, NOW())
ON DUPLICATE KEY UPDATE email=VALUES(email), token=VALUES(token), expiresAt=VALUES(expiresAt), used=0, createdAt=VALUES(createdAt);

INSERT INTO referral_facilities (id, name, type, address, phone, notes, createdAt, updatedAt)
VALUES ('ref-fac-001', 'RS Sehat Sentosa', 'rumah-sakit', 'Jl. Rumah Sakit No. 1, Jakarta', '021-5550200', 'Fasilitas rujukan demo.', NOW(), NOW())
ON DUPLICATE KEY UPDATE name=VALUES(name), address=VALUES(address), phone=VALUES(phone), updatedAt=NOW();

INSERT INTO referrals (id, direction, patientId, patientName, medicalRecordId, doctorId, doctorName, facilityId, facilityName, diagnosis, reason, status, notes, sentAt, createdAt, updatedAt)
VALUES ('ref-001', 'outgoing', 'pat-001', 'Budi Santoso', 'mr-001', 'doc-001', 'dr. Andi Pratama', 'ref-fac-001', 'RS Sehat Sentosa', 'ISPA akut', 'Rujukan bila kondisi memburuk.', 'sent', 'Rujukan contoh.', NOW(), NOW(), NOW())
ON DUPLICATE KEY UPDATE status=VALUES(status), notes=VALUES(notes), sentAt=VALUES(sentAt), updatedAt=NOW();

INSERT INTO patient_notifications (id, patientId, patientName, channel, message, targetAt, status, attempts, sentAt, sourceType, sourceId, createdAt, updatedAt)
VALUES ('notif-001', 'pat-001', 'Budi Santoso', 'email', 'Terima kasih telah berobat di Klinik Sehat Demo.', NOW(), 'sent', 1, NOW(), 'manual', 'mr-001', NOW(), NOW())
ON DUPLICATE KEY UPDATE message=VALUES(message), status=VALUES(status), attempts=VALUES(attempts), sentAt=VALUES(sentAt), updatedAt=NOW();

INSERT INTO satisfaction_surveys (id, patientId, patientName, rating, comments, submittedAt)
VALUES ('survey-001', 'pat-001', 'Budi Santoso', 5, 'Pelayanan cepat dan ramah.', NOW())
ON DUPLICATE KEY UPDATE rating=VALUES(rating), comments=VALUES(comments), submittedAt=VALUES(submittedAt);

INSERT INTO documents (id, title, category, description, filename, originalName, mimeType, size, patientId, medicalRecordId, uploadedAt, uploader, createdAt, updatedAt)
VALUES ('doc-file-001', 'Hasil Pemeriksaan Demo', 'laporan-medis', 'Dokumen contoh hasil pemeriksaan.', 'hasil-pemeriksaan-demo.pdf', 'hasil-pemeriksaan-demo.pdf', 'application/pdf', 1024, 'pat-001', 'mr-001', NOW(), 'Admin Klinik', NOW(), NOW())
ON DUPLICATE KEY UPDATE title=VALUES(title), description=VALUES(description), updatedAt=NOW();

INSERT INTO expenses (id, date, category, description, amount, paymentMethod, notes, recordedBy, createdAt, updatedAt)
VALUES ('exp-001', '2026-12-14', 'operasional', 'Pembelian kebutuhan operasional demo.', 50000.00, 'tunai', 'Pengeluaran data demo.', 'Admin Klinik', NOW(), NOW())
ON DUPLICATE KEY UPDATE amount=VALUES(amount), notes=VALUES(notes), updatedAt=NOW();

INSERT INTO cashier_closings (id, closingDate, cashierName, openingBalance, systemCashTotal, cashExpenseTotal, expectedCashTotal, countedCashTotal, difference, notes, createdAt)
VALUES ('close-001', '2026-12-14', 'Admin Klinik', 500000.00, 259000.00, 50000.00, 709000.00, 709000.00, 0.00, 'Penutupan kas demo.', NOW())
ON DUPLICATE KEY UPDATE systemCashTotal=VALUES(systemCashTotal), expectedCashTotal=VALUES(expectedCashTotal), countedCashTotal=VALUES(countedCashTotal), difference=VALUES(difference), notes=VALUES(notes);

INSERT INTO audit_logs (id, `collection`, itemId, action, userId, username, role, afterSnapshot, reason, createdAt)
VALUES ('audit-001', 'medicalRecords', 'mr-001', 'create', 'usr-admin-001', '199803172025211031', 'admin', '{"id":"mr-001","status":"selesai"}', 'Seed data demo dibuat.', NOW())
ON DUPLICATE KEY UPDATE afterSnapshot=VALUES(afterSnapshot), reason=VALUES(reason), createdAt=VALUES(createdAt);

COMMIT;

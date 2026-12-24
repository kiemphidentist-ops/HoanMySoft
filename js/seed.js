function isoDate(offsetDays = 0) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

function vnStamp(offsetDays = 0, time = '09:00') {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getFullYear()} ${time}`;
}

/** Chỉ lưu hash SHA-256. PIN/mật khẩu demo được công bố trong README, không nằm trong mã client. */
const PIN_HASH = {
  admin: '7c2523c985881fb2c2b4cfbe917eb12c4c4b61e898ad4e7160cfca487ca3c4f3',
  ownerQ1: 'dec58ab7d7f9fb6bd366cea633274ef3632f8eaa823bf811c14bed255d60e339',
  staffQ1: 'e0bc60c82713f64ef8a57c0c40d02ce24fd0141d5cc3086259c19b1e62a62bea',
  ownerTd: '48e6f958531e543731746fd0a4fcba173e2ae226d60eb19a5d021be3c29f7a3e',
  staffTd: '29624e2e4c4ccee26ed8f3e0ca1012ea57a8f2191be6149f632250f7036119cc',
  saas: 'b08f7473cd7a5d808f0f61c7ee62e8f9bb7dfb60facb1e8013174b9244e8e9a7'
};

export async function buildSeed() {
  const pin = PIN_HASH;
  const clinicId = 'clinic_demo';
  const otherClinicId = 'clinic_other';

  return {
    version: 2,
    saas: {
      email: 'demo-admin@hoanmysoft.local',
      passwordHash: pin.saas
    },
    clinics: [
      {
        id: clinicId,
        code: 'DEMO',
        name: 'Nha khoa Hoàn Mỹ Demo',
        phone: '0901000001',
        expireAt: '31/12/2027',
        adminPinHash: pin.admin,
        allowStaffFinance: false,
        branches: [
          { name: 'Quận 1', ownerPinHash: pin.ownerQ1, staffPinHash: pin.staffQ1, allowStaffFinance: false },
          { name: 'Thủ Đức', ownerPinHash: pin.ownerTd, staffPinHash: pin.staffTd, allowStaffFinance: true }
        ]
      },
      {
        id: otherClinicId,
        code: 'KHAC',
        name: 'Phòng khám khác (cách ly)',
        phone: '0901000002',
        expireAt: '31/12/2027',
        adminPinHash: pin.admin,
        allowStaffFinance: false,
        branches: [{ name: 'Cơ sở A', ownerPinHash: pin.ownerQ1, staffPinHash: pin.staffQ1 }]
      }
    ],
    medicalRecords: [
      rec('mr_mai', clinicId, 'Quận 1', 'HM-Q1-001', 'Nguyễn Thị Mai', '0901111001', '1992', '12 Lê Lợi, Q.1', 'BS. Hoàng Nam',
        [{ id: 's1', name: 'Cạo vôi răng', tooth: 'toàn hàm', quantity: 1, unitPrice: 300000, date: vnStamp(-2).slice(0, 10) }],
        0, 300000, isoDate(0), '09:00', 'confirmed', 'Đau nướu nhẹ', -2),
      rec('mr_hung', clinicId, 'Quận 1', 'HM-Q1-002', 'Trần Văn Hùng', '0901111002', '1985', '88 Nguyễn Huệ, Q.1', 'BS. Hoàng Nam',
        [
          { id: 's2', name: 'Trám răng composite', tooth: '16,17', quantity: 2, unitPrice: 450000, date: vnStamp(-10).slice(0, 10) },
          { id: 's3', name: 'Chụp X-quang', tooth: '16', quantity: 1, unitPrice: 150000, date: vnStamp(-10).slice(0, 10) }
        ],
        50000, 400000, isoDate(1), '14:30', '', 'Còn ê buốt răng 16', -10),
      rec('mr_anh', clinicId, 'Quận 1', 'HM-Q1-003', 'Lê Hoàng Anh', '0901111003', '1998', '5 Pasteur, Q.3', 'BS. Mai Phương',
        [{ id: 's4', name: 'Nhổ răng khôn', tooth: '38', quantity: 1, unitPrice: 1500000, date: vnStamp(-1).slice(0, 10) }],
        0, 1500000, '', '', '', 'Hậu phẫu ổn', -1),
      rec('mr_ha', clinicId, 'Thủ Đức', 'HM-TD-001', 'Phạm Thu Hà', '0901111004', '1990', '21 Võ Văn Ngân, Thủ Đức', 'BS. Mai Phương',
        [{ id: 's5', name: 'Niềng răng mắc cài', tooth: 'toàn hàm', quantity: 1, unitPrice: 25000000, date: vnStamp(-40).slice(0, 10) }],
        1000000, 8000000, isoDate(3), '10:00', 'confirmed', 'Tái khám siết dây', -40),
      rec('mr_duc', clinicId, 'Thủ Đức', 'HM-TD-002', 'Võ Minh Đức', '0901111005', '1978', '9 Lê Văn Việt, Thủ Đức', 'BS. Hoàng Nam',
        [{ id: 's6', name: 'Bọc răng sứ zirconia', tooth: '11,21', quantity: 2, unitPrice: 3500000, date: vnStamp(-20).slice(0, 10) }],
        0, 3500000, isoDate(-2), '08:30', '', 'Chờ labo giao sứ', -20),
      rec('mr_lan', clinicId, 'Quận 1', 'HM-Q1-004', 'Đỗ Thị Lan', '0901111006', '2001', '40 Hai Bà Trưng, Q.1', 'BS. Mai Phương',
        [{ id: 's7', name: 'Tẩy trắng răng', tooth: 'toàn hàm', quantity: 1, unitPrice: 2500000, date: vnStamp(-200).slice(0, 10) }],
        0, 2500000, '', '', '', 'Cần gọi tái khám định kỳ', -200),
      rec('mr_other', otherClinicId, 'Cơ sở A', 'KH-A-001', 'Khách chi nhánh khác', '0901999001', '1991', 'Ẩn', 'BS. Khác',
        [{ id: 'sx', name: 'Khám tổng quát', tooth: '', quantity: 1, unitPrice: 200000, date: vnStamp(0).slice(0, 10) }],
        0, 200000, isoDate(0), '11:00', '', 'Không được lộ sang DEMO', 0)
    ],
    expenses: [
      { id: 'ex1', clinicId, branch: 'Quận 1', date: isoDate(0), category: 'Vật tư', note: 'Găng tay, khẩu trang', amount: 850000, version: 1 },
      { id: 'ex2', clinicId, branch: 'Quận 1', date: isoDate(-3), category: 'Điện nước', note: 'Hóa đơn tháng', amount: 2100000, version: 1 },
      { id: 'ex3', clinicId, branch: 'Thủ Đức', date: isoDate(-1), category: 'Labo', note: 'Tạm ứng xưởng sứ', amount: 3000000, version: 1 },
      { id: 'ex4', clinicId, branch: 'Quận 1', date: isoDate(-1), category: 'Thu khác', note: 'Thu hoàn ứng', amount: 200000, type: 'income', version: 1 }
    ],
    inventory: [
      { id: 'inv1', clinicId, branch: 'Quận 1', name: 'Composite A2', unit: 'tuýp', qty: 12, minQty: 5, expireAt: isoDate(180), version: 1 },
      { id: 'inv2', clinicId, branch: 'Quận 1', name: 'Găng tay nitrile M', unit: 'hộp', qty: 4, minQty: 6, expireAt: isoDate(90), version: 1 },
      { id: 'inv3', clinicId, branch: 'Thủ Đức', name: 'Thuốc tê Lidocaine', unit: 'ống', qty: 30, minQty: 10, expireAt: isoDate(20), version: 1 },
      { id: 'inv4', clinicId, branch: 'Thủ Đức', name: 'Chỉ co nướu', unit: 'cuộn', qty: 8, minQty: 3, expireAt: isoDate(-5), version: 1 }
    ],
    laboPrices: [
      { id: 'lp1', clinicId, workshop: 'Xưởng Sứ Việt', name: 'Răng sứ zirconia', unit: 'răng', price: 900000 },
      { id: 'lp2', clinicId, workshop: 'Xưởng Sứ Việt', name: 'Mão sứ kim loại', unit: 'răng', price: 550000 },
      { id: 'lp3', clinicId, workshop: 'Labo Minh Đức', name: 'Hàm giả tháo lắp', unit: 'hàm', price: 1800000 }
    ],
    labo: [
      {
        id: 'lb1', clinicId, branch: 'Thủ Đức', patientId: 'HM-TD-002', patientName: 'Võ Minh Đức',
        workshop: 'Xưởng Sứ Việt', tooth: '11,21', item: 'Răng sứ zirconia', shade: 'A2', qty: 2,
        unitPrice: 900000, amount: 1800000, sentAt: isoDate(-8), dueAt: isoDate(1),
        status: 'Đang làm', paidWorkshop: false, version: 1
      },
      {
        id: 'lb2', clinicId, branch: 'Quận 1', patientId: 'HM-Q1-002', patientName: 'Trần Văn Hùng',
        workshop: 'Labo Minh Đức', tooth: 'hàm dưới', item: 'Hàm giả tháo lắp', shade: '', qty: 1,
        unitPrice: 1800000, amount: 1800000, sentAt: isoDate(-15), dueAt: isoDate(-1),
        status: 'Đã giao', paidWorkshop: true, version: 1
      }
    ],
    staff: [
      { id: 'st1', clinicId, branch: 'Quận 1', name: 'BS. Hoàng Nam', role: 'Bác sĩ', baseSalary: 18000000, hourly: false, version: 1 },
      { id: 'st2', clinicId, branch: 'Quận 1', name: 'BS. Mai Phương', role: 'Bác sĩ', baseSalary: 16000000, hourly: false, version: 1 },
      { id: 'st3', clinicId, branch: 'Quận 1', name: 'Lễ tân Ngọc Anh', role: 'Lễ tân', baseSalary: 8000000, hourly: true, hourlyRate: 35000, version: 1 },
      { id: 'st4', clinicId, branch: 'Thủ Đức', name: 'Phụ tá Quốc Bảo', role: 'Phụ tá', baseSalary: 7500000, hourly: true, hourlyRate: 32000, version: 1 }
    ],
    attendance: [
      { id: 'at1', clinicId, staffId: 'st3', date: isoDate(0), checkIn: '07:55', checkOut: '', hours: 0 },
      { id: 'at2', clinicId, staffId: 'st1', date: isoDate(0), checkIn: '08:05', checkOut: '17:10', hours: 9 },
      { id: 'at3', clinicId, staffId: 'st4', date: isoDate(-1), checkIn: '08:00', checkOut: '17:00', hours: 9 }
    ],
    receipts: [
      { id: 'rc1', clinicId, branch: 'Quận 1', recordId: 'mr_mai', patientName: 'Nguyễn Thị Mai', amount: 300000, method: 'Tiền mặt', date: vnStamp(-2, '10:20'), note: 'Thu đủ cạo vôi' },
      { id: 'rc2', clinicId, branch: 'Quận 1', recordId: 'mr_hung', patientName: 'Trần Văn Hùng', amount: 400000, method: 'Chuyển khoản', date: vnStamp(-10, '16:00'), note: 'Thu một phần' }
    ]
  };
}

function rec(id, clinicId, branch, patientId, name, phone, yob, address, doctorName, services, discount, paidAmount, nextAppt, apptTime, apptStatus, notes, dayOffset) {
  const subtotal = services.reduce((s, x) => s + x.quantity * x.unitPrice, 0);
  const grand = Math.max(0, subtotal - discount);
  return {
    id, clinicId, branch, patientId, name, phone, yob, address, doctorName,
    involvedStaff: [doctorName],
    services,
    discount,
    paidAmount,
    remainingDebt: grand - paidAmount,
    paymentHistory: paidAmount ? [{ date: vnStamp(dayOffset, '10:00'), amount: paidAmount, method: 'Tiền mặt' }] : [],
    notes,
    nextAppt,
    apptTime,
    apptStatus,
    status: nextAppt ? 'Đang điều trị' : 'Hoàn thành',
    timestamp: vnStamp(dayOffset, '09:15'),
    emr: {
      chiefComplaint: notes,
      diagnosis: services[0]?.name || 'Khám',
      chart: Object.fromEntries((services[0]?.tooth || '').split(',').filter(Boolean).map((t) => [t.trim(), services[0].name])),
      plan: services.map((s) => s.name).join(', ')
    },
    version: 1
  };
}

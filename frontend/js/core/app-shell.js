export const translations = {
  ar: {
    clinic_name: 'عيادة الابتسامة الذكية',
    dash_title: 'لوحة التحكم',
    dash_home: 'الرئيسية',
    dash_logout: 'تسجيل الخروج',
    tab_overview: 'نظرة عامة',
    tab_patients: 'إدارة المرضى',
    tab_appts: 'إدارة المواعيد',
    tab_dental: 'السجلات الطبية',
    tab_doctors: 'إدارة الأطباء',
    tab_services: 'إدارة الخدمات والأوقات',
    tab_settings: 'إعدادات الصفحة الرئيسية',
    tab_finance: 'التقارير المالية',
    tab_profile: 'الملف الشخصي',
    fin_heading: 'التقارير المالية وتحليل الإيرادات',
    fin_export_csv: 'تصدير التقرير (CSV)',
    fin_date_from: 'من تاريخ',
    fin_date_to: 'إلى تاريخ',
    fin_search_lbl: 'بحث سريع (مريض، طبيب، خدمة)',
    fin_search_ph: 'اكتب للبحث في السجل المالي...',
    fin_apply_filter: 'تطبيق التصفية',
    fin_reset_filter: 'إعادة ضبط',
    fin_total_rev_lbl: 'إجمالي الإيرادات المحصلة',
    fin_expected_rev_lbl: 'الإيرادات المتوقعة (مواعيد قادمة)',
    fin_completed_count_lbl: 'عدد الجلسات المكتملة',
    fin_avg_rev_lbl: 'متوسط قيمة الجلسة',
    fin_by_service_title: 'توزيع الإيرادات حسب الخدمات العلاجية',
    fin_by_doctor_title: 'أداء الإيرادات حسب الأطباء',
    fin_tx_log_title: 'سجل المعاملات والجلسات المالية التفصيلي',
    fin_col_service: 'الخدمة',
    fin_col_sessions: 'الجلسات',
    fin_col_share_rev: 'النسبة والإيراد',
    fin_col_doctor: 'الطبيب',
    fin_col_date: 'التاريخ',
    fin_col_patient: 'المريض',
    fin_col_status: 'الحالة',
    fin_col_amount: 'المبلغ',
    fin_loading: 'جاري التحميل...'
  },
  en: {
    clinic_name: 'Smart Smile Dental Clinic',
    dash_title: 'Dashboard',
    dash_home: 'Home',
    dash_logout: 'Logout',
    tab_overview: 'Overview',
    tab_patients: 'Manage Patients',
    tab_appts: 'Appointments',
    tab_dental: 'Dental Records',
    tab_doctors: 'Manage Doctors',
    tab_services: 'Services & Times',
    tab_settings: 'Home Settings',
    tab_finance: 'Financial Reports',
    tab_profile: 'Profile',
    fin_heading: 'Financial Reports & Revenue Analysis',
    fin_export_csv: 'Export Report (CSV)',
    fin_date_from: 'From Date',
    fin_date_to: 'To Date',
    fin_search_lbl: 'Quick Search (Patient, Doctor, Service)',
    fin_search_ph: 'Type to search financial records...',
    fin_apply_filter: 'Apply Filter',
    fin_reset_filter: 'Reset',
    fin_total_rev_lbl: 'Total Collected Revenue',
    fin_expected_rev_lbl: 'Expected Revenue (Upcoming)',
    fin_completed_count_lbl: 'Completed Sessions',
    fin_avg_rev_lbl: 'Average Session Value',
    fin_by_service_title: 'Revenue Distribution by Service',
    fin_by_doctor_title: 'Revenue Performance by Doctor',
    fin_tx_log_title: 'Detailed Financial Transactions Log',
    fin_col_service: 'Service',
    fin_col_sessions: 'Sessions',
    fin_col_share_rev: 'Share & Revenue',
    fin_col_doctor: 'Doctor',
    fin_col_date: 'Date',
    fin_col_patient: 'Patient',
    fin_col_status: 'Status',
    fin_col_amount: 'Amount',
    fin_loading: 'Loading...'
  }
};

export function applyTranslations(lang) {
  const dict = translations[lang] || translations.ar;
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key === 'clinic_name' && window.savedClinicName) {
      el.textContent = window.savedClinicName;
      return;
    }
    if (dict[key]) el.textContent = dict[key];
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (dict[key]) el.placeholder = dict[key];
  });
}

export function initAppShell() {
  if (localStorage.getItem('theme') === 'dark') {
    document.documentElement.classList.add('dark-mode');
    const tBtn = document.getElementById('theme-toggle-btn');
    if (tBtn) tBtn.textContent = '☀️';
  }
  const savedLang = localStorage.getItem('app_lang') || 'ar';
  document.documentElement.lang = savedLang;
  document.documentElement.dir = savedLang === 'ar' ? 'rtl' : 'ltr';
  const lBtn = document.getElementById('lang-toggle-btn');
  if (lBtn) lBtn.textContent = savedLang === 'ar' ? 'EN' : 'عربي';
  applyTranslations(savedLang);
}

export async function apiRequest(url, options = {}) {
  const res = await fetch(url, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'حدث خطأ في الاتصال بالخادم');
  return data;
}

window.toggleDarkMode = function () {
  const isDark = document.documentElement.classList.toggle('dark-mode');
  localStorage.setItem('theme', isDark ? 'dark' : 'light');
  const btn = document.getElementById('theme-toggle-btn');
  if (btn) btn.textContent = isDark ? '☀️' : '🌙';
};

window.toggleLanguage = function () {
  const currentLang = document.documentElement.lang || 'ar';
  const newLang = currentLang === 'ar' ? 'en' : 'ar';
  localStorage.setItem('app_lang', newLang);
  location.reload();
};
// Predefined departments (shown as buttons during registration).
export const DEPARTMENTS = ['Dasturchilar', 'Support/Ustanovga', 'Sotuv', 'Boshqa'];

// All employee-facing text is Uzbek (Latin).
export const t = {
  // Registration
  askName: "Assalomu alaykum! 👋\nRo'yxatdan o'tish uchun to'liq ismingizni yozing:",
  askDepartment: "Bo'limingizni tanlang:",
  pickDepartment: "Iltimos, quyidagi tugmalardan bo'limingizni tanlang:",
  askPhone: "Telefon raqamingizni yozing (masalan: +998901234567):",
  badPhone: "❗️ Raqam noto'g'ri ko'rinadi. Iltimos, qaytadan yozing (masalan: +998901234567):",
  registered: (u) =>
    `✅ Ro'yxatdan o'tdingiz!\n\n👤 ${u.name}\n🏢 ${u.department}\n📞 ${u.phone}\n\n` +
    `Har ish kuni sizga tushlik haqida so'rov yuboriladi.\n` +
    `Istalgan vaqtda o'zingiz belgilash uchun /tushlik yozing.\n` +
    `Ma'lumotlaringizni yangilash uchun /update yozing.`,
  alreadyRegistered: (u) =>
    `Siz allaqachon ro'yxatdan o'tgansiz:\n\n👤 ${u.name}\n🏢 ${u.department}\n📞 ${u.phone}\n\n` +
    `O'zgartirish uchun /update yozing.`,

  // Daily question
  dailyQuestion: "🍽 Bugun ofisda tushlik qilasizmi?",
  deadlineNote: (hm) => `⏰ Javob berish muddati: ${hm} gacha`,
  currentAnswer: (status) =>
    status === 'coming'
      ? 'Hozirgi javobingiz: ✅ Kelaman'
      : 'Hozirgi javobingiz: ❌ Kelmayman',
  btnComing: '✅ Kelaman',
  btnNotComing: '❌ Kelmayman',
  answeredComing: "✅ Rahmat! Siz bugun tushlikka *kelasiz* deb belgilandi.",
  answeredNotComing: "❌ Rahmat! Siz bugun tushlikka *kelmaysiz* deb belgilandi.",
  changeHint: "\n\nFikringiz o'zgarsa, muddat tugaguncha boshqa tugmani bosishingiz mumkin.",
  deadlinePassed: "⏰ Kechirasiz, javob berish vaqti tugadi. Ofis administratori bilan bog'laning.",
  notRegistered: "Avval ro'yxatdan o'ting: /start",

  // Errors / misc
  notForYou: "Bu tugma siz uchun emas.",
};

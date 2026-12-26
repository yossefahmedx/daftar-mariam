/* ============================================================
   طشة ملوخية — طبقة المواد
   الموقع بيحمل كذا مادة، والمحاسبة أول مادة متسجلة هنا.
   عشان تضيفي مادة تانية: حطي ملفات بياناتها (units/summary/questions/
   exams/practicals/accounts) جنب الملفات دي، وبعدين ضيفي كائن جديد
   في subjects تحت بنفس الشكل. كل صفحة وكل مسار بياخد رقم المادة،
   فمفيش حاجة مكتوبة على المحاسبة نفسها.
   ============================================================ */
window.SITE = {
  name: 'طشة ملوخية للدرجة النهائية',
  nameTop: 'طشة ملوخية',
  nameSub: 'للدرجة النهائية',
  tagline: 'مراجعة الفرقة الأولى',
  dev: 'إعداد وتطوير: يوسف أحمد',
  phone: '01067121687',
  subjects: [
    {
      id: 'acc',
      title: 'المحاسبة المالية',
      grade: 'الفرقة الأولى',
      glyph: 'م',
      units: window.UNITS || [],
      summary: window.SUMMARY || [],
      questions: window.QUESTIONS || [],
      exams: window.EXAMS || [],
      practicals: window.PRACTICALS || [],
      accounts: window.ACCOUNTS || []
    }
  ]
};

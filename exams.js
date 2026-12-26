/* الامتحانات — بتتبني من بنك الأسئلة */
(function () {
  var Q = (window.QUESTIONS || []);
  var tf = Q.filter(function (q) { return q.t === 'tf'; }).map(function (q) { return q.id; });
  var mcq = Q.filter(function (q) { return q.t === 'mcq'; }).map(function (q) { return q.id; });
  var half = Math.ceil(tf.length / 2);

  var mixed = [];
  for (var i = 0; i < 6; i++) {
    if (mcq[i]) mixed.push(mcq[i]);
    if (tf[i]) mixed.push(tf[i]);
  }

  window.EXAMS = [
    { id: 'tf1', title: 'صح وخطأ — الجزء الأول', d: 'تعريف المحاسبة وأهدافها وفروعها، والمفاهيم والمبادئ.',
      mins: 22, qs: tf.slice(0, half) },
    { id: 'tf2', title: 'صح وخطأ — الجزء الثاني', d: 'الحسابات وطبيعتها، المعادلة، القوائم، وميزان المراجعة.',
      mins: 22, qs: tf.slice(half) },
    { id: 'mcq1', title: 'اختيار من متعدد', d: 'كل أسئلة الاختيار من متعدد في المنهج، بدرجة لكل سؤال.',
      mins: 35, qs: mcq },
    { id: 'mix1', title: 'امتحان شامل', d: 'مزيج من النوعين زي امتحان اللجنة، لتجربة الوقت والتنقل بين الأسئلة.',
      mins: 20, qs: mixed }
  ];
})();

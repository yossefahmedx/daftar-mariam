/* أيقونات مرسومة، خط 1.8، بتاخد لون النص */
(function () {
  var P = {
    book: '<path d="M4 5.5A2 2 0 0 1 6 3.5h5v17H6a2 2 0 0 1-2-2z"/><path d="M20 5.5a2 2 0 0 0-2-2h-5v17h5a2 2 0 0 0 2-2z"/>',
    notes: '<path d="M6 3.5h9l4 4v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-16a1 1 0 0 1 1-1z"/><path d="M15 3.5v4h4"/><path d="M8.5 12h7M8.5 16h5"/>',
    quiz: '<rect x="4" y="3.5" width="16" height="17" rx="3"/><path d="M8.5 9.5l2 2 3.5-3.5"/><path d="M8.5 15.5h7"/>',
    scale: '<path d="M12 4v16"/><path d="M6 8h12"/><path d="M6 8l-2.5 6h5z"/><path d="M18 8l-2.5 6h5z"/><path d="M8 20h8"/>',
    home: '<path d="M4 11.2 12 4l8 7.2"/><path d="M6.5 10v9.5h11V10"/>',
    back: '<path d="M9.5 6l6 6-6 6"/>',
    next: '<path d="M14.5 6l-6 6 6 6"/>',
    timer: '<circle cx="12" cy="13" r="7.5"/><path d="M12 9.5V13l2.5 1.5"/><path d="M9.5 2.5h5"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
    plus: '<path d="M12 5.5v13M5.5 12h13"/>',
    trash: '<path d="M5 7h14"/><path d="M9 7V5h6v2"/><path d="M7 7l1 13h8l1-13"/>',
    eye: '<path d="M2.5 12S6 6.5 12 6.5 21.5 12 21.5 12 18 17.5 12 17.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.6"/>',
    refresh: '<path d="M19 12a7 7 0 1 1-2.4-5.3"/><path d="M19.5 4v4h-4"/>',
    whatsapp: '<path d="M20 11.7a8 8 0 0 1-11.8 7L4 20l1.4-4A8 8 0 1 1 20 11.7z"/><path d="M9.2 9.1c0 3 2.4 5.4 5.3 5.4.5 0 1-.4 1-.9v-.7l-1.9-.8-.8.9a5 5 0 0 1-2-2l.9-.8-.8-1.9h-.7c-.5 0-1 .4-1 1z"/>',
    target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.4"/>'
  };
  window.I = function (name, size) {
    var d = P[name] || P.target;
    var s = size || 18;
    return '<svg class="ico" viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" ' +
      'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + d + '</svg>';
  };
})();

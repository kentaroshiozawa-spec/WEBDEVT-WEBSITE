(function () {
  'use strict';

  var REFERENCE_PATTERN = /^SR-\d{8}-[A-Z0-9]{4,6}$/;

  var form = document.getElementById('report-lookup-form');
  if (!form) return;

  var referenceInput = document.getElementById('report-number');
  var feedback = document.getElementById('report-lookup-feedback');

  function showError(field, message) {
    field.classList.add('is-invalid');
    field.setAttribute('aria-invalid', 'true');
    feedback.textContent = message;
    feedback.hidden = false;
    feedback.classList.remove('text-success');
    feedback.classList.add('text-danger');
    field.focus();
  }

  function clearErrors() {
    referenceInput.classList.remove('is-invalid');
    referenceInput.removeAttribute('aria-invalid');
    feedback.hidden = true;
    feedback.textContent = '';
  }

  referenceInput.addEventListener('input', clearErrors);

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    clearErrors();

    var reference = referenceInput.value.trim().toUpperCase();

    if (!reference) {
      showError(referenceInput, 'Enter your report reference number.');
      return;
    }
    if (!REFERENCE_PATTERN.test(reference)) {
      showError(referenceInput, 'That reference number looks wrong. Use the format SR-20261025-ABCDE.');
      return;
    }
    feedback.textContent = 'Opening your report...';
    feedback.hidden = false;
    feedback.classList.remove('text-danger');
    feedback.classList.add('text-success');
    window.location.assign('track.html?ref=' + encodeURIComponent(reference));
  });
})();

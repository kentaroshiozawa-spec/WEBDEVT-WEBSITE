(function () {
  'use strict';

  var MAX_FILE_BYTES = 10 * 1024 * 1024;
  var ALLOWED_EXTENSIONS = ['png', 'jpg', 'jpeg', 'webp', 'mov', 'mp4'];
  var ALLOWED_MIME = [
    'image/png', 'image/jpeg', 'image/webp', 'video/mp4', 'video/quicktime'
  ];
  var REQUIRE_EVIDENCE = true;
  var DESCRIPTION_MIN = 10;
  var DESCRIPTION_MAX = 1000;

  var MM_BOUNDS = { latMin: 14.35, latMax: 14.80, lngMin: 120.90, lngMax: 121.15 };

  var form = document.getElementById('report-form');
  if (!form) return;

  var statusEl = document.getElementById('report-form-status');

  function $(id) { return document.getElementById(id); }

  function todayString() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function feedbackFor(field) {
    var holder = field.closest('.col-12, .col-md-6, .form-check') || field.parentElement;
    var fb = holder.querySelector('.invalid-feedback');
    if (!fb) {
      fb = document.createElement('div');
      fb.className = 'invalid-feedback';
      field.insertAdjacentElement('afterend', fb);
    }
    return fb;
  }

  function setError(field, message) {
    field.classList.add('is-invalid');
    field.setAttribute('aria-invalid', 'true');
    feedbackFor(field).textContent = message;
    return false;
  }

  function clearError(field) {
    field.classList.remove('is-invalid');
    field.removeAttribute('aria-invalid');
    return true;
  }

  function showStatus(message, type) {
    if (!statusEl) return;
    statusEl.textContent = message;
    statusEl.hidden = false;
    statusEl.classList.remove('text-danger', 'text-success');
    statusEl.classList.add(type === 'success' ? 'text-success' : 'text-danger');
  }

  function hideStatus() {
    if (statusEl) statusEl.hidden = true;
  }

  var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var namePattern = /^[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ\s.'-]*$/;
  var phPhonePattern = /^(09|\+639|639)\d{9}$/;

  function validateCategory() {
    var f = $('report-category');
    if (!f.value) return setError(f, 'Choose the category that best fits, or select Other or unsure.');
    return clearError(f);
  }

  function validateDescription() {
    var f = $('incident-description');
    var v = f.value.trim();
    if (!v) return setError(f, 'Describe the flood before submitting.');
    if (v.length < DESCRIPTION_MIN) {
      return setError(f, 'Add a little more detail (at least ' + DESCRIPTION_MIN + ' characters) so reviewers understand the flooding.');
    }
    if (v.length > DESCRIPTION_MAX) {
      return setError(f, 'Please keep the description under ' + DESCRIPTION_MAX + ' characters. It is currently ' + v.length + '.');
    }
    return clearError(f);
  }

  function validateAffectedRoad() {
    var f = $('affected-road');
    if (!f) return true;
    if (!f.value.trim()) return setError(f, 'Enter the road or address of the flooded area.');
    if (f.value.trim().length < 5) return setError(f, 'Enter a fuller address, such as the street and nearest landmark.');
    return clearError(f);
  }

  function validateFile() {
    var f = $('report-screenshot');
    if (!f) return true;
    if (!f.files || !f.files.length) {
      if (REQUIRE_EVIDENCE) return setError(f, 'Upload a photo or video of the flooding as evidence.');
      return clearError(f);
    }
    var file = f.files[0];
    var ext = file.name.split('.').pop().toLowerCase();
    var typeOk = ALLOWED_MIME.indexOf(file.type) !== -1 || ALLOWED_EXTENSIONS.indexOf(ext) !== -1;
    if (!typeOk) return setError(f, 'Unsupported file type. Upload a PNG, JPG, WEBP, MOV, or MP4 file.');
    if (file.size > MAX_FILE_BYTES) {
      return setError(f, 'That file is too large. Choose a photo or video up to 10 MB.');
    }
    return clearError(f);
  }

  function validateSender() {
    var f = $('sender');
    var v = f.value.trim();
    if (!v) return setError(f, "Enter the sender's name or number.");
    if (v.length > 50) return setError(f, 'Sender is too long. Use 50 characters or fewer.');
    return clearError(f);
  }

  function validateDate() {
    var f = $('date-received');
    if (!f.value) return setError(f, 'Choose the date you received or saw this.');
    if (f.value > todayString()) return setError(f, 'Choose today or an earlier date.');
    if (f.value < '2000-01-01') return setError(f, 'Choose a valid date.');
    return clearError(f);
  }

  function validateEmail() {
    var f = $('email-address');
    var v = f.value.trim();
    if (!v) return setError(f, 'Enter your email address.');
    if (!emailPattern.test(v)) return setError(f, 'Enter a valid email address, like you@example.com.');
    return clearError(f);
  }

  function extractCoordinates(text) {
    var m = text.match(/(-?\d{1,3}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/);
    if (!m) return null;
    var lat = parseFloat(m[1]);
    var lng = parseFloat(m[2]);
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
    return { lat: lat, lng: lng };
  }

  function isGoogleMapsLink(text) {
    return /^https?:\/\/(www\.)?(google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)/i.test(text);
  }

  function inMetroManila(c) {
    return c.lat >= MM_BOUNDS.latMin && c.lat <= MM_BOUNDS.latMax &&
           c.lng >= MM_BOUNDS.lngMin && c.lng <= MM_BOUNDS.lngMax;
  }

  function currentLocationMode() {
    var checked = form.querySelector('input[name="location-mode"]:checked');
    return checked ? checked.value : 'text';
  }

  function validateLocation() {
    var textField = $('location-text');
    var mapField = $('location-map');

    if (currentLocationMode() === 'text') {
      clearError(mapField);
      var t = textField.value.trim();
      if (!t) return setError(textField, 'Enter an approximate location, such as the area, city, or nearby landmark.');
      if (t.length < 3) return setError(textField, 'Enter a fuller location, such as the area and city.');
      return clearError(textField);
    }

    clearError(textField);
    var v = mapField.value.trim();
    if (!v) return setError(mapField, 'Paste a Google Maps link or coordinates for the pin you dropped.');

    var coords = extractCoordinates(v);
    if (coords) {
      if (!inMetroManila(coords)) {
        return setError(mapField, 'That pin is outside Metro Manila. Floodwatch MM only accepts reports inside the MMDA area.');
      }
      return clearError(mapField);
    }
    if (isGoogleMapsLink(v)) return clearError(mapField);

    return setError(mapField, 'Enter a Google Maps link or valid coordinates, like 14.5995, 120.9842.');
  }

  function validateConsent() {
    var f = $('privacy-consent');
    if (!f.checked) return setError(f, 'Consent is required to continue.');
    return clearError(f);
  }

  function validateFullName() {
    var f = $('full-name');
    if (!f) return true;
    var v = f.value.trim();
    if (!v) return setError(f, 'Enter your name.');
    if (!namePattern.test(v)) return setError(f, 'Use letters and spaces only. Numbers and symbols are not allowed in names.');
    return clearError(f);
  }

  function validateContactNumber() {
    var f = $('contact-number');
    if (!f) return true;
    var v = f.value.replace(/[\s-]/g, '');
    if (!v) return setError(f, 'Enter your mobile number.');
    if (!phPhonePattern.test(v)) return setError(f, 'Enter a valid Philippine mobile number, like 0917 123 4567.');
    return clearError(f);
  }

  function validateTime() {
    var f = $('time-observed');
    if (!f) return true;
    if (!f.value) return setError(f, 'Enter the time you observed the flooding.');
    var date = $('date-received');
    if (date && date.value === todayString()) {
      var now = new Date();
      var hhmm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
      if (f.value > hhmm) return setError(f, 'The time cannot be in the future.');
    }
    return clearError(f);
  }

  var checks = [
    { el: 'report-category',      run: validateCategory },
    { el: 'incident-description', run: validateDescription },
    { el: 'affected-road',        run: validateAffectedRoad },
    { el: 'report-screenshot',    run: validateFile },
    { el: 'sender',               run: validateSender },
    { el: 'date-received',        run: validateDate },
    { el: 'full-name',            run: validateFullName },
    { el: 'contact-number',       run: validateContactNumber },
    { el: 'time-observed',        run: validateTime },
    { el: 'email-address',        run: validateEmail },
    { el: null,                   run: validateLocation, focus: function () {
        return currentLocationMode() === 'text' ? $('location-text') : $('location-map');
      } },
    { el: 'privacy-consent',      run: validateConsent }
  ];

  var textPanel = $('location-text-panel');
  var mapPanel = $('location-map-panel');

  function applyLocationMode() {
    var isText = currentLocationMode() === 'text';
    var textField = $('location-text');
    var mapField = $('location-map');

    textPanel.hidden = !isText;
    mapPanel.hidden = isText;

    textField.disabled = !isText;
    textField.required = isText;
    mapField.disabled = isText;
    mapField.required = !isText;

    clearError(textField);
    clearError(mapField);
  }

  form.querySelectorAll('input[name="location-mode"]').forEach(function (radio) {
    radio.addEventListener('change', applyLocationMode);
  });

  var dateField = $('date-received');
  if (dateField) dateField.max = todayString();

  checks.forEach(function (c) {
    if (!c.el) return;
    var field = $(c.el);
    if (!field) return;
    var evt = (field.type === 'file' || field.tagName === 'SELECT' || field.type === 'checkbox' || field.type === 'date')
      ? 'change' : 'blur';
    field.addEventListener(evt, c.run);
    field.addEventListener('input', function () {
      if (field.classList.contains('is-invalid')) c.run();
    });
  });
  ['location-text', 'location-map'].forEach(function (id) {
    var f = $(id);
    f.addEventListener('blur', validateLocation);
    f.addEventListener('input', function () {
      if (f.classList.contains('is-invalid')) validateLocation();
    });
  });

  function collectData() {
    var mode = currentLocationMode();
    var file = $('report-screenshot').files[0];
    var get = function (id) { var el = $(id); return el ? el.value.trim() : ''; };
    return {
      category: get('report-category'),
      description: get('incident-description'),
      affectedRoad: get('affected-road'),
      sender: get('sender'),
      dateReceived: get('date-received'),
      email: get('email-address'),
      fullName: get('full-name'),
      contactNumber: get('contact-number'),
      timeObserved: get('time-observed'),
      locationMode: mode,
      location: mode === 'text' ? get('location-text') : get('location-map'),
      coordinates: mode === 'map' ? extractCoordinates(get('location-map')) : null,
      evidence: file ? { name: file.name, type: file.type, size: file.size } : null,
      submittedAt: new Date().toISOString()
    };
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    hideStatus();

    var firstInvalid = null;
    var errorCount = 0;

    checks.forEach(function (c) {
      var ok = c.run();
      if (!ok) {
        errorCount++;
        if (!firstInvalid) firstInvalid = c.focus ? c.focus() : $(c.el);
      }
    });

    if (errorCount > 0) {
      showStatus(
        'Please fix ' + errorCount + (errorCount === 1 ? ' field' : ' fields') + ' marked in red before submitting.',
        'error'
      );
      if (firstInvalid) {
        firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
        firstInvalid.focus({ preventScroll: true });
      }
      return;
    }

    handleValidReport(collectData());
  });

  form.addEventListener('reset', function () {
    setTimeout(function () {
      form.querySelectorAll('.is-invalid').forEach(clearError);
      applyLocationMode();
      hideStatus();
    }, 0);
  });

  var submittedReports = [];

  function normalizeText(text) {
    return text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function locationKeys(data) {
    var keys = [];
    if (data.affectedRoad) keys.push('road:' + normalizeText(data.affectedRoad));
    if (data.coordinates) {
      keys.push('geo:' + data.coordinates.lat.toFixed(3) + ',' + data.coordinates.lng.toFixed(3));
    } else if (data.location) {
      keys.push('road:' + normalizeText(data.location));
    }
    return keys;
  }

  function findDuplicate(data) {
    var keys = locationKeys(data);
    for (var i = 0; i < submittedReports.length; i++) {
      var existing = submittedReports[i];
      for (var j = 0; j < keys.length; j++) {
        if (existing.keys.indexOf(keys[j]) !== -1) return existing;
      }
    }
    return null;
  }

  function generateReferenceNumber() {
    var letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var suffix = '';
    for (var i = 0; i < 5; i++) suffix += letters.charAt(Math.floor(Math.random() * letters.length));
    return 'SR-' + todayString().replace(/-/g, '') + '-' + suffix;
  }

  function trackLink(report) {
    var payload = {
      referenceNumber: report.referenceNumber,
      category: report.category,
      description: report.description,
      sender: report.sender,
      dateReceived: report.dateReceived,
      location: report.affectedRoad + (report.location ? ' (' + report.location + ')' : ''),
      submittedAt: report.submittedAt,
      evidence: report.evidence ? report.evidence.name : '',
      status: report.status,
      duplicateOf: report.duplicateOf || ''
    };
    var encoded = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
    return 'track.html?ref=' + encodeURIComponent(report.referenceNumber) + '&d=' + encodeURIComponent(encoded);
  }

  function verifyContactNumber(data) {
    var field = $('contact-number');
    if (!field) return true;
    var code = String(Math.floor(100000 + Math.random() * 900000));
    var answer = window.prompt(
      'Demo SMS verification\n\nA 6-digit code was "sent" to ' + data.contactNumber +
      '.\n(Demo code: ' + code + ')\n\nEnter the code to continue:'
    );
    if (answer === null || answer.trim() !== code) {
      setError(field, 'The verification code did not match. Check the code and submit again.');
      field.focus();
      return false;
    }
    return true;
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  var confirmationEl = null;

  function hideConfirmation() {
    if (confirmationEl) confirmationEl.remove();
    confirmationEl = null;
    form.hidden = false;
    var intro = document.querySelector('.report-form-intro');
    if (intro) intro.hidden = false;
  }

  function showConfirmation(report) {
    hideConfirmation();

    var card = el('div', 'report-confirmation bg-white border rounded p-4');
    card.setAttribute('role', 'status');
    card.setAttribute('tabindex', '-1');

    card.appendChild(el('h2', 'report-form-title mb-2', 'Report submitted'));
    card.appendChild(el('p', 'text-secondary', 'Thank you. Your report was received and will be reviewed by an MMDA analyst.'));

    var refBox = el('div', 'mb-3');
    refBox.appendChild(el('div', 'small text-secondary', 'Reference number'));
    refBox.appendChild(el('div', 'fs-3 fw-bold', report.referenceNumber));
    card.appendChild(refBox);

    var badgeRow = el('p', 'mb-3');
    badgeRow.appendChild(el('span', 'small text-secondary me-2', 'Status'));
    badgeRow.appendChild(el('span', 'badge ' + (report.status === 'Duplicate' ? 'text-bg-warning' : 'text-bg-primary'), report.status));
    card.appendChild(badgeRow);

    if (report.duplicateOf) {
      var alertBox = el('div', 'alert alert-warning', '');
      alertBox.setAttribute('role', 'alert');
      alertBox.appendChild(el('strong', '', 'Possible duplicate. '));
      alertBox.appendChild(document.createTextNode(
        'A report for this location was already submitted (' + report.duplicateOf +
        '). Yours will be bundled with it so the analyst reviews them together.'
      ));
      card.appendChild(alertBox);
    }

    var summary = el('dl', 'row mb-3');
    [
      ['Category', report.category],
      ['Location', report.affectedRoad + (report.location ? ' (' + report.location + ')' : '')],
      ['Date', report.dateReceived],
      ['Email', report.email]
    ].forEach(function (pair) {
      summary.appendChild(el('dt', 'col-sm-3', pair[0]));
      summary.appendChild(el('dd', 'col-sm-9', pair[1]));
    });
    card.appendChild(summary);

    card.appendChild(el('p', 'small text-secondary',
      'Next: an MMDA analyst reviews your report, plans a response, and updates the status. ' +
      'Keep your reference number to track it.'));

    var actions = el('div', 'd-flex flex-column flex-sm-row gap-2');
    var track = el('a', 'btn btn-primary', 'Track this report');
    track.href = trackLink(report);
    var another = el('button', 'btn btn-outline-secondary', 'Submit another report');
    another.type = 'button';
    another.addEventListener('click', function () {
      hideConfirmation();
      form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    actions.appendChild(track);
    actions.appendChild(another);
    card.appendChild(actions);

    var intro = document.querySelector('.report-form-intro');
    if (intro) intro.hidden = true;
    form.hidden = true;
    form.insertAdjacentElement('afterend', card);
    confirmationEl = card;
    card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    card.focus({ preventScroll: true });
  }

  function handleValidReport(data) {
    if (!verifyContactNumber(data)) return;

    var duplicate = findDuplicate(data);
    var report = Object.assign({}, data, {
      referenceNumber: generateReferenceNumber(),
      status: duplicate ? 'Duplicate' : 'Submitted',
      duplicateOf: duplicate ? duplicate.referenceNumber : null,
      keys: locationKeys(data)
    });

    submittedReports.push(report);
    form.reset();
    showConfirmation(report);
  }

  applyLocationMode();
})();
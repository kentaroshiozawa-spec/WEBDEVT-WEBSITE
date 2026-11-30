(function () {
  'use strict';
 
  var REFERENCE_PATTERN = /^SR-\d{8}-[A-Z0-9]{4,6}$/;
  var SAMPLES_URL = 'data/reports.json';
 
  var FLOWS = {
    normal: ['Submitted', 'Under Review', 'In Progress', 'Resolved'],
    Rejected: ['Submitted', 'Under Review', 'Rejected'],
    Duplicate: ['Submitted', 'Duplicate']
  };
 
  var STEP_TEXT = {
    'Submitted': 'The report was received and is waiting for an analyst.',
    'Under Review': 'An MMDA analyst is reviewing the report and the evidence.',
    'In Progress': 'A plan of action is being carried out, including traffic guidance for the area.',
    'Resolved': 'The flooding was addressed and the report is closed.',
    'Rejected': 'The report was found inaccurate and moved to the archive.',
    'Duplicate': 'This report matches an earlier report of the same location and was bundled with it.'
  };
 
  var SIMULATED_MINUTES = { 'Under Review': 1, 'In Progress': 3, 'Resolved': 6 };
 
  var SAMPLE_REPORTS = [
    {
      referenceNumber: 'SR-20261025-1001',
      category: 'Flash Flood',
      description: 'Water is about knee-deep along the service road and cars are stalling. Both lanes are affected.',
      sender: 'Sample Reporter',
      dateReceived: '2026-10-25',
      location: 'Commonwealth Avenue near Tandang Sora, Quezon City',
      submittedAt: '2026-10-25T08:10:00+08:00',
      status: 'Submitted',
      evidence: 'commonwealth-flood.jpg'
    },
    {
      referenceNumber: 'SR-20261025-1002',
      category: 'Surface Water Flood',
      description: 'Drainage is blocked and water is pooling across the intersection, forcing vehicles into the opposite lane.',
      sender: 'Sample Reporter',
      dateReceived: '2026-10-25',
      location: 'Taft Avenue corner Quirino Avenue, Manila',
      submittedAt: '2026-10-25T09:30:00+08:00',
      status: 'Under Review',
      evidence: 'taft-intersection.mp4'
    },
    {
      referenceNumber: 'SR-20261025-1003',
      category: 'River Flood',
      description: 'The river overflowed onto the access road and the water level is still rising near the bridge.',
      sender: 'Sample Reporter',
      dateReceived: '2026-10-25',
      location: 'Marikina Riverbanks, Marikina City',
      submittedAt: '2026-10-25T06:45:00+08:00',
      status: 'Resolved',
      evidence: null,
      verdictTitle: 'Flooding confirmed and traffic rerouted',
      verdictCopy: 'MMDA confirmed the flooding, diverted traffic to nearby streets, and closed the report once the road was passable.'
    }
  ];
 
  function $(id) { return document.getElementById(id); }
 
  var form = $('track-search-form');
  if (!form) return;
 
  var input = $('track-report-number');
  var notice = $('track-notice');
  var reportEl = $('track-report');
  var refreshTimer = null;
  var samples = SAMPLE_REPORTS;
 
  function setText(id, value) {
    var node = $(id);
    if (node) node.textContent = value;
  }
 
  function formatDateTime(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return new Intl.DateTimeFormat('en-PH', {
      dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Manila'
    }).format(d);
  }
 
  function formatDate(value) {
    var d = new Date(value + 'T00:00:00+08:00');
    if (isNaN(d.getTime())) return value;
    return new Intl.DateTimeFormat('en-PH', { dateStyle: 'long', timeZone: 'Asia/Manila' }).format(d);
  }
 
  function showNotice(message, type) {
    notice.textContent = message;
    notice.hidden = false;
    notice.classList.remove('text-danger', 'text-success', 'text-secondary');
    notice.classList.add(type === 'error' ? 'text-danger' : type === 'success' ? 'text-success' : 'text-secondary');
  }
 
  function hideNotice() {
    notice.hidden = true;
    notice.textContent = '';
  }
 
  function hideReport() {
    reportEl.hidden = true;
    if (refreshTimer) {
      clearInterval(refreshTimer);
      refreshTimer = null;
    }
  }
 
  function decodePayload(encoded) {
    try {
      var json = decodeURIComponent(escape(atob(encoded.replace(/-/g, '+').replace(/_/g, '/'))));
      var data = JSON.parse(json);
      if (!data || typeof data !== 'object') return null;
      return data;
    } catch (e) {
      return null;
    }
  }
 
  function cleanString(value, max) {
    return typeof value === 'string' ? value.slice(0, max) : '';
  }
 
  function reportFromPayload(payload, reference) {
    if (!payload || payload.referenceNumber !== reference) return null;
    var submittedAt = new Date(payload.submittedAt);
    if (isNaN(submittedAt.getTime())) return null;
    return {
      referenceNumber: reference,
      category: cleanString(payload.category, 60),
      description: cleanString(payload.description, 1000),
      sender: cleanString(payload.sender, 50),
      dateReceived: cleanString(payload.dateReceived, 10),
      location: cleanString(payload.location, 300),
      submittedAt: submittedAt.toISOString(),
      evidence: cleanString(payload.evidence, 120) || null,
      status: payload.status === 'Duplicate' ? 'Duplicate' : 'Submitted',
      duplicateOf: cleanString(payload.duplicateOf, 30) || null,
      simulated: payload.status !== 'Duplicate'
    };
  }
 
  function currentStatus(report, now) {
    if (!report.simulated) return report.status;
    var minutes = (now - new Date(report.submittedAt).getTime()) / 60000;
    var status = 'Submitted';
    Object.keys(SIMULATED_MINUTES).forEach(function (name) {
      if (minutes >= SIMULATED_MINUTES[name]) status = name;
    });
    return status;
  }
 
  function flowFor(status) {
    return FLOWS[status] || FLOWS.normal;
  }
 
  function stepTime(report, step) {
    var base = new Date(report.submittedAt).getTime();
    if (step === 'Submitted') return formatDateTime(report.submittedAt);
    if (report.simulated && SIMULATED_MINUTES[step] !== undefined) {
      return formatDateTime(new Date(base + SIMULATED_MINUTES[step] * 60000).toISOString());
    }
    return '';
  }
 
  function renderTimeline(report, status) {
    var list = $('track-timeline');
    list.textContent = '';
    var flow = flowFor(status);
    var currentIndex = flow.indexOf(status);
 
    flow.forEach(function (step, i) {
      var state = i < currentIndex ? 'done' : i === currentIndex ? 'current' : 'upcoming';
      var li = document.createElement('li');
      li.className = 'track-step is-' + state;
      if (state === 'current') li.setAttribute('aria-current', 'step');
 
      var title = document.createElement('p');
      title.className = 'track-step-title mb-0 fw-semibold';
      var mark = document.createElement('span');
      mark.setAttribute('aria-hidden', 'true');
      mark.textContent = state === 'done' ? '✓ ' : state === 'current' ? '● ' : '○ ';
      title.appendChild(mark);
      title.appendChild(document.createTextNode(step));
      var sr = document.createElement('span');
      sr.className = 'visually-hidden';
      sr.textContent = state === 'done' ? ' (completed)' : state === 'current' ? ' (current step)' : ' (not reached yet)';
      title.appendChild(sr);
      li.appendChild(title);
 
      var desc = document.createElement('p');
      desc.className = 'track-step-copy small text-secondary mb-0';
      desc.textContent = STEP_TEXT[step];
      li.appendChild(desc);
 
      if (state !== 'upcoming') {
        var time = stepTime(report, step);
        if (time) {
          var t = document.createElement('p');
          t.className = 'track-step-time small text-secondary mb-0';
          t.textContent = time;
          li.appendChild(t);
        }
      }
      list.appendChild(li);
    });
  }
 
  function renderVerdict(report, status) {
    var box = $('track-verdict');
    var title = '';
    var copy = '';
 
    if (status === 'Resolved') {
      title = report.verdictTitle || 'Flooding addressed';
      copy = report.verdictCopy || 'MMDA carried out its plan of action for this location and closed the report.';
    } else if (status === 'Rejected') {
      title = report.verdictTitle || 'Report rejected';
      copy = report.verdictCopy || 'The report was considered inaccurate. The sender is informed of the reason and the report is moved to the archive.';
    } else if (status === 'Duplicate') {
      title = 'Bundled with an earlier report';
      copy = report.duplicateOf
        ? 'This location was already reported under ' + report.duplicateOf + '. The two reports are reviewed together.'
        : 'This location was already reported. The reports are reviewed together.';
    }
 
    box.hidden = !title;
    setText('track-verdict-title', title);
    setText('track-verdict-copy', copy);
  }
 
  function renderReport(report) {
    var status = currentStatus(report, Date.now());
 
    setText('track-category', report.category);
    setText('track-report-heading', report.referenceNumber);
 
    var badge = $('track-status');
    badge.textContent = status;
    badge.setAttribute('data-status', status.toLowerCase().replace(/\s+/g, '-'));
 
    setText('track-description', report.description);
    setText('track-sender', report.sender);
    setText('track-date-received', formatDate(report.dateReceived));
    setText('track-location', report.location);
    setText('track-submitted', formatDateTime(report.submittedAt));
 
    var messageRow = $('track-message-row');
    messageRow.hidden = !report.message;
    setText('track-message', report.message || '');
 
    var evidenceRow = $('track-screenshot-row');
    evidenceRow.hidden = !report.evidence;
    setText('track-screenshot', report.evidence || '');
 
    renderTimeline(report, status);
    renderVerdict(report, status);
    reportEl.hidden = false;
  }
 
  function showReport(report) {
    hideNotice();
    input.classList.remove('is-invalid');
    input.removeAttribute('aria-invalid');
    renderReport(report);
 
    if (refreshTimer) clearInterval(refreshTimer);
    refreshTimer = null;
    if (report.simulated && currentStatus(report, Date.now()) !== 'Resolved') {
      refreshTimer = setInterval(function () {
        renderReport(report);
        if (currentStatus(report, Date.now()) === 'Resolved') {
          clearInterval(refreshTimer);
          refreshTimer = null;
        }
      }, 10000);
    }
  }
 
  function lookup(rawReference, payload) {
    var reference = rawReference.trim().toUpperCase();
    hideReport();
 
    if (!reference) {
      return fail('Enter your report number to find it.');
    }
    if (!REFERENCE_PATTERN.test(reference)) {
      return fail('That report number looks wrong. Use the format SR-20261025-ABCDE.');
    }
 
    var found = null;
    for (var i = 0; i < samples.length; i++) {
      if (samples[i].referenceNumber === reference) {
        found = samples[i];
        break;
      }
    }
    if (!found && payload) found = reportFromPayload(payload, reference);
 
    if (!found) {
      return fail(
        'No report found for ' + reference + '. Check the number and try again. ' +
        'In this demo, a report you submitted can only be opened from the "Track this report" button on its confirmation screen.'
      );
    }
    showReport(found);
  }
 
  function fail(message) {
    input.classList.add('is-invalid');
    input.setAttribute('aria-invalid', 'true');
    showNotice(message, 'error');
  }
 
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var params = new URLSearchParams(window.location.search);
    var typed = input.value.trim().toUpperCase();
    var linked = (params.get('ref') || '').toUpperCase();
    var payload = typed === linked && params.get('d') ? decodePayload(params.get('d')) : null;
    lookup(input.value, payload);
  });
 
  input.addEventListener('input', function () {
    if (input.classList.contains('is-invalid')) {
      input.classList.remove('is-invalid');
      input.removeAttribute('aria-invalid');
      hideNotice();
    }
  });
 
  function loadSamples() {
    return fetch(SAMPLES_URL)
      .then(function (response) {
        if (!response.ok) throw new Error('missing');
        return response.json();
      })
      .then(function (data) {
        if (Array.isArray(data) && data.length) samples = data;
      })
      .catch(function () {
        samples = SAMPLE_REPORTS;
      });
  }
 
  loadSamples().then(function () {
    var params = new URLSearchParams(window.location.search);
    var ref = params.get('ref');
    if (!ref) return;
    input.value = ref;
    lookup(ref, params.get('d') ? decodePayload(params.get('d')) : null);
  });
})();
 
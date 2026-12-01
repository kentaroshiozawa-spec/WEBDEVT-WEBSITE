(function () {
  'use strict';

  var STORAGE_KEY = 'floodwatch_mm_reports';

  var SAMPLE_REPORTS = [
    {
      referenceNumber: 'FW-2026-001',
      category: 'Surface Water Flood',
      status: 'In Progress',
      description: 'Knee-deep flooding across two right lanes near the underpass after heavy afternoon rain. Light vehicles are rerouting to the innermost lane.',
      affectedRoad: 'EDSA Southbound near Shaw Blvd Underpass, Mandaluyong',
      location: 'Shaw Blvd, Mandaluyong City',
      sender: 'Southbound outer lanes, near Shaw Blvd underpass',
      dateReceived: '2026-11-18',
      timeObserved: '16:20',
      contactNumber: '09171234567',
      submittedAt: '2026-11-18T08:25:00.000Z',
      evidence: { name: 'edsa-shaw-flood.jpg', type: 'image/jpeg', size: 1843200 },
      timeline: [
        'Report submitted by commuter (Nov 18, 2026 at 4:25 PM).',
        'Verified by MMDA traffic monitoring desk (Nov 18, 2026 at 4:34 PM).',
        'In Progress: Flood control team dispatched and traffic advisory posted.'
      ],
      updateTitle: 'Passable to high-clearance vehicles only',
      updateCopy: 'MMDA field personnel are on site managing lane merges and clearing clogged storm drains.'
    },
    {
      referenceNumber: 'FW-2026-002',
      category: 'Flash Flood',
      status: 'Under Review',
      description: 'Sudden gutter-to-gutter water buildup along Espana Boulevard near Lacson Avenue. Traffic moving slowly in both directions.',
      affectedRoad: 'Espana Blvd corner A.H. Lacson Ave, Sampaloc, Manila',
      location: 'Sampaloc, Manila',
      sender: 'Eastbound and westbound lanes near Lacson intersection',
      dateReceived: '2026-11-19',
      timeObserved: '14:10',
      contactNumber: '09189876543',
      submittedAt: '2026-11-19T06:15:00.000Z',
      evidence: { name: 'espana-lacson-rain.mp4', type: 'video/mp4', size: 4928307 },
      timeline: [
        'Report submitted by commuter (Nov 19, 2026 at 2:15 PM).',
        'Under Review: Analyst checking nearby CCTV feeds and water level sensors.'
      ]
    },
    {
      referenceNumber: 'FW-2026-003',
      category: 'Surface Water Flood',
      status: 'Resolved',
      description: 'Ankle-deep street flooding in front of the northbound bus stop after a brief downpour.',
      affectedRoad: 'Commonwealth Ave Northbound near Tandang Sora, Quezon City',
      location: 'Tandang Sora, Quezon City',
      sender: 'Northbound service lane near Tandang Sora flyover',
      dateReceived: '2026-11-15',
      timeObserved: '17:05',
      contactNumber: '09205551234',
      submittedAt: '2026-11-15T09:10:00.000Z',
      evidence: { name: 'commonwealth-flood.png', type: 'image/png', size: 1258291 },
      timeline: [
        'Report submitted by commuter (Nov 15, 2026 at 5:10 PM).',
        'Under Review: Details logged and forwarded to district drainage crew.',
        'In Progress: Drainage inlets cleared of debris.',
        'Resolved: Floodwater has fully subsided and all lanes are passable.'
      ],
      updateTitle: 'Road cleared and passable',
      updateCopy: 'Water receded completely after drainage clearing. Normal traffic flow has resumed.'
    }
  ];

  var form = document.getElementById('track-search-form');
  var input = document.getElementById('track-report-number');
  var noticeEl = document.getElementById('track-notice');
  var reportCard = document.getElementById('track-report');

  if (!form || !input || !reportCard) return;

  function $(id) {
    return document.getElementById(id);
  }

  function normalizeRef(value) {
    return String(value || '').trim().toUpperCase();
  }

  function normalizePhone(value) {
    var digits = String(value || '').replace(/\D/g, '');
    if (digits.indexOf('63') === 0 && digits.length === 12) {
      return '0' + digits.slice(2);
    }
    return digits;
  }

  function loadSavedReports() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function allReports() {
    return loadSavedReports().concat(SAMPLE_REPORTS);
  }

  function formatDateTime(isoString) {
    if (!isoString) return 'Just now';
    var d = new Date(isoString);
    if (isNaN(d.getTime())) return isoString;
    return d.toLocaleString('en-PH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  }

  function formatFileSize(bytes) {
    if (!bytes || typeof bytes !== 'number') return '';
    if (bytes < 1024 * 1024) return Math.max(1, Math.round(bytes / 1024)) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  function showNotice(message, isError) {
    if (!noticeEl) return;
    noticeEl.textContent = message;
    noticeEl.hidden = false;
    noticeEl.classList.toggle('text-danger', Boolean(isError));
  }

  function hideNotice() {
    if (noticeEl) noticeEl.hidden = true;
  }

  function buildTimeline(report) {
    if (Array.isArray(report.timeline) && report.timeline.length) {
      return report.timeline;
    }
    var steps = [
      'Report submitted (' + formatDateTime(report.submittedAt) + ').'
    ];
    if (report.status === 'Duplicate' && report.duplicateOf) {
      steps.push('Bundled with existing report ' + report.duplicateOf + ' for joint MMDA review.');
    } else {
      steps.push('Queued for MMDA traffic and flood monitoring review.');
    }
    return steps;
  }

  function renderReport(report) {
    hideNotice();

    $('track-category').textContent = report.category || 'Flood Report';
    $('track-report-heading').textContent = report.referenceNumber;
    $('track-status').textContent = report.status || 'Submitted';
    $('track-description').textContent = report.description || 'No description provided.';
    $('track-sender').textContent = report.sender || 'Not specified';

    var dateText = report.dateReceived || 'Not specified';
    if (report.timeObserved) dateText += ' at ' + report.timeObserved;
    $('track-date-received').textContent = dateText;

    var locationParts = [];
    if (report.affectedRoad) locationParts.push(report.affectedRoad);
    if (report.location && report.location !== report.affectedRoad) {
      locationParts.push('(' + report.location + ')');
    }
    $('track-location').textContent = locationParts.join(' ') || 'Metro Manila';
    $('track-submitted').textContent = formatDateTime(report.submittedAt);

    var messageRow = $('track-message-row');
    var messageEl = $('track-message');
    if (report.duplicateOf) {
      messageEl.textContent = 'This report matches an earlier report (' + report.duplicateOf + ') for the same area and is grouped with it for review.';
      messageRow.hidden = false;
    } else {
      messageRow.hidden = true;
    }

    var screenshotRow = $('track-screenshot-row');
    var screenshotEl = $('track-screenshot');
    if (report.evidence && report.evidence.name) {
      var sizeText = formatFileSize(report.evidence.size);
      screenshotEl.textContent = report.evidence.name + (sizeText ? ' (' + sizeText + ')' : '');
      screenshotRow.hidden = false;
    } else {
      screenshotRow.hidden = true;
    }

    var timelineEl = $('track-timeline');
    timelineEl.innerHTML = '';
    buildTimeline(report).forEach(function (entry) {
      var li = document.createElement('li');
      li.textContent = entry;
      timelineEl.appendChild(li);
    });

    var verdictSection = $('track-verdict');
    if (report.updateTitle || report.updateCopy) {
      $('track-verdict-title').textContent = report.updateTitle || 'Status update';
      $('track-verdict-copy').textContent = report.updateCopy || '';
      verdictSection.hidden = false;
    } else {
      verdictSection.hidden = true;
    }

    reportCard.hidden = false;
  }

  function lookupReport(refValue, contactValue) {
    var targetRef = normalizeRef(refValue);
    if (!targetRef) return;

    input.value = targetRef;
    var reports = allReports();
    var match = null;

    for (var i = 0; i < reports.length; i++) {
      if (normalizeRef(reports[i].referenceNumber) === targetRef) {
        match = reports[i];
        break;
      }
    }

    if (!match) {
      reportCard.hidden = true;
      showNotice(
        'No report found for "' + targetRef + '". Check the reference number or try sample ID FW-2026-001.',
        true
      );
      return;
    }

    if (contactValue && match.contactNumber) {
      var enteredPhone = normalizePhone(contactValue);
      var savedPhone = normalizePhone(match.contactNumber);
      if (enteredPhone && savedPhone && enteredPhone !== savedPhone) {
        reportCard.hidden = true;
        showNotice('The contact number does not match the one saved on report ' + targetRef + '.', true);
        return;
      }
    }

    renderReport(match);
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    lookupReport(input.value, '');
  });

  var params = new URLSearchParams(window.location.search);
  var queryRef = params.get('ref') || params.get('report-number');
  var queryContact = params.get('contact-number') || '';

  if (queryRef) {
    lookupReport(queryRef, queryContact);
  }
})();
/**
 * Mapping Voltage Gradient Across a String of Suspension Insulators
 * -----------------------------------------------------------------
 * 2D Virtual Laboratory Implementation:
 *  1. Lumped-Capacitance Nodal Analysis Solver (Thomas Tridiagonal Algorithm)
 *  2. Interactive 2D SVG Suspension Insulator Schematic Diagram
 *  3. Chart.js 2D Voltage Distribution, Cumulative Profile & Efficiency Graphs
 *  4. Virtual Labs Navigation, Quizzes, Verification & Feedback Handlers
 */

(function (globalScope) {
  'use strict';

  /**
   * Solves the lumped-capacitance AC steady-state network for an n-disc
   * suspension insulator string using KCL nodal analysis.
   *
   * Circuit equations at intermediate junctions i = 1 .. n-1:
   *   -V_{i-1} + (2 + K) * V_i - V_{i+1} = 0
   * with boundary conditions V_0 = 0 (tower ground) and V_n = totalVoltageKv.
   *
   * @param {number} discCount - Number of suspension insulator discs (n >= 1)
   * @param {number} totalVoltageKv - Applied RMS string voltage V in kV
   * @param {number} shuntRatio - Shunt-to-self capacitance ratio K = C1 / C (>= 0)
   * @returns {object} Computed node potentials, disc voltages, percentages, and string efficiency
   */
  function solveInsulatorString(discCount, totalVoltageKv, shuntRatio) {
    var n = Math.max(1, Math.min(30, Math.round(Number(discCount) || 1)));
    var V = Math.max(0, Number(totalVoltageKv) || 0);
    var K = Math.max(0, Number(shuntRatio) || 0);

    // Node potentials V_0 .. V_n (length n + 1)
    var nodePotentials = new Array(n + 1).fill(0);
    nodePotentials[0] = 0;
    nodePotentials[n] = V;

    // Solve tridiagonal system for m = n - 1 unknown intermediate nodes
    if (n > 1) {
      var m = n - 1;
      var diag = 2 + K;
      var cPrime = new Array(m).fill(0);
      var dPrime = new Array(m).fill(0);

      // Right-hand side vector b: only last entry (adjacent to V_n = V) is V
      cPrime[0] = -1 / diag;
      dPrime[0] = (m === 1 ? V : 0) / diag;

      for (var k = 1; k < m; k++) {
        var rhs = k === m - 1 ? V : 0;
        var denom = diag + cPrime[k - 1]; // diag - (-1) * cPrime[k - 1]
        cPrime[k] = k < m - 1 ? -1 / denom : 0;
        dPrime[k] = (rhs + dPrime[k - 1]) / denom;
      }

      // Back substitution
      var solved = new Array(m).fill(0);
      solved[m - 1] = dPrime[m - 1];
      for (var j = m - 2; j >= 0; j--) {
        solved[j] = dPrime[j] - cPrime[j] * solved[j + 1];
      }

      for (var idx = 0; idx < m; idx++) {
        nodePotentials[idx + 1] = solved[idx];
      }
    }

    // Calculate individual disc voltages from adjacent node potentials: v_i = V_i - V_{i-1}
    var uniformVoltage = V / n;
    var uniformPct = 100 / n;
    var discs = [];
    var voltageSum = 0;

    for (var i = 1; i <= n; i++) {
      var vUpper = nodePotentials[i - 1];
      var vLower = nodePotentials[i];
      var vDisc = vLower - vUpper;
      voltageSum += vDisc;

      var pct = V > 0 ? (vDisc / V) * 100 : uniformPct;
      var stressFactor = uniformVoltage > 0 ? vDisc / uniformVoltage : 1;
      var deviationPct = (stressFactor - 1) * 100;

      discs.push({
        index: i,
        upperNode: vUpper,
        lowerNode: vLower,
        voltage: vDisc,
        percentage: pct,
        uniformVoltage: uniformVoltage,
        uniformPct: uniformPct,
        stressFactor: stressFactor,
        deviationPct: deviationPct
      });
    }

    var voltages = discs.map(function (d) { return d.voltage; });
    var maxDiscVoltage = Math.max.apply(null, voltages);
    var minDiscVoltage = Math.min.apply(null, voltages);
    var stringEfficiency = V > 0 && maxDiscVoltage > 0 ? (V / (n * maxDiscVoltage)) * 100 : 100;
    var nonUniformityRatio = minDiscVoltage > 0 ? maxDiscVoltage / minDiscVoltage : 1;
    var conservationError = Math.abs(voltageSum - V);

    return {
      discCount: n,
      totalVoltage: V,
      shuntRatio: K,
      uniformVoltage: uniformVoltage,
      uniformPct: uniformPct,
      nodePotentials: nodePotentials,
      discs: discs,
      voltageSum: voltageSum,
      conservationError: conservationError,
      maxDiscVoltage: maxDiscVoltage,
      minDiscVoltage: minDiscVoltage,
      stringEfficiency: stringEfficiency,
      nonUniformityRatio: nonUniformityRatio
    };
  }

  // Export for Node.js tests without touching DOM
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { solveInsulatorString: solveInsulatorString };
  }
  globalScope.InsulatorModel = { solveInsulatorString: solveInsulatorString };

  // Stop here if running outside a browser environment
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  // =========================================================================
  // APPLICATION STATE & DEFAULTS
  // =========================================================================
  var DEFAULTS = {
    discCount: 5,
    totalVoltage: 76.2,
    shuntRatio: 0.12,
    material: 'ceramic',
    heatmap: true,
    showShuntPaths: true
  };

  var state = {
    discCount: DEFAULTS.discCount,
    totalVoltage: DEFAULTS.totalVoltage,
    shuntRatio: DEFAULTS.shuntRatio,
    material: DEFAULTS.material,
    heatmap: DEFAULTS.heatmap,
    showShuntPaths: DEFAULTS.showShuntPaths,
    compareMode: false,
    pinnedResult: null,
    unit: 'kv',
    hoveredDiscIndex: null,
    selectedDiscIndex: null,
    lastResult: null
  };

  // =========================================================================
  // DOM ELEMENT REFERENCES
  // =========================================================================
  var dom = {
    discRange: document.getElementById('disc-count-range'),
    discInput: document.getElementById('disc-count-input'),
    voltageRange: document.getElementById('voltage-range'),
    voltageInput: document.getElementById('voltage-input'),
    ratioRange: document.getElementById('ratio-range'),
    ratioInput: document.getElementById('ratio-input'),
    materialSelect: document.getElementById('material-select'),
    heatmapToggle: document.getElementById('heatmap-toggle'),
    shuntOverlayToggle: document.getElementById('shunt-overlay-toggle'),

    calculateBtn: document.getElementById('calculate-btn'),
    resetBtn: document.getElementById('reset-btn'),
    compareBtn: document.getElementById('compare-btn'),
    pinBaselineBtn: document.getElementById('pin-baseline-btn'),
    clearBaselineBtn: document.getElementById('clear-baseline-btn'),
    compareControls: document.getElementById('compare-controls'),
    pinnedLabel: document.getElementById('pinned-label'),
    compareSummary: document.getElementById('compare-summary'),

    schematicSvg: document.getElementById('insulator-2d-svg'),
    schematicMaterialBadge: document.getElementById('schematic-material-badge'),
    inspectorTitle: document.getElementById('inspector-title'),
    inspectorBody: document.getElementById('inspector-body'),

    kpiEfficiency: document.getElementById('kpi-efficiency'),
    kpiEfficiencyNote: document.getElementById('kpi-efficiency-note'),
    kpiVmax: document.getElementById('kpi-vmax'),
    kpiVmaxPct: document.getElementById('kpi-vmax-pct'),
    kpiVmin: document.getElementById('kpi-vmin'),
    kpiVminPct: document.getElementById('kpi-vmin-pct'),
    kpiSum: document.getElementById('kpi-sum'),
    kpiRatioStress: document.getElementById('kpi-ratio-stress'),
    calcStatusPill: document.getElementById('calc-status-pill'),
    analyticsPanel: document.querySelector('.analytics-panel'),

    distChartCanvas: document.getElementById('voltage-dist-chart'),
    profileChartCanvas: document.getElementById('cumulative-profile-chart'),
    sweepChartCanvas: document.getElementById('efficiency-sweep-chart'),
    distChartCaption: document.getElementById('dist-chart-caption'),
    profileChartCaption: document.getElementById('profile-chart-caption'),
    sweepChartCaption: document.getElementById('sweep-chart-caption'),
    sweepBadge: document.getElementById('sweep-badge'),

    tableBody: document.getElementById('results-table-body'),
    tableFoot: document.getElementById('results-table-foot'),
    resultsParamStrip: document.getElementById('results-param-strip'),
    exportCsvBtn: document.getElementById('export-csv-btn'),
    discussionBox: document.getElementById('dynamic-discussion-box'),

    runTestsBtn: document.getElementById('run-tests-btn'),
    testSummaryBanner: document.getElementById('test-summary-banner'),
    testResultsList: document.getElementById('test-results-list'),

    vlabSidebar: document.getElementById('vlab-sidebar'),
    sidebarToggleBtn: document.getElementById('sidebar-toggle-btn'),
    sidebarBackdrop: document.getElementById('sidebar-backdrop'),
    breadcrumbActive: document.getElementById('breadcrumb-active'),

    pretestContainer: document.getElementById('pretest-container'),
    pretestSubmitBtn: document.getElementById('pretest-submit-btn'),
    pretestResetBtn: document.getElementById('pretest-reset-btn'),
    pretestScoreBanner: document.getElementById('pretest-score-banner'),

    posttestContainer: document.getElementById('posttest-container'),
    posttestSubmitBtn: document.getElementById('posttest-submit-btn'),
    posttestResetBtn: document.getElementById('posttest-reset-btn'),
    posttestScoreBanner: document.getElementById('posttest-score-banner'),

    feedbackForm: document.getElementById('vlab-feedback-form'),
    feedbackStatus: document.getElementById('feedback-status'),
    fbResetBtn: document.getElementById('fb-reset-btn')
  };

  // =========================================================================
  // COLOR UTILITIES FOR VOLTAGE GRADIENT HEATMAP
  // =========================================================================
  var HEATMAP_STOPS = [
    { t: 0.0, r: 37, g: 99, b: 235 },   // #2563eb (Cool Blue)
    { t: 0.3, r: 13, g: 148, b: 136 },  // #0d9488 (Teal)
    { t: 0.58, r: 234, g: 179, b: 8 },  // #eab308 (Amber)
    { t: 0.82, r: 249, g: 115, b: 22 }, // #f97316 (Orange)
    { t: 1.0, r: 220, g: 38, b: 38 }    // #dc2626 (Crimson Red)
  ];

  function interpolateHeatmapColor(t) {
    var clamped = Math.max(0, Math.min(1, t));
    for (var i = 0; i < HEATMAP_STOPS.length - 1; i++) {
      var a = HEATMAP_STOPS[i];
      var b = HEATMAP_STOPS[i + 1];
      if (clamped >= a.t && clamped <= b.t) {
        var f = (clamped - a.t) / (b.t - a.t);
        var r = Math.round(a.r + (b.r - a.r) * f);
        var g = Math.round(a.g + (b.g - a.g) * f);
        var bl = Math.round(a.b + (b.b - a.b) * f);
        return {
          css: 'rgb(' + r + ', ' + g + ', ' + bl + ')',
          soft: 'rgba(' + r + ', ' + g + ', ' + bl + ', 0.13)'
        };
      }
    }
    var last = HEATMAP_STOPS[HEATMAP_STOPS.length - 1];
    return {
      css: 'rgb(' + last.r + ', ' + last.g + ', ' + last.b + ')',
      soft: 'rgba(' + last.r + ', ' + last.g + ', ' + last.b + ', 0.13)'
    };
  }

  function getDiscColorInfo(disc, result) {
    var spread = result.maxDiscVoltage - result.minDiscVoltage;
    if (spread < 1e-6 || result.shuntRatio === 0 || result.discCount === 1) {
      return {
        css: 'rgb(13, 148, 136)',
        soft: 'rgba(13, 148, 136, 0.12)',
        norm: 0.3
      };
    }
    var norm = (disc.voltage - result.minDiscVoltage) / spread;
    var color = interpolateHeatmapColor(norm);
    return { css: color.css, soft: color.soft, norm: norm };
  }

  // =========================================================================
  // 2D SVG SUSPENSION INSULATOR SCHEMATIC DIAGRAM
  // =========================================================================
  function renderInsulatorSchematic2D(result) {
    if (!dom.schematicSvg) return;

    var n = result.discCount;
    var svgWidth = 680;
    var stringX = 290;
    var towerBusX = 68;
    var topArmY = 38;
    var startDiscY = 92;
    var pitch = 56;
    var totalDiscHeight = n * pitch;
    var conductorY = startDiscY + totalDiscHeight + 30;
    var svgHeight = Math.max(430, conductorY + 62);

    dom.schematicSvg.setAttribute('viewBox', '0 0 ' + svgWidth + ' ' + svgHeight);

    if (dom.schematicMaterialBadge) {
      dom.schematicMaterialBadge.textContent =
        state.material === 'glass' ? 'Toughened Glass' : 'Ceramic (Porcelain)';
    }

    var parts = [];

    // SVG Definitions
    parts.push(
      '<defs>' +
        '<linearGradient id="metalGrad2D" x1="0" y1="0" x2="1" y2="0">' +
          '<stop offset="0%" stop-color="#64748b" />' +
          '<stop offset="50%" stop-color="#cbd5e1" />' +
          '<stop offset="100%" stop-color="#475569" />' +
        '</linearGradient>' +
        '<linearGradient id="towerGrad2D" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="#475569" />' +
          '<stop offset="100%" stop-color="#334155" />' +
        '</linearGradient>' +
      '</defs>'
    );

    // 1. Transmission Tower Structure (Left Lattice Column + Grounded Cross-Arm)
    var towerBottomY = conductorY + 14;
    parts.push(
      '<g class="tower-structure">' +
        '<!-- Vertical Tower Column -->' +
        '<rect x="' + (towerBusX - 14) + '" y="14" width="28" height="' + (towerBottomY - 40) + '" fill="none" stroke="#64748b" stroke-width="2.5" />' +
        '<line x1="' + (towerBusX - 14) + '" y1="54" x2="' + (towerBusX + 14) + '" y2="94" stroke="#94a3b8" stroke-width="1.5" />' +
        '<line x1="' + (towerBusX + 14) + '" y1="54" x2="' + (towerBusX - 14) + '" y2="94" stroke="#94a3b8" stroke-width="1.5" />' +
        '<line x1="' + (towerBusX - 14) + '" y1="120" x2="' + (towerBusX + 14) + '" y2="160" stroke="#94a3b8" stroke-width="1.5" />' +
        '<line x1="' + (towerBusX + 14) + '" y1="120" x2="' + (towerBusX - 14) + '" y2="160" stroke="#94a3b8" stroke-width="1.5" />' +
        '<!-- Ground Symbol beneath Tower -->' +
        '<line x1="' + towerBusX + '" y1="' + (towerBottomY - 26) + '" x2="' + towerBusX + '" y2="' + (towerBottomY - 8) + '" stroke="#334155" stroke-width="2.5" />' +
        '<line x1="' + (towerBusX - 15) + '" y1="' + (towerBottomY - 8) + '" x2="' + (towerBusX + 15) + '" y2="' + (towerBottomY - 8) + '" stroke="#334155" stroke-width="2.5" />' +
        '<line x1="' + (towerBusX - 10) + '" y1="' + (towerBottomY - 2) + '" x2="' + (towerBusX + 10) + '" y2="' + (towerBottomY - 2) + '" stroke="#334155" stroke-width="2" />' +
        '<line x1="' + (towerBusX - 5) + '" y1="' + (towerBottomY + 4) + '" x2="' + (towerBusX + 5) + '" y2="' + (towerBottomY + 4) + '" stroke="#334155" stroke-width="1.8" />' +
        '<text x="' + towerBusX + '" y="' + (towerBottomY + 20) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">TOWER GND (0 kV)</text>' +
        '<!-- Horizontal Cross-Arm -->' +
        '<rect x="' + (towerBusX - 14) + '" y="' + (topArmY - 8) + '" width="' + (stringX - towerBusX + 42) + '" height="16" rx="3" fill="url(#towerGrad2D)" />' +
        '<line x1="' + (towerBusX + 14) + '" y1="' + (topArmY + 8) + '" x2="' + (towerBusX + 95) + '" y2="' + (topArmY + 44) + '" stroke="#64748b" stroke-width="3" />' +
        '<line x1="' + (towerBusX + 95) + '" y1="' + (topArmY + 44) + '" x2="' + (towerBusX + 14) + '" y2="' + (topArmY + 44) + '" stroke="#94a3b8" stroke-width="2" />' +
        '<!-- Top Suspension Shackle & Node 0 -->' +
        '<rect x="' + (stringX - 7) + '" y="' + (topArmY + 8) + '" width="14" height="' + (startDiscY - topArmY - 12) + '" rx="3" fill="url(#metalGrad2D)" stroke="#475569" stroke-width="1" />' +
        '<circle cx="' + stringX + '" cy="' + (topArmY + 24) + '" r="4.5" fill="#1f5ea8" stroke="#ffffff" stroke-width="1.5" />' +
        '<text x="' + (stringX + 58) + '" y="' + (topArmY - 14) + '" font-size="12" font-weight="700" fill="#1f5ea8">Transmission Tower Cross-Arm (Node 0: V₀ = 0.00 kV)</text>' +
        '<line x1="' + (stringX + 14) + '" y1="' + (topArmY + 24) + '" x2="' + (stringX + 54) + '" y2="' + (topArmY - 10) + '" stroke="#94a3b8" stroke-width="1.2" stroke-dasharray="3,2" />' +
      '</g>'
    );

    // 2. Vertical Insulator Discs (1 .. n) + Intermediate Node Potentials + C1 Stray Paths
    var activeHighlight = state.hoveredDiscIndex !== null ? state.hoveredDiscIndex : state.selectedDiscIndex;

    for (var i = 0; i < n; i++) {
      var disc = result.discs[i];
      var cy = startDiscY + i * pitch + 20;
      var pinY = cy + 28;
      var colorInfo = getDiscColorInfo(disc, result);

      var fillColor;
      var strokeColor;
      if (state.heatmap) {
        fillColor = colorInfo.css;
        strokeColor = '#1e293b';
      } else if (state.material === 'glass') {
        fillColor = 'rgba(45, 212, 191, 0.72)';
        strokeColor = '#0f766e';
      } else {
        fillColor = '#8b4513';
        strokeColor = '#4a2105';
      }

      var isFocused = activeHighlight === i;
      var strokeW = isFocused ? '2.8' : '1.4';
      var cardStroke = isFocused ? '#f26522' : colorInfo.css;

      // Stray Shunt Capacitance Path C1 from intermediate pin to tower
      if (state.showShuntPaths && i < n - 1) {
        var c1Color = result.shuntRatio === 0 ? '#94a3b8' : '#f26522';
        var c1Opacity = result.shuntRatio === 0 ? '0.45' : '0.9';
        parts.push(
          '<g opacity="' + c1Opacity + '">' +
            '<line x1="' + (towerBusX + 14) + '" y1="' + pinY + '" x2="152" y2="' + pinY + '" stroke="' + c1Color + '" stroke-width="1.4" stroke-dasharray="4,3" />' +
            '<line x1="152" y1="' + (pinY - 8) + '" x2="152" y2="' + (pinY + 8) + '" stroke="' + c1Color + '" stroke-width="2.2" />' +
            '<line x1="160" y1="' + (pinY - 8) + '" x2="160" y2="' + (pinY + 8) + '" stroke="' + c1Color + '" stroke-width="2.2" />' +
            '<line x1="160" y1="' + pinY + '" x2="' + (stringX - 8) + '" y2="' + pinY + '" stroke="' + c1Color + '" stroke-width="1.4" stroke-dasharray="4,3" />' +
            '<text x="156" y="' + (pinY - 10) + '" text-anchor="middle" font-size="10" font-weight="700" fill="' + c1Color + '">C₁</text>' +
          '</g>'
        );
      }

      // Disc 2D Ribbed Shed + Metal Cap & Pin
      var shedPath =
        'M ' + (stringX - 18) + ' ' + (cy - 10) +
        ' Q ' + (stringX - 38) + ' ' + (cy - 5) + ' ' + (stringX - 50) + ' ' + (cy + 5) +
        ' Q ' + (stringX - 48) + ' ' + (cy + 13) + ' ' + (stringX - 36) + ' ' + (cy + 13) +
        ' L ' + (stringX - 24) + ' ' + (cy + 7) +
        ' L ' + (stringX - 18) + ' ' + (cy + 14) +
        ' L ' + (stringX + 18) + ' ' + (cy + 14) +
        ' L ' + (stringX + 24) + ' ' + (cy + 7) +
        ' L ' + (stringX + 36) + ' ' + (cy + 13) +
        ' Q ' + (stringX + 48) + ' ' + (cy + 13) + ' ' + (stringX + 50) + ' ' + (cy + 5) +
        ' Q ' + (stringX + 38) + ' ' + (cy - 5) + ' ' + (stringX + 18) + ' ' + (cy - 10) +
        ' Z';

      parts.push(
        '<g class="disc-group-2d" data-disc-index="' + i + '" tabindex="0" role="button" aria-label="Disc ' + disc.index + ': ' + disc.voltage.toFixed(2) + ' kV (' + disc.percentage.toFixed(1) + '%)">' +
          '<!-- Metal Pin Link Below Disc -->' +
          '<rect x="' + (stringX - 4.5) + '" y="' + (cy + 12) + '" width="9" height="22" rx="2" fill="url(#metalGrad2D)" stroke="#475569" stroke-width="0.9" />' +
          '<!-- Ribbed 2D Insulator Shed -->' +
          '<path class="disc-shed-shape" d="' + shedPath + '" fill="' + fillColor + '" stroke="' + (isFocused ? '#f26522' : strokeColor) + '" stroke-width="' + strokeW + '" />' +
          '<!-- Inner Shed Crease Lines -->' +
          '<line x1="' + (stringX - 34) + '" y1="' + (cy + 2) + '" x2="' + (stringX + 34) + '" y2="' + (cy + 2) + '" stroke="rgba(255,255,255,0.45)" stroke-width="1.2" />' +
          '<!-- Metal Cap on Top of Disc -->' +
          '<path d="M ' + (stringX - 16) + ' ' + (cy - 9) + ' L ' + (stringX - 12) + ' ' + (cy - 21) + ' L ' + (stringX + 12) + ' ' + (cy - 21) + ' L ' + (stringX + 16) + ' ' + (cy - 9) + ' Z" fill="url(#metalGrad2D)" stroke="#475569" stroke-width="1" />' +
          '<!-- Disc Number Badge on Cap -->' +
          '<text x="' + stringX + '" y="' + (cy - 12) + '" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0f172a">#' + disc.index + '</text>' +
          '<!-- Leader Line & Voltage Callout Box -->' +
          '<line x1="' + (stringX + 52) + '" y1="' + (cy + 2) + '" x2="412" y2="' + (cy + 2) + '" stroke="' + cardStroke + '" stroke-width="' + (isFocused ? '2.2' : '1.4') + '" />' +
          '<circle cx="' + (stringX + 52) + '" cy="' + (cy + 2) + '" r="3" fill="' + cardStroke + '" />' +
          '<rect x="412" y="' + (cy - 15) + '" width="250" height="34" rx="6" fill="#ffffff" stroke="' + cardStroke + '" stroke-width="' + (isFocused ? '2.4' : '1.5') + '" />' +
          '<rect x="412" y="' + (cy - 15) + '" width="7" height="34" rx="3" fill="' + colorInfo.css + '" />' +
          '<text x="427" y="' + (cy - 1) + '" font-size="11.5" font-weight="700" fill="#0f172a">Disc ' + disc.index + ': ' + disc.voltage.toFixed(2) + ' kV (' + disc.percentage.toFixed(1) + '%)</text>' +
          '<text x="427" y="' + (cy + 13) + '" font-size="10" fill="#475569">V' + (disc.index - 1) + '=' + disc.upperNode.toFixed(1) + ' &rarr; V' + disc.index + '=' + disc.lowerNode.toFixed(1) + ' kV (' + disc.stressFactor.toFixed(2) + '&times; avg)</text>' +
        '</g>'
      );

      // Intermediate Node Marker Dot between Discs
      if (i < n - 1) {
        parts.push(
          '<circle cx="' + stringX + '" cy="' + pinY + '" r="4" fill="#0f172a" stroke="#ffffff" stroke-width="1.2" />' +
          '<text x="' + (stringX - 14) + '" y="' + (pinY - 6) + '" text-anchor="end" font-size="9.5" font-weight="700" fill="#334155">V' + disc.index + ': ' + disc.lowerNode.toFixed(1) + ' kV</text>'
        );
      }
    }

    // 3. Bottom Suspension Clamp & High-Voltage Line Conductor
    parts.push(
      '<g class="hv-conductor-assembly">' +
        '<!-- Suspension Saddle Clamp -->' +
        '<rect x="' + (stringX - 13) + '" y="' + (conductorY - 24) + '" width="26" height="22" rx="4" fill="url(#metalGrad2D)" stroke="#475569" stroke-width="1.2" />' +
        '<!-- Live HV Conductor Line -->' +
        '<line x1="130" y1="' + conductorY + '" x2="480" y2="' + conductorY + '" stroke="#dc2626" stroke-width="7" stroke-linecap="round" />' +
        '<line x1="130" y1="' + (conductorY - 1) + '" x2="480" y2="' + (conductorY - 1) + '" stroke="#fca5a5" stroke-width="1.6" stroke-linecap="round" />' +
        '<circle cx="' + stringX + '" cy="' + conductorY + '" r="5.5" fill="#dc2626" stroke="#ffffff" stroke-width="1.5" />' +
        '<rect x="172" y="' + (conductorY + 14) + '" width="265" height="24" rx="12" fill="#fef2f2" stroke="#fca5a5" stroke-width="1.2" />' +
        '<text x="304" y="' + (conductorY + 30) + '" text-anchor="middle" font-size="11.5" font-weight="700" fill="#b91c1c">HV Line Conductor (Node ' + n + ': Vₙ = ' + result.totalVoltage.toFixed(2) + ' kV)</text>' +
      '</g>'
    );

    dom.schematicSvg.innerHTML = parts.join('');

    // Bind interactive hover & click on each 2D disc
    dom.schematicSvg.querySelectorAll('.disc-group-2d').forEach(function (group) {
      var idx = Number(group.getAttribute('data-disc-index'));
      group.addEventListener('mouseenter', function () {
        state.hoveredDiscIndex = idx;
        renderInspectorForDisc(idx);
      });
      group.addEventListener('mouseleave', function () {
        state.hoveredDiscIndex = null;
        if (state.selectedDiscIndex !== null) {
          renderInspectorForDisc(state.selectedDiscIndex);
        } else {
          renderInspectorDefault();
        }
      });
      group.addEventListener('click', function () {
        state.selectedDiscIndex = state.selectedDiscIndex === idx ? null : idx;
        renderInsulatorSchematic2D(state.lastResult);
        if (state.selectedDiscIndex !== null) {
          renderInspectorForDisc(state.selectedDiscIndex);
        } else {
          renderInspectorDefault();
        }
      });
    });
  }

  function renderInspectorDefault() {
    if (!state.lastResult) return;
    var lastDisc = state.lastResult.discs[state.lastResult.discCount - 1];
    dom.inspectorTitle.textContent = 'Hover or click any disc';
    dom.inspectorBody.innerHTML =
      'Peak stress occurs at <strong>Disc ' + lastDisc.index + '</strong> (conductor end): <strong>' +
      lastDisc.voltage.toFixed(2) + ' kV</strong> (' + lastDisc.percentage.toFixed(1) + '%).';
  }

  function renderInspectorForDisc(idx) {
    if (!state.lastResult || !state.lastResult.discs[idx]) return;
    var d = state.lastResult.discs[idx];
    var role = d.index === 1 ? 'Tower End' : (d.index === state.lastResult.discCount ? 'Conductor End' : 'Intermediate');
    dom.inspectorTitle.textContent = 'Disc #' + d.index + ' (' + role + ')';
    dom.inspectorBody.innerHTML =
      'Voltage: <strong>' + d.voltage.toFixed(3) + ' kV</strong> (' + d.percentage.toFixed(2) + '%) &bull; ' +
      'Nodes: <em>V</em><sub>' + (d.index - 1) + '</sub>=' + d.upperNode.toFixed(2) + ' &rarr; ' +
      '<em>V</em><sub>' + d.index + '</sub>=' + d.lowerNode.toFixed(2) + ' kV &bull; ' +
      'Stress: <strong>' + d.stressFactor.toFixed(2) + '&times; avg</strong>';
  }

  // =========================================================================
  // CHART.JS 2D GRAPHS (DISTRIBUTION, CUMULATIVE PROFILE & EFFICIENCY SWEEP)
  // =========================================================================
  var distChart = null;
  var profileChart = null;
  var sweepChart = null;

  function updateCharts(result) {
    if (typeof Chart === 'undefined') return;

    var isPct = state.unit === 'pct';

    // 1. 2D Voltage Distribution Graph (Per Disc)
    if (dom.distChartCanvas) {
      if (distChart) distChart.destroy();
      var labels = result.discs.map(function (d) { return 'Disc ' + d.index; });
      var actualData = result.discs.map(function (d) {
        return Number((isPct ? d.percentage : d.voltage).toFixed(3));
      });
      var uniformData = result.discs.map(function (d) {
        return Number((isPct ? d.uniformPct : d.uniformVoltage).toFixed(3));
      });
      var barColors = result.discs.map(function (d) {
        return getDiscColorInfo(d, result).css;
      });

      var distDatasets = [
        {
          type: 'bar',
          label: 'Actual Distribution (K=' + result.shuntRatio.toFixed(2) + ')',
          data: actualData,
          backgroundColor: barColors,
          borderRadius: 5,
          order: 2
        },
        {
          type: 'line',
          label: 'Ideal Uniform (K=0)',
          data: uniformData,
          borderColor: '#0f172a',
          borderWidth: 2,
          borderDash: [6, 5],
          pointRadius: 3,
          pointBackgroundColor: '#0f172a',
          fill: false,
          order: 1
        }
      ];

      if (state.compareMode && state.pinnedResult && state.pinnedResult.discCount === result.discCount) {
        distDatasets.push({
          type: 'bar',
          label: 'Pinned Case (K=' + state.pinnedResult.shuntRatio.toFixed(2) + ', V=' + state.pinnedResult.totalVoltage + ' kV)',
          data: state.pinnedResult.discs.map(function (d) {
            return Number((isPct ? d.percentage : d.voltage).toFixed(3));
          }),
          backgroundColor: 'rgba(100, 116, 139, 0.45)',
          borderColor: '#475569',
          borderWidth: 1,
          borderRadius: 5,
          order: 3
        });
      }

      distChart = new Chart(dom.distChartCanvas.getContext('2d'), {
        type: 'bar',
        data: { labels: labels, datasets: distDatasets },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'top', labels: { boxWidth: 13, font: { size: 11 } } },
            tooltip: {
              callbacks: {
                label: function (context) {
                  return context.dataset.label + ': ' + context.parsed.y.toFixed(2) + (isPct ? '%' : ' kV');
                }
              }
            }
          },
          scales: {
            y: {
              beginAtZero: true,
              title: { display: true, text: isPct ? 'Voltage Share (%)' : 'Disc Voltage (kV RMS)' }
            },
            x: {
              title: { display: true, text: 'Disc Index (1 = Tower End, ' + result.discCount + ' = Line End)' }
            }
          }
        }
      });

      if (dom.distChartCaption) {
        dom.distChartCaption.innerHTML =
          'Compares disc voltage against ideal uniform sharing (<em>V/n</em> = ' +
          result.uniformVoltage.toFixed(2) + ' kV or ' + result.uniformPct.toFixed(1) + '%).';
      }
    }

    // 2. Cumulative Voltage Profile Graph (V_0 -> V_n)
    if (dom.profileChartCanvas) {
      if (profileChart) profileChart.destroy();
      var nodeLabels = result.nodePotentials.map(function (_, idx) {
        if (idx === 0) return 'N0 (Gnd)';
        if (idx === result.discCount) return 'N' + idx + ' (HV)';
        return 'N' + idx;
      });
      var linearUniform = result.nodePotentials.map(function (_, idx) {
        return Number(((idx / result.discCount) * result.totalVoltage).toFixed(3));
      });

      var profileDatasets = [
        {
          label: 'Cumulative Node Potential (K=' + result.shuntRatio.toFixed(2) + ')',
          data: result.nodePotentials.map(function (v) { return Number(v.toFixed(3)); }),
          borderColor: '#dc2626',
          backgroundColor: 'rgba(220, 38, 38, 0.12)',
          borderWidth: 2.5,
          tension: 0.2,
          fill: true
        },
        {
          label: 'Ideal Linear Profile (K=0)',
          data: linearUniform,
          borderColor: '#1f5ea8',
          borderWidth: 2,
          borderDash: [6, 5],
          fill: false
        }
      ];

      if (state.compareMode && state.pinnedResult && state.pinnedResult.discCount === result.discCount) {
        profileDatasets.push({
          label: 'Pinned Profile (K=' + state.pinnedResult.shuntRatio.toFixed(2) + ')',
          data: state.pinnedResult.nodePotentials.map(function (v) { return Number(v.toFixed(3)); }),
          borderColor: '#475569',
          borderWidth: 2,
          borderDash: [3, 3],
          fill: false
        });
      }

      profileChart = new Chart(dom.profileChartCanvas.getContext('2d'), {
        type: 'line',
        data: { labels: nodeLabels, datasets: profileDatasets },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: 'top', labels: { boxWidth: 13, font: { size: 11 } } } },
          scales: {
            y: {
              beginAtZero: true,
              title: { display: true, text: 'Cumulative Potential to Ground (kV RMS)' }
            },
            x: {
              title: { display: true, text: 'Junction Node (Tower Ground N0 to Conductor N' + result.discCount + ')' }
            }
          }
        }
      });
    }

    // 3. Parametric Efficiency Sensitivity Graph (η vs K)
    if (dom.sweepChartCanvas) {
      if (sweepChart) sweepChart.destroy();
      var kValues = [];
      var effValues = [];
      var currentIdx = 0;
      var minDiff = Infinity;

      for (var step = 0; step <= 25; step++) {
        var kVal = Number((step * 0.02).toFixed(2));
        var sweepRes = solveInsulatorString(result.discCount, result.totalVoltage, kVal);
        kValues.push(kVal.toFixed(2));
        effValues.push(Number(sweepRes.stringEfficiency.toFixed(2)));
        if (Math.abs(kVal - result.shuntRatio) < minDiff) {
          minDiff = Math.abs(kVal - result.shuntRatio);
          currentIdx = step;
        }
      }

      var pointRadii = kValues.map(function (_, i) { return i === currentIdx ? 6 : 2.5; });
      var pointColors = kValues.map(function (_, i) { return i === currentIdx ? '#dc2626' : '#0f766e'; });

      sweepChart = new Chart(dom.sweepChartCanvas.getContext('2d'), {
        type: 'line',
        data: {
          labels: kValues,
          datasets: [
            {
              label: 'String Efficiency η (%) for n = ' + result.discCount,
              data: effValues,
              borderColor: '#0f766e',
              backgroundColor: 'rgba(15, 118, 110, 0.12)',
              borderWidth: 2.5,
              pointRadius: pointRadii,
              pointBackgroundColor: pointColors,
              fill: true,
              tension: 0.25
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: 'top', labels: { boxWidth: 13, font: { size: 11 } } } },
          scales: {
            y: {
              min: 0,
              max: 105,
              title: { display: true, text: 'String Efficiency η (%)' }
            },
            x: {
              title: { display: true, text: 'Shunt-to-Self Capacitance Ratio (K = C₁ / C)' }
            }
          }
        }
      });

      if (dom.sweepBadge) {
        dom.sweepBadge.textContent = 'n = ' + result.discCount + ' Discs';
      }
      if (dom.sweepChartCaption) {
        dom.sweepChartCaption.innerHTML =
          'Parametric sensitivity for <em>n</em> = ' + result.discCount +
          ' discs showing efficiency degradation as stray capacitance ratio <em>K</em> increases (red dot = current operating point).';
      }
    }
  }

  // =========================================================================
  // KPIs, COMPARISON BANNER, RESULTS TABLE & REPORT CALLOUT
  // =========================================================================
  function getStressBadge(disc, result) {
    if (result.shuntRatio === 0 || result.discCount === 1) {
      return '<span class="stress-pill stress-moderate">Uniform</span>';
    }
    if (disc.stressFactor >= 1.25) {
      return '<span class="stress-pill stress-high">High Stress</span>';
    }
    if (disc.stressFactor >= 1.02) {
      return '<span class="stress-pill stress-elevated">Elevated</span>';
    }
    if (disc.stressFactor >= 0.85) {
      return '<span class="stress-pill stress-moderate">Moderate</span>';
    }
    return '<span class="stress-pill stress-low">Low Stress</span>';
  }

  function updateKPIsAndTable(result) {
    var firstDisc = result.discs[0];
    var lastDisc = result.discs[result.discCount - 1];

    dom.kpiEfficiency.textContent = result.stringEfficiency.toFixed(2) + '%';
    dom.kpiEfficiencyNote.textContent =
      result.shuntRatio === 0 || result.discCount === 1
        ? 'Ideal Uniform Distribution'
        : 'Loss vs Uniform: -' + (100 - result.stringEfficiency).toFixed(2) + '%';

    dom.kpiVmax.textContent = lastDisc.voltage.toFixed(2) + ' kV';
    dom.kpiVmaxPct.textContent =
      'Disc ' + lastDisc.index + ': ' + lastDisc.percentage.toFixed(2) + '% (' + lastDisc.stressFactor.toFixed(2) + 'x avg)';

    dom.kpiVmin.textContent = firstDisc.voltage.toFixed(2) + ' kV';
    dom.kpiVminPct.textContent =
      'Disc 1: ' + firstDisc.percentage.toFixed(2) + '% (' + firstDisc.stressFactor.toFixed(2) + 'x avg)';

    dom.kpiSum.textContent = result.voltageSum.toFixed(2) + ' / ' + result.totalVoltage.toFixed(2) + ' kV';
    dom.kpiRatioStress.textContent =
      'v_n/v_1 = ' + result.nonUniformityRatio.toFixed(2) + ' | Err: ' + result.conservationError.toExponential(1);

    dom.calcStatusPill.textContent =
      result.conservationError < 1e-6 ? 'Balanced (Σvᵢ = V)' : 'Check Balance';

    if (state.compareMode) {
      dom.compareSummary.classList.remove('hidden');
      var overloadPct = ((lastDisc.voltage - result.uniformVoltage) / result.uniformVoltage) * 100;
      var html =
        '<strong>Uniform vs Actual:</strong> Peak disc stress rises from <strong>' +
        result.uniformVoltage.toFixed(2) + ' kV</strong> (uniform) to <strong>' +
        lastDisc.voltage.toFixed(2) + ' kV</strong> (<strong>+' + overloadPct.toFixed(1) + '%</strong> overload); efficiency drops from 100% to <strong>' +
        result.stringEfficiency.toFixed(2) + '%</strong>.';

      if (state.pinnedResult) {
        var effDiff = result.stringEfficiency - state.pinnedResult.stringEfficiency;
        var sign = effDiff >= 0 ? '+' : '';
        html +=
          '<br><strong>vs Pinned Baseline (n=' + state.pinnedResult.discCount +
          ', V=' + state.pinnedResult.totalVoltage + ' kV, K=' + state.pinnedResult.shuntRatio.toFixed(2) +
          '):</strong> Efficiency &Delta; = <strong>' + sign + effDiff.toFixed(2) + '%</strong>' +
          (state.pinnedResult.discCount !== result.discCount
            ? ' <em>(Chart bar overlay requires equal disc counts)</em>'
            : '');
      }
      dom.compareSummary.innerHTML = html;
    } else {
      dom.compareSummary.classList.add('hidden');
    }

    // Numerical Table Rows
    var rowsHtml = result.discs.map(function (d) {
      var loc = d.index === 1
        ? 'Top (Tower End)'
        : (d.index === result.discCount ? 'Bottom (Conductor End)' : 'Intermediate');
      var devSign = d.deviationPct >= 0 ? '+' : '';
      return (
        '<tr>' +
          '<td><strong>#' + d.index + '</strong></td>' +
          '<td>' + loc + '</td>' +
          '<td>' + d.upperNode.toFixed(3) + '</td>' +
          '<td>' + d.lowerNode.toFixed(3) + '</td>' +
          '<td><strong>' + d.voltage.toFixed(3) + '</strong></td>' +
          '<td>' + d.percentage.toFixed(2) + '%</td>' +
          '<td>' + d.uniformVoltage.toFixed(3) + '</td>' +
          '<td>' + devSign + d.deviationPct.toFixed(1) + '%</td>' +
          '<td>' + getStressBadge(d, result) + '</td>' +
        '</tr>'
      );
    }).join('');

    dom.tableBody.innerHTML = rowsHtml;

    var totalPct = result.discs.reduce(function (acc, d) { return acc + d.percentage; }, 0);
    dom.tableFoot.innerHTML =
      '<tr>' +
        '<td>Total</td>' +
        '<td>' + result.discCount + ' Discs in Series</td>' +
        '<td>0.000 (V₀)</td>' +
        '<td>' + result.totalVoltage.toFixed(3) + ' (Vₙ)</td>' +
        '<td>' + result.voltageSum.toFixed(3) + ' kV</td>' +
        '<td>' + totalPct.toFixed(2) + '%</td>' +
        '<td>' + result.totalVoltage.toFixed(3) + ' kV</td>' +
        '<td>&eta; = ' + result.stringEfficiency.toFixed(2) + '%</td>' +
        '<td>Conserved</td>' +
      '</tr>';

    if (dom.resultsParamStrip) {
      dom.resultsParamStrip.innerHTML =
        '<strong>Active Simulation Parameters:</strong> Discs (<em>n</em>) = <strong>' + result.discCount +
        '</strong> &nbsp;|&nbsp; Applied String Voltage (<em>V</em>) = <strong>' + result.totalVoltage.toFixed(2) +
        ' kV</strong> &nbsp;|&nbsp; Ratio (<em>K</em>) = <strong>' + result.shuntRatio.toFixed(2) +
        '</strong> &nbsp;|&nbsp; String Efficiency (&eta;) = <strong>' + result.stringEfficiency.toFixed(2) + '%</strong>';
    }
    if (dom.discussionBox) {
      dom.discussionBox.innerHTML =
        '<strong>Active Simulation Observation:</strong> For <strong>' + result.discCount +
        ' discs</strong> at <strong>' + result.totalVoltage.toFixed(1) + ' kV</strong> with <em>K</em> = <strong>' +
        result.shuntRatio.toFixed(2) + '</strong>, the conductor-end disc supports <strong>' +
        lastDisc.voltage.toFixed(2) + ' kV (' + lastDisc.percentage.toFixed(1) + '%)</strong> compared to <strong>' +
        firstDisc.voltage.toFixed(2) + ' kV (' + firstDisc.percentage.toFixed(1) + '%)</strong> at the tower end, giving a string efficiency of <strong>' +
        result.stringEfficiency.toFixed(2) + '%</strong>.';
    }
  }

  // =========================================================================
  // MAIN UPDATE PIPELINE
  // =========================================================================
  function runSimulation(options) {
    var opts = options || {};
    var result = solveInsulatorString(state.discCount, state.totalVoltage, state.shuntRatio);
    state.lastResult = result;

    if (state.selectedDiscIndex !== null && state.selectedDiscIndex >= result.discCount) {
      state.selectedDiscIndex = null;
    }

    updateKPIsAndTable(result);
    updateCharts(result);
    renderInsulatorSchematic2D(result);

    if (state.selectedDiscIndex !== null) {
      renderInspectorForDisc(state.selectedDiscIndex);
    } else {
      renderInspectorDefault();
    }

    if (opts.flash && dom.analyticsPanel) {
      dom.analyticsPanel.classList.remove('flash-update');
      void dom.analyticsPanel.offsetWidth;
      dom.analyticsPanel.classList.add('flash-update');
    }
  }

  // =========================================================================
  // UTILITY & EXPORT FUNCTIONS
  // =========================================================================
  function syncInputPair(rangeEl, numEl, min, max, isInt, onChange) {
    function applyValue(raw) {
      var val = Number(raw);
      if (Number.isNaN(val)) return;
      val = Math.max(min, Math.min(max, val));
      if (isInt) val = Math.round(val);
      rangeEl.value = val;
      numEl.value = val;
      onChange(val);
    }

    rangeEl.addEventListener('input', function () {
      applyValue(rangeEl.value);
    });
    numEl.addEventListener('change', function () {
      applyValue(numEl.value);
    });
  }

  function highlightActivePresets() {
    document.querySelectorAll('.preset-btn').forEach(function (btn) {
      var vMatch = Math.abs(Number(btn.dataset.voltage) - state.totalVoltage) < 0.15;
      var dMatch = Number(btn.dataset.discs) === state.discCount;
      btn.classList.toggle('active', vMatch && dMatch);
    });
    document.querySelectorAll('.ratio-preset-btn').forEach(function (btn) {
      var rMatch = Math.abs(Number(btn.dataset.ratio) - state.shuntRatio) < 0.005;
      btn.classList.toggle('active', rMatch);
    });
  }

  function exportCsv() {
    if (!state.lastResult) return;
    var r = state.lastResult;
    var lines = [
      'Mapping Voltage Gradient Across Suspension Insulators - 2D Simulation Export',
      'Disc Count (n),' + r.discCount + ',Applied Voltage (kV),' + r.totalVoltage + ',Capacitance Ratio (K),' + r.shuntRatio + ',String Efficiency (%),' + r.stringEfficiency.toFixed(4),
      '',
      'Disc #,Upper Node V_{i-1} (kV),Lower Node V_i (kV),Disc Voltage v_i (kV),Percentage (%),Uniform Ref (kV),Deviation (%)'
    ];
    r.discs.forEach(function (d) {
      lines.push([
        d.index,
        d.upperNode.toFixed(4),
        d.lowerNode.toFixed(4),
        d.voltage.toFixed(4),
        d.percentage.toFixed(4),
        d.uniformVoltage.toFixed(4),
        d.deviationPct.toFixed(2)
      ].join(','));
    });

    var blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = 'insulator_voltage_gradient_n' + r.discCount + '_K' + r.shuntRatio.toFixed(2) + '.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function executeAndRenderTests() {
    if (typeof globalScope.runInsulatorTests !== 'function') return;
    var report = globalScope.runInsulatorTests(solveInsulatorString);
    dom.testSummaryBanner.className = 'test-summary-banner ' + (report.failed === 0 ? 'pass' : 'fail');
    dom.testSummaryBanner.textContent =
      report.passed + ' / ' + report.total + ' Verification Checks Passed' +
      (report.failed === 0 ? ' — All mathematical conservation and analytical invariants hold.' : ' — Some checks failed.');

    dom.testResultsList.innerHTML = report.results.map(function (item) {
      return (
        '<div class="test-item ' + (item.passed ? 'pass' : 'fail') + '">' +
          '<div class="test-item-title">' + (item.passed ? 'PASS: ' : 'FAIL: ') + item.name + '</div>' +
          '<div class="test-item-detail">' + item.detail + '</div>' +
        '</div>'
      );
    }).join('');
  }

  // =========================================================================
  // VIRTUAL LABS NAVIGATION, QUIZZES & FEEDBACK
  // =========================================================================
  var SECTION_LABELS = {
    aim: 'Aim',
    theory: 'Theory',
    pretest: 'Pretest',
    procedure: 'Procedure',
    simulation: 'Simulation',
    posttest: 'Posttest',
    'results-table': 'Results Table',
    'academic-report': 'Academic Report',
    verification: 'Verification',
    references: 'References',
    feedback: 'Feedback'
  };

  function closeMobileSidebar() {
    if (dom.vlabSidebar) dom.vlabSidebar.classList.remove('open');
    if (dom.sidebarBackdrop) dom.sidebarBackdrop.classList.add('hidden');
    if (dom.sidebarToggleBtn) dom.sidebarToggleBtn.setAttribute('aria-expanded', 'false');
  }

  function openMobileSidebar() {
    if (dom.vlabSidebar) dom.vlabSidebar.classList.add('open');
    if (dom.sidebarBackdrop) dom.sidebarBackdrop.classList.remove('hidden');
    if (dom.sidebarToggleBtn) dom.sidebarToggleBtn.setAttribute('aria-expanded', 'true');
  }

  function switchSection(sectionId, opts) {
    if (!SECTION_LABELS[sectionId]) sectionId = 'aim';
    var options = opts || {};

    document.querySelectorAll('.vlab-section').forEach(function (sec) {
      sec.classList.toggle('active', sec.id === 'section-' + sectionId);
    });

    document.querySelectorAll('.vlab-nav-btn').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.section === sectionId);
    });

    if (dom.breadcrumbActive) {
      dom.breadcrumbActive.textContent = SECTION_LABELS[sectionId];
    }

    if (!options.skipHash && window.history && window.history.replaceState) {
      window.history.replaceState(null, '', '#' + sectionId);
    }

    closeMobileSidebar();

    if (!options.skipScroll) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Ensure Chart.js canvases render cleanly at full size when Simulation becomes visible
    if (sectionId === 'simulation') {
      requestAnimationFrame(function () {
        if (state.lastResult) {
          updateCharts(state.lastResult);
        }
      });
    }
  }

  var PRETEST_QUESTIONS = [
    {
      id: 'pre-1',
      question: '1. Why is the AC voltage distribution across a string of identical suspension insulator discs non-uniform?',
      options: [
        'Each disc has a different dielectric constant',
        'Stray shunt capacitance exists between each metal pin and the grounded tower',
        'Alternating current cannot flow through porcelain',
        'Tower cross-arms carry higher voltage than the phase conductor'
      ],
      answer: 1,
      explanation: 'Shunt capacitance C₁ between intermediate metal links and the grounded tower draws leakage charging current, increasing current and voltage drop toward the conductor.'
    },
    {
      id: 'pre-2',
      question: '2. In an ungraded n-disc suspension string (K > 0), which unit experiences the maximum voltage stress?',
      options: [
        'Disc 1 (closest to the tower cross-arm)',
        'The middle disc of the string',
        'Disc n (closest to the live line conductor)',
        'All discs experience identical voltage'
      ],
      answer: 2,
      explanation: 'Charging current accumulates from the tower end downward, so the bottom disc nearest the HV conductor carries the largest charging current and highest voltage.'
    },
    {
      id: 'pre-3',
      question: '3. If the shunt-to-self capacitance ratio K = C₁/C approaches zero, the string efficiency approaches:',
      options: ['0%', '50%', '75%', '100%'],
      answer: 3,
      explanation: 'When K = 0, no shunt current leaks to ground, so every disc carries equal voltage V/n and string efficiency equals 100%.'
    },
    {
      id: 'pre-4',
      question: '4. String efficiency (η) of an n-disc suspension insulator string is defined as:',
      options: [
        'V / (n × v_max) × 100%',
        '(n × v_max) / V × 100%',
        'v_min / v_max × 100%',
        'C₁ / C × 100%'
      ],
      answer: 0,
      explanation: 'String efficiency compares the actual string voltage V to n times the maximum disc voltage v_max (across the line-end disc).'
    },
    {
      id: 'pre-5',
      question: '5. In a 132 kV three-phase transmission line, a suspension insulator string normally supports:',
      options: [
        '132 kV line-to-line voltage',
        '132 / √3 ≈ 76.2 kV phase-to-ground voltage',
        '√3 × 132 ≈ 228.6 kV',
        'Half of the phase voltage'
      ],
      answer: 1,
      explanation: 'The insulator string connects the phase conductor to the grounded tower, so under balanced operation it withstands phase-to-ground voltage V_L / √3.'
    }
  ];

  var POSTTEST_QUESTIONS = [
    {
      id: 'post-1',
      question: '1. From the simulation sweep curve (η vs K), increasing K = C₁/C for a fixed number of discs causes string efficiency η to:',
      options: [
        'Increase linearly toward 100%',
        'Remain constant regardless of K',
        'Decrease monotonically as voltage concentrates on the line-end disc',
        'Become zero when K = 0.1'
      ],
      answer: 2,
      explanation: 'Larger K means stronger stray shunt leakage to the tower, amplifying stress on Disc n and lowering string efficiency.'
    },
    {
      id: 'post-2',
      question: '2. For any valid solution of the lumped-capacitance nodal model, what must the sum of all individual disc voltages (Σvᵢ) equal?',
      options: [
        'v₁ × n',
        'Zero',
        'The total applied string voltage V',
        'V / K'
      ],
      answer: 2,
      explanation: 'By Kirchhoff’s Voltage Law across the series string, Σ(V_i − V_{i−1}) = V_n − V_0 = V identically.'
    },
    {
      id: 'post-3',
      question: '3. When K > 0, adding more insulator discs to a string lowers the absolute kV on the bottom disc, while string efficiency η:',
      options: [
        'Increases toward 100%',
        'Decreases because a longer string adds more shunt paths to ground',
        'Always stays at 80%',
        'Doubles every time one disc is added'
      ],
      answer: 1,
      explanation: 'Longer strings introduce more intermediate nodes with shunt capacitance to ground, reducing overall string efficiency even though peak kV drops.'
    },
    {
      id: 'post-4',
      question: '4. Which engineering measure improves string efficiency by introducing compensating capacitance from intermediate pins to the HV conductor?',
      options: [
        'Installing a metallic grading (guard) ring at the conductor end',
        'Shortening the tower cross-arm',
        'Removing the bottom disc',
        'Decreasing conductor height above ground'
      ],
      answer: 0,
      explanation: 'A grading ring connected to the line conductor supplies compensating charging current to lower pins, equalizing the disc voltage gradient.'
    },
    {
      id: 'post-5',
      question: '5. In the verified 3-disc analytical case (V = 100 kV, K = 0.10), how do the disc voltages behave from tower end to line end?',
      options: [
        'v₁ > v₂ > v₃',
        'v₁ = v₂ = v₃ = 33.33 kV',
        'v₁ < v₂ < v₃ (29.33 kV, 32.26 kV, 38.42 kV)',
        'v₂ is the largest disc voltage'
      ],
      answer: 2,
      explanation: 'Solving v₁ = V/(3 + 4K + K²) gives v₁ = 29.33 kV, v₂ = 32.26 kV, and v₃ = 38.42 kV (η = 86.77%).'
    }
  ];

  function renderQuiz(container, questions, prefix) {
    if (!container) return;
    container.innerHTML = questions.map(function (q, qIdx) {
      var optsHtml = q.options.map(function (opt, oIdx) {
        return (
          '<label class="quiz-option">' +
            '<input type="radio" name="' + prefix + '-q' + qIdx + '" value="' + oIdx + '" />' +
            '<span>' + opt + '</span>' +
          '</label>'
        );
      }).join('');

      return (
        '<div class="quiz-card" id="' + prefix + '-card-' + qIdx + '">' +
          '<div class="quiz-question">' + q.question + '</div>' +
          '<div class="quiz-options">' + optsHtml + '</div>' +
          '<div class="quiz-feedback hidden" id="' + prefix + '-fb-' + qIdx + '"></div>' +
        '</div>'
      );
    }).join('');
  }

  function gradeQuiz(questions, prefix, scoreBanner) {
    var score = 0;
    var answered = 0;

    questions.forEach(function (q, qIdx) {
      var selected = document.querySelector('input[name="' + prefix + '-q' + qIdx + '"]:checked');
      var fb = document.getElementById(prefix + '-fb-' + qIdx);
      if (!fb) return;
      fb.classList.remove('hidden', 'correct', 'incorrect');

      if (!selected) {
        fb.classList.add('incorrect');
        fb.textContent = 'Not answered. Correct answer: ' + q.options[q.answer] + ' — ' + q.explanation;
        return;
      }

      answered++;
      var val = Number(selected.value);
      if (val === q.answer) {
        score++;
        fb.classList.add('correct');
        fb.textContent = 'Correct! ' + q.explanation;
      } else {
        fb.classList.add('incorrect');
        fb.textContent = 'Incorrect. Correct answer: ' + q.options[q.answer] + ' — ' + q.explanation;
      }
    });

    if (scoreBanner) {
      scoreBanner.classList.remove('hidden');
      scoreBanner.textContent =
        'Score: ' + score + ' / ' + questions.length +
        ' (' + answered + ' of ' + questions.length + ' questions answered).';
    }
  }

  function resetQuiz(container, questions, prefix, scoreBanner) {
    renderQuiz(container, questions, prefix);
    if (scoreBanner) {
      scoreBanner.classList.add('hidden');
      scoreBanner.textContent = '';
    }
  }

  function bindEvents() {
    // Virtual Labs Sidebar & Cross-section Navigation
    document.querySelectorAll('.vlab-nav-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchSection(btn.dataset.section);
      });
    });

    document.querySelectorAll('[data-goto-section]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        e.preventDefault();
        switchSection(el.dataset.gotoSection);
      });
    });

    if (dom.sidebarToggleBtn) {
      dom.sidebarToggleBtn.addEventListener('click', function () {
        if (dom.vlabSidebar && dom.vlabSidebar.classList.contains('open')) {
          closeMobileSidebar();
        } else {
          openMobileSidebar();
        }
      });
    }

    if (dom.sidebarBackdrop) {
      dom.sidebarBackdrop.addEventListener('click', closeMobileSidebar);
    }

    // Pretest & Posttest Handlers
    if (dom.pretestSubmitBtn) {
      dom.pretestSubmitBtn.addEventListener('click', function () {
        gradeQuiz(PRETEST_QUESTIONS, 'pre', dom.pretestScoreBanner);
      });
    }
    if (dom.pretestResetBtn) {
      dom.pretestResetBtn.addEventListener('click', function () {
        resetQuiz(dom.pretestContainer, PRETEST_QUESTIONS, 'pre', dom.pretestScoreBanner);
      });
    }
    if (dom.posttestSubmitBtn) {
      dom.posttestSubmitBtn.addEventListener('click', function () {
        gradeQuiz(POSTTEST_QUESTIONS, 'post', dom.posttestScoreBanner);
      });
    }
    if (dom.posttestResetBtn) {
      dom.posttestResetBtn.addEventListener('click', function () {
        resetQuiz(dom.posttestContainer, POSTTEST_QUESTIONS, 'post', dom.posttestScoreBanner);
      });
    }

    // Feedback Form Handler
    if (dom.feedbackForm) {
      dom.feedbackForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var nameVal = (document.getElementById('fb-name').value || '').trim();
        var instVal = (document.getElementById('fb-institution').value || '').trim();
        var simRating = document.getElementById('fb-sim-rating').value;
        var theoryRating = document.getElementById('fb-theory-rating').value;
        var commentsVal = (document.getElementById('fb-comments').value || '').trim();

        dom.feedbackStatus.classList.remove('hidden', 'success', 'error');
        if (!nameVal || !commentsVal) {
          dom.feedbackStatus.classList.add('error');
          dom.feedbackStatus.textContent = 'Please enter your name and observations before submitting feedback.';
          return;
        }

        dom.feedbackStatus.classList.add('success');
        dom.feedbackStatus.innerHTML =
          '<strong>Feedback Recorded Locally:</strong> Thank you, <strong>' + nameVal.replace(/</g, '&lt;') + '</strong>' +
          (instVal ? ' (' + instVal.replace(/</g, '&lt;') + ')' : '') +
          '. Schematic Rating: <strong>' + simRating + '</strong> | Theory Rating: <strong>' + theoryRating +
          '</strong>.<br><em>Note: This client-side Virtual Lab stores feedback in your current session without external transmission.</em>';
      });
    }
    if (dom.fbResetBtn && dom.feedbackStatus) {
      dom.fbResetBtn.addEventListener('click', function () {
        dom.feedbackStatus.classList.add('hidden');
      });
    }

    syncInputPair(dom.discRange, dom.discInput, 1, 15, true, function (val) {
      state.discCount = val;
      highlightActivePresets();
      runSimulation();
    });

    syncInputPair(dom.voltageRange, dom.voltageInput, 11, 440, false, function (val) {
      state.totalVoltage = val;
      highlightActivePresets();
      runSimulation();
    });

    syncInputPair(dom.ratioRange, dom.ratioInput, 0, 0.5, false, function (val) {
      state.shuntRatio = val;
      highlightActivePresets();
      runSimulation();
    });

    // Voltage system presets
    document.querySelectorAll('.preset-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.totalVoltage = Number(btn.dataset.voltage);
        state.discCount = Number(btn.dataset.discs);
        dom.voltageRange.value = state.totalVoltage;
        dom.voltageInput.value = state.totalVoltage;
        dom.discRange.value = state.discCount;
        dom.discInput.value = state.discCount;
        highlightActivePresets();
        runSimulation({ flash: true });
      });
    });

    // Capacitance ratio presets
    document.querySelectorAll('.ratio-preset-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.shuntRatio = Number(btn.dataset.ratio);
        dom.ratioRange.value = state.shuntRatio;
        dom.ratioInput.value = state.shuntRatio;
        highlightActivePresets();
        runSimulation({ flash: true });
      });
    });

    dom.materialSelect.addEventListener('change', function () {
      state.material = dom.materialSelect.value;
      if (state.lastResult) renderInsulatorSchematic2D(state.lastResult);
    });

    dom.heatmapToggle.addEventListener('change', function () {
      state.heatmap = dom.heatmapToggle.checked;
      if (state.lastResult) renderInsulatorSchematic2D(state.lastResult);
    });

    if (dom.shuntOverlayToggle) {
      dom.shuntOverlayToggle.addEventListener('change', function () {
        state.showShuntPaths = dom.shuntOverlayToggle.checked;
        if (state.lastResult) renderInsulatorSchematic2D(state.lastResult);
      });
    }

    // Action Buttons: Calculate, Reset, Compare
    dom.calculateBtn.addEventListener('click', function () {
      state.discCount = Math.max(1, Math.min(15, Math.round(Number(dom.discInput.value) || DEFAULTS.discCount)));
      state.totalVoltage = Math.max(11, Math.min(440, Number(dom.voltageInput.value) || DEFAULTS.totalVoltage));
      state.shuntRatio = Math.max(0, Math.min(0.5, Number(dom.ratioInput.value) || 0));
      dom.discRange.value = state.discCount;
      dom.discInput.value = state.discCount;
      dom.voltageRange.value = state.totalVoltage;
      dom.voltageInput.value = state.totalVoltage;
      dom.ratioRange.value = state.shuntRatio;
      dom.ratioInput.value = state.shuntRatio;
      highlightActivePresets();
      runSimulation({ flash: true });
    });

    dom.resetBtn.addEventListener('click', function () {
      state.discCount = DEFAULTS.discCount;
      state.totalVoltage = DEFAULTS.totalVoltage;
      state.shuntRatio = DEFAULTS.shuntRatio;
      state.material = DEFAULTS.material;
      state.heatmap = DEFAULTS.heatmap;
      state.showShuntPaths = DEFAULTS.showShuntPaths;
      state.compareMode = false;
      state.pinnedResult = null;
      state.selectedDiscIndex = null;

      dom.discRange.value = state.discCount;
      dom.discInput.value = state.discCount;
      dom.voltageRange.value = state.totalVoltage;
      dom.voltageInput.value = state.totalVoltage;
      dom.ratioRange.value = state.shuntRatio;
      dom.ratioInput.value = state.shuntRatio;
      dom.materialSelect.value = state.material;
      dom.heatmapToggle.checked = state.heatmap;
      if (dom.shuntOverlayToggle) dom.shuntOverlayToggle.checked = state.showShuntPaths;

      dom.compareBtn.classList.remove('active');
      dom.compareBtn.setAttribute('aria-pressed', 'false');
      dom.compareControls.classList.add('hidden');
      dom.clearBaselineBtn.classList.add('hidden');
      dom.pinnedLabel.textContent = '';

      highlightActivePresets();
      runSimulation({ flash: true });
    });

    dom.compareBtn.addEventListener('click', function () {
      state.compareMode = !state.compareMode;
      dom.compareBtn.classList.toggle('active', state.compareMode);
      dom.compareBtn.setAttribute('aria-pressed', String(state.compareMode));
      dom.compareControls.classList.toggle('hidden', !state.compareMode);
      runSimulation({ flash: true });
    });

    dom.pinBaselineBtn.addEventListener('click', function () {
      if (!state.lastResult) return;
      state.pinnedResult = JSON.parse(JSON.stringify(state.lastResult));
      dom.clearBaselineBtn.classList.remove('hidden');
      dom.pinnedLabel.textContent =
        'Pinned: n=' + state.pinnedResult.discCount + ', V=' + state.pinnedResult.totalVoltage +
        ' kV, K=' + state.pinnedResult.shuntRatio.toFixed(2) + ' (η=' + state.pinnedResult.stringEfficiency.toFixed(1) + '%)';
      runSimulation();
    });

    dom.clearBaselineBtn.addEventListener('click', function () {
      state.pinnedResult = null;
      dom.clearBaselineBtn.classList.add('hidden');
      dom.pinnedLabel.textContent = '';
      runSimulation();
    });

    // Unit Toggle (kV vs %)
    document.querySelectorAll('.unit-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('.unit-btn').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        state.unit = btn.dataset.unit;
        if (state.lastResult) updateCharts(state.lastResult);
      });
    });

    dom.exportCsvBtn.addEventListener('click', exportCsv);
    dom.runTestsBtn.addEventListener('click', executeAndRenderTests);
  }

  // =========================================================================
  // BOOTSTRAP
  // =========================================================================
  document.addEventListener('DOMContentLoaded', function () {
    renderQuiz(dom.pretestContainer, PRETEST_QUESTIONS, 'pre');
    renderQuiz(dom.posttestContainer, POSTTEST_QUESTIONS, 'post');
    bindEvents();
    highlightActivePresets();
    runSimulation();
    executeAndRenderTests();

    var initialHash = (window.location.hash || '').replace('#', '');
    if (SECTION_LABELS[initialHash]) {
      switchSection(initialHash, { skipScroll: true, skipHash: true });
    } else {
      switchSection('aim', { skipScroll: true, skipHash: true });
    }
  });
})(typeof window !== 'undefined' ? window : global);

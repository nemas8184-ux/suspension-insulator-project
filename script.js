/**
 * Official Virtual Labs Phase-3 Template Shell Controller (script.js)
 * Handles:
 *  - Exact 8-section sidebar navigation & breadcrumb updates
 *  - Responsive hamburger sidebar toggle
 *  - 10-question Pretest & 10-question Posttest (Submit, Score/10, Post-submit Explanations, Retake)
 *  - Student Feedback form validation & submission
 *  - Triggers `vlab:simulation-shown` so the interactive 2D SVG + Chart.js simulation resizes cleanly
 */

(function () {
  'use strict';

  var SECTIONS = {
    aim: 'Aim',
    theory: 'Theory',
    pretest: 'Pretest',
    procedure: 'Procedure',
    simulation: 'Simulation',
    posttest: 'Posttest',
    references: 'References',
    feedback: 'Feedback'
  };

  // =========================================================================
  // 10 PRETEST MCQs (Matched to experiment/pretest.json)
  // =========================================================================
  var PRETEST_DATA = [
    {
      question: '1. What dielectric materials are commonly used to manufacture suspension insulator discs?',
      options: {
        a: 'Glazed porcelain or toughened glass',
        b: 'Bare copper or aluminum',
        c: 'Soft vulcanized rubber',
        d: 'Cast iron and mild steel'
      },
      explanations: {
        a: 'Suspension insulator units use high-dielectric-strength glazed porcelain or toughened glass sheds.',
        b: 'Copper and aluminum are conductors, not insulating dielectrics.',
        c: 'Soft rubber degrades rapidly under outdoor HV weather conditions.',
        d: 'Cast iron and steel are used for cap-and-pin hardware, not the insulating disc body.'
      },
      correct: 'a'
    },
    {
      question: '2. In an overhead transmission tower, where is the top end (Node 0) of a suspension insulator string connected?',
      options: {
        a: 'Directly to the live phase conductor',
        b: 'To the grounded steel tower cross-arm',
        c: 'To the grading ring at the bottom',
        d: 'To the substation transformer neutral'
      },
      explanations: {
        a: 'The live conductor hangs from the bottom end (Node n) of the suspension string.',
        b: 'The top shackle attaches to the grounded tower cross-arm at V0 = 0 kV.',
        c: 'Grading rings are mounted near the bottom conductor end.',
        d: 'Each tower mechanically anchors its string via the grounded cross-arm.'
      },
      correct: 'b'
    },
    {
      question: '3. What forms the self-capacitance (C) of a single suspension insulator disc?',
      options: {
        a: 'Air clearance to the adjacent phase conductor',
        b: 'The metal cap and metal pin separated by the porcelain or glass dielectric',
        c: 'Mechanical wind tension along the span',
        d: 'Ionized corona sheath around the tower'
      },
      explanations: {
        a: 'Air gap to the tower forms stray shunt capacitance, not self-capacitance.',
        b: 'Each disc acts as a capacitor whose electrodes are its metal cap and pin separated by the insulating shell.',
        c: 'Wind tension is mechanical and does not form electrical capacitance.',
        d: 'Corona is an air ionization loss phenomenon.'
      },
      correct: 'b'
    },
    {
      question: '4. What is stray shunt capacitance (C₁) in a suspension insulator string?',
      options: {
        a: 'Capacitance between each intermediate metal link/pin and the grounded tower',
        b: 'Internal capacitance across a single porcelain shed',
        c: 'Mutual capacitance between two parallel transmission circuits',
        d: 'Winding capacitance of a step-up power transformer'
      },
      explanations: {
        a: 'Air between each intermediate metal pin and the nearby grounded steel tower creates stray shunt capacitance C₁.',
        b: 'Internal cap-to-pin capacitance is the disc self-capacitance C.',
        c: 'Parallel circuit coupling is line-to-line capacitance, not insulator pin-to-tower shunt capacitance.',
        d: 'Transformer winding capacitance is unrelated to the insulator string.'
      },
      correct: 'a'
    },
    {
      question: '5. In a balanced three-phase transmission line of line-to-line voltage VL, what RMS voltage is applied across a suspension string?',
      options: {
        a: 'VL (full line-to-line voltage)',
        b: '√3 × VL',
        c: 'VL / √3 (phase-to-ground voltage)',
        d: 'VL / 2'
      },
      explanations: {
        a: 'Line-to-line voltage exists between two phases, whereas the string connects one phase to ground.',
        b: 'Phase voltage is smaller than line voltage by a factor of √3.',
        c: 'Because the tower is grounded, the string supports the phase-to-ground voltage Vph = VL / √3.',
        d: 'Three-phase balanced systems relate line and phase voltage by √3, not 2.'
      },
      correct: 'c'
    },
    {
      question: '6. Under ideal conditions where stray shunt capacitance C₁ = 0, how does the applied voltage V divide across n identical discs?',
      options: {
        a: 'Concentrates entirely across Disc 1',
        b: 'Divides equally so every disc supports V / n',
        c: 'Concentrates entirely across Disc n',
        d: 'Becomes zero across the middle disc'
      },
      explanations: {
        a: 'With zero shunt leakage, Disc 1 carries the same current as all other discs.',
        b: 'When C₁ = 0, identical charging current flows through all discs of equal reactance Xc, giving equal voltage V / n.',
        c: 'Unequal stress on Disc n only happens when C₁ > 0.',
        d: 'Every disc shares equal voltage when C₁ = 0.'
      },
      correct: 'b'
    },
    {
      question: '7. In an ungraded suspension insulator string with K = C₁ / C > 0, which disc experiences the highest voltage stress?',
      options: {
        a: 'Disc 1 (nearest the tower cross-arm)',
        b: 'The middle disc in the string',
        c: 'Disc n (nearest the energized line conductor)',
        d: 'All discs experience identical voltage stress'
      },
      explanations: {
        a: 'Disc 1 carries the smallest charging current and lowest voltage.',
        b: 'Middle discs carry intermediate charging currents.',
        c: 'Charging current accumulates downward, so Disc n nearest the live conductor carries the largest current and highest voltage.',
        d: 'Uniform stress only occurs when K = 0.'
      },
      correct: 'c'
    },
    {
      question: '8. Why does the charging current increase progressively from the tower-end disc toward the conductor-end disc when C₁ > 0?',
      options: {
        a: 'Shunt capacitance C₁ at each intermediate pin draws leakage current toward ground, adding to lower-disc current',
        b: 'Porcelain resistance drops to zero near the conductor',
        c: 'AC supply frequency doubles along the string',
        d: 'Magnetic flux induces eddy currents inside the glass'
      },
      explanations: {
        a: 'By KCL, current leaving a lower disc must supply both the upper disc current and the shunt leakage current through C₁.',
        b: 'Porcelain remains an insulator along the entire string.',
        c: 'Power frequency is constant throughout the steady-state circuit.',
        d: 'Voltage grading in suspension strings is governed by electrostatic capacitive currents.'
      },
      correct: 'a'
    },
    {
      question: '9. How is string efficiency (η) defined for an n-disc string supporting total voltage V with maximum disc voltage vmax?',
      options: {
        a: '(n × vmax / V) × 100%',
        b: '[V / (n × vmax)] × 100%',
        c: '(vmin / vmax) × 100%',
        d: '(C₁ / C) × 100%'
      },
      explanations: {
        a: 'Inverting the ratio would exceed 100% for non-uniform strings.',
        b: 'String efficiency equals total string voltage V divided by (n times maximum disc voltage vmax), expressed as a percentage.',
        c: 'vmin / vmax is the inverse of the non-uniformity ratio, not string efficiency.',
        d: 'C₁ / C is the capacitance ratio K.'
      },
      correct: 'b'
    },
    {
      question: '10. What is the theoretical string efficiency when the capacitance ratio K = C₁ / C equals zero?',
      options: {
        a: '0%',
        b: '50%',
        c: '75%',
        d: '100%'
      },
      explanations: {
        a: '0% would imply zero string voltage.',
        b: '50% occurs only under significant non-uniformity.',
        c: '75% represents a partially non-uniform string.',
        d: 'At K = 0, vmax = V / n, so η = V / (n × V / n) × 100% = 100%.'
      },
      correct: 'd'
    }
  ];

  // =========================================================================
  // 10 POSTTEST MCQs (Different from Pretest; matched to experiment/posttest.json)
  // =========================================================================
  var POSTTEST_DATA = [
    {
      question: '1. Applying KCL at any intermediate junction node i (1 ≤ i ≤ n−1) in the lumped-capacitance string model yields which nodal equation?',
      options: {
        a: 'V(i−1) + (2 + K)V(i) + V(i+1) = 0',
        b: '−V(i−1) + (2 + K)V(i) − V(i+1) = 0',
        c: '−V(i−1) + K·V(i) − V(i+1) = 0',
        d: 'V(i) − V(i−1) = K·V'
      },
      explanations: {
        a: 'Neighboring potentials subtract from V(i), so off-diagonal terms carry minus signs.',
        b: 'From C(Vi − V(i−1)) + C(Vi − V(i+1)) + C₁·Vi = 0 and K = C₁/C, dividing by C gives −V(i−1) + (2+K)Vi − V(i+1) = 0.',
        c: 'The diagonal coefficient is (2 + K) because two self-capacitances and one shunt capacitance meet at node i.',
        d: 'V(i) − V(i−1) equals the disc voltage vi, not K·V.'
      },
      correct: 'b'
    },
    {
      question: '2. If nodal analysis gives adjacent node potentials V(i−1) = 20.94 kV and V(i) = 34.51 kV, what is the voltage drop across disc i?',
      options: {
        a: '55.45 kV',
        b: '13.57 kV',
        c: '27.73 kV',
        d: '1.65 kV'
      },
      explanations: {
        a: '55.45 kV incorrectly adds the two node potentials.',
        b: 'Individual disc voltage is the potential difference vi = Vi − V(i−1) = 34.51 − 20.94 = 13.57 kV.',
        c: '27.73 kV is the arithmetic average of the node potentials, not the difference.',
        d: '1.65 is the ratio of node potentials, not a voltage drop.'
      },
      correct: 'b'
    },
    {
      question: '3. According to Kirchhoff’s Voltage Law, what must the sum of all individual disc voltages (Σvi from 1 to n) always equal?',
      options: {
        a: 'n × v₁',
        b: 'V / K',
        c: 'Total applied string voltage V',
        d: 'Zero'
      },
      explanations: {
        a: 'n × v₁ is always less than V whenever K > 0.',
        b: 'The sum of series drops cannot depend inversely on K.',
        c: 'The telescoping sum Σ(Vi − V(i−1)) equals Vn − V0 = V − 0 = V identically.',
        d: 'The sum of disc voltages balances the applied source voltage V, not zero.'
      },
      correct: 'c'
    },
    {
      question: '4. When the capacitance ratio K is increased from 0.10 to 0.25 for a fixed 5-disc string, how does string efficiency behave?',
      options: {
        a: 'Increases toward 100%',
        b: 'Remains completely constant',
        c: 'Decreases because voltage stress concentrates further on the conductor-end disc',
        d: 'Doubles in value'
      },
      explanations: {
        a: 'Increasing K makes voltage sharing less uniform, reducing efficiency.',
        b: 'String efficiency strongly depends on K.',
        c: 'Higher K increases shunt leakage current, raising vn relative to V/n and lowering η.',
        d: 'Efficiency falls monotonically as K rises.'
      },
      correct: 'c'
    },
    {
      question: '5. For a 3-disc string at V = 100 kV with K = 0.10, nodal analysis yields v₁ = 29.33 kV, v₂ = 32.26 kV, and v₃ = 38.42 kV. What is the string efficiency?',
      options: {
        a: '100.00%',
        b: '86.77%',
        c: '76.34%',
        d: '63.55%'
      },
      explanations: {
        a: '100% applies only when K = 0.',
        b: 'η = [100 / (3 × 38.4164)] × 100% = 86.77%.',
        c: '76.34% uses an incorrect denominator.',
        d: '63.55% corresponds to the 5-disc K = 0.12 case, not the 3-disc K = 0.10 case.'
      },
      correct: 'b'
    },
    {
      question: '6. How does the cumulative node potential curve (V₀ to Vₙ) for K > 0 compare with the ideal uniform (K = 0) straight line?',
      options: {
        a: 'Bows downward at upper nodes and rises steeply near the conductor end',
        b: 'Remains flat at 0 kV until the last node',
        c: 'Oscillates above and below the uniform line',
        d: 'Lies strictly above the uniform line with decreasing slope'
      },
      explanations: {
        a: 'Because upper discs drop less than V/n and bottom discs drop much more, the potential profile curves upward sharply near Node n.',
        b: 'Intermediate nodes carry non-zero potentials whenever V > 0.',
        c: 'Capacitive divider node potentials increase monotonically without oscillation.',
        d: 'Slope (disc voltage) increases toward the conductor, so the curve stays below the linear line.'
      },
      correct: 'a'
    },
    {
      question: '7. Adding more discs to an ungraded string (with fixed K > 0) lowers absolute kV per disc, while overall string efficiency η:',
      options: {
        a: 'Increases steadily toward 100%',
        b: 'Decreases because a longer string introduces more shunt capacitance paths to ground',
        c: 'Always stays fixed at 80%',
        d: 'Becomes independent of K'
      },
      explanations: {
        a: 'Adding units reduces peak kV, not non-uniformity.',
        b: 'More discs create more intermediate nodes leaking current through C₁, lowering string efficiency.',
        c: 'Efficiency depends on both n and K.',
        d: 'Longer strings actually become more sensitive to K.'
      },
      correct: 'b'
    },
    {
      question: '8. Why does increasing the length of the steel tower cross-arm improve string efficiency?',
      options: {
        a: 'It increases stray capacitance C₁ to the tower',
        b: 'It increases air clearance from pins to the tower leg, reducing C₁ and K',
        c: 'It short-circuits Disc 1 to ground',
        d: 'It doubles the line-to-line voltage'
      },
      explanations: {
        a: 'Higher C₁ would worsen efficiency.',
        b: 'Greater separation reduces stray capacitance C₁ to the grounded tower, lowering K = C₁/C and flattening the voltage gradient.',
        c: 'Short-circuiting a disc would reduce insulation strength.',
        d: 'Cross-arm geometry does not change system voltage.'
      },
      correct: 'b'
    },
    {
      question: '9. How does a metallic grading (guard) ring around the bottom insulator unit equalize the voltage distribution?',
      options: {
        a: 'It grounds the conductor-end disc directly',
        b: 'It provides compensating capacitance to the live conductor to cancel shunt leakage currents',
        c: 'It reduces disc self-capacitance C to zero',
        d: 'It converts AC line voltage into DC'
      },
      explanations: {
        a: 'Grounding the bottom disc would cause a phase-to-ground fault.',
        b: 'The guard ring introduces pin-to-line capacitance that supplies charging current locally, offsetting pin-to-tower leakage.',
        c: 'Self-capacitance C remains unchanged.',
        d: 'A passive metallic ring does not rectify AC to DC.'
      },
      correct: 'b'
    },
    {
      question: '10. What is the principle behind capacitance grading of a suspension insulator string?',
      options: {
        a: 'Using discs of progressively larger self-capacitance C near the conductor end to reduce local reactance',
        b: 'Using smaller self-capacitance discs near the conductor end',
        c: 'Removing metal cap-and-pin links between units',
        d: 'Increasing shunt capacitance C₁ at the bottom pin'
      },
      explanations: {
        a: 'Higher capacitance near the line end lowers capacitive reactance Xc = 1/(ωC), reducing the voltage drop on lower units.',
        b: 'Smaller capacitance would increase reactance and worsen stress on the bottom unit.',
        c: 'Cap-and-pin links are required to mechanically connect the string.',
        d: 'Higher shunt capacitance worsens non-uniformity.'
      },
      correct: 'a'
    }
  ];

  // =========================================================================
  // SIDEBAR NAVIGATION, HAMBURGER MENU & BREADCRUMBS
  // =========================================================================
  var pageMain = null;
  var breadcrumbActive = null;
  var sidebarBackdrop = null;
  var hamburgerBtn = null;

  function isMobileViewport() {
    return window.innerWidth <= 960;
  }

  function closeMobileMenu() {
    if (pageMain) pageMain.classList.remove('mobile-open');
    if (sidebarBackdrop) sidebarBackdrop.classList.add('hidden');
  }

  function toggleSidebar() {
    if (!pageMain) return;
    if (isMobileViewport()) {
      var opening = !pageMain.classList.contains('mobile-open');
      pageMain.classList.toggle('mobile-open', opening);
      if (sidebarBackdrop) sidebarBackdrop.classList.toggle('hidden', !opening);
      if (hamburgerBtn) hamburgerBtn.setAttribute('aria-expanded', String(opening));
    } else {
      var collapsing = !pageMain.classList.contains('sidebar-collapsed');
      pageMain.classList.toggle('sidebar-collapsed', collapsing);
      if (hamburgerBtn) hamburgerBtn.setAttribute('aria-expanded', String(!collapsing));
      window.dispatchEvent(new Event('vlab:simulation-shown'));
    }
  }

  function switchSection(sectionId, opts) {
    if (!SECTIONS[sectionId]) sectionId = 'aim';
    var options = opts || {};

    document.querySelectorAll('.exp-section').forEach(function (sec) {
      sec.classList.toggle('active', sec.id === 'section-' + sectionId);
    });

    document.querySelectorAll('.side-menu-link').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.section === sectionId);
    });

    if (breadcrumbActive) {
      breadcrumbActive.textContent = SECTIONS[sectionId];
    }

    if (!options.skipHash && window.history && window.history.replaceState) {
      window.history.replaceState(null, '', '#' + sectionId);
    }

    closeMobileMenu();

    if (!options.skipScroll) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    if (sectionId === 'simulation') {
      window.dispatchEvent(new Event('vlab:simulation-shown'));
    }
  }

  // =========================================================================
  // 10-QUESTION QUIZ ENGINE (PRETEST & POSTTEST)
  // =========================================================================
  var OPTION_LETTERS = ['a', 'b', 'c', 'd'];

  function renderQuiz(containerId, questions, prefix) {
    var container = document.getElementById(containerId);
    if (!container) return;

    container.innerHTML = questions.map(function (q, qIdx) {
      var optionsHtml = OPTION_LETTERS.map(function (letter) {
        return (
          '<label class="quiz-opt-label">' +
            '<input type="radio" name="' + prefix + '-q' + qIdx + '" value="' + letter + '" />' +
            '<span><strong>(' + letter.toUpperCase() + ')</strong> ' + q.options[letter] + '</span>' +
          '</label>'
        );
      }).join('');

      return (
        '<div class="quiz-question-block" id="' + prefix + '-block-' + qIdx + '">' +
          '<div class="quiz-q-title">' + q.question + '</div>' +
          '<div class="quiz-options-list">' + optionsHtml + '</div>' +
          '<div class="quiz-explanation hidden" id="' + prefix + '-exp-' + qIdx + '"></div>' +
        '</div>'
      );
    }).join('');
  }

  function submitQuiz(questions, prefix, resultId, submitBtnId, retakeBtnId) {
    var score = 0;

    questions.forEach(function (q, qIdx) {
      var selected = document.querySelector('input[name="' + prefix + '-q' + qIdx + '"]:checked');
      var expBox = document.getElementById(prefix + '-exp-' + qIdx);
      var correctLetter = q.correct.toUpperCase();
      var correctText = q.options[q.correct];
      var radios = document.querySelectorAll('input[name="' + prefix + '-q' + qIdx + '"]');
      radios.forEach(function (r) { r.disabled = true; });

      if (!expBox) return;
      expBox.classList.remove('hidden', 'is-correct', 'is-wrong');

      if (selected && selected.value === q.correct) {
        score++;
        expBox.classList.add('is-correct');
        expBox.innerHTML =
          '<strong>Correct (' + correctLetter + '):</strong> ' + q.explanations[q.correct];
      } else {
        var chosenNote = selected
          ? 'Your answer: (' + selected.value.toUpperCase() + '). '
          : 'Not answered. ';
        expBox.classList.add('is-wrong');
        expBox.innerHTML =
          '<strong>Incorrect.</strong> ' + chosenNote +
          'Correct answer: <strong>(' + correctLetter + ') ' + correctText + '</strong> — ' +
          q.explanations[q.correct];
      }
    });

    var resultEl = document.getElementById(resultId);
    if (resultEl) {
      resultEl.classList.remove('hidden');
      resultEl.textContent = 'Score: ' + score + ' / ' + questions.length + ' (' + ((score / questions.length) * 100).toFixed(0) + '%)';
    }

    var submitBtn = document.getElementById(submitBtnId);
    var retakeBtn = document.getElementById(retakeBtnId);
    if (submitBtn) submitBtn.classList.add('hidden');
    if (retakeBtn) retakeBtn.classList.remove('hidden');
  }

  function retakeQuiz(containerId, questions, prefix, resultId, submitBtnId, retakeBtnId) {
    renderQuiz(containerId, questions, prefix);

    var resultEl = document.getElementById(resultId);
    if (resultEl) {
      resultEl.classList.add('hidden');
      resultEl.textContent = '';
    }

    var submitBtn = document.getElementById(submitBtnId);
    var retakeBtn = document.getElementById(retakeBtnId);
    if (submitBtn) submitBtn.classList.remove('hidden');
    if (retakeBtn) retakeBtn.classList.add('hidden');
  }

  // =========================================================================
  // INITIALIZATION
  // =========================================================================
  document.addEventListener('DOMContentLoaded', function () {
    pageMain = document.getElementById('vlabs-page-main');
    breadcrumbActive = document.getElementById('breadcrumb-active');
    sidebarBackdrop = document.getElementById('sidebar-backdrop');
    hamburgerBtn = document.getElementById('hamburger-btn');

    // Render 10-question Pretest & Posttest
    renderQuiz('pretest-questions', PRETEST_DATA, 'pre');
    renderQuiz('posttest-questions', POSTTEST_DATA, 'post');

    // Sidebar section links
    document.querySelectorAll('.side-menu-link').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchSection(btn.dataset.section);
      });
    });

    // Header / Breadcrumb links
    document.querySelectorAll('[data-goto-section]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        e.preventDefault();
        switchSection(el.dataset.gotoSection);
      });
    });

    if (hamburgerBtn) {
      hamburgerBtn.addEventListener('click', toggleSidebar);
    }
    if (sidebarBackdrop) {
      sidebarBackdrop.addEventListener('click', closeMobileMenu);
    }

    // Quiz Submit & Retake Buttons
    var preSubmit = document.getElementById('pretest-submit');
    var preRetake = document.getElementById('pretest-retake');
    if (preSubmit) {
      preSubmit.addEventListener('click', function () {
        submitQuiz(PRETEST_DATA, 'pre', 'pretest-result', 'pretest-submit', 'pretest-retake');
      });
    }
    if (preRetake) {
      preRetake.addEventListener('click', function () {
        retakeQuiz('pretest-questions', PRETEST_DATA, 'pre', 'pretest-result', 'pretest-submit', 'pretest-retake');
      });
    }

    var postSubmit = document.getElementById('posttest-submit');
    var postRetake = document.getElementById('posttest-retake');
    if (postSubmit) {
      postSubmit.addEventListener('click', function () {
        submitQuiz(POSTTEST_DATA, 'post', 'posttest-result', 'posttest-submit', 'posttest-retake');
      });
    }
    if (postRetake) {
      postRetake.addEventListener('click', function () {
        retakeQuiz('posttest-questions', POSTTEST_DATA, 'post', 'posttest-result', 'posttest-submit', 'posttest-retake');
      });
    }

    // Feedback Form
    var fbForm = document.getElementById('feedback-form');
    var fbMsg = document.getElementById('feedback-message');
    var fbClear = document.getElementById('fb-clear');
    if (fbForm && fbMsg) {
      fbForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var name = (document.getElementById('fb-name').value || '').trim();
        var email = (document.getElementById('fb-email').value || '').trim();
        var simRating = document.getElementById('fb-sim-rating').value;
        var contentRating = document.getElementById('fb-content-rating').value;
        var comments = (document.getElementById('fb-comments').value || '').trim();

        fbMsg.classList.remove('hidden', 'success', 'error');
        if (!name || !comments) {
          fbMsg.classList.add('error');
          fbMsg.textContent = 'Please enter your name and feedback comments before submitting.';
          return;
        }

        fbMsg.classList.add('success');
        fbMsg.innerHTML =
          '<strong>Feedback Submitted:</strong> Thank you, <strong>' + name.replace(/</g, '&lt;') + '</strong>' +
          (email ? ' (' + email.replace(/</g, '&lt;') + ')' : '') +
          '. Simulation: <strong>' + simRating + '</strong> | Content: <strong>' + contentRating + '</strong>.';
      });
    }
    if (fbClear && fbMsg) {
      fbClear.addEventListener('click', function () {
        fbMsg.classList.add('hidden');
      });
    }

    // Initial section from URL hash or default Aim
    var initialHash = (window.location.hash || '').replace('#', '');
    if (SECTIONS[initialHash]) {
      switchSection(initialHash, { skipScroll: true, skipHash: true });
    } else {
      switchSection('aim', { skipScroll: true, skipHash: true });
    }
  });
})();

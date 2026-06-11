/**
 * HueMatch — kuis.js
 * Quiz engine: loads questions from XML, renders UI,
 * handles answer selection, scoring, and feedback.
 */

/* ---------- State ---------- */
let kuisData = [];
let userAnswers = {};
let isSubmitted = false;

/* ---------- Init ---------- */

/**
 * Initialize the quiz by loading XML data.
 * @param {string} xmlUrl - Path to kuis.xml
 */
function initKuis(xmlUrl) {
  const loader = document.getElementById('kuis-loader');
  const area   = document.getElementById('kuis-area');

  loadKuisData(
    xmlUrl,
    (soalList) => {
      kuisData = soalList;
      // Hide loader, show area
      if (loader) loader.style.display = 'none';
      if (area) area.style.display = 'block';
      renderSoal();
    },
    (err) => {
      if (loader) {
        loader.innerHTML = `
          <div class="alert alert-danger shadow-sm border-0 rounded-4 p-4 text-center mx-auto" style="max-width: 600px;">
            <i class="fi fi-sr-triangle-warning fs-1 text-danger mb-3"></i>
            <h4 class="fw-bold">Gagal Memuat Soal</h4>
            <p class="mb-1">${err.message}</p>
            <small class="text-secondary">Jalankan melalui server lokal (misal: Live Server di VS Code).</small>
          </div>
        `;
      }
    }
  );
}

/* ---------- Render Questions ---------- */
function renderSoal() {
  const container = document.getElementById('questions-container');
  if (!container) return;

  let html = '';

  kuisData.forEach((soal, index) => {
    const num = index + 1;
    html += `
      <div class="card border-0 shadow-sm rounded-4 mb-4 p-4 bg-white" id="q-card-${soal.id}" data-id="${soal.id}">
        <div class="d-flex align-items-center gap-3 mb-4">
          <div class="d-flex align-items-center justify-content-center rounded-circle bg-primary text-white flex-shrink-0 fw-bold shadow-sm" style="width: 36px; height: 36px; font-size: 1.1rem;">${num}</div>
          <h5 class="m-0 fw-bold">${escapeHTMLKuis(soal.pertanyaan)}</h5>
        </div>

        <div class="options-group d-flex flex-column gap-2" role="group" aria-label="Pilihan jawaban soal ${num}">
    `;

    const optionLabels = { a: 'A', b: 'B', c: 'C', d: 'D' };

    Object.entries(soal.pilihan).forEach(([key, value]) => {
      html += `
        <label
          class="option-label"
          for="soal-${soal.id}-${key}"
          id="label-${soal.id}-${key}"
          onclick="selectOption('${soal.id}', '${key}', this)"
        >
          <input
            type="radio"
            name="soal-${soal.id}"
            id="soal-${soal.id}-${key}"
            value="${key}"
          />
          <div class="option-bullet" id="bullet-${soal.id}-${key}"></div>
          <span class="option-key">${optionLabels[key]}.</span>
          <span>${escapeHTMLKuis(value)}</span>
        </label>
      `;
    });

    html += `
        </div>

        <div class="alert mt-4 mb-0 d-none" id="expl-${soal.id}">
          <div class="d-flex gap-3 align-items-start">
            <span class="fs-4" id="expl-icon-${soal.id}"></span>
            <div id="expl-text-${soal.id}" class="small"></div>
          </div>
        </div>
      </div>
    `;
  });

  container.innerHTML = html;

  // Add keyboard accessibility support for the new labels
  document.querySelectorAll('.option-label').forEach(label => {
    label.setAttribute('tabindex', '0');
    label.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.click();
      }
    });
  });

  // Update progress display
  updateProgress();
}

/* ---------- Answer Selection ---------- */

/**
 * Called when user clicks an option label.
 * Prevents re-selecting after submit.
 */
function selectOption(soalId, key, clickedLabel) {
  if (isSubmitted) return;

  // Record answer
  const changed = userAnswers[soalId] !== key;
  userAnswers[soalId] = key;

  // Update visual state for all options in this question
  const card = document.getElementById(`q-card-${soalId}`);
  if (!card) return;

  card.querySelectorAll('.option-label').forEach(label => {
    label.classList.remove('selected');
    const input = label.querySelector('input[type="radio"]');
    if (input) input.checked = false;
  });

  clickedLabel.classList.add('selected');
  const radio = document.getElementById(`soal-${soalId}-${key}`);
  if (radio) radio.checked = true;

  // Update progress
  if (changed) updateProgress();
}

/* ---------- Progress Bar ---------- */
function updateProgress() {
  const total = kuisData.length;
  const answered = Object.keys(userAnswers).length;
  const pct = total > 0 ? (answered / total) * 100 : 0;

  const bar = document.getElementById('progressBar');
  const progText = document.getElementById('progress-text');
  const answText = document.getElementById('answered-text');

  if (bar) bar.style.width = pct + '%';
  if (progText) progText.textContent = `Soal 1–${total}`;
  if (answText) answText.textContent = `${answered} dari ${total} Terjawab`;
}

/* ---------- Submit ---------- */
function submitKuis() {
  if (isSubmitted) return;

  const total = kuisData.length;
  const answered = Object.keys(userAnswers).length;

  // Warn if not all answered
  if (answered < total) {
    const unanswered = total - answered;
    const confirm = window.confirm(
      `Masih ada ${unanswered} soal yang belum dijawab. Lanjutkan submit?`
    );
    if (!confirm) return;
  }

  isSubmitted = true;

  // Hide submit button
  const submitSection = document.getElementById('submit-section');
  if (submitSection) submitSection.style.display = 'none';

  // Calculate score
  let correct = 0;
  let wrong = 0;
  let skipped = 0;

  kuisData.forEach(soal => {
    const userAnswer = userAnswers[soal.id];
    if (!userAnswer) {
      skipped++;
      showExplanation(soal, null);
    } else if (userAnswer === soal.jawaban) {
      correct++;
      showExplanation(soal, true);
    } else {
      wrong++;
      showExplanation(soal, false);
    }
  });

  const score = Math.round((correct / total) * 100);

  // Show score card
  showScoreCard(score, correct, wrong, skipped, total);



  // Scroll to score
  setTimeout(() => {
    document.getElementById('scoreCard')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 300);
}

/* ---------- Feedback per Question ---------- */
function showExplanation(soal, isCorrect) {
  const card = document.getElementById(`q-card-${soal.id}`);
  const explBox = document.getElementById(`expl-${soal.id}`);
  const explText = document.getElementById(`expl-text-${soal.id}`);
  const explIcon = document.getElementById(`expl-icon-${soal.id}`);
  if (!card || !explBox) return;

  const userAns = userAnswers[soal.id];

  // Style all options
  card.querySelectorAll('.option-label').forEach(label => {
    const input = label.querySelector('input[type="radio"]');
    if (!input) return;
    const key = input.value;

    // Disable interaction
    label.style.pointerEvents = 'none';

    if (key === soal.jawaban) {
      label.classList.add('correct');
      const bullet = label.querySelector('.option-bullet');
      if (bullet) bullet.innerHTML = '✓';
    } else if (key === userAns && userAns !== soal.jawaban) {
      label.classList.add('incorrect');
      const bullet = label.querySelector('.option-bullet');
      if (bullet) bullet.innerHTML = '✗';
    }
  });

  // Show explanation
  if (isCorrect === null) {
    // Skipped
    explBox.className = 'alert alert-warning mt-4 mb-0 d-block border-0 shadow-sm';
    explIcon.innerHTML = '<i class="fi fi-sr-skip-forward text-warning"></i> ';
    explText.innerHTML = `<strong>Dilewat.</strong> Jawaban benar: <strong>${soal.jawaban.toUpperCase()}</strong>.<br>${escapeHTMLKuis(soal.penjelasan)}`;
  } else if (isCorrect) {
    explBox.className = 'alert alert-success mt-4 mb-0 d-block border-0 shadow-sm';
    explIcon.innerHTML = '<i class="fi fi-sr-check-circle text-success"></i> ';
    explText.innerHTML = escapeHTMLKuis(soal.penjelasan);
  } else {
    explBox.className = 'alert alert-danger mt-4 mb-0 d-block border-0 shadow-sm';
    explIcon.innerHTML = '<i class="fi fi-sr-cross-circle text-danger"></i> ';
    explText.innerHTML = `Jawaban Anda <strong>(${(userAns || '—').toUpperCase()})</strong> salah. Jawaban benar: <strong>${soal.jawaban.toUpperCase()}</strong>.<br>${escapeHTMLKuis(soal.penjelasan)}`;
  }
}

/* ---------- Score Card ---------- */
function showScoreCard(score, correct, wrong, skipped, total) {
  const card = document.getElementById('scoreCard');
  if (!card) return;

  // Determine icon class and message
  let iconHTML = '<i class="fi fi-sr-trophy-star"></i>';
  let message = '';

  if (score === 100) {
    iconHTML = '<i class="fi fi-sr-star"></i>';
    message = 'Sempurna! Anda menguasai semua materi teori warna dengan luar biasa. Master HueMatch!';
  } else if (score >= 80) {
    iconHTML = '<i class="fi fi-sr-party-horn"></i>';
    message = 'Hebat! Anda sudah memahami sebagian besar teori warna. Sedikit lagi menuju sempurna!';
  } else if (score >= 60) {
    iconHTML = '<i class="fi fi-sr-smile"></i>';
    message = 'Cukup baik! Anda sudah memiliki dasar yang kuat. Baca kembali materinya untuk hasil yang lebih maksimal.';
  } else if (score >= 40) {
    iconHTML = '<i class="fi fi-sr-book-alt"></i>';
    message = 'Terus semangat! Masih banyak hal tentang teori warna yang bisa Anda pelajari. Mari baca materinya kembali!';
  } else {
    iconHTML = '<i class="fi fi-sr-muscle"></i>';
    message = 'Jangan menyerah! Mulailah dengan membaca materi teori warna dari awal, lalu coba kuis ini lagi.';
  }

  document.getElementById('scoreEmoji').innerHTML = iconHTML;
  document.getElementById('scoreNumber').textContent = score;
  document.getElementById('correct-count').textContent = correct;
  document.getElementById('wrong-count').textContent = wrong;
  document.getElementById('skip-count').textContent = skipped;
  document.getElementById('score-message').textContent = message;

  card.classList.add('show');
}



/* ---------- Reset / Restart ---------- */
function ulangiKuis() {
  isSubmitted = false;
  userAnswers = {};

  // Hide score card and review
  const scoreCard = document.getElementById('scoreCard');
  const submitSection = document.getElementById('submit-section');

  if (scoreCard) scoreCard.classList.remove('show');
  if (submitSection) submitSection.style.display = 'block';

  // Re-render questions
  renderSoal();

  // Scroll back to top of quiz area
  document.getElementById('kuis-area')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ---------- Utility ---------- */
function escapeHTMLKuis(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

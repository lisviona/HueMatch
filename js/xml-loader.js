/**
 * HueMatch — xml-loader.js
 * Handles fetching and parsing XML data files for materi and kuis.
 * Uses native browser DOMParser — no external libraries needed.
 */

/**
 * Fetch and parse an XML file, then call a callback with the parsed Document.
 * @param {string} url - Path to the XML file.
 * @param {function} onSuccess - Called with the parsed XMLDocument.
 * @param {function} onError - Called on fetch or parse error.
 */
async function fetchXML(url, onSuccess, onError) {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    const text = await response.text();
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(text, 'text/xml');

    // Check for parse errors
    const parseError = xmlDoc.querySelector('parsererror');
    if (parseError) {
      throw new Error('XML Parse Error: ' + parseError.textContent);
    }

    onSuccess(xmlDoc);
  } catch (err) {
    console.error('[HueMatch XML Loader] Error:', err);
    if (typeof onError === 'function') onError(err);
  }
}

/**
 * Helper: Get trimmed text content of a child element.
 * @param {Element} parent - Parent element.
 * @param {string} tag - Tag name to find.
 * @returns {string}
 */
function xmlText(parent, tag) {
  const el = parent.querySelector(tag);
  return el ? el.textContent.trim() : '';
}

/* ============================================================
   MATERI LOADER
   Renders all materi sections from materi.xml into #materi-content
   ============================================================ */
function loadMateri(url, containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  fetchXML(
    url,
    (xmlDoc) => renderMateri(xmlDoc, container),
    (err) => {
      container.innerHTML = `
        <div class="container py-5">
          <div class="alert alert-danger shadow-sm border-0 rounded-4 p-4 text-center">
            <i class="fi fi-sr-triangle-warning fs-1 text-danger mb-3"></i>
            <h4 class="fw-bold">Gagal Memuat Materi</h4>
            <p class="mb-1">${err.message}</p>
            <small class="text-secondary">Pastikan website dijalankan melalui server lokal.</small>
          </div>
        </div>
      `;
    }
  );
}

function renderMateri(xmlDoc, container) {
  const sections = xmlDoc.querySelectorAll('section');
  let html = '';

  sections.forEach((section, index) => {
    const id = section.getAttribute('id') || '';
    const judul = xmlText(section, 'judul');
    const deskripsi = xmlText(section, 'deskripsi');
    const fakta = xmlText(section, 'fakta');

    // Map style classes to new neo-brutalist system
    const styles = {
      pengantar: { eyebrow: 'bg-primary bg-opacity-10 text-primary', textClass: 'text-primary', bgStyle: '', iconClass: 'fi fi-sr-book' },
      primer:    { eyebrow: 'bg-primary bg-opacity-10 text-primary', textClass: 'text-primary', bgStyle: 'border-top border-bottom bg-white bg-opacity-50', iconClass: 'fi fi-sr-circle' },
      sekunder:  { eyebrow: 'bg-primary bg-opacity-10 text-primary', textClass: 'text-primary', bgStyle: '', iconClass: 'fi fi-sr-palette' },
      tersier:   { eyebrow: 'bg-primary bg-opacity-10 text-primary', textClass: 'text-primary', bgStyle: 'border-top border-bottom bg-white bg-opacity-50', iconClass: 'fi fi-sr-rainbow' },
      rgbcmyk:   { eyebrow: 'bg-primary bg-opacity-10 text-primary', textClass: 'text-primary', bgStyle: '', iconClass: 'fi fi-sr-laptop' },
      suhu:      { eyebrow: 'bg-primary bg-opacity-10 text-primary', textClass: 'text-primary', bgStyle: 'border-top border-bottom bg-white bg-opacity-50', iconClass: 'fi fi-sr-thermometer-half' },
      harmoni:   { eyebrow: 'bg-primary bg-opacity-10 text-primary', textClass: 'text-primary', bgStyle: '', iconClass: 'fi fi-sr-star' },
    };
    const s = styles[id] || styles['pengantar'];

    html += `<section class="py-5 ${s.bgStyle}" id="section-${id}">`;
    html += `<div class="container">`;

    // Section header
    html += `
      <div class="text-center mb-5 animate-in">
        <span class="badge rounded-pill px-3 py-2 text-uppercase fw-bold mb-3 ${s.eyebrow}"><i class="${s.iconClass} me-1"></i> ${id.toUpperCase()}</span>
        <h2 class="display-6 fw-bold mb-3">
          ${escapeHTML(judul).replace(/\s(\S+)$/, ' <span class="' + s.textClass + '">$1</span>')}
        </h2>
        <p class="lead text-secondary mx-auto" style="max-width: 700px;">${escapeHTML(deskripsi)}</p>
        ${fakta ? `
          <div class="d-inline-flex align-items-start gap-2 py-2 px-4 mt-3 rounded-4 bg-primary bg-opacity-10 text-primary text-start" style="max-width: 600px;">
            <i class="fi fi-sr-bulb mt-1"></i>
            <span class="small fw-semibold"><strong>Fakta Unik:</strong> ${escapeHTML(fakta)}</span>
          </div>
        ` : ''}
      </div>
    `;

    // Render color swatches (warna items)
    const warnaItems = section.querySelectorAll('warna > item');
    if (warnaItems.length > 0) {
      html += renderColorSwatches(warnaItems, id);
    }

    // Render RGB vs CMYK
    const rgbcmykItems = section.querySelectorAll('rgbcmyk > item');
    if (rgbcmykItems.length > 0) {
      html += renderRgbCmykCards(rgbcmykItems);
    }

    // Render Suhu Warna
    const suhuItems = section.querySelectorAll('suhu > item');
    if (suhuItems.length > 0) {
      html += renderSuhuCards(suhuItems);
    }

    // Render harmoni combinations
    const kombinasiItems = section.querySelectorAll('kombinasi > item');
    if (kombinasiItems.length > 0) {
      html += renderHarmoniCards(kombinasiItems);
    }

    html += `</div></section>`;
  });

  container.innerHTML = html;

  // Trigger animations after render
  requestAnimationFrame(() => initAnimations());
}

function renderColorSwatches(items, sectionId) {
  const colClass = sectionId === 'tersier' ? 'col-6 col-md-4 col-lg-2' : 'col-md-4';
  let html = `<div class="row g-4 justify-content-center">`;

  items.forEach((item, i) => {
    const nama = xmlText(item, 'nama');
    const hex = xmlText(item, 'hex');
    const desc = xmlText(item, 'deskripsi');
    const campuran = xmlText(item, 'campuran');
    const simbolisme = xmlText(item, 'simbolisme');

    html += `
      <div class="${colClass} animate-in animate-delay-${(i % 4) + 1}">
        <div class="card border-0 shadow-sm rounded-4 h-100 overflow-hidden bg-white">
          <div class="d-flex align-items-end p-3" style="height: 100px; background:${escapeHTML(hex)};">
            <span class="badge bg-dark bg-opacity-75 font-monospace shadow-sm">${escapeHTML(hex)}</span>
          </div>
          <div class="card-body p-4">
            <h5 class="card-title fw-bold mb-2">${escapeHTML(nama)}</h5>
            ${campuran ? `<span class="badge bg-secondary bg-opacity-10 text-secondary fw-bold mb-3">= ${escapeHTML(campuran)}</span>` : ''}
            ${desc ? `<p class="card-text small text-secondary mb-0">${escapeHTML(desc)}</p>` : ''}
            ${simbolisme ? `<div class="small text-primary fw-bold d-block mt-3 pt-3 border-top"><i class="fi fi-sr-tag me-1"></i> ${escapeHTML(simbolisme)}</div>` : ''}
          </div>
        </div>
      </div>
    `;
  });

  html += `</div>`;
  return html;
}

function renderRgbCmykCards(items) {
  let html = `<div class="row g-4 justify-content-center mb-4">`;

  items.forEach((item, i) => {
    const nama = xmlText(item, 'nama');
    const desc = xmlText(item, 'deskripsi');
    const type = item.getAttribute('type') || '';

    let visual = '';
    if (type === 'rgb') {
      visual = `
        <div class="d-flex justify-content-center align-items-center mb-4 py-3 rounded-4 shadow-sm" style="background: #ffffff; border: 2px dashed #dee2e6; min-height: 190px;">
          <svg width="220" height="180" viewBox="0 0 220 180" class="w-auto" style="height: 160px; pointer-events: none;">
            <g style="isolation: isolate;">
              <rect x="40" y="22" width="140" height="134" rx="20" fill="#0f172a" />
              <circle cx="110" cy="70" r="40" fill="#ff3333" style="mix-blend-mode: screen; opacity: 0.95;" />
              <circle cx="88" cy="108" r="40" fill="#33ff33" style="mix-blend-mode: screen; opacity: 0.95;" />
              <circle cx="132" cy="108" r="40" fill="#3333ff" style="mix-blend-mode: screen; opacity: 0.95;" />
            </g>
            <text x="110" y="16" fill="#0f172a" font-size="10" font-weight="800" text-anchor="middle" letter-spacing="0.5">RED (Merah)</text>
            <text x="40" y="168" fill="#0f172a" font-size="10" font-weight="800" text-anchor="middle" letter-spacing="0.5">GREEN (Hijau)</text>
            <text x="180" y="168" fill="#0f172a" font-size="10" font-weight="800" text-anchor="middle" letter-spacing="0.5">BLUE (Biru)</text>
            <text x="110" y="98" fill="#ffffff" font-size="9" font-weight="700" text-anchor="middle">White</text>
          </svg>
        </div>
      `;
    } else {
      visual = `
        <div class="d-flex justify-content-center align-items-center mb-4 py-3 rounded-4 shadow-sm" style="background: #ffffff; border: 2px dashed #dee2e6; min-height: 190px;">
          <svg width="220" height="180" viewBox="0 0 220 180" class="w-auto" style="height: 160px; pointer-events: none;">
            <g style="isolation: isolate;">
              <circle cx="110" cy="70" r="40" fill="#00ffff" style="mix-blend-mode: multiply; opacity: 0.95;" />
              <circle cx="88" cy="108" r="40" fill="#ff00ff" style="mix-blend-mode: multiply; opacity: 0.95;" />
              <circle cx="132" cy="108" r="40" fill="#ffff00" style="mix-blend-mode: multiply; opacity: 0.95;" />
            </g>
            <text x="110" y="16" fill="#0f172a" font-size="10" font-weight="800" text-anchor="middle" letter-spacing="0.5">CYAN (Sian)</text>
            <text x="40" y="168" fill="#0f172a" font-size="10" font-weight="800" text-anchor="middle" letter-spacing="0.5">MAGENTA</text>
            <text x="180" y="168" fill="#0f172a" font-size="10" font-weight="800" text-anchor="middle" letter-spacing="0.5">YELLOW (Kuning)</text>
            <text x="110" y="98" fill="#000000" font-size="9" font-weight="700" text-anchor="middle">K (Black)</text>
          </svg>
        </div>
      `;
    }

    html += `
      <div class="col-md-6 animate-in animate-delay-${(i % 2) + 1}">
        <div class="card border-0 shadow-sm rounded-4 h-100 p-4 bg-white">
          <h5 class="fw-bold mb-3 d-flex align-items-center gap-2">
            <span class="badge bg-light p-2 rounded-3">
              <i class="fi ${type === 'rgb' ? 'fi-sr-laptop text-primary' : 'fi-sr-print text-success'}"></i>
            </span>
            ${escapeHTML(nama)}
          </h5>
          ${visual}
          <p class="small text-secondary mb-0 border-top pt-3 mt-auto">${escapeHTML(desc)}</p>
        </div>
      </div>
    `;
  });

  html += `</div>`;
  return html;
}

function renderSuhuCards(items) {
  let html = `<div class="row g-4 justify-content-center mb-4">`;

  items.forEach((item, i) => {
    const nama = xmlText(item, 'nama');
    const desc = xmlText(item, 'deskripsi');
    const type = item.getAttribute('type') || '';

    let gradient = '';
    let swatches = '';
    let icon = '';

    if (type === 'hot') {
      icon = 'fi-sr-flame text-danger';
      gradient = `conic-gradient(
        #ef4444 0deg 30deg,
        #f97316 30deg 60deg,
        #eab308 60deg 90deg,
        #84cc16 90deg 120deg,
        #cbd5e1 120deg 270deg,
        #d946ef 270deg 300deg,
        #ec4899 300deg 330deg,
        #f43f5e 330deg 360deg
      )`;
      swatches = `
        <div class="d-flex justify-content-center gap-2 mt-3 flex-wrap">
          <div class="d-flex align-items-center gap-2 bg-light px-3 py-1.5 rounded-pill border">
            <span class="rounded-circle border border-2 border-white shadow-sm" style="width: 16px; height: 16px; background: #FF2D2D; display: inline-block;"></span>
            <span class="small fw-bold text-secondary" style="font-size: 0.75rem;">Merah</span>
          </div>
          <div class="d-flex align-items-center gap-2 bg-light px-3 py-1.5 rounded-pill border">
            <span class="rounded-circle border border-2 border-white shadow-sm" style="width: 16px; height: 16px; background: #FF8C00; display: inline-block;"></span>
            <span class="small fw-bold text-secondary" style="font-size: 0.75rem;">Oranye</span>
          </div>
          <div class="d-flex align-items-center gap-2 bg-light px-3 py-1.5 rounded-pill border">
            <span class="rounded-circle border border-2 border-white shadow-sm" style="width: 16px; height: 16px; background: #FFD700; display: inline-block;"></span>
            <span class="small fw-bold text-secondary" style="font-size: 0.75rem;">Kuning</span>
          </div>
        </div>
      `;
    } else {
      icon = 'fi-sr-snowflake text-primary';
      gradient = `conic-gradient(
        #cbd5e1 0deg 120deg,
        #22c55e 120deg 150deg,
        #06b6d4 150deg 180deg,
        #3b82f6 180deg 210deg,
        #6366f1 210deg 240deg,
        #8b5cf6 240deg 270deg,
        #cbd5e1 270deg 360deg
      )`;
      swatches = `
        <div class="d-flex justify-content-center gap-2 mt-3 flex-wrap">
          <div class="d-flex align-items-center gap-2 bg-light px-3 py-1.5 rounded-pill border">
            <span class="rounded-circle border border-2 border-white shadow-sm" style="width: 16px; height: 16px; background: #1E90FF; display: inline-block;"></span>
            <span class="small fw-bold text-secondary" style="font-size: 0.75rem;">Biru</span>
          </div>
          <div class="d-flex align-items-center gap-2 bg-light px-3 py-1.5 rounded-pill border">
            <span class="rounded-circle border border-2 border-white shadow-sm" style="width: 16px; height: 16px; background: #32CD32; display: inline-block;"></span>
            <span class="small fw-bold text-secondary" style="font-size: 0.75rem;">Hijau</span>
          </div>
          <div class="d-flex align-items-center gap-2 bg-light px-3 py-1.5 rounded-pill border">
            <span class="rounded-circle border border-2 border-white shadow-sm" style="width: 16px; height: 16px; background: #8B00FF; display: inline-block;"></span>
            <span class="small fw-bold text-secondary" style="font-size: 0.75rem;">Ungu</span>
          </div>
        </div>
      `;
    }

    html += `
      <div class="col-md-6 animate-in animate-delay-${(i % 2) + 1}">
        <div class="card border-0 shadow-sm rounded-4 h-100 p-4 bg-white">
          <h5 class="fw-bold mb-3 d-flex align-items-center gap-2">
            <span class="badge bg-light p-2 rounded-3">
              <i class="fi ${icon}"></i>
            </span>
            ${escapeHTML(nama)}
          </h5>
          <div class="d-flex justify-content-center mb-3">
            <div class="position-relative" style="width: 130px; height: 130px;">
              <div class="rounded-circle w-100 h-100 shadow-sm" style="background: ${gradient}; box-shadow: inset 0 0 0 2px #fff, 0 4px 8px rgba(0,0,0,0.1); transform: rotate(-15deg);"></div>
              <div class="position-absolute bg-white rounded-circle border" style="width: 44px; height: 44px; top: 43px; left: 43px; box-shadow: inset 0 2px 4px rgba(0,0,0,0.05);"></div>
            </div>
          </div>
          ${swatches}
          <p class="small text-secondary mb-0 border-top pt-3 mt-3">${escapeHTML(desc)}</p>
        </div>
      </div>
    `;
  });

  html += `</div>`;
  return html;
}

function renderHarmoniCards(items) {
  const getHarmonySVG = (type) => {
    const cx = 40, cy = 40, r = 26;
    const dot = (deg) => {
      const rad = (deg - 90) * Math.PI / 180;
      const x = cx + r * Math.cos(rad);
      const y = cy + r * Math.sin(rad);
      return `<circle cx="${x}" cy="${y}" r="3.5" fill="white" stroke="#212529" stroke-width="2"/>`;
    };
    const line = (deg1, deg2) => {
      const r1 = (deg1 - 90) * Math.PI / 180;
      const x1 = cx + r * Math.cos(r1);
      const y1 = cy + r * Math.sin(r1);
      const r2 = (deg2 - 90) * Math.PI / 180;
      const x2 = cx + r * Math.cos(r2);
      const y2 = cy + r * Math.sin(r2);
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#212529" stroke-width="2"/>`;
    };
    const centerDot = `<circle cx="40" cy="40" r="3.5" fill="white" stroke="#212529" stroke-width="2"/>`;
    const lineToCenter = (deg) => {
      const rad = (deg - 90) * Math.PI / 180;
      const x = cx + r * Math.cos(rad);
      const y = cy + r * Math.sin(rad);
      return `<line x1="40" y1="40" x2="${x}" y2="${y}" stroke="#212529" stroke-width="2"/>`;
    };
    
    let shapes = '';
    if (type.includes('komplementer') && !type.includes('split')) {
      shapes = lineToCenter(0) + lineToCenter(180) + centerDot + dot(0) + dot(180);
    } else if (type.includes('split')) {
      shapes = lineToCenter(0) + lineToCenter(150) + lineToCenter(210) + line(150, 210) + centerDot + dot(0) + dot(150) + dot(210);
    } else if (type.includes('analog')) {
      shapes = line(330, 0) + line(0, 30) + lineToCenter(0) + centerDot + dot(0) + dot(30) + dot(330);
    } else if (type.includes('triadik')) {
      shapes = line(0, 120) + line(120, 240) + line(240, 0) + dot(0) + dot(120) + dot(240);
    } else if (type.includes('tetradik') || type.includes('ganda')) {
      shapes = line(0, 90) + line(90, 180) + line(180, 270) + line(270, 0) + dot(0) + dot(90) + dot(180) + dot(270);
    } else if (type.includes('monokromatik')) {
      shapes = `<line x1="40" y1="40" x2="40" y2="14" stroke="#212529" stroke-width="2"/><circle cx="40" cy="40" r="3.5" fill="white" stroke="#212529" stroke-width="2"/><circle cx="40" cy="27" r="3.5" fill="white" stroke="#212529" stroke-width="2"/><circle cx="40" cy="14" r="3.5" fill="white" stroke="#212529" stroke-width="2"/>`;
    } else {
      shapes = lineToCenter(0) + centerDot + dot(0);
    }
  
    return `<svg width="80" height="80" class="position-absolute top-0 start-0" style="pointer-events:none; filter: drop-shadow(0 2px 3px rgba(0,0,0,0.4));"><g transform="rotate(15, 40, 40)">${shapes}</g></svg>`;
  };

  let html = `<div class="row g-4 justify-content-center">`;

  items.forEach((item, i) => {
    const nama = xmlText(item, 'nama');
    const desc = xmlText(item, 'deskripsi');
    const warna1 = xmlText(item, 'warna1');
    const warna2 = xmlText(item, 'warna2');

    html += `
      <div class="col-md-6 col-lg-5 animate-in animate-delay-${(i % 4) + 1}">
        <div class="card border-0 shadow-sm rounded-4 h-100 p-4 bg-white">
          <div class="d-flex align-items-center gap-4 mb-3">
            <div class="position-relative" style="width: 80px; height: 80px; flex-shrink: 0;">
              <div class="roda-warna w-100 h-100 rounded-circle" style="animation: none; box-shadow: inset 0 0 0 2px #fff, 0 4px 6px -1px rgba(0,0,0,0.1);"></div>
              ${getHarmonySVG(nama.toLowerCase())}
            </div>
            <div>
              <h5 class="fw-bold mb-2">${escapeHTML(nama)}</h5>
              <div class="d-flex gap-2">
                ${warna1 ? `<div class="rounded-circle shadow-sm border border-2 border-white" style="width:28px; height:28px; background:${escapeHTML(warna1)};"></div>` : ''}
                ${warna2 ? `<div class="rounded-circle shadow-sm border border-2 border-white" style="width:28px; height:28px; background:${escapeHTML(warna2)};"></div>` : ''}
                ${warna1 && warna2 ? `
                  <div class="rounded-circle shadow-sm border border-2 border-white" style="width:28px; height:28px; background:linear-gradient(135deg,${escapeHTML(warna1)},${escapeHTML(warna2)});"></div>
                ` : ''}
              </div>
            </div>
          </div>
          <p class="small text-secondary mb-0 border-top pt-3">${escapeHTML(desc)}</p>
        </div>
      </div>
    `;
  });

  html += `</div>`;
  return html;
}

/* ============================================================
   KUIS LOADER
   Parses kuis.xml and returns array of question objects.
   ============================================================ */
function loadKuisData(url, onSuccess, onError) {
  fetchXML(
    url,
    (xmlDoc) => {
      const soalElements = xmlDoc.querySelectorAll('soal > item');
      const soalList = [];

      soalElements.forEach(item => {
        const id = item.getAttribute('id');
        const pertanyaan = xmlText(item, 'pertanyaan');
        const jawaban = xmlText(item, 'jawaban').toLowerCase();
        const penjelasan = xmlText(item, 'penjelasan');

        const pilihan = {};
        const pilihanEl = item.querySelector('pilihan');
        if (pilihanEl) {
          ['a', 'b', 'c', 'd'].forEach(key => {
            const el = pilihanEl.querySelector(key);
            if (el) pilihan[key] = el.textContent.trim();
          });
        }

        soalList.push({ id, pertanyaan, pilihan, jawaban, penjelasan });
      });

      onSuccess(soalList);
    },
    onError
  );
}

/* ============================================================
   Utility: Escape HTML to prevent XSS
   ============================================================ */
function escapeHTML(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

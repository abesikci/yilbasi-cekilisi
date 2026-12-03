import './style.css';
import { SECRET_SANTA_CONFIG } from './config.js';
import { createDeterministicAssignments } from './draw.js';
import { launchFestiveConfetti } from './confetti.js';

const STORAGE_KEY = 'secret_santa_locked_user';

const appEl = document.getElementById('app');
const confettiCanvas = document.getElementById('confetti-canvas');

let assignments = null;
let configError = '';

try {
  assignments = createDeterministicAssignments(
    SECRET_SANTA_CONFIG.participants,
    SECRET_SANTA_CONFIG.seed,
    SECRET_SANTA_CONFIG.exclusions
  );
} catch (err) {
  configError = err instanceof Error ? err.message : 'Çekiliş yapılandırması geçersiz.';
}

let stopConfetti = null;
let activeModalCleanup = null;

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getLockedUser() {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function setLockedUser(name) {
  try {
    window.localStorage.setItem(STORAGE_KEY, name);
  } catch {
    // Depolama erişimi kısıtlıysa sessizce devam et
  }
}

function clearLockedUser() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Depolama erişimi kısıtlıysa sessizce devam et
  }
}

function triggerConfetti() {
  if (stopConfetti) {
    stopConfetti();
    stopConfetti = null;
  }
  stopConfetti = launchFestiveConfetti(confettiCanvas);
}

function clearConfetti() {
  if (stopConfetti) {
    stopConfetti();
    stopConfetti = null;
  }
}

function closeModal() {
  if (activeModalCleanup) {
    activeModalCleanup();
    activeModalCleanup = null;
  }
}

/**
 * Erişilebilir yılbaşı temalı onay modalı açar.
 */
function openConfirmModal({
  eyebrow,
  title,
  message,
  confirmLabel,
  confirmVariant = 'btn--crimson',
  cancelLabel = 'Vazgeç',
  onConfirm,
}) {
  closeModal();

  const previouslyFocused = document.activeElement;
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `
    <div
      class="modal-dialog"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      aria-describedby="modal-desc"
    >
      <div class="modal-icon" aria-hidden="true">🎄</div>
      <p class="eyebrow">${escapeHtml(eyebrow)}</p>
      <h2 id="modal-title" class="modal-title">${escapeHtml(title)}</h2>
      <p id="modal-desc" class="modal-desc">${escapeHtml(message)}</p>
      <div class="modal-actions">
        <button type="button" class="btn btn--ghost" id="modal-cancel-btn">
          ${escapeHtml(cancelLabel)}
        </button>
        <button type="button" class="btn ${escapeHtml(confirmVariant)}" id="modal-confirm-btn">
          ${escapeHtml(confirmLabel)}
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(backdrop);

  const confirmBtn = backdrop.querySelector('#modal-confirm-btn');
  const cancelBtn = backdrop.querySelector('#modal-cancel-btn');

  function handleKeyDown(e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeModal();
    }
  }

  function handleBackdropClick(e) {
    if (e.target === backdrop) {
      closeModal();
    }
  }

  confirmBtn?.addEventListener('click', () => {
    closeModal();
    onConfirm();
  });
  cancelBtn?.addEventListener('click', closeModal);
  backdrop.addEventListener('click', handleBackdropClick);
  document.addEventListener('keydown', handleKeyDown);

  activeModalCleanup = () => {
    document.removeEventListener('keydown', handleKeyDown);
    backdrop.removeEventListener('click', handleBackdropClick);
    backdrop.remove();
    if (previouslyFocused instanceof HTMLElement) {
      previouslyFocused.focus();
    }
  };

  requestAnimationFrame(() => {
    confirmBtn?.focus();
  });
}

function renderSelectionView() {
  clearConfetti();
  closeModal();

  const cardsHtml = SECRET_SANTA_CONFIG.participants
    .map((name, idx) => {
      const initial = name.trim().charAt(0).toLocaleUpperCase('tr-TR') || String(idx + 1);
      return `
        <button
          type="button"
          class="participant-card"
          data-name="${escapeHtml(name)}"
        >
          <span class="avatar-badge" aria-hidden="true">${escapeHtml(initial)}</span>
          <span class="participant-card__body">
            <span class="participant-card__name">${escapeHtml(name)}</span>
            <span class="participant-card__hint">Sonucunu görmek için tıkla</span>
          </span>
          <span class="participant-card__arrow" aria-hidden="true">→</span>
        </button>
      `;
    })
    .join('');

  appEl.innerHTML = `
    <main class="container container--narrow">
      <header class="hero">
        <div class="hero__badge" aria-hidden="true">🎄 Secret Santa • 2026</div>
        <h1 class="hero__title">${escapeHtml(SECRET_SANTA_CONFIG.title)}</h1>
        <p class="hero__subtitle">${escapeHtml(SECRET_SANTA_CONFIG.subtitle)}</p>
      </header>

      <section class="card" aria-labelledby="select-title">
        <div class="section-header">
          <div>
            <h2 id="select-title" class="section-title">Katılımcını Seç</h2>
            <p class="section-desc">
              Kendi ismine dokun; onayladığında bu cihaz yalnızca senin sonucunu gösterecektir.
            </p>
          </div>
        </div>

        <div class="choices-grid">
          ${cardsHtml}
        </div>
      </section>

      <footer class="footer-note">
        Eşleştirmeler gizli tutulur; başkasının sürprizini bozmamak için yalnızca kendi kartını seç.
      </footer>
    </main>
  `;

  appEl.querySelectorAll('.participant-card').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const selectedName = e.currentTarget.dataset.name;
      if (!selectedName || !assignments?.has(selectedName)) return;

      openConfirmModal({
        eyebrow: 'Kimlik Onayı',
        title: `Sen ${selectedName} misin?`,
        message: `Sen ${selectedName} misin? Onayladığında bu cihaz sadece senin sonucunu gösterecek şekilde kilitlenecektir.`,
        confirmLabel: 'Evet, Benim',
        cancelLabel: 'Vazgeç',
        onConfirm: () => {
          setLockedUser(selectedName);
          renderResultView(selectedName);
        },
      });
    });
  });
}

function renderResultView(giver) {
  closeModal();
  const receiver = assignments?.get(giver);

  if (!giver || !receiver) {
    clearLockedUser();
    renderSelectionView();
    return;
  }

  const noteHtml = SECRET_SANTA_CONFIG.eventNote?.trim()
    ? `
      <div class="result-note">
        <span class="result-note__label">Etkinlik Notu</span>
        <p class="result-note__text">${escapeHtml(SECRET_SANTA_CONFIG.eventNote.trim())}</p>
      </div>
    `
    : '';

  appEl.innerHTML = `
    <main class="container container--narrow">
      <section class="card card--result" aria-labelledby="result-title">
        <div class="card-glow" aria-hidden="true"></div>
        <div class="ornament-badge" aria-hidden="true">🎁</div>
        <p class="eyebrow">Secret Santa • Yılbaşı Çekilişi</p>

        <h1 id="result-title" class="title">
          Merhaba <span class="giver-highlight">${escapeHtml(giver)}</span>!
        </h1>
        <p class="subtitle">
          Bu cihaz artık senin için kilitli. Yeni yıl sürprizin aşağıda:
        </p>

        <div class="reveal-box" aria-live="polite">
          <span class="reveal-box__kicker">Bu yıl hediye alacağın şanslı kişi:</span>
          <strong class="reveal-box__name">${escapeHtml(receiver)}</strong>
          <span class="reveal-box__sparkle" aria-hidden="true">✦ Mutlu Yıllar ✦</span>
        </div>

        ${noteHtml}

        <p class="privacy-hint">
          <span aria-hidden="true">🔒</span>
          Sayfayı yenilesen bile bu cihazda sadece senin sonucun gösterilir.
        </p>

        <div class="actions-center">
          <button type="button" class="btn btn--gold" id="replay-confetti">
            🎉 Konfetileri Tekrar Patlat
          </button>
        </div>
      </section>
    </main>
  `;

  document.getElementById('replay-confetti')?.addEventListener('click', triggerConfetti);

  requestAnimationFrame(() => {
    triggerConfetti();
  });
}

function initApp() {
  if (configError || !assignments) {
    appEl.innerHTML = `
      <main class="container container--narrow">
        <section class="card card--result" role="alert">
          <div class="ornament-badge" aria-hidden="true">✦</div>
          <p class="eyebrow">Secret Santa • Yapılandırma Hatası</p>
          <h1 class="title">Geçerli Eşleşme Oluşturulamadı</h1>
          <p class="subtitle">${escapeHtml(configError)}</p>
        </section>
      </main>
    `;
    return;
  }

  const lockedUser = getLockedUser();
  if (lockedUser && assignments.has(lockedUser)) {
    renderResultView(lockedUser);
    return;
  }

  if (lockedUser && !assignments.has(lockedUser)) {
    clearLockedUser();
  }

  renderSelectionView();
}

initApp();

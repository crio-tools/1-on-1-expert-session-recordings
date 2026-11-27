
let recordings = [];
const grid = document.getElementById('recordingGrid');
const programFilter = document.getElementById('programFilter');
const expertFilter = document.getElementById('expertFilter');
const searchInput = document.getElementById('searchInput');
const resetButton = document.getElementById('resetButton');
const visibleCount = document.getElementById('visibleCount');
const emptyState = document.getElementById('emptyState');

const modal = document.getElementById('videoModal');
const modalVideo = document.getElementById('modalVideo');
const modalTitle = document.getElementById('modalTitle');
const modalMeta = document.getElementById('modalMeta');
const openRecording = document.getElementById('openRecording');

function optionList(values, preferredOrder = []) {
  const uniqueValues = [...new Set(values)];
  const priority = new Map(preferredOrder.map((name, index) => [name, index]));

  return uniqueValues.sort((a, b) => {
    const aPriority = priority.has(a) ? priority.get(a) : Number.MAX_SAFE_INTEGER;
    const bPriority = priority.has(b) ? priority.get(b) : Number.MAX_SAFE_INTEGER;

    if (aPriority !== bPriority) return aPriority - bPriority;
    return a.localeCompare(b);
  });
}

function addOptions(select, values, preferredOrder = []) {
  optionList(values, preferredOrder).forEach(value => {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = value;
    select.appendChild(option);
  });
}

function render() {
  const program = programFilter.value;
  const expert = expertFilter.value;
  const query = searchInput.value.trim().toLowerCase();

  const filtered = recordings.filter(item => {
    const matchesProgram = !program || item.program === program;
    const matchesExpert = !expert || item.expert === expert;
    const haystack = `${item.program} ${item.expert} ${item.date}`.toLowerCase();
    const matchesSearch = !query || haystack.includes(query);
    return matchesProgram && matchesExpert && matchesSearch;
  });

  visibleCount.textContent = filtered.length;
  grid.innerHTML = '';
  emptyState.hidden = filtered.length !== 0;

  filtered.forEach(item => {
    const card = document.createElement('article');
    card.className = 'recording-card';
    card.innerHTML = `
      <div class="card-accent"></div>
      <div class="card-body">
        <span class="card-index">${String(item.id).padStart(2, '0')}</span>
        <h2 class="card-title">${escapeHtml(item.expert)} · Expert Session</h2>
        <p class="card-program">${escapeHtml(item.program)}</p>
        ${item.date ? `<p class="card-date">${escapeHtml(item.date)}</p>` : ''}
        <div class="card-actions">
          <button class="watch-button" type="button">Watch recording</button>
          <a class="external-button" href="${item.recording}" target="_blank" rel="noopener noreferrer">Open ↗</a>
        </div>
      </div>`;
    card.querySelector('.watch-button').addEventListener('click', () => openModal(item));
    grid.appendChild(card);
  });
}

function openModal(item) {
  modalTitle.textContent = `${item.expert} · Expert Session`;
  modalMeta.textContent = [item.program, item.date].filter(Boolean).join(' · ');
  modalVideo.src = item.recording;
  openRecording.href = item.recording;
  modal.hidden = false;
  document.body.style.overflow = 'hidden';
  modalVideo.play().catch(() => {});
}

function closeModal() {
  modalVideo.pause();
  modalVideo.removeAttribute('src');
  modalVideo.load();
  modal.hidden = true;
  document.body.style.overflow = '';
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

[programFilter, expertFilter].forEach(el => el.addEventListener('change', render));
searchInput.addEventListener('input', render);
resetButton.addEventListener('click', () => {
  programFilter.value = '';
  expertFilter.value = '';
  searchInput.value = '';
  render();
});

document.querySelectorAll('[data-close-modal]').forEach(el => el.addEventListener('click', closeModal));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !modal.hidden) closeModal();
});

fetch('./recordings.json')
  .then(response => {
    if (!response.ok) throw new Error('Unable to load recordings');
    return response.json();
  })
  .then(data => {
    recordings = data;
    addOptions(programFilter, recordings.map(item => item.program));
    addOptions(
      expertFilter,
      recordings.map(item => item.expert),
      ['Krishna', 'Kiran', 'Atri', 'Shivam']
    );
    render();
  })
  .catch(error => {
    console.error(error);
    emptyState.hidden = false;
    emptyState.querySelector('h2').textContent = 'Unable to load recordings';
    emptyState.querySelector('p').textContent = 'Please refresh the page or try again later.';
  });
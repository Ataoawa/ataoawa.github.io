(() => {
  const form = document.getElementById('letterForm');
  const textarea = document.getElementById('letterMessage');
  const count = document.getElementById('charCount');
  const overlay = document.getElementById('sendOverlay');
  const flyingEnvelope = document.getElementById('flyingEnvelope');
  const success = document.getElementById('sendSuccess');
  const modal = document.getElementById('letterModal');
  const toast = document.getElementById('toast');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.getElementById('yearText').textContent = new Date().getFullYear();

  textarea.addEventListener('input', () => { count.textContent = textarea.value.length; });

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    window.setTimeout(() => toast.classList.remove('show'), 2300);
  }

  function burst(x, y, amount = 9) {
    const faces = ['(๑˃̵ᴗ˂̵)و', '(｡･ω･｡)', '(～￣▽￣)～', '✧', '♡', '✿', '(≧▽≦)', '☆'];
    for (let i = 0; i < amount; i++) {
      const particle = document.createElement('span');
      particle.className = 'particle';
      particle.textContent = faces[Math.floor(Math.random() * faces.length)];
      particle.style.left = `${x}px`;
      particle.style.top = `${y}px`;
      particle.style.setProperty('--dx', `${Math.round((Math.random() - .5) * 190)}px`);
      particle.style.setProperty('--dy', `${Math.round(-35 - Math.random() * 125)}px`);
      particle.style.setProperty('--rot', `${Math.round((Math.random() - .5) * 70)}deg`);
      document.body.appendChild(particle);
      particle.addEventListener('animationend', () => particle.remove(), { once: true });
    }
  }

  document.querySelectorAll('.note-card').forEach((card) => {
    const note = card.querySelector('.sticky-note');
    note.addEventListener('click', (event) => {
      const rect = note.getBoundingClientRect();
      burst(event.clientX || rect.left + rect.width / 2, event.clientY || rect.top + rect.height / 2, reduceMotion ? 3 : 11);
      document.getElementById('modalMessage').textContent = card.dataset.message;
      document.getElementById('modalReply').textContent = card.dataset.reply;
      document.getElementById('modalDate').textContent = card.dataset.date;
      window.setTimeout(() => modal.classList.add('open'), reduceMotion ? 0 : 160);
      modal.setAttribute('aria-hidden', 'false');
    });
  });

  document.getElementById('closeModal').addEventListener('click', closeModal);
  modal.addEventListener('click', (event) => { if (event.target === modal) closeModal(); });
  function closeModal() { modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); }
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeModal(); });

  // Subtle pointer lag: each card follows the cursor by a different amount.
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reduceMotion) {
    let pointerX = 0, pointerY = 0;
    window.addEventListener('pointermove', (event) => { pointerX = event.clientX / window.innerWidth - .5; pointerY = event.clientY / window.innerHeight - .5; });
    document.querySelectorAll('.note-card').forEach((card, index) => {
      let currentX = 0, currentY = 0;
      const strength = 5 + (index % 3) * 2;
      const animate = () => {
        const targetX = pointerX * strength;
        const targetY = pointerY * strength;
        currentX += (targetX - currentX) * .045;
        currentY += (targetY - currentY) * .045;
        card.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
        requestAnimationFrame(animate);
      };
      requestAnimationFrame(animate);
    });
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!textarea.value.trim()) { showToast('先写下一点内容吧 (｡･ω･｡)'); textarea.focus(); return; }
    // Preview only: do not claim this message has been stored remotely.
    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden', 'false');
    success.classList.remove('show');
    flyingEnvelope.style.animation = 'none';
    void flyingEnvelope.offsetWidth;
    flyingEnvelope.style.animation = '';
    if (reduceMotion) {
      flyingEnvelope.style.opacity = '0';
      success.classList.add('show');
    } else {
      window.setTimeout(() => success.classList.add('show'), 2050);
    }
  });

  document.getElementById('writeAgain').addEventListener('click', () => {
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden', 'true');
    textarea.value = '';
    count.textContent = '0';
    window.setTimeout(() => { textarea.focus(); document.getElementById('writePanel').scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 260);
  });
  document.getElementById('browseLetters').addEventListener('click', () => {
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden', 'true');
    document.getElementById('letterWall').scrollIntoView({ behavior: 'smooth', block: 'start' });
    burst(window.innerWidth / 2, window.innerHeight * .72, 7);
  });
})();

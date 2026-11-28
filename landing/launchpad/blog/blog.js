(function () {
  const filterButtons = Array.from(document.querySelectorAll('[data-blog-filter]'));
  const cards = Array.from(document.querySelectorAll('[data-blog-card]'));
  const articles = Array.from(document.querySelectorAll('[data-blog-article]'));
  const countEl = document.querySelector('#blog-count');

  function getManilaDateKey() {
    try {
      return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Manila',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).format(new Date());
    } catch {
      return new Date().toISOString().slice(0, 10);
    }
  }

  function isPublished(el, todayKey) {
    const publishDate = el.getAttribute('data-publish-date');
    if (!publishDate) return true;
    return publishDate <= todayKey;
  }

  let activeLane = 'all';

  function applyFilter(lane) {
    activeLane = lane;
    const todayKey = getManilaDateKey();
    let visibleCount = 0;

    cards.forEach((card) => {
      const matchesLane = lane === 'all' || card.getAttribute('data-lane') === lane;
      const show = matchesLane && isPublished(card, todayKey);
      card.hidden = !show;
      if (show) visibleCount += 1;
    });

    articles.forEach((article) => {
      const matchesLane = lane === 'all' || article.getAttribute('data-lane') === lane;
      article.hidden = !(matchesLane && isPublished(article, todayKey));
    });

    filterButtons.forEach((button) => {
      button.setAttribute('aria-pressed', String(button.getAttribute('data-blog-filter') === activeLane));
    });

    if (countEl) {
      countEl.textContent =
        visibleCount === 1 ? 'Showing 1 article' : 'Showing ' + visibleCount + ' articles';
    }
  }

  filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      applyFilter(button.getAttribute('data-blog-filter') || 'all');
    });
  });

  document.querySelectorAll('[data-copy-link]').forEach((button) => {
    button.addEventListener('click', async () => {
      const hash = button.getAttribute('data-copy-link') || '';
      const baseUrl = window.location.origin + window.location.pathname;
      const fullUrl = baseUrl + hash;
      const status = button.parentElement && button.parentElement.querySelector('.blog-share-status');

      try {
        await navigator.clipboard.writeText(fullUrl);
        if (status) status.textContent = 'Link copied.';
      } catch {
        if (status) status.textContent = 'Copy this link from your address bar: ' + hash;
      }
    });
  });

  applyFilter('all');
})();

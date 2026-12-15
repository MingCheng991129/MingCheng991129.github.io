(() => {
  'use strict';
  const q = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const html = document.documentElement;
  const mast = q('.mast');
  const nav = q('nav');
  const menu = q('.menu');
  const links = all('nav a');
  const sections = links.map(link => q(link.hash));
  const theme = q('#theme');
  const jobs = all('.job');
  const jobToggle = q('#toggle-jobs');
  const notice = q('#notice');

  function syncThemeButton() {
    const isNight = html.dataset.theme === 'dark';
    const action = 'Switch to ' + (isNight ? 'light' : 'dark') + ' mode';
    theme.title = action;
    theme.setAttribute('aria-label', action);
    q('meta[name="theme-color"]').content = isNight ? '#0d1929' : '#ffffff';
  }
  syncThemeButton();
  theme.addEventListener('click', () => {
    html.dataset.theme = html.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('ming-mode', html.dataset.theme); } catch {}
    syncThemeButton();
  });

  function showMenu(visible) {
    nav.classList.toggle('visible', visible);
    menu.setAttribute('aria-expanded', String(visible));
    menu.setAttribute('aria-label', visible ? 'Close menu' : 'Open menu');
  }
  menu.addEventListener('click', event => {
    const open = !nav.classList.contains('visible');
    showMenu(open);
    if (open && event.detail === 0) links[0].focus();
  });
  mast.addEventListener('click', event => {
    if (event.target.closest('a')) showMenu(false);
  });
  document.addEventListener('pointerdown', event => {
    if (!mast.contains(event.target)) showMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('visible')) {
      showMenu(false);
      menu.focus();
    }
  });
  mast.addEventListener('focusout', event => {
    if (event.relatedTarget && !mast.contains(event.relatedTarget)) showMenu(false);
  });
  matchMedia('(max-width:840px)').addEventListener('change', () => showMenu(false));

  let pending = false;
  function locate() {
    pending = false;
    let current = 0;
    if (Math.ceil(window.scrollY + innerHeight) >= html.scrollHeight - 2) {
      current = links.length - 1;
    } else {
      const threshold = mast.offsetHeight + Math.min(innerHeight * .22, 170);
      sections.forEach((section, i) => {
        if (section.getBoundingClientRect().top <= threshold) current = i;
      });
    }
    links.forEach((link, i) => {
      if (i === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  function schedule() {
    if (!pending) { pending = true; requestAnimationFrame(locate); }
  }
  function revealLegacySection() {
    if (location.hash === '#hero') document.getElementById('about').scrollIntoView();
    schedule();
  }
  addEventListener('hashchange', revealLegacySection);
  addEventListener('scroll', schedule, {passive:true});
  addEventListener('resize', schedule);
  addEventListener('load', schedule);
  revealLegacySection();

  function syncJobs() {
    const expanded = jobs.every(item => item.open);
    q('span', jobToggle).textContent = expanded ? 'Collapse all' : 'Expand all';
    schedule();
  }
  jobToggle.hidden = false;
  jobs.forEach(job => job.addEventListener('toggle', syncJobs));
  jobToggle.addEventListener('click', () => {
    const next = !jobs.every(item => item.open);
    jobs.forEach(job => job.open = next);
    syncJobs();
  });
  syncJobs();

  const time = q('#seattle-time');
  const seattle = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric', minute: '2-digit', hour12: true,
    timeZone: 'America/Los_Angeles', timeZoneName: 'short'
  });
  function updateClock() {
    const now = new Date();
    time.dateTime = now.toISOString();
    const localTime = seattle.format(now);
    if (time.textContent !== localTime) time.textContent = localTime;
    time.hidden = false;
    const year = now.toLocaleDateString('en-US', {timeZone:'America/Los_Angeles',year:'numeric'});
    if (q('#year').textContent !== year) q('#year').textContent = year;
  }
  updateClock();
  setInterval(updateClock, 15000);
  document.addEventListener('visibilitychange', updateClock);

  let noticeTimer;
  function announce(message) {
    clearTimeout(noticeTimer);
    notice.textContent = message;
    noticeTimer = setTimeout(() => notice.textContent = '', 2100);
  }
  async function copyText(content, button, message) {
    let done = false;
    try {
      await navigator.clipboard.writeText(content);
      done = true;
    } catch {
      const box = document.createElement('textarea');
      box.value = content;
      box.readOnly = true;
      box.style.cssText = 'position:fixed;top:0;left:-9999px';
      document.body.append(box);
      box.select();
      try { done = document.execCommand('copy'); } catch {}
      box.remove();
      button.focus({preventScroll:true});
    }
    if (!done) {
      window.prompt('Select and copy the text below', content);
      return;
    }
    const icon = q('use', button);
    icon.setAttribute('href', '#check');
    setTimeout(() => icon.setAttribute('href', '#copy'), 1900);
    announce(message);
  }
  all('.copy-bib').forEach(button => {
    button.hidden = false;
    button.addEventListener('click', () => copyText(button.nextElementSibling.textContent, button, 'BibTeX copied'));
  });
})();

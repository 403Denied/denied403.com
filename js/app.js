document.getElementById('year').textContent = new Date().getFullYear();

const timeEl = document.querySelector('.profile__time');

if (timeEl) {
  const timeZone = timeEl.dataset.timezone;
  const clock = timeEl.querySelector('.profile__clock');
  const zone = timeEl.querySelector('.profile__zone');

  const timeFormat = new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', minute: '2-digit' });
  const zoneFormat = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'short' });

  const updateClock = () => {
    const now = new Date();
    clock.textContent = timeFormat.format(now);
    const zoneName = zoneFormat.formatToParts(now).find((p) => p.type === 'timeZoneName').value;
    zone.textContent = `local time (${zoneName})`;
  };

  updateClock();
  setInterval(updateClock, 1000);
}

const typed = document.querySelector('.typed');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (typed && !reduceMotion) {
  const phrases = typed.dataset.phrases.split('|').map((p) => p.trim()).filter(Boolean);

  const label = document.createElement('span');
  label.className = 'visually-hidden';
  label.textContent = phrases.join(', ');
  typed.after(label);
  typed.setAttribute('aria-hidden', 'true');

  const segmenter = 'Segmenter' in Intl ? new Intl.Segmenter() : null;
  const chars = (text) =>
    segmenter ? [...segmenter.segment(text)].map((s) => s.segment) : Array.from(text);

  const TYPE_MS = 70;
  const DELETE_MS = 35;
  const HOLD_MS = 1800;
  const GAP_MS = 400;

  let phrase = 0;
  let length = 0;
  let deleting = false;

  function tick() {
    const current = chars(phrases[phrase]);
    length += deleting ? -1 : 1;
    typed.textContent = current.slice(0, length).join('');
    typed.classList.add('is-typing');

    let delay = deleting ? DELETE_MS : TYPE_MS;

    if (!deleting && length === current.length) {
      deleting = true;
      delay = HOLD_MS;
      typed.classList.remove('is-typing');
    } else if (deleting && length === 0) {
      deleting = false;
      phrase = (phrase + 1) % phrases.length;
      delay = GAP_MS;
    }

    setTimeout(tick, delay);
  }

  typed.textContent = '';
  tick();
}

const activity = document.querySelector('.activity');

if (activity) {
  const user = activity.dataset.githubUser;
  const grid = activity.querySelector('.activity__grid');
  const total = activity.querySelector('.activity__total');

  fetch(`https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(user)}?y=last`)
    .then((res) => {
      if (!res.ok) throw new Error(res.status);
      return res.json();
    })
    .then(({ total: totals, contributions: days }) => {
      const count = totals.lastYear;
      total.textContent = `${count.toLocaleString()} contribution${count === 1 ? '' : 's'} in the last year`;
      grid.setAttribute('aria-label', total.textContent);

      const firstWeekday = new Date(`${days[0].date}T00:00:00Z`).getUTCDay();
      for (let i = 0; i < firstWeekday; i++) {
        const blank = document.createElement('span');
        blank.className = 'activity__cell is-empty';
        grid.append(blank);
      }

      const formatDate = new Intl.DateTimeFormat(undefined, {
        month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
      });

      for (const day of days) {
        const cell = document.createElement('span');
        cell.className = 'activity__cell';
        cell.dataset.level = day.level;
        const label = day.count === 0 ? 'No' : day.count;
        cell.title = `${label} contribution${day.count === 1 ? '' : 's'} on ${formatDate.format(new Date(`${day.date}T00:00:00Z`))}`;
        grid.append(cell);
      }

      const scroller = activity.querySelector('.activity__scroll');
      scroller.scrollLeft = scroller.scrollWidth;
    })
    .catch(() => {
      activity.hidden = true;
    });
}

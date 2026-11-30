import { prefersReducedMotion } from '../utilities/motion.js';

const imageDuration = 7000;
const pausedPreviewDuration = 14000;
const upNextSeconds = 4;
const bufferingTimeout = 15000;
const startingVolume = 0.35;
const visibleStageFraction = 0.25;
const icons = '/src/site/icons/app-promo-controls.svg';
const storeNames = { play: 'Google Play', microsoft: 'Microsoft Store' };
const storeLinks = {
  '/devdesk/': [
    ['play', 'https://play.google.com/store/apps/details?id=com.baishalya.devdesk'],
    ['microsoft', 'https://apps.microsoft.com/detail/9N8NH1LMZX1S'],
  ],
  '/EduSheet/': [
    ['play', 'https://play.google.com/store/apps/details?id=com.baishalya.edusheet'],
    ['microsoft', 'https://apps.microsoft.com/detail/9N0ZK8C31X94'],
  ],
  '/paperaid/': [
    ['play', 'https://play.google.com/store/apps/details?id=com.baishalya.paperaid'],
    ['microsoft', 'https://apps.microsoft.com/detail/9PC123WB2SDH'],
  ],
  '/surveycam/': [
    ['play', 'https://play.google.com/store/apps/details?id=com.baishalya.surveycam'],
  ],
};

/* Fisher-Yates shuffle avoiding back-to-back items from the same app. */
function shufflePlaylist(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  for (let i = 1; i < arr.length; i++) {
    if (arr[i].app === arr[i - 1].app) {
      for (let k = i + 1; k < arr.length; k++) {
        if (arr[k].app !== arr[i - 1].app) {
          [arr[i], arr[k]] = [arr[k], arr[i]];
          break;
        }
      }
    }
  }
  return arr;
}

function mountAppPromos(player, allPromos) {
  const get = name => player.querySelector(`[data-promo-${name}]`);
  const stage = get('stage') || player.querySelector('.app-promos__stage');
  const video = get('video');
  const still = get('still');
  const cover = get('cover');
  const play = get('play');
  const next = get('next');
  const sound = get('sound');
  const fullscreen = get('fullscreen');
  const enableSound = get('enable-sound');
  const enableSoundLabel = enableSound.querySelector('span');
  const retry = get('retry');
  const playlist = get('playlist');
  const app = get('app');
  const title = get('title');
  const count = get('count');
  const status = get('status');
  const loading = get('loading');
  const loadingLabel = get('loading-label');
  const stores = get('stores');
  const upNext = get('up-next');
  const nextArt = get('next-art');
  const nextTitle = get('next-title');
  const countdown = get('countdown');
  const replay = get('replay');
  const filtersContainer = get('filters');
  const reducedMotion = prefersReducedMotion();
  const orderPromos = list => player.dataset.promoOrder === 'listed' ? [...list] : shufflePlaylist(list);
  const rotatePausedPreviews = player.dataset.promoAutoplay !== 'false' && !reducedMotion;

  let promos = orderPromos(allPromos);
  let running = rotatePausedPreviews;
  let pausedByVisitor = false;
  let index = 0;
  let timer;
  let ticker;
  let bufferingTimer;
  let playAttempt = 0;
  let stageVisible = !('IntersectionObserver' in window);
  let playbackBlocked = false;
  let hasPlayed = false;
  let failed = false;
  let retryAt = null;
  let storeRoute;
  let buttons = [];
  video.volume = startingVolume;
  video.muted = false;

  function current() {
    return promos[index];
  }

  function nextIndex() {
    return (index + 1) % promos.length;
  }

  function canRotate() {
    return promos.length > 1;
  }

  function canPlayInView() {
    return stageVisible && !document.hidden;
  }

  function setControl(button, label, icon) {
    button.setAttribute('aria-label', label);
    button.title = label;
    button.querySelector('use').setAttribute('href', icons + '#icon-promo-' + icon);
  }

  function updateSound() {
    setControl(sound, video.muted ? 'Unmute' : 'Mute', video.muted ? 'muted' : 'sound');
    enableSound.hidden = !playbackBlocked || current().type !== 'video';
    enableSoundLabel.textContent = video.muted ? 'Play video' : 'Play with sound';
  }

  function updatePlayback(message = '') {
    const needsRetry = failed || retryAt !== null;
    const playing = running && !video.ended && !needsRetry;
    const label = needsRetry ? 'Retry video' : video.ended ? 'Replay video' : playing ? 'Pause' : 'Play';
    setControl(play, label, playing ? 'pause' : 'play');
    retry.hidden = retryAt === null;
    status.textContent = message;
    sound.disabled = current().type !== 'video';
    if (fullscreen) fullscreen.disabled = current().type !== 'video';
    updateSound();
  }

  function setLoading(active) {
    const message = active ? (hasPlayed ? 'Buffering…' : 'Loading video…') : '';
    if (active) {
      loadingLabel.textContent = message;
      status.textContent = message;
      stage.setAttribute('aria-busy', 'true');
      if (loading.hidden) bufferingTimer = setTimeout(onBufferingTimeout, bufferingTimeout);
    } else {
      clearTimeout(bufferingTimer);
      if (!loading.hidden) status.textContent = '';
      stage.removeAttribute('aria-busy');
    }
    loading.hidden = !active;
  }

  function onBufferingTimeout() {
    if (!running || !canPlayInView() || video.ended) return;
    retryAt = video.currentTime;
    running = false;
    ++playAttempt;
    video.pause();
    setLoading(false);
    updatePlayback('Connection stalled. Retry to continue.');
  }

  function retryCurrent() {
    if (document.activeElement === retry) play.focus({ preventScroll: true });
    const position = retryAt;
    retryAt = null;
    playbackBlocked = false;
    running = true;
    pausedByVisitor = false;
    video.load();
    video.currentTime = position;
    updatePlayback();
    startCurrent();
  }

  function renderStores(promo) {
    if (storeRoute === promo.href) return;
    storeRoute = promo.href;
    const links = storeLinks[promo.href] ?? [];
    stores.replaceChildren(...links.map(([store, url]) => {
      const link = document.createElement('a');
      const label = document.createElement('span');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.className = `app-promos__store app-promos__store--${store}`;
      label.textContent = storeNames[store];
      link.append(label);
      link.setAttribute('aria-label', `Install ${promo.app} from ${storeNames[store]}`);
      return link;
    }));
    stores.hidden = links.length === 0;
  }

  function clearSchedule() {
    clearTimeout(timer);
    clearInterval(ticker);
    if (upNext.contains(document.activeElement)) next.focus({ preventScroll: true });
    upNext.hidden = true;
  }

  function fillArt(container, promo) {
    if (promo.poster) {
      container.textContent = '';
      container.style.backgroundImage = `url("${promo.poster}")`;
    } else {
      container.style.backgroundImage = '';
      container.textContent = promo.app;
    }
  }

  function schedulePreview() {
    if (canRotate() && pausedByVisitor && rotatePausedPreviews && canPlayInView()) {
      timer = setTimeout(() => show(nextIndex()), pausedPreviewDuration);
    }
  }

  function queueNext() {
    clearSchedule();
    setLoading(false);
    if (!failed) updatePlayback();
    if (!running || !canPlayInView()) return;
    if (canRotate()) {
      const upcoming = promos[nextIndex()];
      fillArt(nextArt, upcoming);
      nextTitle.textContent = upcoming.app + ' · ' + upcoming.title;
      replay.hidden = failed;
      let remaining = upNextSeconds;
      countdown.textContent = remaining;
      upNext.hidden = false;
      ticker = setInterval(() => { countdown.textContent = --remaining; }, 1000);
    }
    timer = setTimeout(() => show(nextIndex()), upNextSeconds * 1000);
  }

  function onVideoError() {
    if (failed) return;
    failed = true;
    retryAt = null;
    setLoading(false);
    if (canRotate() && running) {
      updatePlayback('Video unavailable');
      queueNext();
    } else {
      running = false;
      updatePlayback('Video unavailable');
    }
  }

  function startCurrent() {
    clearSchedule();
    if (!canPlayInView()) return;
    if (!running) {
      schedulePreview();
      return;
    }
    const promo = current();
    if (promo.type === 'image') {
      if (canRotate()) timer = setTimeout(() => show(nextIndex()), imageDuration);
      return;
    }
    if (video.error) {
      onVideoError();
      return;
    }
    const attempt = ++playAttempt;
    const newSource = !video.hasAttribute('src');
    if (newSource || video.readyState < video.HAVE_FUTURE_DATA) setLoading(true);
    if (newSource) video.src = promo.src;
    if (video.ended) video.currentTime = 0;
    video.hidden = false;
    video.play().catch(error => {
      if (attempt !== playAttempt || !running) return;
      if (error.name === 'NotAllowedError') {
        setLoading(false);
        running = false;
        playbackBlocked = true;
        updatePlayback();
      } else if (error.name !== 'AbortError') {
        onVideoError();
      } else {
        setLoading(false);
      }
    });
  }

  function show(nextItem, fromPlaybackGesture = false) {
    clearSchedule();
    setLoading(false);
    ++playAttempt;
    index = nextItem;
    const promo = current();
    const reuseVideo = promo.type === 'video' && video.getAttribute('src') === promo.src &&
      !failed && !video.error && retryAt === null;
    if (reuseVideo) {
      video.currentTime = 0;
    } else {
      video.pause();
      if (video.hasAttribute('src')) {
        video.removeAttribute('src');
        video.load();
      }
      hasPlayed = false;
      video.hidden = true;
      still.hidden = !promo.poster;
      cover.hidden = !!promo.poster;
    }
    failed = false;
    retryAt = null;
    if (fromPlaybackGesture) {
      playbackBlocked = false;
      running = true;
      pausedByVisitor = false;
    }
    app.textContent = promo.app;
    if (promo.href) app.href = promo.href;
    else app.removeAttribute('href');
    title.textContent = promo.title;
    renderStores(promo);
    count.textContent = `${index + 1} of ${promos.length}`;
    video.setAttribute('aria-label', promo.app + ' · ' + promo.title);
    if (promo.lang) video.lang = promo.lang;
    else video.removeAttribute('lang');
    if (promo.poster) {
      still.style.backgroundImage = `url("${promo.poster}")`;
    } else {
      still.style.backgroundImage = '';
      cover.textContent = promo.app;
    }
    buttons.forEach((button, itemIndex) => {
      if (itemIndex === index) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
    updatePlayback(pausedByVisitor && canRotate() && rotatePausedPreviews ? 'Paused · previews rotate' : '');
    startCurrent();
  }

  function buildPlaylist() {
    playlist.replaceChildren();
    buttons = promos.map((promo, itemIndex) => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      const art = document.createElement('span');
      const label = document.createElement('span');
      const clipTitle = document.createElement('small');
      const langBadge = document.createElement('span');
      button.type = 'button';
      button.setAttribute('aria-label', promo.app + ' · ' + promo.title);
      art.className = 'app-promos__art';
      fillArt(art, promo);
      label.textContent = promo.app;
      clipTitle.textContent = promo.title;
      langBadge.className = 'app-promos__lang-badge';
      if (promo.lang === 'hi' || promo.lang === 'en') {
        langBadge.textContent = promo.lang === 'hi' ? 'हिंदी' : 'EN';
      }
      button.append(art, label, clipTitle);
      if (langBadge.textContent) button.append(langBadge);
      item.append(button);
      playlist.append(item);
      button.addEventListener('click', () => show(itemIndex, true));
      return button;
    });
  }

  function applyFilter(lang) {
    const filtered = lang === 'all'
      ? allPromos
      : allPromos.filter(p => p.lang === lang);

    if (!filtered.length) return;

    promos = orderPromos(filtered);
    index = 0;
    buildPlaylist();

    next.hidden = !canRotate();
    playlist.hidden = !canRotate();
    get('controls').hidden = !canRotate() && promos[0].type === 'image';

    if (filtersContainer) {
      filtersContainer.querySelectorAll('.app-promos__filter').forEach(btn => {
        const isActive = btn.dataset.filter === lang;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-pressed', String(isActive));
      });
    }

    show(0, true);
  }

  if (filtersContainer) {
    filtersContainer.querySelectorAll('.app-promos__filter').forEach(btn => {
      btn.addEventListener('click', () => applyFilter(btn.dataset.filter));
    });
  }

  play.addEventListener('click', () => {
    if (retryAt !== null) {
      retryCurrent();
      return;
    }
    if (failed || video.ended) {
      show(index, true);
      return;
    }
    running = !running;
    playbackBlocked = false;
    pausedByVisitor = !running;
    if (!running) {
      ++playAttempt;
      video.pause();
      setLoading(false);
    }
    updatePlayback(pausedByVisitor && canRotate() && rotatePausedPreviews ? 'Paused · previews rotate' : '');
    startCurrent();
  });
  next.addEventListener('click', () => show(nextIndex(), true));
  get('skip').addEventListener('click', () => show(nextIndex(), true));
  retry.addEventListener('click', retryCurrent);
  replay.addEventListener('click', () => {
    if (document.activeElement === replay) play.focus({ preventScroll: true });
    show(index, true);
  });
  function setMuted(muted) {
    ++playAttempt;
    video.muted = muted;
    updateSound();
    if (running) {
      status.textContent = '';
      if (!video.ended) startCurrent();
    }
  }
  sound.addEventListener('click', () => setMuted(!video.muted));
  if (fullscreen) {
    fullscreen.addEventListener('click', () => {
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
        return;
      }
      if (video.requestFullscreen) {
        video.requestFullscreen().catch(() => {
          if (stage?.requestFullscreen) stage.requestFullscreen().catch(() => {});
        });
      } else if (video.webkitEnterFullscreen) {
        video.webkitEnterFullscreen();
      } else if (stage?.requestFullscreen) {
        stage.requestFullscreen().catch(() => {});
      }
    });
  }
  enableSound.addEventListener('click', () => {
    if (document.activeElement === enableSound) play.focus({ preventScroll: true });
    playbackBlocked = false;
    running = true;
    pausedByVisitor = false;
    updatePlayback();
    startCurrent();
  });
  video.addEventListener('playing', () => {
    if (!running || !canPlayInView()) return;
    hasPlayed = true;
    setLoading(false);
    video.hidden = false;
    still.hidden = true;
    cover.hidden = true;
  });
  function showBuffering() {
    if (running && canPlayInView() && !playbackBlocked && !failed &&
        !video.paused && !video.ended && video.readyState < video.HAVE_FUTURE_DATA) setLoading(true);
  }
  video.addEventListener('waiting', showBuffering);
  video.addEventListener('stalled', showBuffering);
  /* Keep custom toolbar buttons synced if visitor uses native video controls */
  video.addEventListener('pause', () => {
    if (!video.paused || video.ended || failed || !canPlayInView() ||
        !video.hasAttribute('src') || video.readyState === video.HAVE_NOTHING) return;
    setLoading(false);
    if (running) {
      running = false;
      pausedByVisitor = true;
      updatePlayback(canRotate() && rotatePausedPreviews ? 'Paused · previews rotate' : '');
      schedulePreview();
    }
  });
  video.addEventListener('play', () => {
    if (!running) {
      retryAt = null;
      running = true;
      pausedByVisitor = false;
      playbackBlocked = false;
      clearSchedule();
      updatePlayback();
    }
    showBuffering();
  });
  video.addEventListener('volumechange', updateSound);
  video.addEventListener('ended', queueNext);
  video.addEventListener('error', () => {
    if (video.hasAttribute('src')) onVideoError();
  });
  function syncPlaybackToViewport() {
    if (!canPlayInView()) {
      clearSchedule();
      ++playAttempt;
      setLoading(false);
      video.pause();
    } else if (video.ended && running) {
      queueNext();
    } else {
      startCurrent();
    }
  }

  document.addEventListener('visibilitychange', syncPlaybackToViewport);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      const visible = entry.isIntersecting && entry.intersectionRatio >= visibleStageFraction;
      if (visible === stageVisible) return;
      stageVisible = visible;
      syncPlaybackToViewport();
    }, { threshold: visibleStageFraction, rootMargin: '-76px 0px 0px' });
    observer.observe(video.parentElement);
  }

  player.hidden = false;
  buildPlaylist();
  next.hidden = !canRotate();
  playlist.hidden = !canRotate();
  get('controls').hidden = !canRotate() && promos[0].type === 'image';
  show(0);
}

const player = document.querySelector('[data-app-promos]');
const data = document.getElementById('app-promo-playlist');
if (player && data) {
  const promos = JSON.parse(data.textContent);
  if (promos.length) mountAppPromos(player, promos);
}

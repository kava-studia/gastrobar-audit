const viewer = document.querySelector('#dish');
const stage = document.querySelector('#stage');
const photo = document.querySelector('#dish-photo');
const switcher = document.querySelector('#view-switcher');
const photoButton = document.querySelector('#photo-button');
const modelButton = document.querySelector('#model-button');
const arButton = document.querySelector('#ar-button');
const status = document.querySelector('#status');

let modelReady = false;
let supportCheck;
let openingTimeout;

const loadTimeout = setTimeout(() => {
  status.textContent = 'Модель загружается дольше обычного. Фото уже доступно.';
}, 8000);

function showModel(show) {
  stage.classList.toggle('is-model', show);
  photo.setAttribute('aria-hidden', String(show));
  viewer.inert = !show;
  photoButton.setAttribute('aria-pressed', String(!show));
  modelButton.setAttribute('aria-pressed', String(show));
}

function showCapability() {
  const available = modelReady && viewer.canActivateAR;
  arButton.hidden = !available;
  arButton.disabled = !available;
  if (modelReady) {
    status.textContent = available
      ? 'Наведите камеру на стол и следуйте подсказкам на экране.'
      : 'Покрутите блюдо в 3D. Для просмотра на столе откройте ссылку на телефоне с поддержкой AR.';
  }
  return available;
}

function stopSupportCheck() {
  clearInterval(supportCheck);
  supportCheck = undefined;
}

function whenLoaded() {
  if (modelReady) return;
  clearTimeout(loadTimeout);
  modelReady = true;
  switcher.hidden = false;
  modelButton.disabled = false;
  if (showCapability()) return;

  // The WebXR support check can finish after the model's load event.
  let attempts = 0;
  supportCheck = setInterval(() => {
    attempts += 1;
    if (showCapability() || attempts >= 20) stopSupportCheck();
  }, 250);
}

function showLoadError() {
  clearTimeout(loadTimeout);
  clearTimeout(openingTimeout);
  stopSupportCheck();
  modelReady = false;
  showModel(false);
  switcher.hidden = true;
  arButton.hidden = true;
  arButton.disabled = true;
  status.textContent = 'Фото доступно. Чтобы повторить загрузку 3D, обновите страницу.';
}

viewer.addEventListener('load', whenLoaded);
viewer.addEventListener('error', showLoadError);
photoButton.addEventListener('click', () => showModel(false));
modelButton.addEventListener('click', () => showModel(true));

function showArError() {
  clearTimeout(openingTimeout);
  stopSupportCheck();
  arButton.disabled = false;
  status.textContent = 'Камера AR не открылась. Попробуйте Safari на iPhone или Chrome на Android. Фото и 3D доступны здесь.';
}

arButton.addEventListener('click', () => {
  if (!modelReady || !viewer.canActivateAR) {
    showArError();
    return;
  }

  clearTimeout(openingTimeout);
  stopSupportCheck();
  status.textContent = 'Открываем камеру AR…';
  // Keep the call in the tap handler for Quick Look and Scene Viewer.
  viewer.activateAR().catch(showArError);
  openingTimeout = setTimeout(showCapability, 3500);
});

viewer.addEventListener('ar-status', ({ detail }) => {
  clearTimeout(openingTimeout);
  if (detail.status === 'failed') showArError();
  if (detail.status === 'session-started') {
    // WebXR draws its camera using the viewer canvas inside the current page.
    showModel(true);
    status.textContent = 'Наведите камеру на стол и коснитесь экрана, чтобы разместить блюдо.';
  }
  if (detail.status === 'not-presenting') showCapability();
});

window.addEventListener('pageshow', () => {
  if (modelReady) showCapability();
});

import('https://ajax.googleapis.com/ajax/libs/model-viewer/4.3.1/model-viewer.min.js')
  .then(() => {
    if (viewer.loaded) whenLoaded();
  })
  .catch(showLoadError);

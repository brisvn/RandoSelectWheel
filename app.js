'use strict';

const STORAGE_KEY = 'pick-and-spin-choices-v1';
const COLORS = ['#eac2a8', '#c4d5ba', '#f0d99c', '#b9cdd0', '#e7b5ac', '#d2c5db', '#e7cb9e', '#c5d5c6'];
const $ = (selector) => document.querySelector(selector);
const canvas = $('#wheel');
const ctx = canvas.getContext('2d');
const rotator = $('#wheel-rotator');
const form = $('#choice-form');
const nameInput = $('#choice-name');
const imageInput = $('#choice-image');
const list = $('#choice-list');
const message = $('#form-message');
const spinButton = $('#spin-button');
const clearButton = $('#clear-button');
const result = $('#result');
const choicesPanel = $('#choices-panel');
const panelToggle = $('#panel-toggle');
const shareButton = $('#share-button');
const shareOutput = $('#share-output');
const shareLink = $('#share-link');
const shareMessage = $('#share-message');
const sharedNotice = $('#shared-notice');
const imageCache = new Map();
const MAX_SHARE_LENGTH = 32000;
const MAX_REMOTE_PAYLOAD = 380000;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
let choices = [];
let rotation = 0;
let spinning = false;
let selectedImage = null;
let viewingSharedWheel = false;
let savedChoices = [];
let pendingSharedNavigation = false;

try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  if (Array.isArray(saved)) choices = saved.filter((item) => item && typeof item.name === 'string' && item.name.trim() && typeof item.image === 'string');
} catch {
  message.textContent = 'Saved choices could not be loaded in this browser.';
}
savedChoices = choices;

function parseSharedWheel(data) {
  if (!data || data.v !== 1 || !Array.isArray(data.c) || !data.c.length || data.c.length > 200) throw new Error();
  return data.c.map((item) => {
    if (!Array.isArray(item) || item.length !== 2 || typeof item[0] !== 'string' || !item[0].trim() || item[0].length > 60 || typeof item[1] !== 'string' || !/^[A-Za-z0-9_-]*$/.test(item[1])) throw new Error();
    const base64 = item[1].replace(/-/g, '+').replace(/_/g, '/');
    return { name: item[0], image: base64 ? `data:image/jpeg;base64,${base64}${'='.repeat((4 - base64.length % 4) % 4)}` : '' };
  });
}

function readSharedWheel() {
  const hash = new URLSearchParams(location.hash.slice(1));
  if (!hash.has('wheel')) return;
  try {
    if (location.href.length > MAX_SHARE_LENGTH) throw new Error();
    const data = JSON.parse(hash.get('wheel'));
    choices = parseSharedWheel(data);
    viewingSharedWheel = true;
    sharedNotice.hidden = false;
  } catch {
    choices = savedChoices;
    shareMessage.textContent = 'This share link is invalid or too long. Your saved choices are unchanged.';
  }
}
readSharedWheel();

function shareConfigured() {
  return typeof SHARE_CONFIG !== 'undefined' && /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(SHARE_CONFIG.url) && SHARE_CONFIG.publishableKey.startsWith('sb_publishable_');
}
$('#share-privacy').hidden = !shareConfigured();

async function shareRequest(method, body) {
  if (!shareConfigured()) throw new Error('Short links are not configured on this site yet.');
  const response = await fetch(`${SHARE_CONFIG.url}/rest/v1/rpc/${method}`, {
    method: 'POST',
    headers: { apikey: SHARE_CONFIG.publishableKey, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!response.ok) throw new Error('The sharing service is unavailable. Please try again later.');
  return response.json();
}

async function handleSharedNavigation() {
  if (spinning) {
    pendingSharedNavigation = true;
    return;
  }
  pendingSharedNavigation = false;
  const hash = new URLSearchParams(location.hash.slice(1));
  if (!hash.has('wheel') && !hash.has('share') && !viewingSharedWheel) return;
  choices = savedChoices;
  viewingSharedWheel = false;
  sharedNotice.hidden = true;
  shareOutput.hidden = true;
  shareMessage.textContent = '';
  result.hidden = true;
  if (!hash.has('share')) {
    readSharedWheel();
    render();
    return;
  }
  spinning = true;
  shareMessage.textContent = 'Loading shared wheel…';
  render();
  try {
    const id = hash.get('share');
    if (!UUID_PATTERN.test(id)) throw new Error('This share link is invalid.');
    const data = await shareRequest('get_shared_wheel', { wheel_id: id });
    if (location.hash !== `#${hash.toString()}`) return;
    if (!data) throw new Error('This shared wheel was not found.');
    choices = parseSharedWheel(data);
    viewingSharedWheel = true;
    sharedNotice.hidden = false;
    shareMessage.textContent = '';
  } catch (error) {
    if (location.hash === `#${hash.toString()}`) shareMessage.textContent = error.message || 'This shared wheel could not be loaded.';
  } finally {
    spinning = false;
    if (pendingSharedNavigation) handleSharedNavigation();
    render();
  }
}
window.addEventListener('hashchange', handleSharedNavigation);

function saveChoices(next) {
  if (viewingSharedWheel) {
    choices = next;
    shareOutput.hidden = true;
    shareMessage.textContent = '';
    return true;
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    choices = next;
    savedChoices = next;
    shareOutput.hidden = true;
    shareMessage.textContent = '';
    return true;
  } catch {
    message.textContent = 'Could not save your choices. Browser storage may be full or unavailable.';
    return false;
  }
}

function loadImage(source) {
  if (!imageCache.has(source)) {
    const image = new Image();
    image.onload = drawWheel;
    image.src = source;
    imageCache.set(source, image);
  }
  return imageCache.get(source);
}

function drawWheel() {
  const center = 500;
  const radius = 500;
  const count = choices.length || 8;
  const arc = Math.PI * 2 / count;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < count; i++) {
    const start = -Math.PI / 2 + i * arc;
    ctx.beginPath();
    ctx.moveTo(center, center);
    ctx.arc(center, center, radius, start, start + arc);
    ctx.closePath();
    ctx.fillStyle = COLORS[i % COLORS.length];
    ctx.fill();
    ctx.strokeStyle = '#fffaf2';
    ctx.lineWidth = 5;
    ctx.stroke();
    if (!choices.length) continue;
    const choice = choices[i];
    const middle = start + arc / 2;
    const distance = 335;
    const x = center + Math.cos(middle) * distance;
    const y = center + Math.sin(middle) * distance;
    const size = Math.min(150, Math.max(20, 600 * Math.sin(Math.min(arc / 2, Math.PI / 4))));
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, size / 2, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffffcc';
    ctx.fill();
    ctx.clip();
    if (choice.image) {
      const image = loadImage(choice.image);
      if (image.complete && image.naturalWidth) {
        const side = Math.min(image.naturalWidth, image.naturalHeight);
        ctx.drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side, x - size / 2, y - size / 2, size, size);
      }
    } else {
      ctx.fillStyle = '#425b49';
      ctx.font = `bold ${Math.max(14, size * 0.42)}px system-ui`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(Array.from(choice.name)[0].toUpperCase(), x, y);
    }
    ctx.restore();
  }
}

function render() {
  list.replaceChildren();
  choices.forEach((choice, index) => {
    const item = document.createElement('li');
    item.className = 'choice-item';
    const avatar = document.createElement(choice.image ? 'img' : 'span');
    avatar.className = 'choice-avatar';
    if (choice.image) {
      avatar.src = choice.image;
      avatar.alt = '';
    } else {
      avatar.textContent = Array.from(choice.name)[0].toUpperCase();
      avatar.style.backgroundColor = COLORS[index % COLORS.length];
    }
    const label = document.createElement('span');
    label.className = 'choice-name';
    label.textContent = choice.name;
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'remove-button';
    remove.textContent = '×';
    remove.setAttribute('aria-label', `Remove ${choice.name}`);
    remove.disabled = spinning;
    remove.addEventListener('click', () => {
      if (spinning) return;
      if (saveChoices(choices.filter((_, position) => position !== index))) {
        result.hidden = true;
        render();
      }
    });
    item.append(avatar, label, remove);
    list.append(item);
  });
  $('#choice-count').textContent = choices.length;
  $('#empty-state').hidden = choices.length > 0;
  clearButton.hidden = choices.length === 0;
  clearButton.disabled = spinning;
  spinButton.disabled = spinning || choices.length < 2;
  form.querySelector('button').disabled = spinning;
  shareButton.disabled = spinning || !choices.length;
  $('#wheel-hint').textContent = choices.length < 2 ? 'Add at least two choices to spin.' : '';
  canvas.setAttribute('aria-label', choices.length ? `Wheel with ${choices.length} choices: ${choices.map((choice) => choice.name).join(', ')}` : 'Empty wheel');
  drawWheel();
}

function prepareImage(file) {
  return new Promise((resolve, reject) => {
    if (!file) return resolve('');
    if (!file.type.startsWith('image/')) return reject(new Error('Please choose an image file.'));
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      try {
        const max = 300;
        const scale = Math.min(1, max / Math.max(image.naturalWidth, image.naturalHeight));
        const thumbnail = document.createElement('canvas');
        thumbnail.width = Math.max(1, Math.round(image.naturalWidth * scale));
        thumbnail.height = Math.max(1, Math.round(image.naturalHeight * scale));
        thumbnail.getContext('2d').drawImage(image, 0, 0, thumbnail.width, thumbnail.height);
        resolve(thumbnail.toDataURL('image/png'));
      } catch {
        reject(new Error('This image could not be processed. Please choose another.'));
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('This image could not be opened. Please choose another.'));
    };
    image.src = url;
  });
}

function makeShareImage(source, size, quality) {
  if (!source) return Promise.resolve('');
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      try {
        const side = Math.min(image.naturalWidth, image.naturalHeight);
        const thumbnail = document.createElement('canvas');
        thumbnail.width = thumbnail.height = size;
        const context = thumbnail.getContext('2d');
        context.fillStyle = '#fff';
        context.fillRect(0, 0, size, size);
        context.drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side, 0, 0, size, size);
        const jpeg = thumbnail.toDataURL('image/jpeg', quality);
        if (!jpeg.startsWith('data:image/jpeg;base64,')) throw new Error();
        resolve(jpeg.slice('data:image/jpeg;base64,'.length).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''));
      } catch {
        reject(new Error('Could not prepare an image for sharing.'));
      }
    };
    image.onerror = () => reject(new Error('Could not open an image for sharing.'));
    image.src = source;
  });
}

shareButton.addEventListener('click', async () => {
  if (spinning || !choices.length) return;
  spinning = true;
  render();
  shareOutput.hidden = true;
  shareMessage.textContent = 'Preparing link…';
  try {
    if (!['http:', 'https:'].includes(location.protocol)) throw new Error('Open the hosted website to create a shareable link.');
    if (choices.length > 200) throw new Error('Share links support up to 200 choices.');
    const base = new URL(location.href);
    base.hash = '';
    let url = '';
    for (const [size, quality] of (shareConfigured() ? [[160, 0.7], [96, 0.6], [48, 0.4]] : [[96, 0.65], [72, 0.5], [48, 0.4]])) {
      const entries = await Promise.all(choices.map(async (choice) => [choice.name, await makeShareImage(choice.image, size, quality)]));
      const payload = { v: 1, c: entries };
      if (shareConfigured()) {
        if (new TextEncoder().encode(JSON.stringify(payload)).length > MAX_REMOTE_PAYLOAD) continue;
        const id = await shareRequest('create_shared_wheel', { wheel_data: payload });
        if (typeof id !== 'string' || !UUID_PATTERN.test(id)) throw new Error('The sharing service returned an invalid link.');
        base.hash = new URLSearchParams({ share: id }).toString();
        url = base.href;
        break;
      } else {
        base.hash = new URLSearchParams({ wheel: JSON.stringify(payload) }).toString();
        url = base.href;
        if (url.length <= MAX_SHARE_LENGTH) break;
      }
    }
    if (!url || url.length > MAX_SHARE_LENGTH) throw new Error('This wheel is too large for a share link. Try fewer choices or images.');
    shareLink.value = url;
    shareOutput.hidden = false;
    shareMessage.textContent = shareConfigured() ? 'Names and images are stored online. Anyone with this link can see them.' : 'Anyone with this link can see the names and images. Some messaging apps may not support long links.';
    shareLink.focus();
    shareLink.select();
  } catch (error) {
    shareMessage.textContent = error.message || 'Could not create a share link.';
  } finally {
    spinning = false;
    if (pendingSharedNavigation) handleSharedNavigation();
    render();
  }
});

$('#copy-link').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(shareLink.value);
    shareMessage.textContent = 'Link copied. Anyone with it can see these choices and images.';
  } catch {
    shareLink.focus();
    shareLink.select();
    shareMessage.textContent = 'Copy the selected link manually. Anyone with it can see these choices and images.';
  }
});

$('#save-shared').addEventListener('click', () => {
  if (spinning) return;
  if (savedChoices.length && !window.confirm('Replace your saved choices with this shared wheel?')) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(choices));
    savedChoices = choices;
    viewingSharedWheel = false;
    sharedNotice.hidden = true;
    history.replaceState(null, '', location.pathname + location.search);
    shareMessage.textContent = 'Wheel saved in this browser.';
  } catch {
    shareMessage.textContent = 'Could not save this wheel. Browser storage may be full or unavailable.';
  }
});
$('#restore-saved').addEventListener('click', () => {
  if (spinning) return;
  choices = savedChoices;
  viewingSharedWheel = false;
  sharedNotice.hidden = true;
  shareOutput.hidden = true;
  shareMessage.textContent = '';
  result.hidden = true;
  history.replaceState(null, '', location.pathname + location.search);
  render();
});

imageInput.addEventListener('change', () => {
  selectedImage = imageInput.files[0] || null;
  $('#file-name').textContent = selectedImage?.name || 'No image chosen';
  message.textContent = '';
});
document.addEventListener('paste', (event) => {
  if (choicesPanel.hidden || spinning) return;
  const imageItem = Array.from(event.clipboardData?.items || []).find((item) => item.type.startsWith('image/'));
  const image = imageItem?.getAsFile();
  if (!image) return;
  event.preventDefault();
  selectedImage = image;
  imageInput.value = '';
  $('#file-name').textContent = 'Pasted image ready';
  message.textContent = '';
});
panelToggle.addEventListener('click', () => {
  choicesPanel.hidden = !choicesPanel.hidden;
  document.body.classList.toggle('panel-hidden', choicesPanel.hidden);
  panelToggle.setAttribute('aria-expanded', String(!choicesPanel.hidden));
  panelToggle.textContent = choicesPanel.hidden ? 'Show choices' : 'Hide choices';
});
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (spinning) return;
  const name = nameInput.value.trim();
  if (!name) {
    message.textContent = 'Please enter a name.';
    nameInput.focus();
    return;
  }
  message.textContent = '';
  spinning = true;
  render();
  try {
    const image = await prepareImage(selectedImage);
    if (saveChoices([...choices, { name, image }])) {
      form.reset();
      selectedImage = null;
      $('#file-name').textContent = 'No image chosen';
      result.hidden = true;
      nameInput.focus();
      render();
    }
  } catch (error) {
    message.textContent = error.message;
  } finally {
    spinning = false;
    if (pendingSharedNavigation) handleSharedNavigation();
    render();
  }
});
clearButton.addEventListener('click', () => {
  if (!spinning && window.confirm('Remove all choices from this wheel?') && saveChoices([])) {
    result.hidden = true;
    render();
  }
});
$('#result-close').addEventListener('click', () => { result.hidden = true; });
spinButton.addEventListener('click', () => {
  if (spinning || choices.length < 2) return;
  spinning = true;
  result.hidden = true;
  const winner = Math.floor(Math.random() * choices.length);
  const slice = 360 / choices.length;
  const target = (360 - (winner + 0.2 + Math.random() * 0.6) * slice) % 360;
  const delta = (target - (rotation % 360) + 360) % 360;
  rotation += 360 * 6 + delta;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const duration = reduced ? 0 : 5000;
  rotator.style.transition = duration ? `transform ${duration}ms cubic-bezier(.15,.7,.15,1)` : 'none';
  rotator.style.transform = `rotate(${rotation}deg)`;
  render();
  window.setTimeout(() => {
    spinning = false;
    $('#result-name').textContent = choices[winner].name;
    result.hidden = false;
    if (pendingSharedNavigation) handleSharedNavigation();
    render();
  }, duration);
});
render();
if (new URLSearchParams(location.hash.slice(1)).has('share')) handleSharedNavigation();

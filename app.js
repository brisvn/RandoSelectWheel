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
const imageCache = new Map();
let choices = [];
let rotation = 0;
let spinning = false;
let selectedImage = null;

try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  if (Array.isArray(saved)) choices = saved.filter((item) => item && typeof item.name === 'string' && typeof item.image === 'string');
} catch {
  message.textContent = 'Saved choices could not be loaded in this browser.';
}

function saveChoices(next) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    choices = next;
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
    render();
  }, duration);
});
render();

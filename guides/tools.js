import { coordinate, formatDMS, photoPDF } from './tool-core.js';

const form = document.querySelector('.tool');
const field = name => form.elements.namedItem(name);
const status = form.querySelector('[role=status]');
const output = form.querySelector('.result');
const files = field('photos');
const pages = [];
let url;

function clear() {
  if (url) URL.revokeObjectURL(url);
  url = null;
  output.replaceChildren();
  status.textContent = '';
  status.classList.remove('error');
}
function error(message) {
  status.textContent = message;
  status.classList.add('error');
}
function download(blob, name, preview = false) {
  url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = name;
  link.href = url;
  link.textContent = 'Download ' + name.split('.').pop().toUpperCase();
  output.append(link);
  if (preview) {
    const img = new Image();
    img.alt = 'Preview of the exported ' + name;
    img.src = url;
    output.append(img);
  }
}
function show(text) {
  const pre = document.createElement('pre');
  pre.textContent = text;
  output.append(pre);
}
function renderList() {
  const list = form.querySelector('ol');
  if (!list) return;
  list.replaceChildren();
  pages.forEach((file, i) => {
    const li = document.createElement('li');
    const name = document.createElement('span');
    name.textContent = (i + 1) + '. ' + file.name;
    li.append(name);
    for (const [label, offset] of [['↑', -1], ['↓', 1], ['Remove', 0]]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.setAttribute('aria-label', (offset ? (offset < 0 ? 'Move up ' : 'Move down ') : 'Remove ') + file.name);
      button.disabled = !pages[i + offset];
      button.onclick = () => {
        clear();
        pages.splice(i, 1);
        if (offset) pages.splice(i + offset, 0, file);
        renderList();
        list.children[Math.min(i + offset, pages.length - 1)]?.querySelector('button:enabled')?.focus();
      };
      li.append(button);
    }
    list.append(li);
  });
}
form.addEventListener('input', clear);
form.addEventListener('reset', () => {
  pages.length = 0;
  renderList();
  clear();
});
if (files?.multiple) files.onchange = () => {
  const additions = [...files.files];
  files.value = '';
  if (pages.length + additions.length > 12) return error('Choose up to 12 photos in total. The last selection was skipped.');
  pages.push(...additions);
  renderList();
};

const size = bytes => (bytes / 1000).toFixed(1) + ' KB';
const encode = (canvas, type, quality) => new Promise((resolve, reject) =>
  canvas.toBlob(blob => blob ? resolve(blob) : reject(Error('Could not export. Try a smaller image.')), type, quality));

async function photo(file, budget) {
  if (!file || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 20000000)
    throw Error('Select a JPG, PNG or WebP file up to 20 MB per photo.');
  const source = await createImageBitmap(file).catch(() => { throw Error('Cannot read ' + file.name + '. Try exporting it as a JPEG first.'); });
  const canvas = document.createElement('canvas');
  try {
    if (source.width * source.height > 40000000) throw Error('Use a photo up to 40 megapixels.');
    const ctx = canvas.getContext('2d', { alpha: false });
    const longest = Math.max(source.width, source.height);
    let edge = Math.min(longest, budget ? 4096 : 2400);
    while (edge >= Math.min(longest, 160)) {
      const width = canvas.width = Math.max(1, Math.round(source.width * edge / longest));
      const height = canvas.height = Math.max(1, Math.round(source.height * edge / longest));
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(source, 0, 0, width, height);
      if (!budget) return { width, height, jpeg: await encode(canvas, 'image/jpeg', .87) };
      let low = .52, high = .95, best;
      for (let i = 0; i < 7; i++) {
        const q = i === 0 ? low : (low + high) / 2;
        const blob = await encode(canvas, 'image/jpeg', q);
        if (blob.size <= budget) {
          best = blob;
          low = q;
        } else if (!best) break;
        else high = q;
      }
      if (best) return { width, height, jpeg: best };
      edge = Math.floor(edge * .8);
    }
    throw Error('Could not meet that size. Try a larger limit.');
  } finally {
    source.close();
    canvas.width = 0;
  }
}

const actions = {
  async compress() {
    const file = files.files[0];
    const { width, height, jpeg } = await photo(file, +field('kb').value * 1000);
    status.textContent = size(file.size) + ' → ' + size(jpeg.size) + ' · ' + width + ' × ' + height + ' px' +
      (jpeg.size >= file.size ? ' · Your original is already smaller or the same size.' : '');
    download(jpeg, 'compressed.jpg', true);
  },
  async pdf() {
    if (!pages.length) throw Error('Choose at least one photo.');
    const images = [];
    for (const file of pages) {
      status.textContent = 'Preparing page ' + (images.length + 1) + ' of ' + pages.length + '…';
      images.push(await photo(file));
    }
    const pdf = photoPDF(images);
    status.textContent = images.length + (images.length === 1 ? ' page' : ' pages') + ' · ' + size(pdf.size);
    download(pdf, 'photos.pdf');
  },
  gps() {
    const lat = coordinate(field('lat').value, 'lat');
    const lon = coordinate(field('lon').value, 'lon');
    show([lat, lon].map(v => v.toFixed(7)).join(', ') + '\n' + formatDMS(lat, 'lat') + '  ' + formatDMS(lon, 'lon'));
    status.textContent = 'Latitude, longitude · decimal degrees and DMS';
  },
  async qr() {
    const bytes = new TextEncoder().encode(field('payload').value.trim());
    if (!bytes.length || bytes.length > 500) throw Error('Enter 1 to 500 bytes of text. Some characters use several bytes.');
    const { default: QRCode } = await import('./vendor/qr.js');
    const qr = new QRCode(-1, 0);
    qr.addData(String.fromCharCode(...bytes));
    qr.make();
    const count = qr.getModuleCount();
    const canvas = document.createElement('canvas');
    const step = Math.floor(1024 / (count + 8));
    canvas.width = canvas.height = (count + 8) * step;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'black';
    for (let y = 0; y < count; y++) for (let x = 0; x < count; x++)
      if (qr.isDark(y, x)) ctx.fillRect((x + 4) * step, (y + 4) * step, step, step);
    download(await encode(canvas, 'image/png'), 'qr.png', true);
    status.textContent = bytes.length + ' bytes · ' + count + ' × ' + count + ' modules · ' + canvas.width + ' px';
  },
  json() {
    const input = field('payload').value.trim();
    if (!input) throw Error('Paste a JSON value first.');
    JSON.parse(input);
    // Preserve numeric precision, escape sequences and repeated keys during indentation.
    let depth = 0, formatted = '';
    const newline = () => '\n' + '  '.repeat(depth);
    for (const [token] of input.matchAll(/"(?:\\.|[^"\\])*"|\S/g)) {
      if (token === '{' || token === '[') {
        if (++depth > 80) throw Error('Valid JSON. Preview is limited to 80 levels.');
        formatted += token + newline();
      } else if (token === '}' || token === ']') {
        depth--;
        formatted += newline() + token;
      } else formatted += token === ',' ? ',' + newline() : token === ':' ? ': ' : token;
    }
    status.textContent = 'Valid JSON syntax · ' + new TextEncoder().encode(input).length + ' bytes before formatting';
    download(new Blob([formatted], {type: 'application/json'}), 'formatted.json');
    show(formatted);
  }
};
form.onsubmit = async event => {
  event.preventDefault();
  clear();
  const controls = form.querySelector('fieldset');
  controls.disabled = true;
  status.textContent = 'Working…';
  try {
    await actions[form.dataset.tool]();
  } catch (e) {
    error(e.message);
  } finally {
    controls.disabled = false;
  }
};
// Enable only after the local handler is installed. Never submit fields to a server.
form.querySelector('fieldset').disabled = false;

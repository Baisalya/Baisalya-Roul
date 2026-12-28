// Convert once to integer hundredths of a second so that rounding carries to minutes.
export function formatDMS(value, axis) {
  const total = Math.round(Math.abs(value) * 360000);
  const hemisphere = axis === 'lat' ? 'NS' : 'EW';
  const side = hemisphere[Number(value < 0 || Object.is(value, -0))];
  return Math.floor(total / 360000) + '° ' + Math.floor(total / 6000) % 60 + '′ ' +
    ((total % 6000) / 100).toFixed(2) + '″ ' + side;
}

export function coordinate(input, axis) {
  const text = input.trim().toUpperCase();
  const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text);
  const parts = text.match(/^(\d+)(?:\s*[°º]\s*|\s+)(\d+)(?:\s*['′]\s*|\s+)(\d+(?:\.\d+)?)\s*["″]?\s*([NSEW])$/);
  const isLat = axis === 'lat';
  const name = isLat ? 'Latitude' : 'Longitude';
  let value;
  if (decimal) value = Number(text);
  else if (parts && (isLat ? 'NS' : 'EW').includes(parts[4]) && +parts[2] < 60 && +parts[3] < 60) {
    value = (+parts[1] + parts[2] / 60 + parts[3] / 3600) * ('SW'.includes(parts[4]) ? -1 : 1);
  } else throw Error(name + ' needs signed decimal degrees or degrees, minutes and seconds with ' + (isLat ? 'N/S.' : 'E/W.'));
  const max = isLat ? 90 : 180;
  if (Math.abs(value) > max) throw Error(name + ' must be between −' + max + ' and ' + max + ' degrees.');
  return value;
}

// Write binary JPEG streams directly. Count bytes rather than JS string lengths.
export function photoPDF(pages) {
  const parts = [], offsets = [0], encode = new TextEncoder();
  let length = 0;
  function add(data) {
    const bytes = typeof data === 'string' ? encode.encode(data) : data;
    parts.push(bytes);
    length += bytes.size ?? bytes.byteLength;
  }
  function object(value, stream) {
    offsets.push(length);
    add((offsets.length - 1) + ' 0 obj\n<< ' + value);
    if (stream) {
      add(' /Length ' + stream.size + ' >>\nstream\n');
      add(stream);
      add('\nendstream\n');
    } else add(' >>\n');
    add('endobj\n');
  }
  add('%PDF-1.4\n%âãÏÓ\n');
  object('/Type /Catalog /Pages 2 0 R');
  object('/Type /Pages /Count ' + pages.length + ' /Kids [' + pages.map((_, i) => 3 + i * 3 + ' 0 R').join(' ') + ']');
  for (const { width, height, jpeg } of pages) {
    const [w, h] = width > height ? [842, 595] : [595, 842];
    const scale = Math.min((w - 56) / width, (h - 56) / height);
    const matrix = [width * scale, 0, 0, height * scale, (w - width * scale) / 2, (h - height * scale) / 2];
    const id = offsets.length;
    object('/Type /Page /Parent 2 0 R /MediaBox [0 0 ' + w + ' ' + h + '] /Resources << /XObject << /Pic ' +
      (id + 1) + ' 0 R >> >> /Contents ' + (id + 2) + ' 0 R');
    object('/Type /XObject /Subtype /Image /Width ' + width + ' /Height ' + height +
      ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode', jpeg);
    object('', new Blob(['q\n' + matrix.map(x => x.toFixed(3)).join(' ') + ' cm\n/Pic Do\nQ']));
  }
  const start = length;
  add('xref\n0 ' + offsets.length + '\n0000000000 65535 f \n');
  for (const offset of offsets.slice(1)) add(String(offset).padStart(10, '0') + ' 00000 n \n');
  add('trailer\n<< /Size ' + offsets.length + ' /Root 1 0 R >>\nstartxref\n' + start + '\n%%EOF\n');
  return new Blob(parts, { type: 'application/pdf' });
}

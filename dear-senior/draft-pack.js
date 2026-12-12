// Offline, uncompressed ZIP. No network or persistent browser storage.
window.packStory = async function packStory({title, text, byline, contact, files = [], photoText}) {
  if (files.length > 10 || files.reduce((n, f) => n + f.size, 0) > 60 * 1024 * 1024)
    throw new RangeError('첨부 파일은 최대 10개, 합계 60MB까지 담을 수 있습니다.');

  const fields = [['제목',title], ['글쓴이',byline], ['연락처',contact], ['본문',text], ['사진에서 읽은 글',photoText]];
  const draft = fields.filter(([,v]) => v != null && String(v).trim())
    .map(([label,v]) => label + '\n' + v).join('\n\n').replace(/\r\n?|\n/g, '\r\n');
  const entries = [['원고.txt', new Blob(['\uFEFF', draft])]];
  files.forEach((f, i) => {
    const base = f.name.normalize('NFKC').split(/[\\/]/).pop();
    const ext = base.match(/\.(?:txt|pdf|hwp|hwpx|docx?|rtf|odt|jpe?g|png|webp|heic|heif|gif|tiff?|avif|bmp)$/i)?.[0];
    const stem = base.slice(0, ext ? -ext.length : undefined).replace(/[^\p{L}\p{N} _-]+/gu, '_').replace(/^[ _]+|[ _]+$/g, '');
    const clean = Array.from(stem).slice(0, 55).join('') || '첨부';
    entries.push([String(i+1).padStart(2,'0') + '_' + clean + (ext || '.bin'), f]);
  });

  const crcTable = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let bit = 0; bit < 8; bit++) c = (c >>> 1) ^ ((c & 1) ? 0xedb88320 : 0);
    crcTable[i] = c;
  }
  const now = new Date();
  const date = ((now.getFullYear()-1980) << 9) | ((now.getMonth()+1) << 5) | now.getDate();
  const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >>> 1);
  const encoder = new TextEncoder(), parts = [], directory = [];
  let offset = 0, directorySize = 0;
  for (const [filename, blob] of entries) {
    const name = encoder.encode(filename);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) crc = (crc >>> 8) ^ crcTable[(crc ^ bytes[i]) & 255];
    const header = new DataView(new ArrayBuffer(30));
    header.setUint32(0, 0x04034b50, true);
    header.setUint16(4, 20, true);
    header.setUint16(6, 0x800, true); // UTF-8 names, compression method 0
    header.setUint16(10, time, true);
    header.setUint16(12, date, true);
    header.setUint32(14, ~crc, true);
    header.setUint32(18, bytes.length, true);
    header.setUint32(22, bytes.length, true);
    header.setUint16(26, name.length, true);
    parts.push(header, name, blob);
    const record = new DataView(new ArrayBuffer(46));
    record.setUint32(0, 0x02014b50, true);
    record.setUint16(4, 20, true);
    new Uint8Array(record.buffer).set(new Uint8Array(header.buffer, 4), 6);
    record.setUint32(42, offset, true);
    directory.push(record, name);
    offset += 30 + name.length + bytes.length;
    directorySize += 46 + name.length;
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, entries.length, true);
  end.setUint16(10, entries.length, true);
  end.setUint32(12, directorySize, true);
  end.setUint32(16, offset, true);
  return new Blob([...parts, ...directory, end], {type:'application/zip'});
};

/*
 * BO2 FOV patcher: reads the game engines out of a T6Requiem APK (Android, experimental).
 *
 * An APK is a zip. T6Requiem ships the same engine as Requiem NX on the Switch, as
 * assets/guest/t6zm_guest.elf (Zombies) and assets/guest/t6mp_guest.elf (Multiplayer). This file
 * finds those two entries through the zip's central directory, unpacks them in the browser and
 * checks their CRC-32. The APK itself is never changed.
 */
(function (root) {
  'use strict';

  const GUESTS = ['assets/guest/t6zm_guest.elf', 'assets/guest/t6mp_guest.elf'];
  const EOCD_SIG = 0x06054b50, CD_SIG = 0x02014b50, LOCAL_SIG = 0x04034b50;

  class ApkError extends Error {
    constructor(code, detail) { super(detail || code); this.code = code; }
  }

  async function read(blob, off, len) {
    return new DataView(await blob.slice(off, off + len).arrayBuffer());
  }

  async function isZip(blob) {
    if (blob.size < 22) return false;
    const v = await read(blob, 0, 4);
    return v.getUint32(0, true) === LOCAL_SIG;
  }

  // End of central directory: in the last 64 KB + 22 bytes (the zip comment is at most 64 KB).
  async function findCentralDirectory(blob) {
    const tail = Math.min(blob.size, 0x10000 + 22);
    const v = await read(blob, blob.size - tail, tail);
    for (let i = tail - 22; i >= 0; i--) {
      if (v.getUint32(i, true) !== EOCD_SIG) continue;
      const count = v.getUint16(i + 10, true), size = v.getUint32(i + 12, true), off = v.getUint32(i + 16, true);
      if (count === 0xffff || off === 0xffffffff) throw new ApkError('zip64', 'zip64 archives are not supported');
      return { count, size, off };
    }
    throw new ApkError('notzip', 'no end of central directory');
  }

  async function listEntries(blob) {
    const { count, size, off } = await findCentralDirectory(blob);
    const v = await read(blob, off, size);
    const dec = new TextDecoder();
    const out = new Map();
    let p = 0;
    for (let n = 0; n < count && p + 46 <= v.byteLength; n++) {
      if (v.getUint32(p, true) !== CD_SIG) throw new ApkError('notzip', 'bad central directory');
      const nameLen = v.getUint16(p + 28, true), extraLen = v.getUint16(p + 30, true), commentLen = v.getUint16(p + 32, true);
      const name = dec.decode(new Uint8Array(v.buffer, v.byteOffset + p + 46, nameLen));
      out.set(name, {
        name, method: v.getUint16(p + 10, true), crc: v.getUint32(p + 16, true),
        compSize: v.getUint32(p + 20, true), size: v.getUint32(p + 24, true), local: v.getUint32(p + 42, true),
      });
      p += 46 + nameLen + extraLen + commentLen;
    }
    return out;
  }

  async function entryBlob(blob, e) {
    const h = await read(blob, e.local, 30);
    if (h.getUint32(0, true) !== LOCAL_SIG) throw new ApkError('notzip', 'bad local header for ' + e.name);
    const start = e.local + 30 + h.getUint16(26, true) + h.getUint16(28, true);
    const raw = blob.slice(start, start + e.compSize);
    if (e.method === 0) return raw;
    if (e.method !== 8) throw new ApkError('method', `unsupported compression ${e.method} for ${e.name}`);
    if (typeof DecompressionStream !== 'function') throw new ApkError('browser', 'this browser cannot unpack zip data (DecompressionStream missing)');
    const stream = raw.stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Blob([await new Response(stream).arrayBuffer()], { type: 'application/octet-stream' });
  }

  /**
   * Resolves to [{ path, blob }] for the engines found in the APK (Zombies first).
   * Throws an ApkError: 'notzip' | 'noguest' | 'zip64' | 'method' | 'browser' | 'badcrc'.
   * crc32: function(Blob) -> Promise<number> (zip.js).
   */
  async function extractGuests(blob, crc32) {
    const entries = await listEntries(blob);
    const found = GUESTS.map(n => entries.get(n)).filter(Boolean);
    if (!found.length) throw new ApkError('noguest', 'no assets/guest/t6zm_guest.elf or t6mp_guest.elf in this APK');
    const out = [];
    for (const e of found) {
      const data = await entryBlob(blob, e);
      if (data.size !== e.size || (crc32 && (await crc32(data)) >>> 0 !== e.crc >>> 0)) throw new ApkError('badcrc', e.name + ' failed its CRC check');
      out.push({ path: e.name, blob: data });
    }
    return out;
  }

  const api = { isZip, extractGuests, ApkError };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.FovApk = api;
})(typeof globalThis === 'undefined' ? this : globalThis);

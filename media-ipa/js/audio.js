// ---- Pemutar suara (tidak perlu diubah) ----
let voiceNow = null;

function collectVoicePaths(obj, out = []) {
    if (typeof obj === 'string') { if (obj) out.push(obj); }
    else if (obj && typeof obj === 'object') Object.values(obj).forEach(v => collectVoicePaths(v, out));
    return out;
}

// Muat semua file suara yang path-nya sudah diisi (path dipakai sebagai kunci)
function loadVoices(scene) {
    new Set(collectVoicePaths(SUARA)).forEach(path => {
        if (!scene.cache.audio.exists(path)) scene.load.audio(path, path);
    });
}

// Efek suara pendek: tidak menghentikan narasi yang sedang berjalan
function playSfx(scene, path, volume = 1) {
    if (!path) { console.warn('playSfx: path kosong, cek SUARA.sfx di suara.js'); return null; }
    if (!scene.cache.audio.exists(path)) { console.warn('playSfx: file tidak termuat:', path); return null; }
    const s = scene.sound.add(path, { volume });
    s.once('complete', () => s.destroy());
    s.play();
    return s;
}

function stopVoice() {
    if (voiceNow) {
        try { voiceNow.stop(); voiceNow.destroy(); } catch (e) { /* sudah dibuang */ }
        voiceNow = null;
    }
}

// Putar satu suara (suara sebelumnya dihentikan). Mengembalikan objek suara atau null.
function playVoice(scene, path) {
    stopVoice();
    if (!path || !scene.cache.audio.exists(path)) return null;
    const s = scene.sound.add(path);
    s.once('complete', () => { if (voiceNow === s) { s.destroy(); voiceNow = null; } });
    s.play();
    voiceNow = s;
    return s;
}

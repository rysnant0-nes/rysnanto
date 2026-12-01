// ---- ARIS layar soal: SVG dipasang langsung di halaman (inline) supaya CSS di dalam SVG
//      bisa diganti lewat atribut data-mood ('pikir' | 'senang' | 'sedih') dan data-bicara ('0' | '1') ----
let arisQuizSvgText = null;   // isi assets/aris_quiz.svg (diunduh sekali saja)
let arisQuizSeq = 0;

function loadArisQuizSvg(cb) {
    if (arisQuizSvgText) { cb(arisQuizSvgText); return; }
    const xhr = new XMLHttpRequest();
    xhr.open('GET', 'assets/aris_quiz.svg');
    xhr.onload = () => {
        const t = xhr.responseText || '';
        const ok = (xhr.status >= 200 && xhr.status < 300) || (xhr.status === 0 && t);
        if (ok && t.indexOf('<svg') >= 0) { arisQuizSvgText = t; cb(t); } else cb(null);
    };
    xhr.onerror = () => cb(null);
    xhr.send();
}

function buatSvgInline(text) {
    try {
        // id dibuat unik per salinan agar mask / pattern tidak bentrok
        const unik = text.replace(/_500_4/g, '_500_4_' + (++arisQuizSeq));
        const doc = new DOMParser().parseFromString(unik, 'image/svg+xml');
        const root = doc.documentElement;
        if (!root || root.nodeName.toLowerCase() !== 'svg' || doc.getElementsByTagName('parsererror').length) return null;
        const svg = document.importNode(root, true);
        svg.removeAttribute('width');
        svg.removeAttribute('height');
        svg.setAttribute('preserveAspectRatio', 'xMinYMax meet');
        return svg;
    } catch (e) { return null; }
}

// ---- ARIS animasi (assets/aris_animasi.svg): dipasang inline supaya mimiknya bisa dikendalikan kode ----
//      mood   : 'netral' | 'senang' | 'semangat' | 'kaget' | 'pikir' | 'sedih' | 'bangga'
//      bicara : true/false (mulut bergerak mengikuti suara)
//      lihat  : 'depan' | 'kiri' | 'kanan' | 'atas' | 'bawah' | 'kiriatas' | 'kananatas' | 'kiribawah' | 'kananbawah'
let arisAnimSvgText = null;
let arisAnimSeq = 0;

function loadArisAnimSvg(cb) {
    if (arisAnimSvgText) { cb(arisAnimSvgText); return; }
    const xhr = new XMLHttpRequest();
    xhr.open('GET', 'assets/aris_animasi.svg');
    xhr.onload = () => {
        const t = xhr.responseText || '';
        const ok = (xhr.status >= 200 && xhr.status < 300) || (xhr.status === 0 && t);
        if (ok && t.indexOf('<svg') >= 0) { arisAnimSvgText = t; cb(t); } else cb(null);
    };
    xhr.onerror = () => cb(null);
    xhr.send();
}

function buatArisAnimInline(text) {
    try {
        const unik = text.replace(/_577_2/g, '_577_2_' + (++arisAnimSeq));   // id unik per salinan
        const doc = new DOMParser().parseFromString(unik, 'image/svg+xml');
        const root = doc.documentElement;
        if (!root || root.nodeName.toLowerCase() !== 'svg' || doc.getElementsByTagName('parsererror').length) return null;
        const svg = document.importNode(root, true);
        svg.removeAttribute('width');
        svg.removeAttribute('height');
        return svg;
    } catch (e) { return null; }
}

function aturArisSvg(svg, o) {
    if (!svg) return;
    const mood = o.mood || 'netral';
    svg.setAttribute('data-mood', mood);
    svg.setAttribute('data-bicara', o.bicara ? '1' : '0');
    svg.setAttribute('data-lihat', o.lihat || (mood === 'pikir' ? 'kiriatas' : 'depan'));
}

// Pengendali satu ARIS: simpan keadaan, terapkan ke SVG kalau sudah terpasang.
function buatKendaliAris() {
    const k = {
        svg: null, ops: { mood: 'netral', bicara: false, lihat: '' }, gen: 0, timer: null,
        pasang(svg) { k.svg = svg; k.terap(); },
        terap() { if (k.svg) aturArisSvg(k.svg, k.ops); },
        set(o) { Object.assign(k.ops, o); k.terap(); },
        // mulut bergerak selama suara diputar (tanpa file suara: perkiraan waktu baca)
        bicaraSuara(suara, teks) {
            const my = ++k.gen;
            clearTimeout(k.timer);
            k.set({ bicara: true });
            const henti = () => {
                if (k.gen !== my) return;
                clearTimeout(k.timer);
                k.set({ bicara: false });
            };
            if (suara) {
                suara.once('complete', henti);
                suara.once('stop', henti);
                if (suara.duration) k.timer = setTimeout(henti, suara.duration * 1000 + 1200);
            } else {
                k.timer = setTimeout(henti, Math.max(1500, (teks || '').length * 60));
            }
        },
        diam() { ++k.gen; clearTimeout(k.timer); k.set({ bicara: false }); }
    };
    return k;
}
// Metode kuis dan ilustrasi penjelasan untuk GameScene (dimuat setelah game-scene.js).
class KuisMethods {
    // ---- PEMBUKA KUIS: ARIS muncul di tengah, latar hitam transparan + blur tipis ----
    checkQuizUnlock() {
        if (this.quizUnlocked || !this.ready) return;
        if (!QUIZ_REQUIRED.every(k => this.explained[k])) return;
        this.quizUnlocked = true;
        this.time.delayedCall(700, () => {
            if (this.arisBusy) { this.quizUnlocked = false; return; }   // ada penjelasan lain, coba lagi nanti
            this.startQuizIntro();
        });
    }

    startQuizIntro() {
        this.arisBusy = true;
        this.freeze = true;
        this.quizEnsureStyle();

        const ov = document.createElement('div');
        ov.id = 'kuis-overlay';
        document.body.appendChild(ov);
        this.quizOverlay = ov;
        requestAnimationFrame(() => ov.classList.add('show'));

        const wrap = this.quizWrap('png');
        wrap.classList.add('samping');
        const kolom = this.quizEl('div', 'kuis-kolom', '', wrap);
        const box = this.quizEl('div', 'kuis-box', '', kolom);
        const btn = this.quizEl('button', 'kuis-btn kuis-hide', KUIS_BUTTON_TEXT, kolom);

        const s = playVoice(this, SUARA.kuisIntro);
        if (this.quizAnimK) {
            this.quizAnimK.set({ mood: 'semangat', lihat: 'depan' });
            this.quizAnimK.bicaraSuara(s, KUIS_INTRO_TEXT);
        }
        const dur = s ? s.duration * 1000 : 0;
        const delay = s ? Phaser.Math.Clamp(dur * 0.9 / KUIS_INTRO_TEXT.length, 20, 120) : 40;
        let i = 0;
        this.quizTimer = setInterval(() => {
            i++;
            box.textContent = KUIS_INTRO_TEXT.slice(0, i);
            if (i >= KUIS_INTRO_TEXT.length) {
                clearInterval(this.quizTimer);
                this.quizTimer = null;
                setTimeout(() => btn.classList.remove('kuis-hide'), s ? Math.max(0, dur - i * delay) : 300);
            }
        }, delay);

        btn.addEventListener('click', () => this.startQuiz());
        this.events.once('shutdown', () => this.closeQuizIntro());
    }

    closeQuizIntro() {
        if (this.quizTimer) { clearInterval(this.quizTimer); this.quizTimer = null; }
        this.quizToken = (this.quizToken || 0) + 1;
        clearTimeout(this.quizNarTimer);
        this.quizSelesaiIlustrasi();
        stopVoice();
        this.quizBuangSfx();
        this.removeQuizThink(false);
        const ov = this.quizOverlay;
        this.quizOverlay = null;
        if (!ov) return;
        ov.classList.remove('show');
        setTimeout(() => ov.remove(), 450);
        this.freeze = false;
        this.arisBusy = false;
    }

    // ---- Alat bantu DOM untuk layar kuis ----
    quizEnsureStyle() {
        if (document.getElementById('kuis-style')) return;
        const st = document.createElement('style');
        st.id = 'kuis-style';
        st.textContent =
            '@keyframes kuisMasuk{from{opacity:0;transform:translate(-70px,90px) scale(.8)}to{opacity:1;transform:none}}' +
            '@keyframes kuisFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}' +
            '#kuis-overlay{position:fixed;inset:0;z-index:1000;display:flex;overflow:auto;padding:20px;box-sizing:border-box;' +
            'background:rgba(0,0,0,0.55);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);' +
            'opacity:0;transition:opacity .45s ease;font-family:Courier,monospace;color:#fff}' +
            '#kuis-overlay.show{opacity:1}' +
            '.kuis-wrap{margin:auto;width:100%;max-width:600px;display:flex;flex-direction:column;align-items:center;gap:14px}' +
            '.kuis-wrap img{max-height:34vh;max-width:70vw;object-fit:contain;animation:kuisFloat 3s ease-in-out infinite}' +
            '.kuis-wrap.samping{max-width:960px;flex-direction:row;align-items:center;gap:28px}' +
            '.kuis-wrap.samping .animasi{flex:0 0 auto;max-height:56vh;max-width:40%}' +
            '.kuis-kolom{flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:16px}' +
            '.kuis-wrap.samping .kuis-box{text-align:left}' +
            '@media (max-width:640px){.kuis-wrap.samping{flex-direction:column;max-width:600px}' +
            '.kuis-wrap.samping .animasi{max-height:30vh;max-width:70vw}.kuis-kolom{align-items:center;width:100%}' +
            '.kuis-wrap.samping .kuis-box{text-align:center}}' +
            '.kuis-wrap .animasi{max-height:36vh;animation:kuisMasuk .7s cubic-bezier(.2,.9,.3,1.25)}' +
            '.kuis-wrap svg.animasi{display:block;height:36vh;width:auto;aspect-ratio:742/927}' +
            '.kuis-wrap.samping svg.animasi{height:56vh}@media (max-width:640px){.kuis-wrap.samping svg.animasi{height:30vh;max-width:70vw}}' +
            '@keyframes kuisNaik{from{transform:translateY(105%)}to{transform:translateY(42%)}}' +
            '@keyframes kuisTurun{from{transform:translateY(42%)}to{transform:translateY(105%)}}' +
            '.kuis-pikir{position:fixed;left:-2vw;bottom:0;z-index:1001;height:90vh;width:min(64.2vh,48vw);' +
            'pointer-events:none;user-select:none;-webkit-user-drag:none;' +
            'animation:kuisNaik .8s cubic-bezier(.34,1.4,.64,1) both}' +
            '.kuis-pikir svg,.kuis-pikir img{display:block;width:100%;height:100%;object-fit:contain;object-position:left bottom}' +
            '.kuis-pikir.turun{animation:kuisTurun .35s ease-in both}' +
            '@media (max-width:640px){.kuis-pikir{height:58vh;width:min(41.4vh,64vw)}.kuis-wrap.pikir{padding-bottom:34vh}}' +
            '.kuis-box{width:100%;box-sizing:border-box;min-height:3.2em;background:#000;font-size:20px;line-height:1.4;' +
            'padding:12px 16px;border-radius:8px;text-align:center}' +
            '.kuis-box.soal{text-align:left;font-size:19px}' +
            '.kuis-head{width:100%;display:flex;justify-content:space-between;font-size:16px;color:#ccc}' +
            '.kuis-bar{width:100%;height:6px;background:#333;border-radius:3px;overflow:hidden}' +
            '.kuis-bar>div{height:100%;background:#ff0;transition:width .3s}' +
            '.kuis-opts{width:100%;display:flex;flex-direction:column;gap:10px}' +
            '.kuis-opt,.kuis-btn{font-family:inherit;font-size:18px;color:#fff;background:#333;border:2px solid #666;' +
            'border-radius:8px;padding:11px 16px;cursor:pointer;text-align:left;transition:background .2s,opacity .3s}' +
            '.kuis-btn{background:#444;border-color:#444;text-align:center;font-size:20px;padding:10px 26px}' +
            '.kuis-opt:hover:not(:disabled),.kuis-btn:hover:not(:disabled){background:#666}' +
            '.kuis-btn:disabled{opacity:.4;cursor:not-allowed}' +
            '.kuis-opt:disabled{cursor:default}' +
            '.kuis-opt.benar{background:#1e7a3c;border-color:#3ddc84}' +
            '.kuis-opt.salah{background:#8a2323;border-color:#ff6b6b}' +
            '.kuis-fb{width:100%;box-sizing:border-box;background:#000;border-left:4px solid #ff0;border-radius:6px;' +
            'padding:10px 14px;font-size:17px;line-height:1.4}' +
            '.kuis-fb.benar{border-color:#3ddc84}.kuis-fb.salah{border-color:#ff6b6b}' +
            '.kuis-row{display:flex;gap:12px;flex-wrap:wrap;justify-content:center}' +
            '.kuis-hide{opacity:0;pointer-events:none}' +
            '#kuis-overlay.show.sembunyi{opacity:0;pointer-events:none}' +
            '.kuis-sub{position:fixed;z-index:1002;left:min(64.2vh,48vw);right:3vw;bottom:calc(40px + 2vh);box-sizing:border-box;' +
            'background:rgba(0,0,0,.88);color:#fff;font-family:Courier,monospace;font-size:19px;line-height:1.4;' +
            'padding:12px 16px;border-radius:8px;opacity:0;transition:opacity .4s ease .35s}' +
            '.kuis-sub.show{opacity:1}' +
            '.kuis-lewati{position:fixed;z-index:1002;right:3vw;bottom:8px;font-family:Courier,monospace;font-size:14px;' +
            'color:#fff;background:#333;border:1px solid #666;border-radius:6px;padding:4px 12px;cursor:pointer}' +
            '@media (max-width:640px){.kuis-sub{left:3vw;font-size:16px}}';
        document.head.appendChild(st);
    }

    quizEl(tag, cls, text, parent) {
        const el = document.createElement(tag);
        if (cls) el.className = cls;
        if (text) el.textContent = text;
        if (parent) parent.appendChild(el);
        return el;
    }

    // Kosongkan layar dan buat wadah baru. mode 'svg': ARIS berpikir (soal); lainnya: ARIS melambai (pembuka, hasil).
    quizWrap(mode) {
        const ov = this.quizOverlay;
        ov.replaceChildren();
        const wrap = this.quizEl('div', 'kuis-wrap', '', ov);
        const png = this.textures.get('astronaut').getSourceImage().src;
        if (mode === 'svg') {
            wrap.classList.add('pikir');
            if (!this.quizThinkImg) {
                const t = document.createElement('div');
                t.className = 'kuis-pikir';
                document.body.appendChild(t);
                this.quizThinkImg = t;
                this.quizArisMood = 'pikir';
                this.quizArisBicara = false;
                this.pasangArisQuiz(t, png);
            }
            return wrap;
        }
        this.removeQuizThink(true);
        if (this.quizAnimK) { this.quizAnimK.diam(); this.quizAnimK = null; }
        if (mode === 'none') return wrap;
        let svgAnim = null;
        loadArisAnimSvg(text => { svgAnim = text && buatArisAnimInline(text); });   // sudah tersimpan sejak intro
        if (svgAnim) {
            svgAnim.setAttribute('class', svgAnim.getAttribute('class') + ' animasi');
            wrap.appendChild(svgAnim);
            this.quizAnimK = buatKendaliAris();
            this.quizAnimK.pasang(svgAnim);
            return wrap;
        }
        const img = this.quizEl('img', 'animasi', '', wrap);
        img.alt = 'ARIS';
        img.onerror = () => { img.onerror = null; img.src = png; };
        img.src = 'assets/aris_animasi.svg';
        return wrap;
    }

    removeQuizThink(anim) {
        const t = this.quizThinkImg;
        if (!t) return;
        this.quizThinkImg = null;
        this.quizSvg = null;
        clearTimeout(this.quizBicaraTimer);
        if (anim) {
            t.classList.add('turun');
            setTimeout(() => t.remove(), 360);
        } else {
            t.remove();
        }
    }

    // Pasang SVG ARIS ke wadah; kalau gagal dimuat, pakai <img> biasa (ekspresi dan gerak bicara tidak berubah).
    pasangArisQuiz(t, png) {
        this.quizSvg = null;
        const pakaiGambar = () => {
            if (this.quizThinkImg !== t) return;
            const img = document.createElement('img');
            img.alt = 'ARIS';
            img.onerror = () => { img.onerror = null; img.src = png; };
            img.src = 'assets/aris_quiz.svg';
            t.appendChild(img);
        };
        loadArisQuizSvg(text => {
            if (this.quizThinkImg !== t) return;
            const svg = text && buatSvgInline(text);
            if (!svg) { pakaiGambar(); return; }
            t.appendChild(svg);
            this.quizSvg = svg;
            this.terapkanArisQuiz();
        });
    }

    setArisMood(mood) {
        this.quizArisMood = mood;
        this.terapkanArisQuiz();
    }

    setArisBicara(on) {
        this.quizArisBicara = !!on;
        this.terapkanArisQuiz();
    }

    terapkanArisQuiz() {
        const s = this.quizSvg;
        if (!s) return;
        s.setAttribute('data-mood', this.quizArisMood || 'pikir');
        s.setAttribute('data-bicara', this.quizArisBicara ? '1' : '0');
    }

    // ARIS "bicara" selama suara penjelasan diputar (tanpa file suara: selama perkiraan waktu baca).
    arisBicaraSampai(suara, teks, tok, onSelesai) {
        clearTimeout(this.quizBicaraTimer);
        this.setArisBicara(true);
        const selesai = () => {
            clearTimeout(this.quizBicaraTimer);
            if (tok !== this.quizToken) return;
            this.setArisBicara(false);
            if (onSelesai) onSelesai();
        };
        if (suara) {
            suara.once('complete', selesai);
            suara.once('stop', selesai);
            // jaring pengaman: kalau event suara tidak terpanggil, tetap kembali ke kuis
            if (suara.duration) this.quizBicaraTimer = setTimeout(selesai, suara.duration * 1000 + 1500);
        } else {
            this.quizBicaraTimer = setTimeout(selesai, Math.max(2500, (teks || '').length * 60));
        }
    }

    // ---- Ilustrasi saat penjelasan: layar kuis disembunyikan, simulasi menampilkan adegannya, lalu kembali ke kuis ----
    quizMulaiIlustrasi(si, suara, teks) {
        const daftar = [].concat(KUIS_ADEGAN[si] || []).filter(Boolean);
        if (!daftar.length || !this.quizOverlay || this.quizIlus) return;
        const dur = (suara && suara.duration) ? suara.duration * 1000 : Math.max(2500, (teks || '').length * 60);

        this.quizIlus = {
            timers: [],
            sim: {
                mode: this.mode,
                pos: JSON.parse(JSON.stringify(this.pos)),
                moonAngle: this.moonAngle, earthAngle: this.earthAngle,
                highlightType: this.highlightType,
                handledKey: this.handledKey, eventFresh: this.eventFresh,
                pendingKey: this.pendingKey, pendingSince: this.pendingSince
            }
        };
        this.mode = 'manual';
        this.quizAturAdegan(daftar[0]);
        daftar.forEach((k, i) => {
            if (i > 0) this.quizIlus.timers.push(setTimeout(() => this.quizAturAdegan(k), dur * i / daftar.length));
        });
        this.quizOverlay.classList.add('sembunyi');
        this.quizTampilSub(teks || '', dur);
    }

    // Tata Matahari, Bumi, dan Bulan untuk satu adegan, lalu geser halus ke posisi itu
    quizAturAdegan(kunci) {
        if (!this.quizIlus) return;
        const [jenis, level] = String(kunci).split('-');
        const { width: w, height: h } = this.scale;
        const sx = 0.75 * w, sy = 0.5 * h, ex = 0.25 * w, ey = 0.3 * h;
        const aSun = Math.atan2(sy - ey, sx - ex);
        let ang, dist;
        if (jenis === 'solar') {
            ang = aSun + (level === 'Total' ? 0 : -0.24);
            dist = Math.hypot(sx - ex, sy - ey) * 0.5;
        } else {
            ang = aSun + Math.PI + (level === 'Total' ? 0 : 0.6);
            dist = Math.max(140, (this.earth.displayWidth + this.moon.displayWidth) / 2 + 80);
        }
        const m = 40;
        let mx = ex + Math.cos(ang) * dist, my = ey + Math.sin(ang) * dist;
        for (let i = 0; i < 12 && (mx < m || mx > w - m || my < m || my > h - m) && dist > 60; i++) {
            dist *= 0.9;
            mx = ex + Math.cos(ang) * dist;
            my = ey + Math.sin(ang) * dist;
        }
        this.pos.sun = { nx: sx / w, ny: sy / h };
        this.pos.earth = { nx: ex / w, ny: ey / h };
        this.pos.moon = { nx: mx / w, ny: my / h };
        this.highlightType = jenis === 'solar' ? 'solar' : 'lunar';

        const tujuan = { sun: [sx, sy], earth: [ex, ey], moon: [mx, my] };
        ['sun', 'earth', 'moon'].forEach(k => {
            this.tweens.killTweensOf(this[k]);
            this.tweens.add({ targets: this[k], x: tujuan[k][0], y: tujuan[k][1], duration: 700, ease: 'Sine.easeInOut' });
        });
    }

    // Kembali ke kuis: tampilan simulasi dipulihkan persis seperti sebelum penjelasan
    quizSelesaiIlustrasi() {
        const il = this.quizIlus;
        if (!il) return;
        this.quizIlus = null;
        il.timers.forEach(clearTimeout);
        this.quizHapusSub();
        if (this.quizOverlay) this.quizOverlay.classList.remove('sembunyi');
        try {
            [this.sun, this.earth, this.moon].forEach(b => this.tweens.killTweensOf(b));
            const s = il.sim;
            this.mode = s.mode;
            this.pos = s.pos;
            this.moonAngle = s.moonAngle;
            this.earthAngle = s.earthAngle;
            this.highlightType = s.highlightType;
            if (this.mode === 'orbit') this.positionOrbit(); else this.relayout();
            this.evaluateEclipse();
            // supaya ARIS di simulasi tidak mengira ada gerhana baru setelah kuis ditutup
            this.handledKey = s.handledKey;
            this.eventFresh = s.eventFresh;
            this.pendingKey = s.pendingKey;
            this.pendingSince = s.pendingSince;
        } catch (e) { /* scene sudah ditutup */ }
    }

    // Teks penjelasan diketik di samping ARIS selama ilustrasi tampil
    quizTampilSub(teks, dur) {
        this.quizHapusSub();
        const sub = document.createElement('div');
        sub.className = 'kuis-sub';
        const lw = document.createElement('button');
        lw.className = 'kuis-lewati';
        lw.textContent = 'Lewati';
        lw.addEventListener('click', () => {
            stopVoice();                      // memicu event 'stop' sehingga kuis kembali tampil
            this.setArisBicara(false);
            this.quizSelesaiIlustrasi();
            if (this.quizBukaLanjut) this.quizBukaLanjut();
        });
        document.body.appendChild(sub);
        document.body.appendChild(lw);
        this.quizSubEl = [sub, lw];
        requestAnimationFrame(() => sub.classList.add('show'));
        const delay = Phaser.Math.Clamp(dur * 0.9 / Math.max(1, teks.length), 20, 120);
        let i = 0;
        this.quizSubTimer = setInterval(() => {
            i++;
            sub.textContent = teks.slice(0, i);
            if (i >= teks.length) clearInterval(this.quizSubTimer);
        }, delay);
    }

    quizHapusSub() {
        clearInterval(this.quizSubTimer);
        if (this.quizSubEl) this.quizSubEl.forEach(e => e.remove());
        this.quizSubEl = null;
    }

    // Efek benar / salah dibuat sekali di awal kuis, jadi saat jawaban dipilih tinggal diputar
    quizSiapkanSfx() {
        this.quizSfx = {};
        ['benar', 'salah'].forEach(k => {
            const p = SUARA.sfx[k];
            if (p && this.cache.audio.exists(p)) this.quizSfx[k] = this.sound.add(p);
        });
    }

    quizMainkanSfx(k) {
        const s = this.quizSfx && this.quizSfx[k];
        if (!s) return playSfx(this, SUARA.sfx[k]);
        try { s.stop(); } catch (e) { /* belum diputar */ }
        s.play();
        return s;
    }

    quizBuangSfx() {
        if (this.quizSfx) {
            Object.values(this.quizSfx).forEach(s => { try { s.destroy(); } catch (e) { /* sudah dibuang */ } });
            this.quizSfx = null;
        }
    }

    quizShuffle(arr) {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }

    // ---- Kuis ----
    startQuiz() {
        if (this.quizTimer) { clearInterval(this.quizTimer); this.quizTimer = null; }
        if (!this.quizSfx) this.quizSiapkanSfx();
        this.quizOrder = this.quizShuffle(KUIS_SOAL.map((_, i) => i));
        this.quizIdx = 0;
        this.quizScore = 0;
        this.showQuizQuestion();
    }

    showQuizQuestion() {
        if (!this.quizOverlay) return;
        const total = this.quizOrder.length;
        const si = this.quizOrder[this.quizIdx];
        const soal = KUIS_SOAL[si];

        this.quizToken = (this.quizToken || 0) + 1;
        clearTimeout(this.quizNarTimer);
        clearTimeout(this.quizBicaraTimer);
        this.quizSelesaiIlustrasi();
        const wrap = this.quizWrap('svg');
        this.setArisMood('pikir');
        this.setArisBicara(false);
        const head = this.quizEl('div', 'kuis-head', '', wrap);
        this.quizEl('span', '', 'Soal ' + (this.quizIdx + 1) + ' / ' + total, head);
        const scoreEl = this.quizEl('span', '', 'Benar: ' + this.quizScore, head);
        const bar = this.quizEl('div', 'kuis-bar', '', wrap);
        this.quizEl('div', '', '', bar).style.width = (this.quizIdx / total * 100) + '%';

        this.quizEl('div', 'kuis-box soal', soal.q, wrap);
        const opts = this.quizEl('div', 'kuis-opts', '', wrap);
        const fb = this.quizEl('div', 'kuis-fb kuis-hide', '', wrap);
        const nextBtn = this.quizEl('button', 'kuis-btn kuis-hide',
            this.quizIdx < total - 1 ? 'Lanjut' : 'Lihat Hasil', wrap);

        const btns = this.quizShuffle(soal.opsi.map((_, i) => i)).map(oi => {
            const b = this.quizEl('button', 'kuis-opt', soal.opsi[oi], opts);
            b.dataset.oi = oi;
            return b;
        });

        const bukaLanjut = () => { nextBtn.disabled = false; };
        this.quizBukaLanjut = bukaLanjut;

        let answered = false;
        btns.forEach(b => b.addEventListener('click', () => {
            if (answered) return;
            answered = true;
            const benar = Number(b.dataset.oi) === soal.jawab;
            if (benar) { this.quizScore++; scoreEl.textContent = 'Benar: ' + this.quizScore; }
            this.setArisMood(benar ? 'senang' : 'sedih');
            this.setArisBicara(false);
            stopVoice();
            const sfx = this.quizMainkanSfx(benar ? 'benar' : 'salah');
            const tok = this.quizToken;
            const teks = benar ? soal.benar : soal.salah;
            this.quizNarTimer = setTimeout(() => {
                if (tok === this.quizToken && this.quizOverlay) {
                    const v = playVoice(this, (benar ? SUARA.kuisBenar : SUARA.kuisSalah)[si]);
                    this.arisBicaraSampai(v, teks, tok, () => { this.quizSelesaiIlustrasi(); bukaLanjut(); });
                    this.quizMulaiIlustrasi(si, v, teks);
                }
            }, (sfx && sfx.duration) ? Math.max(0, sfx.duration * 1000 + KUIS_JEDA_NARASI) : 0);
            btns.forEach(x => {
                x.disabled = true;
                if (Number(x.dataset.oi) === soal.jawab) x.classList.add('benar');
            });
            if (!benar) b.classList.add('salah');
            fb.textContent = benar ? soal.benar : soal.salah;
            fb.classList.add(benar ? 'benar' : 'salah');
            fb.classList.remove('kuis-hide');
            nextBtn.disabled = true;
            nextBtn.classList.remove('kuis-hide');
        }));

        nextBtn.addEventListener('click', () => {
            if (nextBtn.disabled) return;
            this.quizIdx++;
            if (this.quizIdx < total) this.showQuizQuestion();
            else this.showQuizResult();
        });

        playVoice(this, SUARA.kuisSoal[si]);
    }

    showQuizResult() {
        if (!this.quizOverlay) return;
        this.quizToken++;
        clearTimeout(this.quizNarTimer);
        this.quizSelesaiIlustrasi();
        const total = this.quizOrder.length;
        const pct = Math.round(this.quizScore / total * 100);
        const tier = pct >= 80 ? 'tinggi' : (pct >= 50 ? 'sedang' : 'rendah');

        const wrap = this.quizWrap('none');
        this.quizEl('div', 'kuis-box', 'Skor kamu: ' + this.quizScore + ' dari ' + total + '  (' + pct + ')', wrap)
            .style.fontSize = '24px';
        this.quizEl('div', 'kuis-box', KUIS_HASIL[tier], wrap);
        const row = this.quizEl('div', 'kuis-row', '', wrap);
        this.quizEl('button', 'kuis-btn', 'Ulangi Kuis', row).addEventListener('click', () => this.startQuiz());
        this.quizEl('button', 'kuis-btn', 'Kembali ke Simulasi', row).addEventListener('click', () => this.closeQuizIntro());

        playVoice(this, SUARA.kuisHasil[tier]);
    }
}

Object.getOwnPropertyNames(KuisMethods.prototype)
    .filter(nama => nama !== 'constructor')
    .forEach(nama => { GameScene.prototype[nama] = KuisMethods.prototype[nama]; });
class GameScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameScene' });
    }

    preload() {
        this.load.image('sun', 'assets/sun.png');
        this.load.image('sunmap', 'assets/sun_map.jpg');
        this.load.image('earth', 'assets/bumi.png');
        this.load.image('earthmap', 'assets/earth_map.jpg');
        this.load.image('moon', 'assets/bulan.png');
        this.load.image('astronaut', 'assets/astrounut.png');
        loadVoices(this);
    }

    // ---- SETUP ----
    create() {
        this.cameras.main.setBackgroundColor(0x000000);
        this.cameras.main.fadeIn(500, 0, 0, 0);
        const { width: w, height: h } = this.scale;

        // Posisi mode manual disimpan dalam bentuk relatif (0..1) supaya ikut saat resize
        this.pos = {
            sun: { nx: 0.75, ny: 0.5 },
            earth: { nx: 0.25, ny: 0.3 },
            moon: { nx: 0.5, ny: 0.5 }
        };

        this.sun = this.createSun().setData('role', 'sun');
        this.earth = this.createEarth().setData('role', 'earth');
        this.moon = this.add.image(0, 0, 'moon').setScale(0.1).setInteractive().setData('role', 'moon');

        this.mode = 'manual';        // 'manual' | 'orbit'
        this.paused = false;
        this.speed = 1;
        this.earthAngle = Math.PI;
        this.moonAngle = Math.PI / 2;
        this.orbitR = 0;
        this.moonOrbitR = 0;
        this.ready = false;
        this.highlightActive = true;
        this.geo = { delta: 0, lat: 0, dSun: 1, dMoon: 1 };
        this.eclipse = null;
        this.lastMessage = '';

        this.explained = {};
        this.arisToken = 0;
        this.arisBusy = false;
        this.arisSide = 'left';     // 'left' (gerhana Matahari) | 'right' (gerhana Bulan)
        this.freeze = false;
        this.highlightType = null;  // 'solar' | 'lunar' saat highlight aktif
        this.pendingKey = null;
        this.pendingSince = 0;
        this.handledKey = null;
        this.eventFresh = true;

        this.stars = Array.from({ length: 30 }, () => ({
            x: Math.random(), y: Math.random(), r: Math.random() * 1.2 + 0.4
        }));

        this.astronaut = this.makeArisProxy();
        this.textBox = this.add.text(0, 0, '', {
            fontSize: '18px', fill: '#fff', backgroundColor: '#000',
            padding: { x: 10, y: 5 }, wordWrap: { width: 300 }
        }).setOrigin(0, 0.5).setAlpha(0);

        this.skipBtn = this.add.text(w - 20, 20, 'Lewati >>', {
            fontSize: '18px', fill: '#fff', backgroundColor: '#333', padding: { x: 10, y: 6 }
        }).setOrigin(1, 0).setDepth(20).setInteractive({ useHandCursor: true })
            .on('pointerdown', () => this.skipIntro());

        this.lines = this.add.graphics().setDepth(-1);
        this.fxG = this.add.graphics().setDepth(3);

        const labelStyle = { fontSize: '20px', fill: '#fff', backgroundColor: '#000', padding: { x: 5, y: 5 } };
        this.labels = {
            earth: this.add.text(0, 0, 'Bumi', labelStyle).setOrigin(0.5).setDepth(5),
            moon: this.add.text(0, 0, 'Bulan', labelStyle).setOrigin(0.5).setDepth(5),
            sun: this.add.text(0, 0, 'Matahari', labelStyle).setOrigin(0.5).setDepth(5)
        };

        this.eclipseText = this.add.text(w / 2, 60, '', {
            fontSize: '28px', fill: '#fff', backgroundColor: '#000', padding: { x: 12, y: 8 }
        }).setOrigin(0.5).setDepth(15).setAlpha(0);

        this.relayout();
        this.scale.on('resize', this.relayout, this);
        this.events.once('shutdown', () => {
            this.scale.off('resize', this.relayout, this);
            stopVoice();
            this.removeArisDom(this.astronaut);
            this.removeArisDom(this.aris);
        });

        this.animateAstronaut();
    }

    // ---- BOLA 3D BERSAMA (dipakai Bumi dan Matahari) ----
    readMapPixels(key) {
        const src = this.textures.get(key).getSourceImage();
        const cv = document.createElement('canvas');
        cv.width = src.width;
        cv.height = src.height;
        const cx = cv.getContext('2d');
        cx.drawImage(src, 0, 0);
        return { w: cv.width, h: cv.height, data: cx.getImageData(0, 0, cv.width, cv.height).data };
    }

    // Hitung sekali: normal bola, tepi halus, serta lintang & bujur awal tiap piksel
    buildSphereGrid(N, tiltDeg, mapH) {
        const R = N / 2, n = N * N;
        const nx = new Float32Array(n), ny = new Float32Array(n), nz = new Float32Array(n);
        const edge = new Float32Array(n), lon0 = new Float32Array(n), row = new Float32Array(n);
        const tilt = tiltDeg * Math.PI / 180;
        const ct = Math.cos(tilt), st = Math.sin(tilt);
        for (let j = 0; j < N; j++) {
            for (let i = 0; i < N; i++) {
                const k = j * N + i;
                const px = (i + 0.5 - R) / R, py = (j + 0.5 - R) / R;
                const d2 = px * px + py * py;
                if (d2 > 1) continue;
                const pz = Math.sqrt(1 - d2);
                nx[k] = px; ny[k] = py; nz[k] = pz;
                edge[k] = Math.min(1, (1 - Math.sqrt(d2)) * R / 1.5);
                // putar balik kemiringan sumbu agar kutub utara ada di sumbu tubuh
                const xp = ct * px + st * py;
                const yp = -st * px + ct * py;
                lon0[k] = Math.atan2(xp, pz);
                row[k] = (0.5 + Math.asin(Math.max(-1, Math.min(1, yp))) / Math.PI) * (mapH - 1);
            }
        }
        return { nx, ny, nz, edge, lon0, row };
    }

    // ---- MATAHARI 3D (bola bercahaya dari sun_map.jpg + lapisan glow) ----
    createSun() {
        this.sun3D = false;
        this.sunSpin = 0;
        this.sunKey = '';

        const size = this.textures.exists('sun')
            ? this.textures.get('sun').getSourceImage().width * SUN_SCALE
            : SUN_SIZE_FALLBACK;

        try {
            if (!this.textures.exists('sunmap')) throw new Error('assets/sun_map.jpg tidak ditemukan');

            const map = this.readMapPixels('sunmap');
            const N = SUN_TEX;
            const { nz, edge, lon0, row } = this.buildSphereGrid(N, SUN_TILT, map.h);

            const tex = this.textures.exists('sun3d')
                ? this.textures.get('sun3d')
                : this.textures.createCanvas('sun3d', N, N);
            const ctx = tex.context;
            const img = ctx.createImageData(N, N);
            this.s3d = { N, map, nz, edge, lon0, row, tex, ctx, img };
            this.sun3D = true;

            // Lapisan cahaya di belakang Matahari (gradasi radial, dijumlahkan ke latar)
            if (!this.textures.exists('sunglow')) {
                const G = 256;
                const gt = this.textures.createCanvas('sunglow', G, G);
                const g = gt.context;
                const r0 = G / 2 / SUN_GLOW;
                const grad = g.createRadialGradient(G / 2, G / 2, r0 * 0.9, G / 2, G / 2, G / 2);
                grad.addColorStop(0, 'rgba(255,200,60,0.55)');
                grad.addColorStop(0.25, 'rgba(255,170,40,0.25)');
                grad.addColorStop(0.6, 'rgba(255,130,20,0.08)');
                grad.addColorStop(1, 'rgba(255,100,0,0)');
                g.fillStyle = 'rgba(255,200,60,0.55)';
                g.beginPath(); g.arc(G / 2, G / 2, r0 * 0.9, 0, Math.PI * 2); g.fill();
                g.fillStyle = grad;
                g.fillRect(0, 0, G, G);
                gt.refresh();
            }
        } catch (err) {
            console.warn('Matahari 3D gagal dibuat, memakai gambar biasa:', err);
        }

        if (this.sun3D) {
            this.renderSun3D();
            const sun = this.add.image(0, 0, 'sun3d').setDisplaySize(size, size);
            this.sunGlow = this.add.image(0, 0, 'sunglow')
                .setDisplaySize(size * SUN_GLOW, size * SUN_GLOW)
                .setBlendMode(Phaser.BlendModes.ADD)
                .setDepth(-0.5);
            return sun;
        }
        return this.add.image(0, 0, 'sun').setScale(SUN_SCALE);
    }

    // Gambar ulang bola Matahari: tekstur berputar, tanpa bayangan (benda bercahaya)
    renderSun3D() {
        if (!this.sun3D) return;
        const phi = this.sunSpin;
        const key = String(Math.round(phi * 100));
        if (key === this.sunKey) return;
        this.sunKey = key;

        const e = this.s3d;
        const { N, nz, edge, lon0, row, img } = e;
        const W = e.map.w, H = e.map.h, md = e.map.data, out = img.data;
        const INV_2PI = 1 / (2 * Math.PI);

        for (let k = 0, n = N * N; k < n; k++) {
            const a = edge[k];
            const o = k * 4;
            if (a === 0) { out[o + 3] = 0; continue; }

            let u = (lon0[k] - phi) * INV_2PI + 0.5;
            u -= Math.floor(u);
            const fx = u * W, x0 = fx | 0, tx = fx - x0, x1 = x0 + 1 >= W ? 0 : x0 + 1;
            const fy = row[k], y0 = fy | 0, ty = fy - y0, y1 = y0 + 1 >= H ? H - 1 : y0 + 1;
            const i00 = (y0 * W + x0) * 4, i01 = (y0 * W + x1) * 4;
            const i10 = (y1 * W + x0) * 4, i11 = (y1 * W + x1) * 4;
            const w00 = (1 - tx) * (1 - ty), w01 = tx * (1 - ty), w10 = (1 - tx) * ty, w11 = tx * ty;

            // limb darkening: tepi cakram lebih redup dan lebih oranye
            const ld = 1 - SUN_LIMB * (1 - nz[k]);
            out[o]     = (md[i00]     * w00 + md[i01]     * w01 + md[i10]     * w10 + md[i11]     * w11) * (0.6 + 0.4 * ld);
            out[o + 1] = (md[i00 + 1] * w00 + md[i01 + 1] * w01 + md[i10 + 1] * w10 + md[i11 + 1] * w11) * ld;
            out[o + 2] = (md[i00 + 2] * w00 + md[i01 + 2] * w01 + md[i10 + 2] * w10 + md[i11 + 2] * w11) * ld * ld;
            out[o + 3] = a * 255;
        }
        e.ctx.putImageData(img, 0, 0);
        e.tex.refresh();
    }

    // Glow mengikuti posisi, transparansi, dan tampil/sembunyi Matahari
    syncSunGlow() {
        if (!this.sunGlow) return;
        this.sunGlow.setPosition(this.sun.x, this.sun.y)
            .setAlpha(this.sun.alpha)
            .setVisible(this.sun.visible);
    }

    // ---- BUMI 3D (bola bertekstur dari earth.glb, dirender per frame) ----
    createEarth() {
        this.earth3D = false;
        this.earthSpin = 0;
        this.earthKey = '';

        const size = this.textures.exists('earth')
            ? this.textures.get('earth').getSourceImage().width * 0.2
            : EARTH_SIZE_FALLBACK;

        try {
            if (!this.textures.exists('earthmap')) throw new Error('assets/earth_map.jpg tidak ditemukan');

            const map = this.readMapPixels('earthmap');
            const N = EARTH_TEX;
            const { nx, ny, nz, edge, lon0, row } = this.buildSphereGrid(N, EARTH_TILT, map.h);

            const tex = this.textures.exists('earth3d')
                ? this.textures.get('earth3d')
                : this.textures.createCanvas('earth3d', N, N);
            const ctx = tex.context;
            const img = ctx.createImageData(N, N);
            this.e3d = { N, map, nx, ny, nz, edge, lon0, row, tex, ctx, img };
            this.earth3D = true;
        } catch (err) {
            console.warn('Bumi 3D gagal dibuat, memakai gambar biasa:', err);
        }

        if (this.earth3D) {
            this.renderEarth3D();
            return this.add.image(0, 0, 'earth3d').setDisplaySize(size, size).setInteractive();
        }
        return this.add.image(0, 0, 'earth').setScale(0.2).setInteractive();
    }

    // Gambar ulang bola Bumi: tekstur berputar + cahaya dari arah Matahari
    renderEarth3D() {
        if (!this.earth3D) return;
        const e = this.e3d;

        // Arah cahaya: dari Bumi ke Matahari (di layar), sedikit condong ke arah pemain
        const hasBodies = this.sun && this.earth;
        let lx = hasBodies ? this.sun.x - this.earth.x : 1;
        let ly = hasBodies ? this.sun.y - this.earth.y : 0;
        const len = Math.hypot(lx, ly) || 1;
        const nl = Math.hypot(1, 0.35);
        lx = lx / len / nl;
        ly = ly / len / nl;
        const lz = 0.35 / nl;

        const phi = this.earthSpin;
        const key = phi.toFixed(3) + '|' + lx.toFixed(3) + '|' + ly.toFixed(3);
        if (key === this.earthKey) return;
        this.earthKey = key;

        const { N, nx, ny, nz, edge, lon0, row, img } = e;
        const W = e.map.w, H = e.map.h, md = e.map.data, out = img.data;
        const INV_2PI = 1 / (2 * Math.PI);

        for (let k = 0, n = N * N; k < n; k++) {
            const a = edge[k];
            const o = k * 4;
            if (a === 0) { out[o + 3] = 0; continue; }

            let u = (lon0[k] - phi) * INV_2PI + 0.5;
            u -= Math.floor(u);
            const fx = u * W, x0 = fx | 0, tx = fx - x0, x1 = x0 + 1 >= W ? 0 : x0 + 1;
            const fy = row[k], y0 = fy | 0, ty = fy - y0, y1 = y0 + 1 >= H ? H - 1 : y0 + 1;
            const i00 = (y0 * W + x0) * 4, i01 = (y0 * W + x1) * 4;
            const i10 = (y1 * W + x0) * 4, i11 = (y1 * W + x1) * 4;
            const w00 = (1 - tx) * (1 - ty), w01 = tx * (1 - ty), w10 = (1 - tx) * ty, w11 = tx * ty;

            const d = nx[k] * lx + ny[k] * ly + nz[k] * lz;
            let t = (d + 0.1) / 0.4;
            t = t < 0 ? 0 : (t > 1 ? 1 : t);
            const light = 0.07 + 0.93 * t * t * (3 - 2 * t);

            const q = 1 - nz[k];
            const rim = q * q * q * light;

            out[o]     = (md[i00]     * w00 + md[i01]     * w01 + md[i10]     * w10 + md[i11]     * w11) * light + 40 * rim;
            out[o + 1] = (md[i00 + 1] * w00 + md[i01 + 1] * w01 + md[i10 + 1] * w10 + md[i11 + 1] * w11) * light + 90 * rim;
            out[o + 2] = (md[i00 + 2] * w00 + md[i01 + 2] * w01 + md[i10 + 2] * w10 + md[i11 + 2] * w11) * light + 200 * rim;
            out[o + 3] = a * 255;
        }
        e.ctx.putImageData(img, 0, 0);
        e.tex.refresh();
    }

    // ---- ARIS beranimasi: SVG tampil sebagai elemen HTML di atas kanvas; objek Phaser-nya jadi proxy
    //      transparan untuk posisi, tween, dan fade (dicerminkan ke elemen HTML tiap frame) ----
    makeArisProxy() {
        if (!this.textures.exists('aris_proxy')) this.textures.createCanvas('aris_proxy', ARIS_IMG.w, ARIS_IMG.h);
        return this.add.image(0, 0, 'aris_proxy');
    }

    syncArisDom() {
        const cv = this.game && this.game.canvas;
        if (!cv) return;
        const r = cv.getBoundingClientRect();
        const k = r.width / this.scale.width;
        [this.astronaut, this.aris].forEach(p => {
            if (!p || !p.active) return;
            let el = p._dom;
            if (!el) {
                if (!document.getElementById('aris-dom-style')) {
                    const st = document.createElement('style');
                    st.id = 'aris-dom-style';
                    st.textContent = '.aris-dom{position:fixed;display:none;pointer-events:none;z-index:5;' +
                        'user-select:none;-webkit-user-drag:none;transform-origin:center}' +
                        '.aris-dom svg,.aris-dom img{display:block;width:100%;height:auto}';
                    document.head.appendChild(st);
                }
                el = document.createElement('div');
                el.className = 'aris-dom';
                document.body.appendChild(el);
                p._dom = el;
                const png = this.textures.get('astronaut').getSourceImage().src;
                const K = this.arisK(p);
                loadArisAnimSvg(text => {
                    if (!el.isConnected) return;
                    const svg = text && buatArisAnimInline(text);
                    if (svg) { el.appendChild(svg); K.pasang(svg); return; }
                    const img = document.createElement('img');   // cadangan: gambar biasa
                    img.alt = 'ARIS';
                    img.onerror = () => { img.onerror = null; img.src = png; };
                    img.src = 'assets/aris_animasi.svg';
                    el.appendChild(img);
                });
            }
            const show = p.visible && p.alpha > 0.01;
            el.style.display = show ? 'block' : 'none';
            if (!show) return;
            el.style.left = (r.left + p.x * k) + 'px';
            el.style.top = (r.top + p.y * k) + 'px';
            el.style.width = (ARIS_IMG.w * p.scaleX * k) + 'px';
            el.style.height = 'auto';
            el.style.opacity = p.alpha;
            el.style.transform = p.flipX ? 'scaleX(-1)' : 'none';
        });
    }

    removeArisDom(p) {
        if (p && p._dom) { p._dom.remove(); p._dom = null; }
        if (p && p._k) { p._k.diam(); p._k.svg = null; }
    }

    // Pengendali mimik ARIS (mood, bicara, arah lihat) untuk satu proxy
    arisK(p) {
        if (!p._k) p._k = buatKendaliAris();
        return p._k;
    }

    // Arah pandang ARIS ke sebuah objek (dalam arah SVG; elemen yang dicerminkan otomatis ikut terbalik)
    arisArah(p, obj) {
        if (!p || !obj || obj === p) return 'depan';
        const k = p.displayWidth / ARIS_IMG.w;
        const hx = p.x + (p.flipX ? ARIS_IMG.w - 400 : 400) * k;
        const hy = p.y + 250 * k;
        let dx = obj.x - hx;
        const dy = obj.y - hy;
        if (p.flipX) dx = -dx;
        const h = dx > 80 ? 'kanan' : (dx < -80 ? 'kiri' : '');
        const v = dy < -60 ? 'atas' : (dy > 60 ? 'bawah' : '');
        return (h + v) || 'depan';
    }

    // ARIS muncul dari bawah layar (kaki terpotong). side: 'left' (bawah kiri) atau 'right' (bawah kanan, dicerminkan)
    placeAris(img, side, frac) {
        const { width: w, height: h } = this.scale;
        const A = ARIS_IMG;
        const visH = A.crop - A.top;
        const contentW = A.right - A.left;
        let s = (h * frac) / visH;
        s = Math.min(s, (w * 0.42) / contentW);
        const right = side === 'right';
        img.setOrigin(0, 0).setFlipX(right).setScale(s);
        const margin = 6;
        const x = right ? w - margin - (A.w - A.left) * s : margin - A.left * s;
        const y = h - A.crop * s;
        img.setPosition(x, y);
        const edgeL = right ? A.w - A.right : A.left;
        return {
            y, headTop: y + A.top * s,
            centerX: x + (edgeL + contentW / 2) * s,
            textX: right ? x + (A.w - A.right) * s - 12 : x + A.right * s + 12,
            textY: y + (A.top + 230) * s
        };
    }

    relayout() {
        const { width: w, height: h } = this.scale;
        if (this.mode === 'manual') {
            ['sun', 'earth', 'moon'].forEach(k => {
                this[k].setPosition(this.pos[k].nx * w, this.pos[k].ny * h);
            });
        }
        if (this.astronaut && this.astronaut.active) {
            const p = this.placeAris(this.astronaut, 'left', ARIS_INTRO_SIZE);
            this.textBox.setOrigin(0, 0.5).setPosition(p.textX, p.textY);
            this.textBox.setWordWrapWidth(Math.max(160, Math.min(360, w - p.textX - 20)));
        }
        if (this.skipBtn && this.skipBtn.active) this.skipBtn.setPosition(w - 20, 20);
        this.eclipseText.setPosition(w / 2, 60);
        if (this.ui) this.layoutUI();
        if (this.aris) this.layoutAris();
    }

    // ---- INTRO ARIS ----
    animateAstronaut() {
        let descriptions = [
            { obj: this.astronaut, text: 'Haii saya ARIS , Disini aku akan memperkenalkan kamu dengan planet yang akan kita amati!' },
            { obj: this.astronaut, text: 'Namun disini kita akan mengamati terjadinya gerhana' },
            { obj: this.sun, text: 'Ini adalah Matahari, sumber cahaya utama kita.' },
            { obj: this.earth, text: 'Ini adalah Bumi, tempat kita tinggal.' },
            { obj: this.moon, text: 'Ini adalah Bulan, satelit alami Bumi.' },
            { obj: this.astronaut, text: 'Kamu bisa menggeser Bumi dan Bulan sendiri, atau tekan tombol Mode untuk melihat mereka mengorbit otomatis.' },
            { obj: this.astronaut, text: 'Setiap kali kamu menemukan gerhana, aku akan muncul lagi untuk menjelaskannya!' },
            { obj: this.astronaut, text: 'Sekarang! ayo kita bermain mencari letak bagaimana gerhana bisa terjadi' },
        ];

        const MOOD_INTRO = ['senang', 'semangat', 'senang', 'senang', 'senang', 'pikir', 'senang', 'semangat'];
        const finalY = this.astronaut.y;
        this.astronaut.y = finalY + this.astronaut.displayHeight * 0.6;
        this.tweens.add({ targets: this.astronaut, y: finalY, duration: 800, ease: 'Back.easeOut' });

        let index = 0;
        let highlightNext = () => {
            if (index < descriptions.length) {
                let current = descriptions[index];
                this.highlightObject(current.obj);
                this.arisK(this.astronaut).set({ mood: MOOD_INTRO[index] || 'senang', lihat: this.arisArah(this.astronaut, current.obj) });
                if (index === descriptions.length - 1) playSfx(this, SUARA.sfx.mulai, 0.07);
                this.showText(current.text, () => {
                    index++;
                    this.time.delayedCall(2000, highlightNext);
                }, SUARA.intro[index], this.astronaut);
            } else {
                this.tweens.add({
                    targets: [this.astronaut, this.textBox],
                    alpha: 0,
                    duration: 500,
                    onComplete: () => this.finishIntro()
                });
            }
        };
        this.time.delayedCall(700, highlightNext);
    }

    skipIntro() {
        if (this.ready) return;
        this.time.removeAllEvents();
        this.tweens.killAll();
        stopVoice();
        this.finishIntro();
    }

    finishIntro() {
        if (this.ready) return;
        this.ready = true;
        this.highlightActive = false;
        this.removeArisDom(this.astronaut);
        [this.astronaut, this.textBox, this.skipBtn].forEach(o => o && o.destroy());
        this.astronaut = this.textBox = this.skipBtn = null;
        this.restoreObjects();
        this.setupInput();
        this.buildUI();
        this.buildEarthView();
        this.buildAris();
        this.relayout();

        // Gerhana yang sudah ada saat game dimulai tidak langsung dijelaskan
        this.evaluateEclipse();
        this.handledKey = this.eclipse ? this.eclipse.type + '-' + this.eclipse.level : null;
        this.eventFresh = !this.eclipse;
    }

    highlightObject(obj) {
        if (!this.highlightActive) return;
        [this.sun, this.earth, this.moon].forEach(body => body.setAlpha(0.3));
        obj.setAlpha(1);
    }

    restoreObjects() {
        [this.sun, this.earth, this.moon].forEach(body => body.setAlpha(1));
    }

    showText(text, callback, voice, speaker) {
        this.textBox.setAlpha(1);
        this.textBox.setText('');
        const s = playVoice(this, voice);
        if (speaker) this.arisK(speaker).bicaraSuara(s, text);
        const dur = s ? s.duration * 1000 : 0;
        const delay = s ? Phaser.Math.Clamp(dur * 0.9 / text.length, 20, 120) : 50;
        let charIndex = 0;
        let typingEffect = this.time.addEvent({
            delay,
            repeat: text.length - 1,
            callback: () => {
                this.textBox.text += text[charIndex];
                charIndex++;
                if (charIndex === text.length) {
                    typingEffect.remove();
                    if (s) this.time.delayedCall(Math.max(0, dur - text.length * delay) + 300, callback);
                    else callback();
                }
            }
        });
    }

    // ---- INPUT (drag manual + slider) ----
    setupInput() {
        this.input.setDraggable([this.earth, this.moon]);

        this.input.on('drag', (pointer, obj, dragX, dragY) => {
            const role = obj.getData('role');
            if (role === 'knob') {
                this.setKnob(dragX);
                return;
            }
            if (this.mode !== 'manual' || this.freeze) return;   // orbit / saat ARIS menjelaskan: tidak bisa digeser
            const { width: w, height: h } = this.scale;
            obj.x = dragX;
            obj.y = dragY;
            this.pos[role].nx = dragX / w;
            this.pos[role].ny = dragY / h;
        });
    }

    // ---- UI KONTROL (Mode, Jeda, Slider kecepatan) ----
    buildUI() {
        const makeButton = (label, wd, cb) => {
            const bg = this.add.rectangle(0, 0, wd, 40, 0x444444)
                .setDepth(10).setInteractive({ useHandCursor: true })
                .on('pointerover', () => bg.setFillStyle(0x666666))
                .on('pointerout', () => bg.setFillStyle(0x444444))
                .on('pointerdown', cb);
            const txt = this.add.text(0, 0, label, { fontSize: '18px', fill: '#fff' })
                .setOrigin(0.5).setDepth(11);
            return { bg, txt };
        };

        this.ui = {};
        this.ui.mode = makeButton('Mode: Manual', 190, () => this.toggleMode());
        this.ui.pause = makeButton('Jeda', 110, () => this.togglePause());
        this.ui.speedLabel = this.add.text(0, 0, '', { fontSize: '16px', fill: '#fff' })
            .setOrigin(0, 0.5).setDepth(11);
        this.ui.track = this.add.rectangle(0, 0, SLIDER_W, 6, 0x888888).setDepth(10);
        this.ui.knob = this.add.circle(0, 0, 12, 0xffffff).setDepth(11)
            .setInteractive({ useHandCursor: true }).setData('role', 'knob');
        this.input.setDraggable(this.ui.knob);

        this.sliderT = (this.speed - SPEED_MIN) / (SPEED_MAX - SPEED_MIN);
        this.layoutUI();
        this.refreshModeUI();
    }

    layoutUI() {
        const { width: w, height: h } = this.scale;
        const narrow = w < 620;
        const y = h - 36;
        const sy = narrow ? y - 56 : y;
        const sx = narrow ? 20 : 370;

        this.ui.mode.bg.setPosition(115, y);
        this.ui.mode.txt.setPosition(115, y);
        this.ui.pause.bg.setPosition(285, y);
        this.ui.pause.txt.setPosition(285, y);

        this.trackLeft = sx;
        this.ui.speedLabel.setPosition(sx, sy - 22);
        this.ui.track.setPosition(sx + SLIDER_W / 2, sy + 8);
        this.ui.knob.setPosition(sx + this.sliderT * SLIDER_W, sy + 8);
    }

    setKnob(x) {
        const clamped = Phaser.Math.Clamp(x, this.trackLeft, this.trackLeft + SLIDER_W);
        this.sliderT = (clamped - this.trackLeft) / SLIDER_W;
        this.speed = SPEED_MIN + this.sliderT * (SPEED_MAX - SPEED_MIN);
        this.ui.knob.x = clamped;
        this.ui.speedLabel.setText('Kecepatan: ' + this.speed.toFixed(2) + 'x');
    }

    refreshModeUI() {
        const orbit = this.mode === 'orbit';
        this.ui.mode.txt.setText(orbit ? 'Mode: Orbit' : 'Mode: Manual');
        this.ui.pause.txt.setText(this.paused ? 'Main' : 'Jeda');
        this.ui.speedLabel.setText('Kecepatan: ' + this.speed.toFixed(2) + 'x');

        const show = (obj, v) => {
            obj.setVisible(v);
            if (obj.input) obj.input.enabled = v;
        };
        show(this.ui.pause.bg, orbit);
        show(this.ui.pause.txt, orbit);
        show(this.ui.speedLabel, orbit);
        show(this.ui.track, orbit);
        show(this.ui.knob, orbit);
    }

    toggleMode() {
        if (this.freeze) return;
        if (this.mode === 'manual') {
            this.mode = 'orbit';
            this.paused = false;
            this.earthAngle = Math.PI + 0.2;
            this.moonAngle = Math.PI / 2;
            this.orbitPeak = null;
            this.orbitDone = !!this.eclipse;   // gerhana yang sudah ada saat masuk orbit tidak dijelaskan lagi
        } else {
            this.mode = 'manual';
            this.orbitPeak = null;
            this.handledKey = this.eclipse ? this.eclipse.type + '-' + this.eclipse.level : null;
            this.eventFresh = !this.eclipse;
            this.relayout();
        }
        this.refreshModeUI();
    }

    togglePause() {
        if (this.freeze) return;
        this.paused = !this.paused;
        this.ui.pause.txt.setText(this.paused ? 'Main' : 'Jeda');
    }

    // ---- PANEL "DARI BUMI" ----
    buildEarthView() {
        this.viewMaskG = this.make.graphics({ x: 0, y: 0, add: false });
        this.shadowMaskG = this.make.graphics({ x: 0, y: 0, add: false });

        this.viewG = this.add.graphics().setDepth(12);
        this.viewG.setMask(this.viewMaskG.createGeometryMask());

        this.viewOverlay = this.add.graphics().setDepth(13);
        this.viewOverlay.setMask(this.shadowMaskG.createGeometryMask());

        this.viewFrame = this.add.graphics().setDepth(14);

        const t = { fontSize: '14px', fill: '#fff', backgroundColor: '#000', padding: { x: 6, y: 3 } };
        this.viewTitle = this.add.text(0, 0, '', t).setDepth(15);
        this.viewStatus = this.add.text(0, 0, '', { ...t, fontSize: '16px' }).setOrigin(0.5, 1).setDepth(15);
        this.viewNote = this.add.text(0, 0, '', {
            fontSize: '13px', fill: '#ccc', wordWrap: { width: VIEW_SIZE }
        }).setDepth(15);
    }

    drawEarthView() {
        const { width: w } = this.scale;
        const S = VIEW_SIZE, half = S / 2;
        const px = w - S - 20, py = 20;
        const cx = px + half, cy = py + half;
        const k = VIEW_K;
        const { delta, lat } = this.geo;
        const ecl = this.eclipse;

        const g = this.viewG, o = this.viewOverlay;
        g.clear();
        o.clear();
        this.viewMaskG.clear().fillStyle(0xffffff).fillRect(px, py, S, S);
        this.shadowMaskG.clear();

        const lookSun = Math.abs(delta) < Math.PI / 2;

        if (lookSun) {
            // ---- Siang hari: melihat ke arah Matahari ----
            const cover = (ecl && ecl.type === 'solar') ? ecl.cover : 0;
            const c = Phaser.Display.Color.Interpolate.ColorWithColor(
                new Phaser.Display.Color(74, 163, 223),
                new Phaser.Display.Color(8, 8, 24),
                100, Math.round(Math.pow(cover, 1.5) * 100)
            );
            g.fillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b), 1).fillRect(px, py, S, S);

            g.fillStyle(0xffe066, 0.25).fillCircle(cx, cy, SUN_R * k * 1.7);
            g.fillStyle(0xffdd33, 1).fillCircle(cx, cy, SUN_R * k);

            const mx = cx + delta * k, my = cy + lat * k;
            g.fillStyle(0x15151c, 1).fillCircle(mx, my, MOON_R * k);

            if (cover >= 0.99) {
                g.lineStyle(3, 0xffffff, 0.7).strokeCircle(cx, cy, MOON_R * k + 4);
            }
            this.viewTitle.setText('Dari Bumi: arah Matahari');
        } else {
            // ---- Malam hari: melihat ke arah Bulan + bayangan Bumi ----
            g.fillStyle(0x050514, 1).fillRect(px, py, S, S);
            g.fillStyle(0xffffff, 0.8);
            this.stars.forEach(s => g.fillCircle(px + s.x * S, py + s.y * S, s.r));

            const anti = Phaser.Math.Angle.Wrap(delta - Math.PI);
            const sx = cx - anti * k, sy = cy - lat * k;

            g.fillStyle(0xe8e8e8, 1).fillCircle(cx, cy, MOON_R * k);
            g.fillStyle(0x000000, 0.45).fillCircle(sx, sy, SHADOW_R * k);
            g.lineStyle(1, 0xffffff, 0.35).strokeCircle(sx, sy, SHADOW_R * k);

            this.shadowMaskG.fillStyle(0xffffff).fillCircle(sx, sy, SHADOW_R * k);
            o.fillStyle(0x9a3b1f, 0.85).fillCircle(cx, cy, MOON_R * k);

            this.viewTitle.setText('Dari Bumi: arah Bulan (malam)');
        }

        this.viewFrame.clear().lineStyle(2, 0xffffff, 0.8).strokeRect(px, py, S, S);
        this.viewTitle.setPosition(px + 4, py + 4);
        this.viewStatus.setPosition(cx, py + S - 4)
            .setText(ecl ? 'Gerhana ' + (ecl.type === 'solar' ? 'Matahari ' : 'Bulan ') + ecl.level : 'Belum ada gerhana');
        this.viewNote.setPosition(px, py + S + 6).setText(
            this.mode === 'orbit'
                ? 'Bulan mengelilingi Bumi. Orbitnya miring (dilebihkan), jadi gerhana hanya terjadi saat Bulan melintasi garis Bumi-Matahari.'
                : (this.quizIlus
                    ? 'Seperti inilah yang tampak dari Bumi saat gerhana ini terjadi.'
                    : 'Geser Bumi dan Bulan, lalu lihat apa yang tampak di langit.')
        );
    }

    // ---- GERAKAN, GARIS, LABEL ----
    positionOrbit() {
        const { width: w, height: h } = this.scale;
        this.sun.setPosition(this.pos.sun.nx * w, this.pos.sun.ny * h);
        this.earth.setPosition(this.pos.earth.nx * w, this.pos.earth.ny * h);
        this.moonOrbitR = Math.max(60,
            (this.earth.displayWidth + this.moon.displayWidth) / 2 + 40);

        this.moon.setPosition(
            this.earth.x + this.moonOrbitR * Math.cos(this.moonAngle),
            this.earth.y + this.moonOrbitR * Math.sin(this.moonAngle)
        );
    }

    updateLines() {
        const l = this.lines;
        l.clear();
        if (this.mode === 'orbit') {
            l.lineStyle(1, 0xffffff, 0.2);
            l.strokeCircle(this.earth.x, this.earth.y, this.moonOrbitR);
        }
        l.lineStyle(2, 0xffffff, 0.35);
        l.lineBetween(this.earth.x, this.earth.y, this.moon.x, this.moon.y);
        l.lineBetween(this.earth.x, this.earth.y, this.sun.x, this.sun.y);
    }

    updateLabels() {
        ['earth', 'moon', 'sun'].forEach(k => {
            const b = this[k];
            this.labels[k].setPosition(b.x, b.y - b.displayHeight / 2 - 18);
        });
    }

    // ---- DETEKSI GERHANA (berdasarkan sudut pandang dari Bumi) ----
    evaluateEclipse() {
        const { sun, earth, moon } = this;
        const aSun = Math.atan2(sun.y - earth.y, sun.x - earth.x);
        const aMoon = Math.atan2(moon.y - earth.y, moon.x - earth.x);
        const dSun = Phaser.Math.Distance.Between(earth.x, earth.y, sun.x, sun.y);
        const dMoon = Phaser.Math.Distance.Between(earth.x, earth.y, moon.x, moon.y);
        const delta = Phaser.Math.Angle.Wrap(aMoon - aSun);
        // Di mode orbit, Bulan punya "lintang" (naik/turun dari bidang orbit Bumi)
        // Garis simpul bergeser pelan (earthAngle) supaya musim gerhana datang silih berganti
        const lat = this.mode === 'orbit' ? LAT_AMP * Math.sin(delta + this.earthAngle + Math.PI - NODE) : 0;
        this.geo = { delta, lat, dSun, dMoon };

        let result = null;
        if (Math.abs(delta) < Math.PI / 2) {
            const sep = Math.hypot(delta, lat);
            if (dMoon < dSun && sep < SUN_R + MOON_R) {
                const total = MOON_R - SUN_R;
                result = {
                    type: 'solar',
                    sep,
                    level: sep <= total ? 'Total' : 'Sebagian',
                    cover: Phaser.Math.Clamp(1 - (sep - total) / ((SUN_R + MOON_R) - total), 0, 1)
                };
            }
        } else {
            const anti = Phaser.Math.Angle.Wrap(delta - Math.PI);
            const sep = Math.hypot(anti, lat);
            if (sep < SHADOW_R + MOON_R) {
                result = {
                    type: 'lunar',
                    sep,
                    level: sep <= SHADOW_R - MOON_R ? 'Total' : 'Sebagian',
                    cover: 1
                };
            }
        }
        this.eclipse = result;

        const msg = result
            ? 'Gerhana ' + (result.type === 'solar' ? 'Matahari ' : 'Bulan ') + result.level + ' terjadi!'
            : '';
        if (msg !== this.lastMessage) {
            this.lastMessage = msg;
            this.eclipseText.setText(msg).setAlpha(msg ? 1 : 0);
        }
    }

    // Benda yang tidak terlibat gerhana diredupkan
    applyDimming() {
        const bodies = [this.sun, this.earth, this.moon];
        const type = this.highlightType ||
            (this.mode === 'manual' && this.eclipse ? this.eclipse.type : null);
        if (!type) {
            bodies.forEach(b => b.setAlpha(1));
            return;
        }
        const keep = type === 'solar' ? this.moon : this.earth;
        const dim = this.highlightType ? 0.55 : 0.3;
        bodies.forEach(b => b.setAlpha(b === keep ? 1 : dim));
    }

    // ---- ARIS MENJELASKAN GERHANA ----
    buildAris() {
        this.aris = this.makeArisProxy()
            .setDepth(30).setAlpha(0).setVisible(false);
        this.arisBox = this.add.text(0, 0, '', {
            fontSize: '18px', fill: '#fff', backgroundColor: '#000',
            padding: { x: 10, y: 6 }, wordWrap: { width: 340 }
        }).setOrigin(0, 0.5).setDepth(30).setAlpha(0).setVisible(false);
        this.arisSkip = this.add.text(0, 0, 'Lewati', {
            fontSize: '14px', fill: '#fff', backgroundColor: '#333', padding: { x: 8, y: 4 }
        }).setOrigin(0.5, 1).setDepth(31).setAlpha(0).setVisible(false)
            .setInteractive({ useHandCursor: true })
            .on('pointerdown', () => this.endExplanation());
        this.arisSkip.input.enabled = false;
        this.layoutAris();
    }

    layoutAris() {
        const { width: w } = this.scale;
        const right = this.arisSide === 'right';
        const p = this.placeAris(this.aris, right ? 'right' : 'left', ARIS_GAME_SIZE);
        if (right) {
            this.arisBox.setOrigin(1, 0.5).setPosition(p.textX, p.textY);
            this.arisBox.setWordWrapWidth(Math.max(160, Math.min(360, p.textX - 20)));
        } else {
            this.arisBox.setOrigin(0, 0.5).setPosition(p.textX, p.textY);
            this.arisBox.setWordWrapWidth(Math.max(160, Math.min(360, w - p.textX - 20)));
        }
        this.arisSkip.setPosition(p.centerX, p.headTop - 6);
    }

    getExplainLines(type, level) {
        const manual = this.mode === 'manual';
        if (type === 'solar' && level === 'Sebagian') return [
            'Lihat! Bulan berada di antara Matahari dan Bumi. Inilah gerhana Matahari.',
            'Bulan baru menutupi sebagian cahaya Matahari, jadi ini gerhana Matahari sebagian.',
            manual ? 'Coba geser Bulan sampai ketiganya tepat lurus!'
                   : 'Perhatikan, kalau ketiganya tepat lurus, gerhananya jadi total.'
        ];
        if (type === 'solar') return [
            'Gerhana Matahari total! Bulan tepat menutupi seluruh cakram Matahari.',
            'Orang di Bumi yang berada di bayangan Bulan akan melihat siang hari menjadi gelap sesaat.',
            'Urutannya: Matahari, Bulan, lalu Bumi, tepat dalam satu garis lurus.'
        ];
        if (level === 'Sebagian') return [
            'Sekarang Bumi berada di antara Matahari dan Bulan. Inilah gerhana Bulan.',
            'Bayangan Bumi baru menutupi sebagian Bulan, jadi ini gerhana Bulan sebagian.',
            manual ? 'Coba geser Bulan sampai masuk penuh ke bayangan Bumi!'
                   : 'Kalau Bulan masuk penuh ke bayangan Bumi, gerhananya jadi total.'
        ];
        return [
            'Gerhana Bulan total! Seluruh Bulan masuk ke dalam bayangan Bumi.',
            'Bulan tidak gelap gulita, tapi tampak kemerahan karena cahaya Matahari dibelokkan atmosfer Bumi.',
            'Gerhana Bulan terjadi saat purnama dan bisa dilihat dari sisi Bumi yang sedang malam.'
        ];
    }

    // Path suara untuk tiap kalimat penjelasan (urutan sama dengan getExplainLines)
    getExplainVoices(type, level) {
        const k = type + level;
        const v = (SUARA[k] || []).slice();
        if (level === 'Sebagian' && this.mode !== 'manual' && SUARA[k + 'Orbit'] !== undefined) {
            v[2] = SUARA[k + 'Orbit'];
        }
        return v;
    }

    getShortLine(type, level) {
        return type === 'solar'
            ? 'Gerhana Matahari ' + level.toLowerCase() + ' lagi! Bulan ada di antara Matahari dan Bumi.'
            : 'Gerhana Bulan ' + level.toLowerCase() + ' lagi! Bumi ada di antara Matahari dan Bulan.';
    }

    // Memicu ARIS hanya kalau gerhana bertahan stabil (tidak berkedip saat digeser)
    watchEclipse(time) {
        if (this.mode === 'orbit') { this.watchOrbitEclipse(); return; }
        const e = this.eclipse;
        const key = e ? e.type + '-' + e.level : null;
        if (key !== this.pendingKey) {
            this.pendingKey = key;
            this.pendingSince = time;
        }
        if (!key) {
            this.handledKey = null;
            this.eventFresh = true;
            return;
        }
        if (this.arisBusy || key === this.handledKey) return;
        if (this.input.activePointer.isDown) {   // tunggu pemain melepas drag
            this.pendingSince = time;
            return;
        }
        if (time - this.pendingSince < 500) return;

        this.handledKey = key;
        if (!this.explained[key]) {
            // Pertama kali untuk jenis ini: penjelasan lengkap
            this.explained[key] = true;
            this.eventFresh = false;
            this.startExplanation(e.type, e.level, true);
        } else if (this.eventFresh) {
            // Sudah pernah: cukup satu kalimat singkat
            this.eventFresh = false;
            this.startExplanation(e.type, e.level, false);
        }
    }

    // Mode orbit: Bulan melintas cepat, jadi jangan menunggu gerhana "stabil".
    // Mode orbit: Bulan melintas cepat, jadi pantau sampai puncak gerhana lalu picu ARIS di puncak itu.
    watchOrbitEclipse() {
        const e = this.eclipse;
        if (!e) {
            if (this.orbitPeak && !this.orbitDone) this.firePeak();
            this.orbitPeak = null;
            this.orbitDone = false;
            return;
        }
        if (this.orbitDone) return;

        const p = this.orbitPeak;
        if (!p || p.type !== e.type || e.sep <= p.sep) {
            // masih mendekati puncak: catat kondisi terbaik sejauh ini
            this.orbitPeak = {
                type: e.type, level: e.level, sep: e.sep,
                moonAngle: this.moonAngle, earthAngle: this.earthAngle
            };
            return;
        }
        this.firePeak();
    }

    firePeak() {
        const p = this.orbitPeak;
        this.orbitPeak = null;
        this.orbitDone = true;
        if (!p || this.arisBusy) return;

        // kembali ke posisi puncak supaya yang dilihat sama dengan yang dijelaskan
        this.moonAngle = p.moonAngle;
        this.earthAngle = p.earthAngle;
        this.positionOrbit();
        this.evaluateEclipse();

        const key = p.type + '-' + p.level;
        const full = !this.explained[key];
        this.explained[key] = true;
        this.startExplanation(p.type, p.level, full);
    }

    startExplanation(type, level, full) {
        const token = ++this.arisToken;
        this.arisBusy = true;
        this.freeze = full;
        this.arisSide = type === 'lunar' ? 'right' : 'left';
        this.highlightType = type;

        const els = [this.aris, this.arisBox, this.arisSkip];
        this.tweens.killTweensOf(els);
        this.arisBox.setText('');
        els.forEach(o => o.setVisible(true).setAlpha(0));
        this.arisSkip.input.enabled = true;
        this.layoutAris();
        const fy = this.aris.y;
        this.aris.y = fy + this.aris.displayHeight * 0.5;
        this.tweens.add({ targets: this.aris, y: fy, duration: 600, ease: 'Back.easeOut' });
        this.tweens.add({ targets: els, alpha: 1, duration: 300 });

        const K = this.arisK(this.aris);
        K.set({ mood: full ? 'kaget' : 'senang', bicara: false, lihat: this.arisArah(this.aris, this.moon) });

        if (!full) {
            this.arisBox.setText(this.getShortLine(type, level));
            const sv = playVoice(this, SUARA.singkat[type + level]);
            K.bicaraSuara(sv, this.getShortLine(type, level));
            const hold = sv ? Math.max(3500, sv.duration * 1000 + 800) : 3500;
            this.nextEvt = this.time.delayedCall(hold, () => this.endExplanation(token));
            return;
        }

        const lines = this.getExplainLines(type, level);
        const voices = this.getExplainVoices(type, level);
        let idx = 0;
        const next = () => {
            if (token !== this.arisToken) return;
            if (idx >= lines.length) {
                K.set({ mood: 'bangga', bicara: false });
                this.nextEvt = this.time.delayedCall(1800, () => this.endExplanation(token));
                return;
            }
            const text = lines[idx];
            const vs = playVoice(this, voices[idx]);
            K.set({ mood: ['kaget', 'senang', 'semangat'][idx] || 'senang', lihat: this.arisArah(this.aris, this.moon) });
            K.bicaraSuara(vs, text);
            idx++;
            const vdur = vs ? vs.duration * 1000 : 0;
            const cdelay = vs ? Phaser.Math.Clamp(vdur * 0.9 / text.length, 20, 120) : 35;
            let i = 0;
            this.arisBox.setText('');
            this.typeEvt = this.time.addEvent({
                delay: cdelay,
                repeat: text.length - 1,
                callback: () => {
                    if (token !== this.arisToken) return;
                    i++;
                    this.arisBox.setText(text.slice(0, i));
                    if (i === text.length) {
                        const wait = vs ? Math.max(800, vdur - text.length * cdelay + 500) : 1600;
                        this.nextEvt = this.time.delayedCall(wait, next);
                    }
                }
            });
        };
        this.nextEvt = this.time.delayedCall(350, next);
    }

    endExplanation(token) {
        if (token !== undefined && token !== this.arisToken) return;
        this.arisToken++;
        stopVoice();
        this.arisK(this.aris).diam();
        if (this.typeEvt) this.typeEvt.remove();
        if (this.nextEvt) this.nextEvt.remove();
        this.freeze = false;
        this.highlightType = null;
        this.arisSkip.input.enabled = false;

        const els = [this.aris, this.arisBox, this.arisSkip];
        this.tweens.killTweensOf(els);
        this.tweens.add({
            targets: els, alpha: 0, duration: 300,
            onComplete: () => {
                els.forEach(o => o.setVisible(false));
                this.arisBusy = false;
                this.checkQuizUnlock();
            }
        });
    }

    // Efek visual: cincin berdenyut, garis & panah cahaya, kerucut bayangan
    drawEffects(time) {
        const g = this.fxG;
        g.clear();
        const type = this.highlightType;
        if (!type) return;

        const { sun, earth, moon } = this;
        const pulse = 0.5 + 0.5 * Math.sin(time * 0.006);

        const ax = earth.x - sun.x, ay = earth.y - sun.y;
        const len = Math.hypot(ax, ay) || 1;
        const ux = ax / len, uy = ay / len;
        const px = -uy, py = ux;

        const sx = sun.x + ux * sun.displayWidth * 0.5;
        const sy = sun.y + uy * sun.displayWidth * 0.5;
        g.lineStyle(3, 0xffee66, 0.55).lineBetween(sx, sy, earth.x, earth.y);
        [0.3, 0.55, 0.8].forEach(f => {
            const x = Phaser.Math.Linear(sx, earth.x, f);
            const y = Phaser.Math.Linear(sy, earth.y, f);
            g.fillStyle(0xffee66, 0.9).fillTriangle(
                x + ux * 10, y + uy * 10,
                x - ux * 6 + px * 7, y - uy * 6 + py * 7,
                x - ux * 6 - px * 7, y - uy * 6 - py * 7
            );
        });

        let bx, by, hw, tipX, tipY;
        if (type === 'solar') {
            bx = moon.x; by = moon.y; hw = moon.displayWidth * 0.5;
            tipX = earth.x; tipY = earth.y;
        } else {
            const L = Phaser.Math.Distance.Between(earth.x, earth.y, moon.x, moon.y) + moon.displayWidth * 0.8;
            bx = earth.x; by = earth.y; hw = earth.displayWidth * 0.5;
            tipX = earth.x + ux * L; tipY = earth.y + uy * L;
        }
        const tri = [bx + px * hw, by + py * hw, bx - px * hw, by - py * hw, tipX, tipY];
        g.fillStyle(0x000000, 0.55).fillTriangle(...tri);
        g.lineStyle(2, 0xffffff, 0.6).strokeTriangle(...tri);

        const target = type === 'solar' ? moon : earth;
        const color = type === 'solar' ? 0xffdd33 : 0xff8855;
        g.lineStyle(3 + pulse * 2, color, 0.9)
            .strokeCircle(target.x, target.y, target.displayWidth * 0.5 + 8 + pulse * 8);
    }

    // ---- LOOP UTAMA ----
    update(time, delta) {
        if (!this.lines) return;

        const dt = delta / 1000;
        if (this.ready && this.mode === 'orbit' && !this.paused && !this.freeze) {
            this.earthAngle += EARTH_W * this.speed * dt;
            this.moonAngle += MOON_W * this.speed * dt;
        }
        if (this.earth3D && !(this.mode === 'orbit' && (this.paused || this.freeze))) {
            this.earthSpin += EARTH_SPIN * dt * (this.mode === 'orbit' ? this.speed : 1);
        }
        if (this.sun3D && !(this.mode === 'orbit' && (this.paused || this.freeze))) {
            this.sunSpin += SUN_SPIN * dt * (this.mode === 'orbit' ? this.speed : 1);
        }
        if (this.mode === 'orbit') this.positionOrbit();
        this.renderEarth3D();
        this.renderSun3D();
        this.syncSunGlow();
        this.syncArisDom();

        this.updateLines();
        this.updateLabels();

        if (!this.ready) return;
        this.evaluateEclipse();
        this.watchEclipse(time);
        this.applyDimming();
        this.drawEffects(time);
        this.drawEarthView();
    }
}
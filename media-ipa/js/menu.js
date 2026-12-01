class MainMenu extends Phaser.Scene {
    constructor() {
        super({ key: 'MainMenu' });
    }

    preload() {
        this.load.image('background', 'assets/38386.jpg');
        this.load.image('title', 'assets/logo.png');
        loadVoices(this);
    }

    create() {
        let { width, height } = this.scale;

        let bg = this.add.image(width / 2, height / 2, 'background');
        let scale = Math.max(width / bg.width, height / bg.height);
        bg.setScale(scale).setScrollFactor(0);

        let title = this.add.image(width / 2, height * 0.3, 'title');
        title.setOrigin(0.5);
        title.setScale(Math.min(width / 5000, height / 3800));

        this.createButton(width / 2, height * 0.5, 'Main Sekarang', '#0f0', () => this.scene.start('AtmosphereTransition'));
        this.createButton(width / 2, height * 0.6, 'Tujuan Belajar', '#ff0', () => this.showTujuan());
        this.createButton(width / 2, height * 0.7, 'Kredit', '#f00', () => alert('Dibuat oleh Rysnanto\n\nModel Bumi 3D: "Earth" oleh Akshat (Sketchfab), lisensi CC BY 4.0\nhttps://sketchfab.com/3d-models/earth-41fc80d85dfd480281f21b74b2de2faa'));
    }

    // Jendela "Tujuan Belajar": teks per halaman + suara per halaman
    showTujuan() {
        const { width: w, height: h } = this.scale;
        const D = 50;
        const objs = [];
        const add = o => { objs.push(o); return o; };

        add(this.add.rectangle(w / 2, h / 2, w, h, 0x000000, 0.85).setInteractive().setDepth(D));

        const panelW = Math.min(w - 40, 760);
        const panelH = h - 80;
        const left = w / 2 - panelW / 2;
        const top = 40;
        add(this.add.rectangle(w / 2, top + panelH / 2, panelW, panelH, 0x1b1b2b, 1)
            .setStrokeStyle(2, 0xffffff, 0.6).setDepth(D + 1));
        add(this.add.text(w / 2, top + 30, 'Tujuan Belajar', { fontSize: '28px', fill: '#ff0' })
            .setOrigin(0.5).setDepth(D + 2));

        const body = add(this.add.text(left + 24, top + 70, '', {
            fontSize: '20px', fill: '#fff', wordWrap: { width: panelW - 48 }, lineSpacing: 4
        }).setDepth(D + 2));
        const maxH = panelH - 70 - 80;

        const btn = (x, y, label, ox, cb) => add(this.add.text(x, y, label, {
            fontSize: '20px', fill: '#fff', backgroundColor: '#444', padding: { x: 12, y: 8 }
        }).setOrigin(ox, 0.5).setDepth(D + 2).setInteractive({ useHandCursor: true })
            .on('pointerdown', cb));

        const by = top + panelH - 38;
        let page = 0;
        const indicator = add(this.add.text(w / 2, by, '', { fontSize: '18px', fill: '#ccc' })
            .setOrigin(0.5).setDepth(D + 2));
        const prev = btn(left + 20, by, '< Sebelumnya', 0, () => setPage(page - 1));
        const next = btn(left + panelW - 20, by, 'Berikutnya >', 1, () => setPage(page + 1));
        btn(left + panelW - 16, top + 16, 'Tutup X', 1, () => {
            stopVoice();
            objs.forEach(o => o.destroy());
        }).setOrigin(1, 0.5).setPosition(left + panelW - 16, top + 30);

        const setPage = p => {
            page = Phaser.Math.Clamp(p, 0, TUJUAN_PAGES.length - 1);
            body.setText(TUJUAN_PAGES[page]);
            let fs = Math.min(22, Math.max(14, Math.round(w / 45)));
            body.setFontSize(fs);
            while (body.height > maxH && fs > 11) { fs--; body.setFontSize(fs); }
            indicator.setText((page + 1) + ' / ' + TUJUAN_PAGES.length);
            prev.setAlpha(page === 0 ? 0.35 : 1);
            next.setAlpha(page === TUJUAN_PAGES.length - 1 ? 0.35 : 1);
            playVoice(this, SUARA.tujuan[page]);
        };
        setPage(0);
    }

    createButton(x, y, text, color, callback) {
        let button = this.add.rectangle(x, y, 240, 50, 0x444444, 1)
            .setOrigin(0.5)
            .setInteractive()
            .on('pointerover', () => button.setFillStyle(0x666666))
            .on('pointerout', () => button.setFillStyle(0x444444))
            .on('pointerdown', callback);

        this.add.text(x, y, text, { fontSize: '24px', fill: color }).setOrigin(0.5);
    }
}

class AtmosphereTransition extends Phaser.Scene {
    constructor() {
        super({ key: 'AtmosphereTransition' });
    }

    create() {
        const { width, height } = this.scale;

        this.add.text(width / 2, height / 2, 'Menuju Atmosfer...', { fontSize: '32px', fill: '#fff' })
            .setOrigin(0.5);

        if (!this.textures.exists('white')) {
            let g = this.make.graphics({ x: 0, y: 0, add: false });
            g.fillStyle(0xffffff).fillCircle(4, 4, 4);
            g.generateTexture('white', 8, 8);
            g.destroy();
        }

        let particles = this.add.particles('white');
        particles.createEmitter({
            x: { min: 0, max: width },
            y: { min: 0, max: height },
            speed: 50,
            scale: { start: 0.5, end: 0 },
            lifespan: 2000,
            quantity: 5
        });

        this.cameras.main.fadeOut(2000, 0, 0, 0);
        this.time.delayedCall(2000, () => this.scene.start('GameScene'));
    }
}

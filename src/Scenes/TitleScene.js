/* TitleScene.js */

class TitleScene extends Phaser.Scene {
    constructor() {
        super({ key: 'TitleScene' });
    }

    preload() {
        this.load.setPath('assets/');
        this.load.image('player', 'ship_0023.png');
        this.load.image('fighter', 'ship_0000.png');
        this.load.image('bomber', 'ship_0001.png');
        this.load.image('bullet', 'tile_0000.png');
        this.load.image('bomb', 'tile_0012.png');
        this.load.image('exp_fighter', 'tile_0004.png');
        this.load.image('exp_bomber', 'tile_0005.png');

        this.load.setPath('assets/audio/');
        this.load.audio('engine', 'engineCircular_004.ogg');
        this.load.audio('laser', 'laserSmall_004.ogg');
        this.load.audio('explosion', 'explosionCrunch_003.ogg');
    }

    create() {
        this.W = this.scale.width;
        this.H = this.scale.height;
        this.t = 0;

        this._buildBackground();
        this._buildTitleText();
        this._buildDemoPlanes();
        this._buildHighScore();
        this._buildPrompt();

        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    }

    _buildBackground() {
        const W = this.W, H = this.H;

        const sky = this.add.graphics();
        sky.fillGradientStyle(0x87ceeb, 0x87ceeb, 0x1a7abf, 0x1a7abf, 1);
        sky.fillRect(0, 0, W, H);

        this.clouds = [];
        for (let i = 0; i < 5; i++) {
            const g = this.add.graphics();
            g.fillStyle(0xffffff, 1.0);
            g.fillCircle(40, 22, 28);
            g.fillCircle(68, 16, 22);
            g.fillCircle(18, 18, 18);
            g.fillCircle(52, 30, 18);
            g.x = Phaser.Math.Between(0, W);
            g.y = Phaser.Math.Between(0, H);
            g.spd = Phaser.Math.FloatBetween(0.3, 0.7);
            this.clouds.push(g);
        }
    }

    _buildTitleText() {
        const W = this.W;

        this.add.text(W / 2, 105, 'AERIAL', {
            fontSize: '62px', fontFamily: 'Impact, Arial Black, sans-serif',
            color: '#7ec8ff', stroke: '#001133', strokeThickness: 8,
            shadow: { offsetX: 3, offsetY: 3, color: '#003388', blur: 10, fill: true }
        }).setOrigin(0.5);

        this.add.text(W / 2, 172, 'ASSAULT', {
            fontSize: '62px', fontFamily: 'Impact, Arial Black, sans-serif',
            color: '#ff4444', stroke: '#220000', strokeThickness: 8,
            shadow: { offsetX: 3, offsetY: 3, color: '#880000', blur: 10, fill: true }
        }).setOrigin(0.5);
    }

    _buildDemoPlanes() {
        const W = this.W, H = this.H;

        this.demoFighters = [];
        for (let i = 0; i < 5; i++) {
            const f = this.add.image(55 + i * 76, 262, 'fighter').setScale(2).setFlipY(true);
            f.baseX = f.x;
            this.demoFighters.push(f);
        }

        this.demoBombers = [];
        for (let i = 0; i < 3; i++) {
            const b = this.add.image(90 + i * 148, 320, 'bomber').setScale(2).setFlipY(true);
            b.baseX = b.x;
            this.demoBombers.push(b);
        }

        this.demoPlayer = this.add.image(W / 2, H - 90, 'player').setScale(2);
        this.demoPlayerDir = 1;

        this.demoBullet = this.add.image(-100, -100, 'bullet').setScale(2).setVisible(false);
        this.demoBulletTimer = 0;
    }

    _buildHighScore() {
        const W = this.W;
        const hs = parseInt(localStorage.getItem('aerialHS') || '0');

        this.add.text(W / 2, 395, 'HIGH SCORE', {
            fontSize: '13px', fontFamily: 'Courier New, monospace',
            color: '#aabbcc', letterSpacing: 5
        }).setOrigin(0.5);

        this.add.text(W / 2, 418, String(hs).padStart(6, '0'), {
            fontSize: '34px', fontFamily: 'Courier New, monospace',
            color: '#ffdd00', stroke: '#443300', strokeThickness: 4
        }).setOrigin(0.5);
    }

    _buildPrompt() {
        const W = this.W;

        this.promptText = this.add.text(W / 2, 462, 'PRESS SPACE TO START', {
            fontSize: '20px', fontFamily: 'Courier New, monospace',
            color: '#ffffff', stroke: '#003366', strokeThickness: 3
        }).setOrigin(0.5);

        this.tweens.add({
            targets: this.promptText, alpha: 0, duration: 550, yoyo: true, repeat: -1
        });

        this.add.text(W / 2, 500, 'Controls:  \u2190 \u2192 / A D  MOVE  |  SPACE  to fire shots', {
            fontSize: '13px', fontFamily: 'Courier New, monospace', color: '#ccddee'
        }).setOrigin(0.5);
    }

    update(time, delta) {
        const dt = delta / 1000;
        const W = this.W, H = this.H;
        this.t += dt;

        this.clouds.forEach(c => {
            c.y += c.spd;
            if (c.y > H + 50) { c.y = -50; c.x = Phaser.Math.Between(0, W); }
        });

        this.demoFighters.forEach((f, i) => {
            f.x = f.baseX + Math.sin(this.t * 0.9 + i * 0.6) * 16;
        });
        this.demoBombers.forEach((b, i) => {
            b.x = b.baseX + Math.sin(this.t * 0.55 + i * 1.1) * 20;
        });

        this.demoPlayer.x += this.demoPlayerDir * 55 * dt;
        if (this.demoPlayer.x > W - 55) 
            this.demoPlayerDir = -1;
        if (this.demoPlayer.x < 55) 
            this.demoPlayerDir =  1;

        this.demoBulletTimer += dt;
        if (this.demoBulletTimer > 1.1) {
            this.demoBulletTimer = 0;
            this.demoBullet.setPosition(this.demoPlayer.x, this.demoPlayer.y - 24).setVisible(true);
        }
        if (this.demoBullet.visible) {
            this.demoBullet.y -= 240 * dt;
            if (this.demoBullet.y < 230) this.demoBullet.setVisible(false);
        }

        if (Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
            this.scene.start('GameScene');
        }
    }
}
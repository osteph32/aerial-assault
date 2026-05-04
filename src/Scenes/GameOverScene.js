/* GameOverScene.js */

class GameOverScene extends Phaser.Scene {
    constructor() {
        super({key: 'GameOverScene'});
    }

    init(data) {
        this.finalScore = data.score || 0;
        this.wave = data.wave || 1;
    }

    create() {
        const W = this.W = this.scale.width;
        const H = this.H = this.scale.height;

        this._buildBackground(W, H);

        this.add.text(W / 2, 120, 'GAME OVER', {
            fontSize: '56px',
            fontFamily: 'Impact, Arial Black, sans-serif',
            color: '#ff2222',
            stroke: '#330000',
            strokeThickness: 8,
            shadow: { offsetX: 4, offsetY: 4, color: '#880000', blur: 10, fill: true }
        }).setOrigin(0.5);

        this.add.text(W / 2, 206, 'Wave Reached: ' + this.wave, {
            fontSize: '18px',
            fontFamily: 'Courier New, monospace',
            color: '#aabbcc'
        }).setOrigin(0.5);

        this.add.text(W / 2, 264, 'SCORE', {
            fontSize: '14px',
            fontFamily: 'Courier New, monospace',
            color: '#778899',
            letterSpacing: 6
        }).setOrigin(0.5);

        this.add.text(W / 2, 298, String(this.finalScore).padStart(6, '0'), {
            fontSize: '44px',
            fontFamily: 'Courier New, monospace',
            color: '#ffffff',
            stroke: '#003366',
            strokeThickness: 5
        }).setOrigin(0.5);

        const prevHS  = parseInt(localStorage.getItem('aerialHS') || '0');
        const isNewHS = this.finalScore > prevHS;
        if (isNewHS) {
            localStorage.setItem('aerialHS', this.finalScore);
            const newHSTxt = this.add.text(W / 2, 372, '\u2605 NEW HIGH SCORE! \u2605', {
                fontSize: '22px',
                fontFamily: 'Courier New, monospace',
                color: '#ffdd00',
                stroke: '#553300',
                strokeThickness: 4
            }).setOrigin(0.5);

            this.tweens.add({
                targets: newHSTxt,
                scaleX: 1.08, scaleY: 1.08,
                duration: 380, yoyo: true, repeat: -1
            });
        } else {
            this.add.text(W / 2, 362, 'HIGH SCORE', {
                fontSize: '13px',
                fontFamily: 'Courier New, monospace',
                color: '#556677',
                letterSpacing: 4
            }).setOrigin(0.5);

            this.add.text(W / 2, 388, String(prevHS).padStart(6, '0'), {
                fontSize: '28px',
                fontFamily: 'Courier New, monospace',
                color: '#ffdd00'
            }).setOrigin(0.5);
        }

        const prompt = this.add.text(W / 2, H - 118, 'PRESS SPACE TO PLAY AGAIN', {
            fontSize: '18px',
            fontFamily: 'Courier New, monospace',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.tweens.add({
            targets: prompt, alpha: 0, duration: 580, yoyo: true, repeat: -1
        });

        this.add.text(W / 2, H - 80, 'PRESS SHIFT FOR TITLE', {
            fontSize: '13px',
            fontFamily: 'Courier New, monospace',
            color: '#445566'
        }).setOrigin(0.5);

        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.shiftKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
    }

    _buildBackground(W, H) {
        const sky = this.add.graphics();
        sky.fillGradientStyle(0x87ceeb, 0x87ceeb, 0x1a7abf, 0x1a7abf, 1);
        sky.fillRect(0, 0, W, H);
    }

    update() {
        if (Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
            this.scene.start('GameScene');
        }
        if (Phaser.Input.Keyboard.JustDown(this.shiftKey)) {
            this.scene.start('TitleScene');
        }
    }
}
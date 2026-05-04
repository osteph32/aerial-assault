/* GameScene.js */

class GameScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameScene' });
    }

    create() {
        this.W = this.scale.width;
        this.H = this.scale.height;

        this._createBackground();
        this._createHUD();
        this._setupInput();
        this.init_game();
    }

    init_game() {
        if (this.engineSound) { this.engineSound.stop(); this.engineSound = null; }
        if (this.player) { this.player.destroy(); this.player = null; }

        if (this.playerBullets) { this.playerBullets.forEach(b => b.destroy()); }
        if (this.fighters) { this.fighters.forEach(f => f.destroy()); }
        if (this.bombers) { this.bombers.forEach(b => b.destroy()); }
        if (this.enemyProjectiles) { this.enemyProjectiles.forEach(p => p.destroy()); }

        this.score = 0;
        this.lives = 3;
        this.waveNumber = 1;
        this.gameActive = true;
        this.waveClearPending = false;
        this.fireCooldown = 0;

        this.diveInterval = 3.4;
        this.diveTimer = 1.5;
        this.bombInterval = 2.6;
        this.bombTimer = 1.0;
        this.traverseChance = 0.35;
        this.formationSpeed = 26;

        this.playerBullets = [];
        this.fighters = [];
        this.bombers = [];
        this.enemyProjectiles = [];

        this.player = this.physics.add.image(this.W / 2, this.H - 52, 'player')
            .setCollideWorldBounds(true)
            .setScale(2)
            .setDepth(10);

        this.engineSound = this.sound.add('engine', { loop: true, volume: 0.21 });
        this.engineSound.play();

        this._spawnWave();
        this._updateHUD();
    }

    collides(a, b) {
        if (Math.abs(a.x - b.x) > (a.displayWidth / 2 + b.displayWidth / 2)) return false;
        if (Math.abs(a.y - b.y) > (a.displayHeight / 2 + b.displayHeight / 2)) return false;
        return true;
    }

    _createBackground() {
        const W = this.W, H = this.H;
        const sky = this.add.graphics().setDepth(-10);
        sky.fillGradientStyle(0x87ceeb, 0x87ceeb, 0x1a7abf, 0x1a7abf, 1);
        sky.fillRect(0, 0, W, H);

        this.starLayers = [[], []];
        [0.5, 1.4].forEach((spd, li) => {
            for (let i = 0; i < 45; i++) {
                const size = li === 0 ? 1 : 2;
                const s = this.add.rectangle(
                    Phaser.Math.Between(0, W), Phaser.Math.Between(0, H),
                    size, size,
                    0xffffff, Phaser.Math.FloatBetween(0.2, 0.9)
                ).setDepth(-9 + li);
                s.spd = spd + Phaser.Math.FloatBetween(-0.2, 0.2);
                this.starLayers[li].push(s);
            }
        });

        this.cloudLayers = [[], []];
        [0.35, 0.75].forEach((spd, li) => {
            for (let i = 0; i < 4; i++) {
                const g = this.add.graphics().setDepth(-8 + li).setAlpha(1.0);
                g.fillStyle(0xffffff);
                g.fillCircle(38, 20, 26);
                g.fillCircle(60, 15, 19);
                g.fillCircle(18, 17, 16);
                g.x = Phaser.Math.Between(0, W);
                g.y = Phaser.Math.Between(0, H);
                g.spd = spd + Phaser.Math.FloatBetween(-0.1, 0.1);
                this.cloudLayers[li].push(g);
            }
        });
    }

    _scrollBackground(delta) {
        const dt = delta / 16.67;
        const W = this.W, H = this.H;
        this.starLayers.forEach(layer => {
            layer.forEach(s => {
                s.y += s.spd * dt;
                if (s.y > H + 2) { s.y = -2; s.x = Phaser.Math.Between(0, W); }
            });
        });
        this.cloudLayers.forEach(layer => {
            layer.forEach(c => {
                c.y += c.spd * dt;
                if (c.y > H + 55) { c.y = -55; c.x = Phaser.Math.Between(0, W); }
            });
        });
    }

    _createHUD() {
        this.add.text(10, 8, 'SCORE', {
            fontSize: '10px', fontFamily: 'Courier New, monospace',
            color: '#5588aa', letterSpacing: 3
        }).setDepth(20);

        this.scoreTxt = this.add.text(10, 22, '000000', {
            fontSize: '22px', fontFamily: 'Courier New, monospace',
            color: '#ffffff', stroke: '#001133', strokeThickness: 3
        }).setDepth(20);

        this.waveTxt = this.add.text(this.W / 2, 8, 'WAVE 1', {
            fontSize: '13px', fontFamily: 'Courier New, monospace', color: '#7799bb'
        }).setOrigin(0.5, 0).setDepth(20);

        this.lifeIcons = [];
        for (let i = 0; i < 3; i++) {
            const icon = this.add.image(this.W - 18 - i * 28, 20, 'player')
                .setScale(1).setDepth(20);
            this.lifeIcons.push(icon);
        }

        this.bannerTxt = this.add.text(this.W / 2, this.H / 2 - 24, '', {
            fontSize: '38px', fontFamily: 'Impact, Arial Black, sans-serif',
            color: '#ffdd00', stroke: '#443300', strokeThickness: 6
        }).setOrigin(0.5).setDepth(30).setVisible(false);

        this.bonusTxt = this.add.text(this.W / 2, this.H / 2 + 28, '', {
            fontSize: '20px', fontFamily: 'Courier New, monospace',
            color: '#88ff88', stroke: '#004400', strokeThickness: 3
        }).setOrigin(0.5).setDepth(30).setVisible(false);
    }

    _updateHUD() {
        this.scoreTxt.setText(String(this.score).padStart(6, '0'));
        this.waveTxt.setText('WAVE ' + this.waveNumber);
        this.lifeIcons.forEach((icon, i) => icon.setVisible(i < this.lives));
    }

    _setupInput() {
        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys({
            left: Phaser.Input.Keyboard.KeyCodes.A,
            right: Phaser.Input.Keyboard.KeyCodes.D,
            fire: Phaser.Input.Keyboard.KeyCodes.SPACE
        });
    }

    _spawnWave() {
        const W = this.W;
        const colSpacing = 62;
        const startX = (W - 5 * colSpacing) / 2 + 16;

        for (let i = 0; i < 6; i++) {
            const f = this.add.image(startX + i * colSpacing, 75, 'fighter')
                .setScale(2).setFlipY(true).setDepth(5);
            f.isDiving = false;
            f.driftDir = 1;
            f.baseX = f.x;
            f.alive = true;
            this.fighters.push(f);
        }

        const bomberStart = (W - 2 * 130) / 2;
        for (let i = 0; i < 3; i++) {
            const b = this.add.image(bomberStart + i * 130, 145, 'bomber')
                .setScale(2).setFlipY(true).setDepth(5);
            b.traversing = false;
            b.driftDir = 1;
            b.baseX = b.x;
            b.alive = true;
            this.bombers.push(b);
        }
    }

    _launchDive() {
        const pool = this.fighters.filter(f => f.alive && !f.isDiving);
        if (pool.length === 0) return;
        const fighter = Phaser.Utils.Array.GetRandom(pool);
        fighter.isDiving = true;

        const sx = fighter.x, sy = fighter.y;
        const tx = this.player.x + Phaser.Math.Between(-25, 25);
        const ty = this.player.y - 18;
        const cp1x = sx + Phaser.Math.Between(-110, 110);
        const cp1y = sy + (ty - sy) * 0.38;
        const cp2x = tx + Phaser.Math.Between(-55, 55);
        const cp2y = ty - 90;

        const path = new Phaser.Curves.CubicBezier(
            new Phaser.Math.Vector2(sx, sy),
            new Phaser.Math.Vector2(cp1x, cp1y),
            new Phaser.Math.Vector2(cp2x, cp2y),
            new Phaser.Math.Vector2(tx, ty)
        );

        const pts = path.getPoints(42);
        const dur = (this._pathLength(pts) / (185 + this.waveNumber * 9)) * 1000;

        this.tweens.addCounter({
            from: 0, to: pts.length - 1, duration: dur, ease: 'Linear',
            onUpdate: (tween) => {
                const idx = Math.floor(tween.getValue());
                if (idx < pts.length && fighter.alive) {
                    fighter.setPosition(pts[idx].x, pts[idx].y);
                }
            },
            onComplete: () => {
                if (fighter.alive) this._returnToFormation(fighter);
            }
        });

        this.time.delayedCall(dur * 0.5, () => {
            if (fighter.alive && fighter.isDiving) this._fighterBurst(fighter);
        });
    }

    _pathLength(pts) {
        let d = 0;
        for (let i = 1; i < pts.length; i++) {
            d += Phaser.Math.Distance.Between(pts[i-1].x, pts[i-1].y, pts[i].x, pts[i].y);
        }
        return d;
    }

    _returnToFormation(fighter) {
        if (!fighter.alive) return;
        if (fighter.y > this.H) fighter.y = -36;
        const homeX = fighter.baseX + Phaser.Math.Between(-18, 18);
        this.tweens.add({
            targets: fighter, x: homeX, y: 75, duration: 880, ease: 'Quad.Out',
            onComplete: () => {
                if (fighter.alive) { fighter.isDiving = false; fighter.baseX = homeX; }
            }
        });
    }

    _fighterBurst(fighter) {
        for (let i = 0; i < 3; i++) {
            this.time.delayedCall(i * 90, () => {
                if (!fighter.alive || !this.player) return;
                const angle = Phaser.Math.Angle.Between(
                    fighter.x, fighter.y, this.player.x, this.player.y
                );
                const proj = this.add.image(fighter.x, fighter.y + 16, 'bullet')
                    .setScale(1.5).setDepth(8);
                proj.vx = Math.cos(angle) * 175;
                proj.vy = Math.sin(angle) * 175;
                proj.alive = true;
                this.enemyProjectiles.push(proj);
            });
        }
    }

    _launchTraversal() {
        const pool = this.bombers.filter(b => b.alive && !b.traversing);
        if (pool.length === 0) return;
        const bomber = Phaser.Utils.Array.GetRandom(pool);
        bomber.traversing = true;
        const goRight = bomber.x < this.W / 2;
        const exitX = goRight ? this.W + 70 : -70;
        const entryX = goRight ? -70 : this.W + 70;
        const dur = Math.max(1800, 3400 - this.waveNumber * 110);

        this.tweens.add({
            targets: bomber, x: exitX, duration: dur, ease: 'Linear',
            onComplete: () => {
                if (!bomber.alive) return;
                bomber.x = entryX;
                this.tweens.add({
                    targets: bomber, x: bomber.baseX, y: 145, duration: 750, ease: 'Quad.Out',
                    onComplete: () => { if (bomber.alive) bomber.traversing = false; }
                });
            }
        });
    }

    _dropBomb() {
        const pool = this.bombers.filter(b => b.alive);
        if (pool.length === 0) return;
        const bomber = Phaser.Utils.Array.GetRandom(pool);
        const proj = this.add.image(bomber.x, bomber.y + 20, 'bomb')
            .setScale(1.5).setDepth(8);
        proj.vx = 0;
        proj.vy = 145 + this.waveNumber * 10;
        proj.alive = true;
        this.enemyProjectiles.push(proj);
    }

    _playerFire() {
        const b = this.add.image(this.player.x, this.player.y - 22, 'bullet')
            .setScale(1.5).setDepth(9);
        b.vy = -430;
        b.alive = true;
        this.playerBullets.push(b);
        this.sound.play('laser', { volume: 0.5 });
    }

    _hitPlayer() {
        if (!this.gameActive) return;

        this.lives--;
        this._updateHUD();
        this.cameras.main.shake(180, 0.011);
        this._explodeAt(this.player.x, this.player.y, 'exp_fighter', 2.2);
        this._explodeAt(this.player.x + 6, this.player.y - 6, 'exp_bomber', 2.2);

        if (this.lives <= 0) {
            this._endGame();
        }
    }

    _killEnemy(enemy, type, pts) {
        const key = type === 'bomber' ? 'exp_bomber' : 'exp_fighter';
        this._explodeAt(enemy.x, enemy.y, key, 2.0);
        enemy.alive = false;
        enemy.destroy();
        this._addScore(pts);
        this._checkWaveClear();
    }

    _explodeAt(x, y, textureKey, scale) {
        this.sound.play('explosion', { volume: 0.55 });
        const img = this.add.image(x, y, textureKey).setScale(scale).setDepth(15);
        this.tweens.add({
            targets: img,
            scaleX: scale * 2.4, scaleY: scale * 2.4, alpha: 0,
            duration: 380, ease: 'Quad.Out',
            onComplete: () => img.destroy()
        });
    }

    _addScore(pts) {
        this.score += pts;
        this._updateHUD();
        const hs = parseInt(localStorage.getItem('aerialHS') || '0');
        if (this.score > hs) localStorage.setItem('aerialHS', this.score);
    }

    _checkWaveClear() {
        if (this.waveClearPending || !this.gameActive) return;
        const fLeft = this.fighters.filter(f => f.alive).length;
        const bLeft = this.bombers.filter(b => b.alive).length;
        if (fLeft === 0 && bLeft === 0) this._triggerWaveClear();
    }

    _triggerWaveClear() {
        this.waveClearPending = true;
        this._addScore(50);

        this.bannerTxt.setText('WAVE CLEAR!').setVisible(true).setAlpha(1);
        this.bonusTxt.setText('+50 WAVE BONUS').setVisible(true).setAlpha(1);
        this.tweens.add({
            targets: [this.bannerTxt, this.bonusTxt],
            alpha: 0, delay: 1500, duration: 400,
            onComplete: () => {
                this.bannerTxt.setVisible(false).setAlpha(1);
                this.bonusTxt.setVisible(false).setAlpha(1);
            }
        });

        this.time.delayedCall(2100, () => {
            this.waveNumber++;
            this.waveClearPending = false;
            this.playerBullets.forEach(b => b.destroy());
            this.enemyProjectiles.forEach(p => p.destroy());
            this.playerBullets = [];
            this.enemyProjectiles = [];
            this._applyDifficulty();
            this._spawnWave();
            this._updateHUD();
        });
    }

    _applyDifficulty() {
        const n = this.waveNumber - 1;
        this.diveInterval = Math.max(1.1, 3.4  - n * 0.17);
        this.bombInterval = Math.max(0.9, 2.6  - n * 0.14);
        this.formationSpeed = Math.min(80,  26   + n * 4);
        this.traverseChance = Math.min(0.7, 0.35 + n * 0.05);
        this.diveTimer = this.diveInterval * 0.5;
        this.bombTimer = this.bombInterval * 0.6;
    }

    _endGame() {
        if (!this.gameActive) return;
        this.gameActive = false;

        if (this.engineSound) { this.engineSound.stop(); this.engineSound = null; }
        if (this.player) { this.player.setVisible(false); }

        this.time.delayedCall(800, () => {
            this.scene.start('GameOverScene', { score: this.score, wave: this.waveNumber });
        });
    }

    update(time, delta) {
        const dt = delta / 1000;

        this._scrollBackground(delta);

        if (!this.gameActive || this.waveClearPending) return;
        if (!this.player) return;

        const goLeft = this.cursors.left.isDown || this.keys.left.isDown;
        const goRight = this.cursors.right.isDown || this.keys.right.isDown;
        const firing = this.cursors.space.isDown || this.keys.fire.isDown;

        this.player.setVelocityX(goLeft ? -265 : goRight ? 265 : 0);

        this.fireCooldown -= dt;
        if (firing && this.fireCooldown <= 0) {
            this._playerFire();
            this.fireCooldown = 0.21;
        }

        for (let b of this.playerBullets) {
            b.y += b.vy * dt;
        }

        for (let p of this.enemyProjectiles) {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
        }

        this.playerBullets = this.playerBullets.filter(b => {
            if (b.y < -20) { b.destroy(); return false; }
            return true;
        });
        this.enemyProjectiles = this.enemyProjectiles.filter(p => {
            if (p.y > this.H + 20 || p.x < -20 || p.x > this.W + 20) {
                p.destroy(); return false;
            }
            return true;
        });

        for (let f of this.fighters) {
            if (!f.alive || f.isDiving) continue;
            f.x += f.driftDir * this.formationSpeed * dt;
            if (f.x > this.W - 28 || f.x < 28) {
                f.driftDir *= -1;
                f.y = Math.min(f.y + 4, 190);
            }
        }
        for (let b of this.bombers) {
            if (!b.alive || b.traversing) continue;
            b.x += b.driftDir * this.formationSpeed * 0.55 * dt;
            if (b.x > this.W - 36 || b.x < 36) b.driftDir *= -1;
        }

        for (let bullet of this.playerBullets) {
            for (let fighter of this.fighters) {
                if (!fighter.alive) continue;
                if (this.collides(bullet, fighter)) {
                    bullet.y = -100;
                    this._killEnemy(fighter, 'fighter', 10);
                    break;
                }
            }
        }

        for (let bullet of this.playerBullets) {
            for (let bomber of this.bombers) {
                if (!bomber.alive) continue;
                if (this.collides(bullet, bomber)) {
                    bullet.y = -100;
                    this._killEnemy(bomber, 'bomber', 20);
                    break;
                }
            }
        }

        for (let proj of this.enemyProjectiles) {
            if (this.collides(proj, this.player)) {
                proj.y = this.H + 100;
                this._hitPlayer();
                break;
            }
        }

        for (let fighter of this.fighters) {
            if (!fighter.alive || !fighter.isDiving) continue;
            if (this.collides(fighter, this.player)) {
                this._killEnemy(fighter, 'fighter', 10);
                this._hitPlayer();
                break;
            }
        }

        this.diveTimer += dt;
        if (this.diveTimer >= this.diveInterval) {
            this.diveTimer = 0;
            this._launchDive();
        }

        this.bombTimer += dt;
        if (this.bombTimer >= this.bombInterval) {
            this.bombTimer = 0;
            this._dropBomb();
            if (Math.random() < this.traverseChance) this._launchTraversal();
        }
    }
}
/* main.js */

const config = {
    type: Phaser.AUTO,
    width: 480,
    height: 640,
    backgroundColor: '#0a1628',
    parent: 'phaser-game',
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 0 }, debug: false }
    },
    scene: [TitleScene, GameScene, GameOverScene]
};

const game = new Phaser.Game(config);
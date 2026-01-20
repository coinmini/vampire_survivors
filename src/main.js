import Phaser from 'phaser';
import '../style.css';
import { BootScene } from './scenes/BootScene.js';
import { MenuScene } from './scenes/MenuScene.js';
import { GameScene } from './scenes/GameScene.js';
import { GameOverScene } from './scenes/GameOverScene.js';
import { UpgradeScene } from './scenes/UpgradeScene.js';

const config = {
    type: Phaser.WEBGL, // ⚠️ 强制 WebGL，不要用 AUTO
    width: 1280,
    height: 720,
    parent: 'game-container',
    physics: {
        default: 'arcade',
        arcade: {
            debug: false,
            // 启用四叉树优化碰撞检测
            useTree: true
        }
    },
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
    },
    scene: [BootScene, MenuScene, GameScene, UpgradeScene, GameOverScene]
};

const game = new Phaser.Game(config);

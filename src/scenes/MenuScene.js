export class MenuScene extends Phaser.Scene {
    constructor() {
        super({ key: 'MenuScene' });
    }

    create() {
        const width = this.cameras.main.width;
        const height = this.cameras.main.height;

        // 背景
        this.add.rectangle(0, 0, width, height, 0x1a1a2e).setOrigin(0, 0);

        // 标题
        const title = this.add.text(width / 2, height / 3, 'VAMPIRE SURVIVORS', {
            fontSize: '48px',
            fontFamily: 'Arial',
            color: '#ff0000',
            fontStyle: 'bold'
        });
        title.setOrigin(0.5);

        // 副标题
        const subtitle = this.add.text(width / 2, height / 3 + 60, 'Clone', {
            fontSize: '24px',
            fontFamily: 'Arial',
            color: '#ffffff'
        });
        subtitle.setOrigin(0.5);

        // 开始按钮
        const startButton = this.add.text(width / 2, height / 2 + 50, 'START GAME', {
            fontSize: '32px',
            fontFamily: 'Arial',
            color: '#00ff00',
            backgroundColor: '#000000',
            padding: { x: 20, y: 10 }
        });
        startButton.setOrigin(0.5);
        startButton.setInteractive({ useHandCursor: true });

        // 按钮悬停效果
        startButton.on('pointerover', () => {
            startButton.setColor('#ffff00');
        });

        startButton.on('pointerout', () => {
            startButton.setColor('#00ff00');
        });

        startButton.on('pointerdown', () => {
            this.scene.start('GameScene');
        });

        // 提示文字
        const hint = this.add.text(width / 2, height - 50, 'Use WASD or Arrow Keys to move', {
            fontSize: '16px',
            fontFamily: 'Arial',
            color: '#888888'
        });
        hint.setOrigin(0.5);

        // 版本信息
        const version = this.add.text(10, height - 30, 'v0.1.0 - MVP', {
            fontSize: '14px',
            fontFamily: 'Arial',
            color: '#666666'
        });
    }
}

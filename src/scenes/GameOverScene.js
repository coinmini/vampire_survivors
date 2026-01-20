export class GameOverScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameOverScene' });
    }

    create(data) {
        const width = this.cameras.main.width;
        const height = this.cameras.main.height;

        // 半透明背景
        this.add.rectangle(0, 0, width, height, 0x000000, 0.7).setOrigin(0, 0);

        // 游戏结束文字
        const gameOverText = this.add.text(width / 2, height / 3,
            data.victory ? 'VICTORY!' : 'GAME OVER', {
            fontSize: '64px',
            fontFamily: 'Arial',
            color: data.victory ? '#00ff00' : '#ff0000',
            fontStyle: 'bold'
        });
        gameOverText.setOrigin(0.5);

        // 统计信息
        const stats = [
            `Time Survived: ${this.formatTime(data.timeSurvived || 0)}`,
            `Enemies Killed: ${data.enemiesKilled || 0}`,
            `Level Reached: ${data.level || 1}`,
            `Damage Dealt: ${data.damageDealt || 0}`
        ];

        stats.forEach((stat, index) => {
            const statText = this.add.text(
                width / 2,
                height / 2 + (index * 30),
                stat,
                {
                    fontSize: '20px',
                    fontFamily: 'Arial',
                    color: '#ffffff'
                }
            );
            statText.setOrigin(0.5);
        });

        // 重新开始按钮
        const restartButton = this.add.text(width / 2, height - 150, 'RESTART', {
            fontSize: '28px',
            fontFamily: 'Arial',
            color: '#00ff00',
            backgroundColor: '#000000',
            padding: { x: 20, y: 10 }
        });
        restartButton.setOrigin(0.5);
        restartButton.setInteractive({ useHandCursor: true });

        restartButton.on('pointerover', () => {
            restartButton.setColor('#ffff00');
        });

        restartButton.on('pointerout', () => {
            restartButton.setColor('#00ff00');
        });

        restartButton.on('pointerdown', () => {
            this.scene.start('GameScene');
        });

        // 返回菜单按钮
        const menuButton = this.add.text(width / 2, height - 100, 'MAIN MENU', {
            fontSize: '24px',
            fontFamily: 'Arial',
            color: '#ffffff',
            backgroundColor: '#000000',
            padding: { x: 20, y: 10 }
        });
        menuButton.setOrigin(0.5);
        menuButton.setInteractive({ useHandCursor: true });

        menuButton.on('pointerover', () => {
            menuButton.setColor('#ffff00');
        });

        menuButton.on('pointerout', () => {
            menuButton.setColor('#ffffff');
        });

        menuButton.on('pointerdown', () => {
            this.scene.start('MenuScene');
        });
    }

    formatTime(ms) {
        const totalSeconds = Math.floor(ms / 1000);
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    }
}

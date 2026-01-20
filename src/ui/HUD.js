import { LAYERS, GAME_CONFIG } from '../constants.js';

export class HUD {
    constructor(scene) {
        this.scene = scene;

        const width = scene.cameras.main.width;

        // 创建 UI 容器
        this.container = scene.add.container(0, 0);
        this.container.setScrollFactor(0);
        this.container.setDepth(LAYERS.UI);

        // 血量条背景
        this.hpBarBg = scene.add.rectangle(20, 20, 200, 20, 0x333333);
        this.hpBarBg.setOrigin(0, 0);

        // 血量条
        this.hpBar = scene.add.rectangle(20, 20, 200, 20, 0x00ff00);
        this.hpBar.setOrigin(0, 0);

        // 血量文字
        this.hpText = scene.add.text(120, 30, '100/100', {
            fontSize: '14px',
            fontFamily: 'Arial',
            color: '#ffffff',
            fontStyle: 'bold'
        });
        this.hpText.setOrigin(0.5);

        // 经验条背景
        this.expBarBg = scene.add.rectangle(20, 45, 200, 15, 0x333333);
        this.expBarBg.setOrigin(0, 0);

        // 经验条
        this.expBar = scene.add.rectangle(20, 45, 0, 15, 0x00aaff);
        this.expBar.setOrigin(0, 0);

        // 等级文字
        this.levelText = scene.add.text(20, 65, 'Level: 1', {
            fontSize: '16px',
            fontFamily: 'Arial',
            color: '#ffff00',
            fontStyle: 'bold'
        });

        // 时间显示（右上角）
        this.timeText = scene.add.text(width - 20, 20, '0:00', {
            fontSize: '24px',
            fontFamily: 'Arial',
            color: '#ffffff',
            fontStyle: 'bold',
            backgroundColor: '#000000',
            padding: { x: 10, y: 5 }
        });
        this.timeText.setOrigin(1, 0);

        // 击杀计数（右上角下方）
        this.killText = scene.add.text(width - 20, 60, 'Kills: 0', {
            fontSize: '16px',
            fontFamily: 'Arial',
            color: '#ff6666',
            backgroundColor: '#000000',
            padding: { x: 10, y: 5 }
        });
        this.killText.setOrigin(1, 0);

        // 添加到容器
        this.container.add([
            this.hpBarBg,
            this.hpBar,
            this.hpText,
            this.expBarBg,
            this.expBar,
            this.levelText,
            this.timeText,
            this.killText
        ]);
    }

    update(gameTime, player) {
        // 更新血量条
        const hpPercent = player.hp / player.maxHp;
        this.hpBar.width = 200 * hpPercent;
        this.hpText.setText(`${Math.floor(player.hp)}/${player.maxHp}`);

        // 血量条颜色
        if (hpPercent > 0.6) {
            this.hpBar.setFillStyle(0x00ff00);
        } else if (hpPercent > 0.3) {
            this.hpBar.setFillStyle(0xffff00);
        } else {
            this.hpBar.setFillStyle(0xff0000);
        }

        // 更新经验条
        const expPercent = this.scene.playerExp / this.scene.playerExpToNext;
        this.expBar.width = 200 * expPercent;

        // 更新等级
        this.levelText.setText(`Level: ${this.scene.playerLevel}`);

        // 更新时间
        this.timeText.setText(this.formatTime(gameTime));

        // 更新击杀数
        this.killText.setText(`Kills: ${this.scene.enemiesKilled}`);

        // 时间颜色（接近结束时变红）
        const timePercent = gameTime / GAME_CONFIG.GAME_DURATION;
        if (timePercent > 0.9) {
            this.timeText.setColor('#ff0000');
        } else if (timePercent > 0.75) {
            this.timeText.setColor('#ffff00');
        } else {
            this.timeText.setColor('#ffffff');
        }
    }

    formatTime(ms) {
        const totalSeconds = Math.floor(ms / 1000);
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    }

    destroy() {
        this.container.destroy();
    }
}

export class UpgradeScene extends Phaser.Scene {
    constructor() {
        super({ key: 'UpgradeScene' });
    }

    create(data) {
        const width = this.cameras.main.width;
        const height = this.cameras.main.height;

        // 半透明背景
        this.add.rectangle(0, 0, width, height, 0x000000, 0.8).setOrigin(0, 0);

        // 标题
        const title = this.add.text(width / 2, 80, 'LEVEL UP!', {
            fontSize: '48px',
            fontFamily: 'Arial',
            color: '#ffff00',
            fontStyle: 'bold'
        });
        title.setOrigin(0.5);

        // 获取升级选项
        const options = data.options || this.generateDummyOptions();

        // 显示选项卡片
        const cardWidth = 280;
        const cardHeight = 350;
        const spacing = 40;
        const startX = (width - (options.length * cardWidth + (options.length - 1) * spacing)) / 2;

        options.forEach((option, index) => {
            const x = startX + index * (cardWidth + spacing) + cardWidth / 2;
            const y = height / 2;

            this.createUpgradeCard(x, y, cardWidth, cardHeight, option, data.gameScene);
        });
    }

    createUpgradeCard(x, y, width, height, option, gameScene) {
        // 卡片容器
        const container = this.add.container(x, y);

        // 卡片背景
        const bg = this.add.rectangle(0, 0, width, height, 0x2a2a3e);
        bg.setStrokeStyle(3, 0x4a4a6e);

        // 卡片标题
        const titleText = this.add.text(0, -height / 2 + 40, option.name, {
            fontSize: '24px',
            fontFamily: 'Arial',
            color: '#ffffff',
            fontStyle: 'bold',
            align: 'center',
            wordWrap: { width: width - 40 }
        });
        titleText.setOrigin(0.5);

        // 卡片描述
        const descText = this.add.text(0, -height / 2 + 100, option.description, {
            fontSize: '16px',
            fontFamily: 'Arial',
            color: '#cccccc',
            align: 'center',
            wordWrap: { width: width - 40 }
        });
        descText.setOrigin(0.5, 0);

        // 效果文字
        const effectText = this.add.text(0, height / 2 - 80, option.effect, {
            fontSize: '18px',
            fontFamily: 'Arial',
            color: '#00ff00',
            fontStyle: 'bold',
            align: 'center',
            wordWrap: { width: width - 40 }
        });
        effectText.setOrigin(0.5);

        // 添加到容器
        container.add([bg, titleText, descText, effectText]);

        // 设置交互
        bg.setInteractive({ useHandCursor: true });

        bg.on('pointerover', () => {
            bg.setFillStyle(0x3a3a5e);
            bg.setStrokeStyle(3, 0x00ff00);
        });

        bg.on('pointerout', () => {
            bg.setFillStyle(0x2a2a3e);
            bg.setStrokeStyle(3, 0x4a4a6e);
        });

        bg.on('pointerdown', () => {
            // 应用升级
            if (option.apply && gameScene) {
                option.apply(gameScene);
            }

            // 关闭升级场景，恢复游戏
            this.scene.resume('GameScene');
            this.scene.stop();
        });

        return container;
    }

    generateDummyOptions() {
        return [
            {
                name: 'Attack Speed',
                description: 'Increase your attack speed',
                effect: '+10% Attack Speed',
                apply: (scene) => {
                    if (scene.player) {
                        scene.player.attackSpeedMult = (scene.player.attackSpeedMult || 1) * 1.1;
                    }
                }
            },
            {
                name: 'Max Health',
                description: 'Increase your maximum health',
                effect: '+20 Max HP',
                apply: (scene) => {
                    if (scene.player) {
                        scene.player.maxHp = (scene.player.maxHp || 100) + 20;
                        scene.player.hp = Math.min(scene.player.hp + 20, scene.player.maxHp);
                    }
                }
            },
            {
                name: 'Move Speed',
                description: 'Move faster to dodge enemies',
                effect: '+10% Move Speed',
                apply: (scene) => {
                    if (scene.player) {
                        scene.player.speedMult = (scene.player.speedMult || 1) * 1.1;
                    }
                }
            }
        ];
    }
}

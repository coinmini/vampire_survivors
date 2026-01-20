import { LAYERS } from '../constants.js';

export class InfiniteMap {
    constructor(scene) {
        this.scene = scene;

        // 创建草地纹理（代码生成）
        this.createGrassTexture();

        // 创建 TileSprite 无限背景
        this.background = scene.add.tileSprite(
            0, 0,
            2560, 1440,
            'grass_texture'
        );
        this.background.setOrigin(0.5, 0.5);
        this.background.setDepth(LAYERS.BACKGROUND);
        this.background.setScrollFactor(1);
    }

    createGrassTexture() {
        const width = 128;
        const height = 128;

        // 创建纹理
        const texture = this.scene.textures.createCanvas('grass_texture', width, height);
        const ctx = texture.getContext();

        // 基础草地颜色
        ctx.fillStyle = '#2d5016';
        ctx.fillRect(0, 0, width, height);

        // 添加随机草丛细节
        for (let i = 0; i < 200; i++) {
            const x = Math.random() * width;
            const y = Math.random() * height;
            const size = Math.random() * 3 + 1;

            // 随机深浅绿色
            const colors = ['#3a6b1e', '#254010', '#1e3a0f'];
            ctx.fillStyle = colors[Math.floor(Math.random() * colors.length)];
            ctx.fillRect(x, y, size, size);
        }

        // 添加更大的草丛团块
        for (let i = 0; i < 30; i++) {
            const x = Math.random() * width;
            const y = Math.random() * height;
            const size = Math.random() * 8 + 4;

            ctx.fillStyle = '#1e3a0f';
            ctx.beginPath();
            ctx.arc(x, y, size / 2, 0, Math.PI * 2);
            ctx.fill();
        }

        texture.refresh();
    }

    update(playerX, playerY) {
        // 更新 TileSprite 位置以跟随玩家
        this.background.tilePositionX = playerX - this.scene.cameras.main.width / 2;
        this.background.tilePositionY = playerY - this.scene.cameras.main.height / 2;

        // 保持背景居中在摄像机视野
        this.background.x = playerX;
        this.background.y = playerY;
    }
}

import { GAME_CONFIG, ENEMY_CONFIG, LAYERS } from '../constants.js';

export class WaveSpawner {
    constructor(scene) {
        this.scene = scene;
        this.timer = 0;
        this.spawnTimer = 0;
        this.difficulty = 1;
    }

    update(delta) {
        this.timer += delta;
        this.spawnTimer += delta;

        // 计算难度（基于时间）
        // MVP 10 分钟模式：每 2 分钟难度提升
        this.difficulty = 1 + Math.floor(this.timer / 120000) * 0.5;

        // 检查敌人数量上限
        if (this.scene.enemies.countActive() >= GAME_CONFIG.MAX_ENEMIES) {
            return;
        }

        // 生成频率（随难度增加）
        const baseSpawnRate = 1000; // 1 秒生成一次
        const spawnRate = baseSpawnRate / this.difficulty;

        if (this.spawnTimer >= spawnRate) {
            this.spawnTimer = 0;
            this.spawnEnemy();
        }
    }

    spawnEnemy() {
        const player = this.scene.player.sprite;

        // 在玩家视野外的圆环上生成
        const angle = Math.random() * Math.PI * 2;
        const distance = Phaser.Math.Between(
            ENEMY_CONFIG.SPAWN_DISTANCE_MIN,
            ENEMY_CONFIG.SPAWN_DISTANCE_MAX
        );

        const x = player.x + Math.cos(angle) * distance;
        const y = player.y + Math.sin(angle) * distance;

        // 从对象池获取敌人
        const enemy = this.scene.enemies.get(x, y, 'orc');

        if (enemy) {
            enemy.setActive(true);
            enemy.setVisible(true);

            // 设置敌人精灵
            if (!enemy.texture || enemy.texture.key !== 'orc') {
                enemy.setTexture('orc');
            }

            // 每次都设置缩放，确保大小正确
            enemy.setScale(2.4); // 和玩家一样大 240x240 像素

            // 播放行走动画（只在动画键不匹配时才切换）
            if (enemy.anims && enemy.anims.currentAnim?.key !== 'orc_walk') {
                enemy.play('orc_walk');
            }

            // 启用物理
            this.scene.physics.add.existing(enemy);
            enemy.body.setSize(30, 40);
            enemy.body.setOffset(35, 50);

            // 设置敌人属性（基于难度）
            const hp = ENEMY_CONFIG.BASE_HP * this.difficulty;
            const speed = ENEMY_CONFIG.BASE_SPEED * (1 + this.difficulty * 0.1);
            const damage = ENEMY_CONFIG.BASE_DAMAGE * this.difficulty;

            enemy.setData('hp', hp);
            enemy.setData('maxHp', hp);
            enemy.setData('speed', speed);
            enemy.setData('damage', damage);
            enemy.setData('lastHitTime', 0);

            // 设置层级
            enemy.setDepth(LAYERS.ENEMIES + y);

            // 添加 AI 更新函数
            enemy.updateAI = this.createEnemyAI(enemy);
        }
    }

    createEnemyAI(enemy) {
        return (playerX, playerY) => {
            // 简单追踪 AI
            const dx = playerX - enemy.x;
            const dy = playerY - enemy.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist > 0) {
                const speed = enemy.getData('speed') || ENEMY_CONFIG.BASE_SPEED;
                const vx = (dx / dist) * speed;
                const vy = (dy / dist) * speed;

                enemy.setVelocity(vx, vy);

                // 翻转精灵朝向
                if (dx < 0) {
                    enemy.setFlipX(true);
                } else if (dx > 0) {
                    enemy.setFlipX(false);
                }

                // 更新动画（使用更可靠的检查，避免闪烁）
                if (enemy.anims && (!enemy.anims.isPlaying || enemy.anims.currentAnim?.key !== 'orc_walk')) {
                    enemy.anims.play('orc_walk', false);
                }

                // 简单的防重叠逻辑（轻量级推力）
                this.separateFromNearbyEnemies(enemy);
            }
        };
    }

    separateFromNearbyEnemies(enemy) {
        const enemies = this.scene.enemies.getChildren();
        const separationDist = 30;
        const separationForce = 0.5;

        let pushX = 0;
        let pushY = 0;
        let count = 0;

        enemies.forEach(other => {
            if (!other.active || other === enemy) return;

            const dx = enemy.x - other.x;
            const dy = enemy.y - other.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < separationDist && dist > 0) {
                pushX += (dx / dist) * separationForce;
                pushY += (dy / dist) * separationForce;
                count++;
            }
        });

        if (count > 0) {
            const speed = enemy.getData('speed') || ENEMY_CONFIG.BASE_SPEED;
            enemy.setVelocity(
                enemy.body.velocity.x + pushX * speed,
                enemy.body.velocity.y + pushY * speed
            );
        }
    }
}

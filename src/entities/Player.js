import { PLAYER_CONFIG, LAYERS } from '../constants.js';

export class Player {
    constructor(scene, x, y) {
        this.scene = scene;

        // 创建玩家精灵（使用 Soldier 精灵图）
        this.sprite = scene.physics.add.sprite(x, y, 'player');
        this.sprite.setScale(2.4); // 放大到 240x240 像素，非常清晰

        // 播放默认 Idle 动画
        this.sprite.play('player_idle');

        // 设置碰撞体（调整到角色实际大小）
        this.sprite.body.setSize(30, 40);
        this.sprite.body.setOffset(35, 50); // 居中碰撞体
        this.sprite.body.setCollideWorldBounds(false); // 无限地图

        // 玩家属性
        this.maxHp = PLAYER_CONFIG.HP;
        this.hp = this.maxHp;
        this.speed = PLAYER_CONFIG.SPEED;
        this.speedMult = 1.0;
        this.attackSpeedMult = 1.0;
        this.damageMult = 1.0;
        this.cooldownReduction = 0;

        // 拾取范围
        this.pickupRange = PLAYER_CONFIG.PICKUP_RANGE;
        this.magnetRange = PLAYER_CONFIG.MAGNET_RANGE;

        // 层级管理（Y-Sort）
        this.sprite.setDepth(LAYERS.PLAYER);

        // 受伤无敌时间
        this.invincible = false;
        this.invincibleTime = 0;
    }

    update(time, delta, cursors, wasd) {
        // 获取输入
        const left = cursors.left.isDown || wasd.left.isDown;
        const right = cursors.right.isDown || wasd.right.isDown;
        const up = cursors.up.isDown || wasd.up.isDown;
        const down = cursors.down.isDown || wasd.down.isDown;

        // 计算移动方向
        let velocityX = 0;
        let velocityY = 0;

        if (left) velocityX = -1;
        if (right) velocityX = 1;
        if (up) velocityY = -1;
        if (down) velocityY = 1;

        // 归一化对角线移动
        if (velocityX !== 0 && velocityY !== 0) {
            velocityX *= 0.707; // 1/√2
            velocityY *= 0.707;
        }

        // 应用速度
        const finalSpeed = Math.min(this.speed * this.speedMult, PLAYER_CONFIG.MAX_SPEED);
        this.sprite.setVelocity(velocityX * finalSpeed, velocityY * finalSpeed);

        // 更新动画
        const isMoving = velocityX !== 0 || velocityY !== 0;

        // 翻转精灵朝向
        if (velocityX < 0) {
            this.sprite.setFlipX(true);
        } else if (velocityX > 0) {
            this.sprite.setFlipX(false);
        }

        // 切换动画（只在动画键不匹配时才切换）
        if (isMoving) {
            if (this.sprite.anims.currentAnim?.key !== 'player_walk') {
                this.sprite.play('player_walk');
            }
        } else {
            if (this.sprite.anims.currentAnim?.key !== 'player_idle') {
                this.sprite.play('player_idle');
            }
        }

        // 更新层级（Y-Sort）
        this.sprite.setDepth(LAYERS.PLAYER + this.sprite.y);

        // 更新无敌时间
        if (this.invincible) {
            this.invincibleTime -= delta;
            if (this.invincibleTime <= 0) {
                this.invincible = false;
                this.sprite.clearTint();
            } else {
                // 闪烁效果
                const flash = Math.floor(this.invincibleTime / 100) % 2 === 0;
                if (flash) {
                    this.sprite.setAlpha(0.5);
                } else {
                    this.sprite.setAlpha(1);
                }
            }
        }

        // 磁铁效果：吸引附近的经验球
        this.attractGems();
    }

    attractGems() {
        const gems = this.scene.gems.getChildren();

        gems.forEach(gem => {
            if (!gem.active) return;

            const dx = this.sprite.x - gem.x;
            const dy = this.sprite.y - gem.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            // 自动拾取范围
            if (dist < this.pickupRange) {
                this.scene.collectGem(this.sprite, gem);
                return;
            }

            // 磁铁吸引范围
            if (dist < this.magnetRange) {
                const attractSpeed = 200;
                const vx = (dx / dist) * attractSpeed;
                const vy = (dy / dist) * attractSpeed;
                gem.body.setVelocity(vx, vy);
            } else {
                gem.body.setVelocity(0, 0);
            }
        });
    }

    takeDamage(damage) {
        if (this.invincible) return;

        this.hp -= damage;
        this.hp = Math.max(0, this.hp);

        // 触发无敌时间
        this.invincible = true;
        this.invincibleTime = 500; // 0.5 秒无敌

        // 播放受伤动画
        this.sprite.play('player_hurt', true);

        // 受伤视觉反馈（红色闪烁）
        this.sprite.setTint(0xff0000);
        this.scene.time.delayedCall(200, () => {
            if (this.sprite.active) {
                this.sprite.clearTint();
            }
        });

        // 后续添加：屏幕震动、受伤音效
    }

    getCooldown(baseCooldown) {
        // 带硬上限的冷却计算
        const actualReduction = Math.min(this.cooldownReduction, 0.90);
        const finalCooldown = baseCooldown * (1 - actualReduction);

        // 硬下限：不能低于一帧（16.67ms @ 60fps）
        return Math.max(finalCooldown, 16.67);
    }

    getSpeed() {
        const finalSpeed = this.speed * this.speedMult;
        return Math.min(finalSpeed, PLAYER_CONFIG.MAX_SPEED);
    }
}

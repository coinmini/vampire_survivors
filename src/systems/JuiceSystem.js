import { LAYERS } from '../constants.js';

export class JuiceSystem {
    constructor(scene) {
        this.scene = scene;
        this.damageNumberPool = [];
        this.initDamageNumberPool();
    }

    initDamageNumberPool() {
        // 创建伤害数字对象池（使用 BitmapText 性能更好）
        // 暂时使用普通 Text，后续可升级为 BitmapText
        for (let i = 0; i < 100; i++) {
            const text = this.scene.add.text(0, 0, '', {
                fontSize: '16px',
                fontFamily: 'Arial',
                fontStyle: 'bold',
                color: '#ffffff',
                stroke: '#000000',
                strokeThickness: 3
            });
            text.setActive(false);
            text.setVisible(false);
            text.setDepth(LAYERS.DAMAGE_NUMBERS);
            this.damageNumberPool.push(text);
        }
    }

    showDamageNumber(x, y, damage, isCrit = false) {
        // 从对象池获取可用的伤害数字
        const text = this.damageNumberPool.find(t => !t.active);
        if (!text) return;

        text.setActive(true);
        text.setVisible(true);
        text.setPosition(x, y);
        text.setText(Math.floor(damage).toString());

        // 暴击特效
        if (isCrit) {
            text.setColor('#ff0000');
            text.setFontSize('20px');
        } else {
            text.setColor('#ffffff');
            text.setFontSize('16px');
        }

        // 动画：向上飘动并淡出
        this.scene.tweens.add({
            targets: text,
            y: y - 50,
            alpha: 0,
            duration: 800,
            ease: 'Cubic.easeOut',
            onComplete: () => {
                text.setActive(false);
                text.setVisible(false);
                text.setAlpha(1);
            }
        });

        // 轻微的随机偏移，避免重叠
        text.x += Phaser.Math.Between(-10, 10);
    }

    enemyHitFeedback(enemy, damage, isCrit = false) {
        // 伤害数字
        this.showDamageNumber(enemy.x, enemy.y - 20, damage, isCrit);

        // 播放受伤动画（如果有）
        if (enemy.anims && enemy.anims.exists('orc_hurt')) {
            // 短暂播放受伤动画，然后恢复行走
            enemy.play('orc_hurt', true);
            this.scene.time.delayedCall(200, () => {
                if (enemy.active && enemy.anims) {
                    // 恢复行走动画，不强制重启
                    enemy.play('orc_walk');
                }
            });
        }

        // 敌人受伤闪白效果
        enemy.setTint(0xffffff);
        this.scene.time.delayedCall(100, () => {
            if (enemy.active) {
                enemy.clearTint();
            }
        });

        // 轻微击退效果
        const knockbackForce = 50;
        const angle = Phaser.Math.Angle.Between(
            this.scene.player.sprite.x,
            this.scene.player.sprite.y,
            enemy.x,
            enemy.y
        );
        const vx = Math.cos(angle) * knockbackForce;
        const vy = Math.sin(angle) * knockbackForce;

        enemy.setVelocity(
            enemy.body.velocity.x + vx,
            enemy.body.velocity.y + vy
        );

        // 暴击额外反馈
        if (isCrit) {
            this.screenShake(3, 100);
        }
    }

    screenShake(intensity = 5, duration = 200) {
        this.scene.cameras.main.shake(duration, intensity / 1000);
    }

    flashScreen(color = 0xffffff, duration = 100) {
        this.scene.cameras.main.flash(duration, color >> 16, (color >> 8) & 0xff, color & 0xff);
    }

    enemyDeathAnimation(enemy, onComplete) {
        // 播放死亡动画
        if (enemy.anims && enemy.anims.exists('orc_death')) {
            enemy.play('orc_death', true);

            // 停止移动
            enemy.setVelocity(0, 0);

            // 动画播放完成后回调
            enemy.once('animationcomplete', () => {
                if (onComplete) {
                    onComplete();
                }
            });

            // 备用：如果动画事件未触发，0.5秒后强制回调
            this.scene.time.delayedCall(500, () => {
                if (enemy.active && onComplete) {
                    onComplete();
                }
            });
        } else {
            // 没有动画，直接回调
            if (onComplete) {
                onComplete();
            }
        }
    }

    // 后续添加更多反馈效果
    // - 粒子特效
    // - 时间缓慢（Time slow）
    // - 屏幕变色
}

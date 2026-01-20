import { Weapon } from './Weapon.js';
import { LAYERS } from '../constants.js';

export class KnifeWeapon extends Weapon {
    constructor(scene, player) {
        super(scene, player);

        this.name = 'Knife';
        this.damage = 10;
        this.cooldown = 1000;
        this.pierce = 0;
        this.projectileSpeed = 400;
        this.projectileCount = 1; // 每次发射的飞刀数量
    }

    attack(time, scene, player) {
        super.attack(time, scene, player);

        // 找到最近的敌人
        const target = this.findNearestEnemy(scene);

        if (!target) return;

        // 发射飞刀
        for (let i = 0; i < this.projectileCount; i++) {
            this.fireKnife(scene, player, target, i);
        }
    }

    fireKnife(scene, player, target, index) {
        // 从对象池获取投射物
        const knife = scene.projectiles.get(player.sprite.x, player.sprite.y, 'arrow');

        if (!knife) return;

        knife.setActive(true);
        knife.setVisible(true);

        // 设置箭矢精灵
        if (!knife.texture || knife.texture.key !== 'arrow') {
            knife.setTexture('arrow');
            knife.setScale(5.4); // 放大箭矢到非常大，清晰可见
        }

        // 启用物理
        scene.physics.add.existing(knife);
        knife.body.setSize(20, 8); // 箭矢碰撞体

        // 设置投射物数据
        knife.setData('damage', this.getActualDamage());
        knife.setData('pierce', this.pierce);
        knife.setData('weapon', this.name);

        // 计算方向（如果有多个飞刀，稍微分散）
        let angle = Phaser.Math.Angle.Between(
            player.sprite.x,
            player.sprite.y,
            target.x,
            target.y
        );

        // 分散角度（扇形发射）
        if (this.projectileCount > 1) {
            const spread = 0.3; // 弧度
            const offset = (index - (this.projectileCount - 1) / 2) * spread / this.projectileCount;
            angle += offset;
        }

        // 设置速度
        const vx = Math.cos(angle) * this.projectileSpeed;
        const vy = Math.sin(angle) * this.projectileSpeed;
        knife.setVelocity(vx, vy);

        // 设置箭矢旋转角度（朝向目标）
        knife.setRotation(angle);

        // 设置层级
        knife.setDepth(LAYERS.PROJECTILES);

        // 设置生命周期（超出范围后销毁）
        const lifetime = (this.range / this.projectileSpeed) * 1000;
        scene.time.delayedCall(lifetime, () => {
            if (knife.active) {
                knife.setActive(false);
                knife.setVisible(false);
            }
        });
    }

    findNearestEnemy(scene) {
        const enemies = scene.enemies.getChildren().filter(e => e.active);
        if (enemies.length === 0) return null;

        let nearest = null;
        let minDist = Infinity;

        const playerX = this.player.sprite.x;
        const playerY = this.player.sprite.y;

        enemies.forEach(enemy => {
            const dx = enemy.x - playerX;
            const dy = enemy.y - playerY;
            const dist = dx * dx + dy * dy; // 使用平方距离避免开方

            if (dist < minDist && dist < this.range * this.range) {
                minDist = dist;
                nearest = enemy;
            }
        });

        return nearest;
    }

    upgrade() {
        super.upgrade();

        // 升级逻辑
        switch (this.level) {
            case 2:
                this.damage += 5;
                break;
            case 3:
                this.projectileCount++;
                break;
            case 4:
                this.cooldown = 800;
                break;
            case 5:
                this.pierce = 1;
                break;
            case 6:
                this.damage += 10;
                this.projectileCount++;
                break;
            default:
                this.damage += 3;
        }
    }
}

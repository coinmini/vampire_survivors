// 武器基类
export class Weapon {
    constructor(scene, player) {
        this.scene = scene;
        this.player = player;

        // 武器基础属性
        this.name = 'Base Weapon';
        this.level = 1;
        this.damage = 10;
        this.cooldown = 1000; // 毫秒
        this.lastFireTime = 0;
        this.pierce = 0; // 穿透数量
        this.projectileSpeed = 300;
        this.range = 400;
    }

    update(time, scene, player) {
        // 检查冷却
        if (time - this.lastFireTime < this.getActualCooldown()) {
            return;
        }

        // 尝试攻击
        this.attack(time, scene, player);
    }

    attack(time, scene, player) {
        // 子类实现具体攻击逻辑
        this.lastFireTime = time;
    }

    getActualCooldown() {
        // 考虑玩家的冷却缩减
        return this.player.getCooldown(this.cooldown);
    }

    getActualDamage() {
        // 考虑玩家的伤害倍率
        return this.damage * (this.player.damageMult || 1);
    }

    upgrade() {
        this.level++;
        // 子类实现升级逻辑
    }
}

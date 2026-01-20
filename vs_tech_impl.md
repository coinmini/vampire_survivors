# 🛠️ Vampire Survivors 技术实现详解

> 本文档详细介绍 Vampire Survivors 复刻的核心技术实现方案

**版本：** 4.0
**最后更新：** 2025年1月
**关联文档：** [vs_dev_plan.md](vs_dev_plan.md)

---

## 目录

1. [性能优化](#1-性能优化)
2. [碰撞检测优化](#2-碰撞检测优化)
3. [敌人生成算法](#3-敌人生成算法)
4. [无限地图实现](#4-无限地图实现)
5. [升级系统](#5-升级系统)
6. [反馈感系统（Juice System）](#6-反馈感系统juice-system)
7. [武器架构选择](#7-武器架构选择)
8. [Z-Index 层级管理](#8-z-index-层级管理)
9. [内存泄漏防护](#9-内存泄漏防护)

---

## 1. 性能优化

### 1.1 对象池 - 必须实现

屏幕上可能有 500+ 敌人，必须使用对象池：

```javascript
// ❌ 错误做法：每帧创建/销毁对象
enemies.forEach(e => {
    if (e.isDead) {
        e.destroy(); // 频繁GC，卡顿
    }
});

// ✅ 正确做法：对象池
class EnemyPool {
    constructor(scene, size = 500) {
        this.pool = scene.add.group({
            classType: Enemy,
            maxSize: size,
            runChildUpdate: true
        });
    }

    spawn(x, y, type) {
        const enemy = this.pool.get(x, y);
        if (enemy) {
            enemy.activate(type);
        }
        return enemy;
    }

    release(enemy) {
        enemy.setActive(false);
        enemy.setVisible(false);
    }
}
```

### 1.2 视锥剔除（Culling）- 关键优化

即使用了对象池，300 个屏幕外的敌人仍在运行 update() 会严重卡顿。

```javascript
class Enemy extends Phaser.Physics.Arcade.Sprite {
    update() {
        // ⚠️ 距离判断必须在所有逻辑之前
        const distance = Phaser.Math.Distance.Between(
            this.x, this.y,
            this.scene.player.x, this.scene.player.y
        );

        const cullDistance = this.scene.cameras.main.width * 1.5;

        if (distance > cullDistance) {
            // 超出范围：停止更新，但不销毁
            this.setActive(false);
            this.setVisible(false);
            this.body.setVelocity(0, 0);
            return;
        }

        // 在范围内：正常追踪玩家
        if (!this.active) {
            this.setActive(true);
            this.setVisible(true);
        }

        this.scene.physics.moveToObject(this, this.scene.player, this.speed);
    }
}
```

### 1.3 敌人防重叠 - 轻量级方案

```javascript
// ❌ 错误：全量碰撞检测
this.physics.add.collider(this.enemies, this.enemies); // O(n²)

// ✅ 正确：仅对玩家附近敌人进行简单推力
class GameScene extends Phaser.Scene {
    update(time, delta) {
        // 只处理玩家周围的敌人
        const nearbyEnemies = this.enemies.getChildren().filter(e => {
            if (!e.active) return false;
            const dist = Phaser.Math.Distance.Between(
                e.x, e.y, this.player.x, this.player.y
            );
            return dist < this.cameras.main.width * 2;
        });

        // 轻量级分离力（避免重叠）
        nearbyEnemies.forEach(enemy => {
            nearbyEnemies.forEach(other => {
                if (enemy === other) return;

                const dist = Phaser.Math.Distance.Between(
                    enemy.x, enemy.y, other.x, other.y
                );

                if (dist < 40 && dist > 0) { // 碰撞阈值
                    const angle = Phaser.Math.Angle.Between(
                        other.x, other.y, enemy.x, enemy.y
                    );
                    // 简单推力
                    enemy.x += Math.cos(angle) * 1.5;
                    enemy.y += Math.sin(angle) * 1.5;
                }
            });
        });
    }
}
```

### 1.4 经验球优化 - 防止爆炸

**⚠️ 原方案的性能陷阱：**

原文档的 `mergeNearbyGems` 在每次生成时都遍历所有经验球，计算距离：
- 当有 100 个球时，每次生成都执行 100 次距离计算 → **O(n) 每次生成**
- 1 秒内生成 50 个球 = 5000 次距离计算/秒

**✅ 修正方案：被动触发合并（推荐）**

```javascript
class ExpGemManager {
    constructor(scene) {
        this.scene = scene;
        this.gems = scene.add.group();
        this.maxGems = 200; // 硬上限
    }

    spawnGem(x, y, value) {
        // ✅ 达到上限时强制合并（被动触发）
        if (this.gems.countActive() >= this.maxGems) {
            this.forceConsolidate();
        }

        const gem = this.gems.create(x, y, 'exp-gem');
        gem.expValue = value;
        return gem;
    }

    forceConsolidate() {
        const player = this.scene.player;
        const allGems = this.gems.getChildren().filter(g => g.active);

        // 按距离玩家排序（远 → 近）
        allGems.sort((a, b) => {
            const distA = Phaser.Math.Distance.Between(a.x, a.y, player.x, player.y);
            const distB = Phaser.Math.Distance.Between(b.x, b.y, player.x, player.y);
            return distB - distA; // 远的在前
        });

        // 销毁最远的 50 个，经验值加到最近的一个
        let totalValue = 0;
        const toRemove = Math.min(50, allGems.length - 10); // 至少保留 10 个

        for (let i = 0; i < toRemove; i++) {
            totalValue += allGems[i].expValue;
            allGems[i].setActive(false).setVisible(false);
        }

        // 最近的一个变成超级经验球
        if (allGems.length > 0) {
            const megaGem = allGems[allGems.length - 1];
            megaGem.expValue += totalValue;
            megaGem.setScale(2);
            megaGem.setTint(0xffd700); // 金色
        }
    }
}
```

**🚀 高级方案：网格分区合并（可选，Phase 2）**

如果需要更精细的控制，可以使用网格法：

```javascript
class ExpGemManagerAdvanced {
    constructor(scene) {
        this.scene = scene;
        this.gems = scene.add.group();
        this.maxGems = 300;
        this.gridSize = 100; // 网格大小
        this.grid = new Map(); // 空间哈希
    }

    spawnGem(x, y, value) {
        // 达到上限时触发合并
        if (this.gems.countActive() >= this.maxGems) {
            this.forceConsolidate();
        }

        const gem = this.gems.create(x, y, 'exp-gem');
        gem.expValue = value;

        // 加入空间哈希
        const gridKey = this.getGridKey(x, y);
        if (!this.grid.has(gridKey)) {
            this.grid.set(gridKey, []);
        }
        this.grid.get(gridKey).push(gem);

        // 检查同网格内是否需要合并
        this.mergeInGrid(gridKey);

        return gem;
    }

    getGridKey(x, y) {
        const gx = Math.floor(x / this.gridSize);
        const gy = Math.floor(y / this.gridSize);
        return `${gx},${gy}`;
    }

    mergeInGrid(gridKey) {
        const gems = this.grid.get(gridKey) || [];
        const activeGems = gems.filter(g => g.active);

        // 如果同一格子内超过 10 个，合并为 1 个
        if (activeGems.length > 10) {
            let totalValue = 0;
            let centerX = 0;
            let centerY = 0;

            activeGems.forEach(gem => {
                totalValue += gem.expValue;
                centerX += gem.x;
                centerY += gem.y;
                gem.setActive(false).setVisible(false);
            });

            centerX /= activeGems.length;
            centerY /= activeGems.length;

            // 创建合并后的大宝石
            const megaGem = this.gems.create(centerX, centerY, 'exp-gem-mega');
            megaGem.expValue = totalValue;
            megaGem.setScale(2);
            megaGem.setTint(0xffd700);

            // 更新网格
            this.grid.set(gridKey, [megaGem]);
        }
    }

    forceConsolidate() {
        // 清空网格（因为位置可能变化）
        this.grid.clear();

        const player = this.scene.player;
        const allGems = this.gems.getChildren().filter(g => g.active);

        allGems.sort((a, b) => {
            const distA = Phaser.Math.Distance.Between(a.x, a.y, player.x, player.y);
            const distB = Phaser.Math.Distance.Between(b.x, b.y, player.x, player.y);
            return distB - distA;
        });

        let totalValue = 0;
        const toRemove = Math.min(100, allGems.length - 20);

        for (let i = 0; i < toRemove; i++) {
            totalValue += allGems[i].expValue;
            allGems[i].setActive(false).setVisible(false);
        }

        if (allGems.length > 0) {
            const megaGem = allGems[allGems.length - 1];
            megaGem.expValue += totalValue;
            megaGem.setScale(2.5);
            megaGem.setTint(0xff00ff); // 紫色（超级）
        }
    }
}
```

**性能对比：**

| 方案 | 触发时机 | 每次开销 | 优点 | 推荐度 |
|------|---------|---------|------|--------|
| ❌ 原方案（每次遍历） | 每次生成 | O(n) | 无 | ❌ 不推荐 |
| ✅ 被动合并 | 达到上限 | O(n log n) | 简单有效 | ⭐⭐⭐⭐⭐ MVP 推荐 |
| 🚀 网格分区 | 同格超限 | O(1) 均摊 | 精细控制 | ⭐⭐⭐⭐ Phase 2 |

**实施建议：**
- **MVP 阶段：** 使用基础版 `ExpGemManager`（被动合并）
- **Phase 2 优化：** 如果需要更精细控制，升级为网格版

### 1.5 对象池扩展 - 伤害数字和特效 ⭐ 必须实现

**⚠️ 重要：** 伤害数字和粒子特效如果不使用对象池，会严重影响性能！

**🔴 性能陷阱警告：普通 Text vs BitmapText**

使用 `Phaser.GameObjects.Text` 创建伤害数字是**严重的性能错误**：
- 每次修改 Text 内容，都会在后台生成新的 Canvas 纹理并上传 GPU
- 100 个伤害数字 = 100 次纹理切换/帧 → **FPS 从 60 降至 20**

**✅ 正确方案：使用 BitmapText**

```javascript
// === 步骤 1: 准备位图字体 ===
// 使用在线工具生成位图字体：
// - Littera: http://kvazars.com/littera/
// - BMFont: https://www.angelcode.com/products/bmfont/
//
// 生成两个文件：
// - damage-font.png (字符纹理图集)
// - damage-font.xml (字符位置信息)

// === 步骤 2: 预加载位图字体 ===
class BootScene extends Phaser.Scene {
    preload() {
        this.load.bitmapFont(
            'damage-font',
            'assets/fonts/damage-font.png',
            'assets/fonts/damage-font.xml'
        );
    }
}

// === 步骤 3: 伤害数字对象池（BitmapText 版本）===
class DamageNumberPool {
    constructor(scene, size = 100) {
        this.scene = scene;
        this.pool = scene.add.group({
            classType: Phaser.GameObjects.BitmapText, // ✅ 使用 BitmapText
            maxSize: size
        });
    }

    spawn(x, y, damage, isCritical = false) {
        let text = this.pool.get(x, y);

        if (!text) {
            text = this.scene.add.bitmapText(x, y, 'damage-font', damage.toString());
            this.pool.add(text);
        }

        text.setActive(true);
        text.setVisible(true);
        text.setText(damage);
        text.setFontSize(isCritical ? 32 : 24);
        text.setTint(isCritical ? 0xff0000 : 0xffffff);
        text.setAlpha(1);

        // 上浮动画
        this.scene.tweens.add({
            targets: text,
            y: y - 50,
            alpha: 0,
            duration: 800,
            ease: 'Cubic.easeOut',
            onComplete: () => {
                text.setActive(false);
                text.setVisible(false);
            }
        });

        return text;
    }
}

// === MVP 阶段临时方案：普通 Text（仅用于快速原型）===
// ⚠️ 警告：此方案仅限 MVP 验证玩法，必须在优化阶段替换为 BitmapText
class DamageNumberPoolSimple {
    constructor(scene, size = 50) { // ⚠️ 降低池大小到 50
        this.scene = scene;
        this.pool = scene.add.group({
            classType: Phaser.GameObjects.Text,
            maxSize: size
        });
    }

    spawn(x, y, damage, isCritical = false) {
        let text = this.pool.get(x, y);

        if (!text) {
            text = this.scene.add.text(x, y, damage.toString(), {
                fontSize: isCritical ? '32px' : '24px',
                color: isCritical ? '#ff0000' : '#ffffff',
                stroke: '#000000',
                strokeThickness: 3,
                fontStyle: 'bold'
            });
            this.pool.add(text);
        }

        text.setActive(true);
        text.setVisible(true);
        text.setText(damage);
        text.setAlpha(1);

        // 上浮动画
        this.scene.tweens.add({
            targets: text,
            y: y - 50,
            alpha: 0,
            duration: 800,
            ease: 'Cubic.easeOut',
            onComplete: () => {
                text.setActive(false);
                text.setVisible(false);
            }
        });

        return text;
    }
}

// 粒子特效对象池
class ParticleEffectPool {
    constructor(scene) {
        this.scene = scene;
        // 创建粒子发射器池
        this.emitters = [];
        this.maxEmitters = 20;
    }

    getEmitter() {
        // 查找未激活的发射器
        let emitter = this.emitters.find(e => !e.on);

        if (!emitter && this.emitters.length < this.maxEmitters) {
            // 创建新发射器
            emitter = this.scene.add.particles(0, 0, 'particle', {
                speed: { min: -100, max: 100 },
                angle: { min: 0, max: 360 },
                scale: { start: 1, end: 0 },
                lifespan: 600,
                quantity: 10,
                on: false
            });
            this.emitters.push(emitter);
        }

        return emitter;
    }

    explode(x, y, count = 10) {
        const emitter = this.getEmitter();
        if (emitter) {
            emitter.setPosition(x, y);
            emitter.explode(count);
        }
    }
}
```

**性能对比：**

| 方案 | 同屏 100 个数字 | 纹理切换 | FPS | MVP 可用 |
|------|----------------|---------|-----|---------|
| ❌ Text 对象池 | 每秒 100+ 纹理上传 | 100次/帧 | 20-30 | ⚠️ 仅限原型 |
| ✅ BitmapText 对象池 | 共用 1 张纹理 | 1次/帧 | 60 | ✅ 推荐 |

**实施建议：**
- **MVP 阶段（快速验证）：** 可以暂时使用 `DamageNumberPoolSimple`，但必须在代码中标注 `// TODO: 替换为 BitmapText`
- **优化阶段（必须）：** 替换为 `DamageNumberPool` (BitmapText 版本)

---

## 2. 碰撞检测优化

```javascript
// ❌ 错误：O(n²) 全量检测
bullets.forEach(b => {
    enemies.forEach(e => {
        if (overlap(b, e)) { /* ... */ }
    });
});

// ✅ 正确：使用 Phaser 内置物理引擎 + 四叉树
// 确保在 config 中启用了 useTree: true
this.physics.add.overlap(
    this.bullets,
    this.enemies,
    this.onBulletHitEnemy,
    null,
    this
);

// ⚠️ 性能陷阱：不要对每个伤害都播放音效
onBulletHitEnemy(bullet, enemy) {
    enemy.takeDamage(bullet.damage);

    // 减少穿透次数
    bullet.pierce--;
    if (bullet.pierce <= 0) {
        bullet.setActive(false);
        bullet.setVisible(false);
    }

    // ⚠️ 音效对象池：避免每次创建新音频
    if (this.time.now - this.lastHitSound > 50) { // 限制音效频率
        this.hitSound.play();
        this.lastHitSound = this.time.now;
    }
}
```

**性能检查清单：**
- ✅ 启用四叉树 (`useTree: true`)
- ✅ 仅检测活跃对象 (`enemy.active === true`)
- ✅ 限制音效播放频率
- ⚠️ 不要在每帧检测非核心碰撞（如磁吸效果可以每 5 帧检测一次）

---

## 3. 敌人生成算法

```javascript
class WaveSpawner {
    constructor(scene) {
        this.scene = scene;
        this.timer = 0;
        this.difficulty = 1;
    }

    update(delta) {
        this.timer += delta;

        // 每30秒提升难度
        this.difficulty = 1 + Math.floor(this.timer / 30000) * 0.5;

        // 在屏幕外圆环上生成敌人
        const spawnRate = 0.5 / this.difficulty; // 越难生成越快

        if (Math.random() < spawnRate) {
            const angle = Math.random() * Math.PI * 2;
            const distance = 600; // 屏幕外
            const x = this.scene.player.x + Math.cos(angle) * distance;
            const y = this.scene.player.y + Math.sin(angle) * distance;

            this.scene.enemyPool.spawn(x, y, this.getEnemyType());
        }
    }

    getEnemyType() {
        // 根据时间解锁不同敌人
        const types = ['bat', 'zombie'];
        if (this.timer > 60000) types.push('skeleton');
        if (this.timer > 120000) types.push('ghost');
        return Phaser.Utils.Array.GetRandom(types);
    }
}
```

---

## 4. 无限地图实现

### ⚠️ 性能警告
原方案使用动态生成瓦片对象，会产生大量 Draw Calls，严重影响性能。

### ✅ 推荐方案：TileSprite（性能提升 100 倍）

```javascript
class InfiniteMap {
    constructor(scene) {
        this.scene = scene;

        // TileSprite 是单一对象，通过纹理平铺实现无限地图
        const width = scene.cameras.main.width;
        const height = scene.cameras.main.height;

        this.background = scene.add.tileSprite(
            0, 0,
            width * 3, height * 3, // 3倍屏幕大小即可
            'grass-tile'  // 64x64 或 128x128 的可平铺纹理
        );

        this.background.setOrigin(0, 0);
        this.background.setDepth(-1);
        this.background.setScrollFactor(0); // 固定在摄像机上
    }

    update() {
        // 根据摄像机位置反向移动纹理，创造无限滚动效果
        this.background.tilePositionX = this.scene.cameras.main.scrollX;
        this.background.tilePositionY = this.scene.cameras.main.scrollY;
    }
}

// 在 GameScene 中使用
class GameScene extends Phaser.Scene {
    create() {
        this.map = new InfiniteMap(this);

        // 玩家
        this.player = this.add.sprite(400, 300, 'player');

        // 摄像机跟随
        this.cameras.main.startFollow(this.player);
    }

    update() {
        this.map.update();
    }
}
```

**性能对比：**

| 方案 | Draw Calls | 内存占用 | 代码量 |
|------|-----------|---------|--------|
| 动态瓦片生成 | ~400 | ~200MB | 80行 |
| TileSprite | 1 | ~5MB | 15行 |

### 🎨 地图纹理制作技巧

```javascript
// 如果想要变化（如偶尔出现石头），可以叠加多层 TileSprite
create() {
    // 基础草地
    this.bgGrass = this.add.tileSprite(0, 0, w, h, 'grass').setScrollFactor(0);

    // 装饰层（石头/花）- 使用伪随机种子
    this.bgDecor = this.add.tileSprite(0, 0, w, h, 'decor').setScrollFactor(0);
    this.bgDecor.setAlpha(0.3); // 半透明叠加
}
```

---

## 5. 升级系统

### ⚠️ 警告：不要用 `physics.pause()` 暂停游戏
会导致状态错乱（音效未停止、物理穿透等问题）。

### ✅ 正确方案：使用 Scene 管理

```javascript
// 主游戏场景
class GameScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameScene' });
    }

    create() {
        this.upgradeSystem = new UpgradeSystem(this);
        // ... 其他初始化
    }
}

// 升级系统
class UpgradeSystem {
    constructor(scene) {
        this.scene = scene;
        this.level = 1;
        this.exp = 0;
        this.expToNextLevel = 10;
    }

    addExp(amount) {
        this.exp += amount;

        while (this.exp >= this.expToNextLevel) {
            this.exp -= this.expToNextLevel;
            this.levelUp();
        }
    }

    levelUp() {
        this.level++;
        this.expToNextLevel = Math.floor(this.expToNextLevel * 1.2);

        // ✅ 暂停主游戏场景
        this.scene.scene.pause('GameScene');

        // ✅ 启动升级 UI 场景（覆盖在上层）
        this.scene.scene.launch('UpgradeScene', {
            upgradeSystem: this,
            gameScene: this.scene
        });
    }
}

// 独立的升级 UI 场景
class UpgradeScene extends Phaser.Scene {
    constructor() {
        super({ key: 'UpgradeScene' });
    }

    init(data) {
        this.upgradeSystem = data.upgradeSystem;
        this.gameScene = data.gameScene;
    }

    create() {
        // 半透明背景
        this.add.rectangle(640, 360, 1280, 720, 0x000000, 0.7);

        // 标题
        this.add.text(640, 150, 'LEVEL UP!', {
            fontSize: '48px',
            color: '#FFD700'
        }).setOrigin(0.5);

        // 生成 3 个升级选项
        const options = this.generateOptions(3);

        options.forEach((opt, i) => {
            const y = 300 + i * 100;

            // 选项按钮
            const btn = this.add.rectangle(640, y, 600, 80, 0x333333)
                .setInteractive({ useHandCursor: true })
                .on('pointerover', () => btn.setFillStyle(0x555555))
                .on('pointerout', () => btn.setFillStyle(0x333333))
                .on('pointerdown', () => this.selectUpgrade(opt));

            // 选项文字
            this.add.text(640, y, opt.name, {
                fontSize: '24px',
                color: '#ffffff'
            }).setOrigin(0.5);
        });
    }

    selectUpgrade(option) {
        // 应用升级
        option.apply(this.gameScene);

        // 关闭升级场景，恢复游戏
        this.scene.stop('UpgradeScene');
        this.scene.resume('GameScene');
    }

    generateOptions(count) {
        const allUpgrades = [
            {
                id: 'damage',
                name: '⚔️ 攻击力 +10%',
                apply: (scene) => scene.player.damageMult *= 1.1
            },
            {
                id: 'speed',
                name: '👟 移动速度 +10%',
                apply: (scene) => scene.player.speed *= 1.1
            },
            {
                id: 'health',
                name: '❤️ 最大生命 +20',
                apply: (scene) => {
                    scene.player.maxHealth += 20;
                    scene.player.health += 20; // 同时回复
                }
            },
            {
                id: 'projectile',
                name: '🔫 投射物 +1',
                apply: (scene) => scene.player.projectileCount++
            },
            {
                id: 'cooldown',
                name: '⏱️ 攻击速度 +10%',
                apply: (scene) => scene.player.cooldownMult *= 0.9
            }
        ];

        return Phaser.Utils.Array.Shuffle(allUpgrades).slice(0, count);
    }
}
```

**关键优势：**
- ✅ 完美的状态隔离（游戏逻辑完全暂停）
- ✅ 可以添加复杂动画和过渡效果
- ✅ 不会出现物理引擎状态错乱
- ✅ 代码结构更清晰，易于维护

---

## 6. 反馈感系统（Juice System）⭐ 核心爽感来源

割草游戏的爽感 **不仅仅来自数值**，更来自于 **满屏的视觉和听觉轰炸**。

### 6.1 反馈感系统实现

```javascript
class JuiceSystem {
    constructor(scene) {
        this.scene = scene;
        this.damageNumberPool = new DamageNumberPool(scene);
        this.lastScreenShake = 0;
    }

    // 伤害数字跳出
    showDamageNumber(x, y, damage, isCritical = false) {
        this.damageNumberPool.spawn(x, y, damage, isCritical);
    }

    // 屏幕震动
    screenShake(intensity = 0.01, duration = 200) {
        // 限制频率，避免过度震动
        if (this.scene.time.now - this.lastScreenShake < 100) return;

        this.scene.cameras.main.shake(duration, intensity);
        this.lastScreenShake = this.scene.time.now;
    }

    // 击退效果
    knockback(target, fromX, fromY, force = 100) {
        const angle = Phaser.Math.Angle.Between(fromX, fromY, target.x, target.y);

        // 临时速度（会被敌人 AI 覆盖，所以只是视觉效果）
        if (target.body) {
            const vx = Math.cos(angle) * force;
            const vy = Math.sin(angle) * force;
            target.body.setVelocity(vx, vy);
        }
    }

    // 敌人受伤闪白效果
    flashWhite(target, duration = 100) {
        // 保存原始 tint
        const originalTint = target.tint || 0xffffff;

        // 闪白
        target.setTint(0xffffff);

        // 恢复
        this.scene.time.delayedCall(duration, () => {
            target.setTint(originalTint);
        });
    }

    // 暴击特效（放大 + 粒子）
    criticalHit(x, y) {
        // 屏幕震动加强
        this.screenShake(0.02, 300);

        // 粒子爆炸（如果有粒子系统）
        if (this.scene.particlePool) {
            this.scene.particlePool.explode(x, y, 15);
        }
    }

    // 敌人死亡效果
    enemyDeath(enemy) {
        // 缩放消失动画
        this.scene.tweens.add({
            targets: enemy,
            scaleX: 0,
            scaleY: 0,
            alpha: 0,
            duration: 300,
            ease: 'Back.easeIn',
            onComplete: () => {
                enemy.setScale(1);
                enemy.setAlpha(1);
            }
        });
    }
}
```

### 6.2 在战斗中使用反馈感

```javascript
// 在子弹命中敌人时
onBulletHitEnemy(bullet, enemy) {
    const damage = bullet.damage;
    const isCritical = Math.random() < 0.15; // 15% 暴击率
    const finalDamage = isCritical ? damage * 2 : damage;

    enemy.takeDamage(finalDamage);

    // ⭐ 反馈感系统
    this.juiceSystem.showDamageNumber(enemy.x, enemy.y, finalDamage, isCritical);
    this.juiceSystem.flashWhite(enemy);
    this.juiceSystem.knockback(enemy, bullet.x, bullet.y, 50);

    if (isCritical) {
        this.juiceSystem.criticalHit(enemy.x, enemy.y);
    }

    if (enemy.isDead()) {
        this.juiceSystem.enemyDeath(enemy);
    }

    // 音效（使用对象池）
    if (this.time.now - this.lastHitSound > 50) {
        this.hitSound.play();
        this.lastHitSound = this.time.now;
    }
}
```

---

## 7. 武器架构选择 ⭐ 关键决策

### ⚠️ 警告：不要等到 Phase 2 才重构！

**常见错误：**
- Phase 1 用继承写 2-3 种武器
- Phase 2 发现继承不够用，推倒重写
- **结果：浪费 50% 开发时间**

**心理学陷阱：** "重构"永远会被推迟，因为"先实现功能"的诱惑太大。

### ✅ 推荐方案：Phase 1 直接用简化组件模式

**不需要文档后面那种复杂的 Emitter/Pattern 系统！**

MVP 阶段只需要 **行为函数** 即可：

```javascript
// === 武器基类（极简版）===
class Weapon {
    constructor(config) {
        this.damage = config.damage || 10;
        this.cooldown = config.cooldown || 1000;
        this.behavior = config.behavior; // 核心：行为函数
        this.lastFired = 0;
        // 其他可选属性
        this.extraData = config.extraData || {};
    }

    update(time, scene, player) {
        if (time - this.lastFired >= this.cooldown) {
            this.behavior(scene, player, this);
            this.lastFired = time;
        }
    }

    levelUp() {
        this.damage *= 1.2; // 简单数值提升
        // 进化时可以更换 behavior
    }
}

// === 行为函数库（可复用）===
const WeaponBehaviors = {
    // 投射物行为
    projectile: (scene, player, weapon) => {
        const target = findNearestEnemy(scene, player);
        if (!target) return;

        const angle = Phaser.Math.Angle.Between(
            player.x, player.y, target.x, target.y
        );

        const bullet = scene.bulletPool.spawn(player.x, player.y);
        scene.physics.velocityFromRotation(angle, 400, bullet.body.velocity);
        bullet.damage = weapon.damage;
        bullet.pierce = weapon.extraData.pierce || 1;
    },

    // 多重投射物（进化版）
    multiProjectile: (scene, player, weapon) => {
        const count = weapon.extraData.count || 3;
        const spread = weapon.extraData.spread || 0.3;

        const target = findNearestEnemy(scene, player);
        if (!target) return;

        const baseAngle = Phaser.Math.Angle.Between(
            player.x, player.y, target.x, target.y
        );

        for (let i = 0; i < count; i++) {
            const offset = (i - (count - 1) / 2) * spread;
            const angle = baseAngle + offset;

            const bullet = scene.bulletPool.spawn(player.x, player.y);
            scene.physics.velocityFromRotation(angle, 400, bullet.body.velocity);
            bullet.damage = weapon.damage;
            bullet.pierce = weapon.extraData.pierce || 1;
        }
    },

    // 环绕行为（大蒜、圣经）
    orbit: (scene, player, weapon) => {
        // 初始化环绕对象（仅第一次）
        if (!weapon.extraData.orbitObjects) {
            weapon.extraData.orbitObjects = [];
            weapon.extraData.angle = 0;

            const count = weapon.extraData.count || 3;
            for (let i = 0; i < count; i++) {
                const obj = scene.add.circle(0, 0, 20, 0x00ff00);
                scene.physics.add.existing(obj);
                weapon.extraData.orbitObjects.push(obj);

                // 添加碰撞检测
                scene.physics.add.overlap(
                    obj, scene.enemies,
                    (orbit, enemy) => enemy.takeDamage(weapon.damage)
                );
            }
        }

        // 更新旋转
        weapon.extraData.angle += 0.05;
        const radius = weapon.extraData.radius || 100;

        weapon.extraData.orbitObjects.forEach((obj, i) => {
            const offset = (Math.PI * 2 / weapon.extraData.orbitObjects.length) * i;
            obj.x = player.x + Math.cos(weapon.extraData.angle + offset) * radius;
            obj.y = player.y + Math.sin(weapon.extraData.angle + offset) * radius;
        });
    },

    // 区域伤害（圣水）
    area: (scene, player, weapon) => {
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.random() * 200 + 100;
        const targetX = player.x + Math.cos(angle) * dist;
        const targetY = player.y + Math.sin(angle) * dist;

        const radius = weapon.extraData.radius || 100;
        const duration = weapon.extraData.duration || 3000;

        const area = scene.add.circle(targetX, targetY, radius, 0xff0000, 0.3);
        area.damage = weapon.damage;
        area.createdAt = scene.time.now;

        // 持续伤害检测（简化版）
        const damageInterval = scene.time.addEvent({
            delay: 100, // 每 0.1 秒检测一次
            callback: () => {
                scene.enemies.getChildren().forEach(enemy => {
                    if (!enemy.active) return;
                    const dist = Phaser.Math.Distance.Between(
                        enemy.x, enemy.y, targetX, targetY
                    );
                    if (dist < radius) {
                        enemy.takeDamage(weapon.damage / 10); // 每 0.1 秒造成 10% 伤害
                    }
                });
            },
            loop: true
        });

        // 自动销毁
        scene.time.delayedCall(duration, () => {
            area.destroy();
            damageInterval.remove();
        });
    }
};

// === 辅助函数 ===
function findNearestEnemy(scene, player) {
    let nearest = null;
    let minDist = Infinity;

    scene.enemies.getChildren().forEach(enemy => {
        if (!enemy.active) return;
        const dist = Phaser.Math.Distance.Between(
            player.x, player.y, enemy.x, enemy.y
        );
        if (dist < minDist) {
            minDist = dist;
            nearest = enemy;
        }
    });

    return nearest;
}

// === 武器定义（极简）===
const WEAPONS = {
    knife: new Weapon({
        damage: 15,
        cooldown: 800,
        behavior: WeaponBehaviors.projectile,
        extraData: { pierce: 1 }
    }),

    garlic: new Weapon({
        damage: 5,
        cooldown: 100, // 每 0.1 秒触发一次
        behavior: WeaponBehaviors.orbit,
        extraData: { count: 3, radius: 100 }
    }),

    holyWater: new Weapon({
        damage: 20,
        cooldown: 2000,
        behavior: WeaponBehaviors.area,
        extraData: { radius: 100, duration: 3000 }
    })
};

// === 武器进化示例 ===
function evolveKnife(knife) {
    // 飞刀 → 多重飞刀
    knife.behavior = WeaponBehaviors.multiProjectile;
    knife.extraData.count = 5;
    knife.extraData.spread = 0.2;
    knife.damage *= 1.5;
}
```

**优势：**
- ✅ 代码量 < 100 行（vs 原方案 300+ 行）
- ✅ 扩展性完全足够（5-10 种武器）
- ✅ 以后需要时可以无痛升级为完整 Emitter/Pattern 系统

**什么时候升级为完整组件系统？**
- 当武器达到 10+ 种时
- 当需要更复杂的组合（如"旋转的投射物"）时

---

## 8. Z-Index 层级管理 ⭐ 必须实现

### ⚠️ 问题：层级混乱

Phaser 默认按创建顺序渲染，会导致：
- 怪物走到树的上面
- 掉落物挡住了玩家
- 视觉效果不自然

### ✅ 解决方案：Y-Sort + 固定层级

```javascript
// 固定层级常量
const LAYERS = {
    BACKGROUND: 0,          // 地面瓦片
    GROUND_DECOR: 100,      // 地面装饰（石头、花）
    GROUND_ITEMS: 200,      // 掉落物（经验球）
    SHADOWS: 300,           // 阴影层
    ENTITIES_BASE: 1000,    // 实体基础层（玩家、敌人）
    PROJECTILES: 5000,      // 投射物
    EFFECTS: 6000,          // 特效层（粒子、闪光）
    DAMAGE_NUMBERS: 7000,   // 伤害数字
    UI: 10000               // UI 层
};

// Y-Sort 实现（玩家和敌人）
class Entity extends Phaser.Physics.Arcade.Sprite {
    update() {
        // 根据 Y 坐标动态调整深度
        this.setDepth(LAYERS.ENTITIES_BASE + this.y);
    }
}

// 在 GameScene 中使用
class GameScene extends Phaser.Scene {
    create() {
        // 背景层
        this.background = this.add.tileSprite(0, 0, w, h, 'grass')
            .setScrollFactor(0)
            .setDepth(LAYERS.BACKGROUND);

        // 经验球（固定层级）
        this.expGems.setDepth(LAYERS.GROUND_ITEMS);

        // 玩家和敌人（Y-Sort）
        this.player.setDepth(LAYERS.ENTITIES_BASE + this.player.y);

        // 投射物（固定在实体上方）
        this.projectiles.setDepth(LAYERS.PROJECTILES);

        // UI（最上层）
        this.hud.setDepth(LAYERS.UI);
    }

    update() {
        // 实时更新 Y-Sort
        this.player.setDepth(LAYERS.ENTITIES_BASE + this.player.y);

        this.enemies.getChildren().forEach(enemy => {
            if (enemy.active) {
                enemy.setDepth(LAYERS.ENTITIES_BASE + enemy.y);
            }
        });
    }
}
```

**性能优化建议：**
- ✅ 只对玩家和敌人使用 Y-Sort
- ✅ 其他对象使用固定层级
- ⚠️ 不要对数百个对象都使用 Y-Sort（会影响性能）

---

## 9. 内存泄漏防护 ⭐⭐⭐⭐⭐ 极其重要

### ⚠️ 常见泄漏原因

1. **事件监听器未清理**
2. **计时器未销毁**
3. **对象池未清空**
4. **音效未停止**
5. **Tweens 动画未清理**

### ✅ Scene 生命周期清理

```javascript
class GameScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameScene' });
        this.enemies = null;
        this.projectiles = null;
        this.timers = [];
    }

    create() {
        // ... 创建游戏对象

        // 存储计时器引用
        this.spawnTimer = this.time.addEvent({
            delay: 1000,
            callback: this.spawnEnemy,
            callbackScope: this,
            loop: true
        });
        this.timers.push(this.spawnTimer);

        // 事件监听
        this.events.on('player-death', this.onPlayerDeath, this);
    }

    shutdown() {
        console.log('🧹 GameScene shutdown - 清理资源');

        // 1. 清理事件监听器
        this.events.off('player-death');
        this.input.keyboard.off('keydown');
        this.input.off('pointerdown');

        // 2. 清理所有计时器
        this.timers.forEach(timer => timer.remove());
        this.timers = [];
        this.time.removeAllEvents();

        // 3. 清空对象池（重要！）
        if (this.enemyPool) {
            this.enemyPool.clear(true, true);  // 清除并销毁
        }
        if (this.projectilePool) {
            this.projectilePool.clear(true, true);
        }
        if (this.expGemPool) {
            this.expGemPool.clear(true, true);
        }
        if (this.damageNumberPool) {
            this.damageNumberPool.pool.clear(true, true);
        }

        // 4. 停止所有音效
        this.sound.stopAll();

        // 5. 清理 Tweens
        this.tweens.killAll();

        // 6. 销毁大型数组
        if (this.enemies) {
            this.enemies.clear(true, true);
            this.enemies = null;
        }

        // 7. 清理引用
        this.player = null;
        this.juiceSystem = null;
        this.waveSpawner = null;
    }

    // 重启游戏时使用
    restartGame() {
        // 先 shutdown 再 restart
        this.scene.restart();
    }
}
```

### 🔍 内存泄漏检测

```javascript
// 在 main.js 中添加内存监控（开发阶段）
class MemoryMonitor {
    constructor(scene) {
        this.scene = scene;
        this.text = scene.add.text(10, 60, '', {
            fontSize: '14px',
            color: '#ffff00'
        }).setScrollFactor(0).setDepth(10000);

        // 每 2 秒更新一次
        scene.time.addEvent({
            delay: 2000,
            callback: this.update,
            callbackScope: this,
            loop: true
        });
    }

    update() {
        if (performance.memory) {
            const used = (performance.memory.usedJSHeapSize / 1048576).toFixed(2);
            const total = (performance.memory.totalJSHeapSize / 1048576).toFixed(2);
            this.text.setText([
                `Memory: ${used}MB / ${total}MB`,
                `Objects: ${this.scene.children.list.length}`
            ]);

            // ⚠️ 内存告警
            if (used > 500) {
                console.warn('⚠️ 内存使用过高:', used, 'MB');
            }
        }
    }
}

// 在 GameScene 中使用
create() {
    // 仅开发模式启用
    if (DEBUG_MODE) {
        this.memoryMonitor = new MemoryMonitor(this);
    }
}
```

### ✅ 内存泄漏检查清单

在每次重启游戏时检查：

- [ ] **事件监听器：** 是否调用了 `events.off()`？
- [ ] **计时器：** 是否清理了所有 `time.addEvent()`？
- [ ] **对象池：** 是否调用了 `pool.clear(true, true)`？
- [ ] **音效：** 是否调用了 `sound.stopAll()`？
- [ ] **Tweens：** 是否调用了 `tweens.killAll()`？
- [ ] **大数组：** 是否设置为 `null`？

**测试方法：**
1. 开启 Chrome DevTools → Performance → Memory
2. 玩游戏 → 死亡 → 重启 → 重复 10 次
3. 查看内存曲线：
   - ✅ 正常：锯齿状（涨 → GC → 降）
   - ❌ 泄漏：持续上升不下降

---

*文档版本: 4.0*
*最后更新: 2025年1月*
*返回主文档: [vs_dev_plan.md](vs_dev_plan.md)*

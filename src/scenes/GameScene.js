import { GAME_CONFIG, LAYERS } from '../constants.js';
import { Player } from '../entities/Player.js';
import { InfiniteMap } from '../systems/InfiniteMap.js';
import { WaveSpawner } from '../systems/WaveSpawner.js';
import { ObjectPool } from '../systems/ObjectPool.js';
import { JuiceSystem } from '../systems/JuiceSystem.js';
import { HUD } from '../ui/HUD.js';
import { KnifeWeapon } from '../weapons/KnifeWeapon.js';

export class GameScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameScene' });
    }

    create() {
        // 游戏状态
        this.gameTime = 0;
        this.enemiesKilled = 0;
        this.damageDealt = 0;
        this.playerLevel = 1;
        this.playerExp = 0;
        this.playerExpToNext = 5;

        // 初始化无限地图
        this.infiniteMap = new InfiniteMap(this);

        // 初始化玩家
        this.player = new Player(this, 640, 360);

        // 摄像机跟随玩家
        this.cameras.main.startFollow(this.player.sprite, true, 0.1, 0.1);
        this.cameras.main.setZoom(1);

        // 初始化对象池
        this.initObjectPools();

        // 初始化系统
        this.waveSpawner = new WaveSpawner(this);
        this.juiceSystem = new JuiceSystem(this);

        // 初始化 UI
        this.hud = new HUD(this);

        // 初始化武器系统
        this.weapons = [];
        this.addWeapon(new KnifeWeapon(this, this.player));

        // 输入控制
        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys({
            up: Phaser.Input.Keyboard.KeyCodes.W,
            down: Phaser.Input.Keyboard.KeyCodes.S,
            left: Phaser.Input.Keyboard.KeyCodes.A,
            right: Phaser.Input.Keyboard.KeyCodes.D
        });

        // 设置碰撞
        this.setupCollisions();

        // 性能监控（开发模式）
        this.setupPerformanceMonitoring();
    }

    initObjectPools() {
        // 敌人对象池
        this.enemies = this.add.group({
            classType: Phaser.Physics.Arcade.Sprite,
            maxSize: GAME_CONFIG.MAX_ENEMIES,
            runChildUpdate: false // 使用 Culling，手动控制更新
        });

        // 投射物对象池
        this.projectiles = this.add.group({
            classType: Phaser.Physics.Arcade.Sprite,
            maxSize: GAME_CONFIG.MAX_PROJECTILES,
            runChildUpdate: false
        });

        // 经验球对象池
        this.gems = this.add.group({
            classType: Phaser.Physics.Arcade.Sprite,
            maxSize: GAME_CONFIG.MAX_GEMS,
            runChildUpdate: false
        });

        // 伤害数字对象池（后续实现）
        this.damageNumberPool = [];
    }

    setupCollisions() {
        // 玩家拾取经验球
        this.physics.add.overlap(
            this.player.sprite,
            this.gems,
            this.collectGem,
            null,
            this
        );

        // 投射物击中敌人
        this.physics.add.overlap(
            this.projectiles,
            this.enemies,
            this.hitEnemy,
            null,
            this
        );

        // 玩家碰撞敌人受伤
        this.physics.add.overlap(
            this.player.sprite,
            this.enemies,
            this.playerHitByEnemy,
            null,
            this
        );
    }

    setupPerformanceMonitoring() {
        // 仅开发模式
        const DEBUG_MODE = true;

        if (DEBUG_MODE) {
            this.fpsText = this.add.text(10, 10, '', {
                fontSize: '14px',
                fontFamily: 'monospace',
                color: '#00ff00',
                backgroundColor: '#000000',
                padding: { x: 5, y: 5 }
            });
            this.fpsText.setScrollFactor(0);
            this.fpsText.setDepth(LAYERS.UI);
        }
    }

    update(time, delta) {
        // ⚠️ 限制 delta 防止浏览器挂起问题
        const safeDelta = Math.min(delta, GAME_CONFIG.MAX_DELTA);

        // 更新游戏时间
        this.gameTime += safeDelta;

        // 检查游戏结束条件
        if (this.gameTime >= GAME_CONFIG.GAME_DURATION) {
            this.endGame(true);
            return;
        }

        if (this.player.hp <= 0) {
            this.endGame(false);
            return;
        }

        // 更新玩家
        this.player.update(time, safeDelta, this.cursors, this.wasd);

        // 更新无限地图
        this.infiniteMap.update(this.player.sprite.x, this.player.sprite.y);

        // 更新波次生成器
        this.waveSpawner.update(safeDelta);

        // 更新敌人（使用 Culling）
        this.updateEnemiesWithCulling();

        // 更新武器
        this.weapons.forEach(weapon => {
            if (weapon.update) {
                weapon.update(time, this, this.player);
            }
        });

        // 更新 HUD
        this.hud.update(this.gameTime, this.player);

        // 更新性能监控
        if (this.fpsText) {
            const fps = Math.round(this.game.loop.actualFps);
            const enemyCount = this.enemies.countActive();
            const projectileCount = this.projectiles.countActive();
            const gemCount = this.gems.countActive();

            this.fpsText.setText([
                `FPS: ${fps}`,
                `Enemies: ${enemyCount}`,
                `Projectiles: ${projectileCount}`,
                `Gems: ${gemCount}`
            ]);

            // 性能告警
            if (fps < 30) {
                this.fpsText.setColor('#ff0000');
            } else if (fps < 50) {
                this.fpsText.setColor('#ffff00');
            } else {
                this.fpsText.setColor('#00ff00');
            }
        }
    }

    updateEnemiesWithCulling() {
        const playerX = this.player.sprite.x;
        const playerY = this.player.sprite.y;
        const cullingDist = GAME_CONFIG.CULLING_DISTANCE;

        this.enemies.children.entries.forEach(enemy => {
            if (!enemy.active) return;

            const dx = enemy.x - playerX;
            const dy = enemy.y - playerY;
            const dist = Math.sqrt(dx * dx + dy * dy);

            // 视锥剔除
            if (dist > cullingDist) {
                enemy.setActive(false);
                enemy.setVisible(false);
                enemy.body.enable = false;
            } else {
                // 更新敌人 AI
                if (enemy.updateAI) {
                    enemy.updateAI(playerX, playerY);
                }

                // Y-Sort 层级管理
                enemy.setDepth(LAYERS.ENEMIES + enemy.y);
            }
        });
    }

    collectGem(playerSprite, gem) {
        // 添加经验值
        const expValue = gem.getData('expValue') || 1;
        this.addExperience(expValue);

        // 回收到对象池
        gem.setActive(false);
        gem.setVisible(false);

        // 播放拾取音效（后续实现）
        // this.sound.play('pickup');
    }

    addExperience(amount) {
        this.playerExp += amount;

        // 检查升级
        if (this.playerExp >= this.playerExpToNext) {
            this.levelUp();
        }
    }

    levelUp() {
        this.playerLevel++;
        this.playerExp = 0;
        this.playerExpToNext = Math.floor(5 * Math.pow(1.2, this.playerLevel - 1));

        // 播放升级音效
        // this.sound.play('levelup');

        // 暂停游戏并显示升级界面
        this.scene.pause();
        this.scene.launch('UpgradeScene', {
            gameScene: this,
            options: this.generateUpgradeOptions()
        });
    }

    generateUpgradeOptions() {
        // 后续实现完整的升级系统
        // 目前返回基础选项
        return [
            {
                name: 'Attack Speed',
                description: 'Increase your attack speed',
                effect: '+10% Attack Speed',
                apply: (scene) => {
                    scene.player.attackSpeedMult = (scene.player.attackSpeedMult || 1) * 1.1;
                }
            },
            {
                name: 'Max Health',
                description: 'Increase your maximum health',
                effect: '+20 Max HP',
                apply: (scene) => {
                    scene.player.maxHp = (scene.player.maxHp || 100) + 20;
                    scene.player.hp = Math.min(scene.player.hp + 20, scene.player.maxHp);
                }
            },
            {
                name: 'Move Speed',
                description: 'Move faster to dodge enemies',
                effect: '+10% Move Speed',
                apply: (scene) => {
                    scene.player.speedMult = (scene.player.speedMult || 1) * 1.1;
                }
            }
        ];
    }

    hitEnemy(projectile, enemy) {
        // 造成伤害
        const damage = projectile.getData('damage') || 10;
        const currentHp = enemy.getData('hp') || 0;
        const newHp = currentHp - damage;

        enemy.setData('hp', newHp);
        this.damageDealt += damage;

        // 敌人受伤反馈
        this.juiceSystem.enemyHitFeedback(enemy, damage);

        // 投射物穿透检查
        const pierce = projectile.getData('pierce') || 0;
        if (pierce <= 0) {
            projectile.setActive(false);
            projectile.setVisible(false);
        } else {
            projectile.setData('pierce', pierce - 1);
        }

        // 敌人死亡
        if (newHp <= 0) {
            this.killEnemy(enemy);
        }
    }

    killEnemy(enemy) {
        this.enemiesKilled++;

        // 掉落经验球
        this.dropGem(enemy.x, enemy.y);

        // 播放死亡动画后回收
        this.juiceSystem.enemyDeathAnimation(enemy, () => {
            // 回收敌人到对象池
            enemy.setActive(false);
            enemy.setVisible(false);
            if (enemy.body) {
                enemy.body.enable = false;
            }
        });

        // 播放死亡音效
        // this.sound.play('hit');
    }

    dropGem(x, y) {
        // 检查经验球数量限制
        if (this.gems.countActive() >= GAME_CONFIG.MAX_GEMS) {
            return;
        }

        const gem = this.gems.get(x, y, 'gem');
        if (gem) {
            gem.setActive(true);
            gem.setVisible(true);
            gem.setData('expValue', 1);
            gem.setDepth(LAYERS.GEMS);

            // 设置宝石精灵
            if (!gem.texture || gem.texture.key !== 'gem') {
                gem.setTexture('gem');
                gem.setScale(4.5); // 放大到 72x72 像素，非常清晰
            }

            // 启用物理
            this.physics.add.existing(gem);
            gem.body.setCircle(8);

            // 添加轻微的弹跳效果
            this.tweens.add({
                targets: gem,
                y: y - 10,
                duration: 300,
                ease: 'Quad.easeOut',
                yoyo: true
            });
        }
    }

    playerHitByEnemy(playerSprite, enemy) {
        // 伤害冷却检查
        const now = this.time.now;
        const lastHit = enemy.getData('lastHitTime') || 0;

        if (now - lastHit < 1000) { // 1秒冷却
            return;
        }

        enemy.setData('lastHitTime', now);

        // 玩家受伤
        const damage = enemy.getData('damage') || 10;
        this.player.takeDamage(damage);

        // 屏幕震动
        this.juiceSystem.screenShake(5, 200);

        // 播放受伤音效
        // this.sound.play('hit');
    }

    addWeapon(weapon) {
        this.weapons.push(weapon);
    }

    endGame(victory) {
        this.scene.start('GameOverScene', {
            victory: victory,
            timeSurvived: this.gameTime,
            enemiesKilled: this.enemiesKilled,
            level: this.playerLevel,
            damageDealt: this.damageDealt
        });
    }

    shutdown() {
        // ⚠️ 内存泄漏防护
        this.events.off();
        this.time.removeAllEvents();

        if (this.enemies) {
            this.enemies.clear(true, true);
        }
        if (this.projectiles) {
            this.projectiles.clear(true, true);
        }
        if (this.gems) {
            this.gems.clear(true, true);
        }

        this.tweens.killAll();
    }
}

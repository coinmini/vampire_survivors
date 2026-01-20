# 🎨 Kenney Tiny Dungeon 素材正确使用方法

> 针对 Kenney Tiny Dungeon 素材包的特殊说明

**关键发现：** Kenney Tiny Dungeon 的 `Tiles/` 目录包含的是 **独立瓦片**，不是可平铺的背景纹理！

---

## 一、问题说明

### 1.1 Kenney Tiny Dungeon 的目录结构

```
kenney_tiny-dungeon/
├── Tiles/              # 132 个独立的 16x16 瓦片
│   ├── tile_0000.png  # 单个地板块
│   ├── tile_0001.png  # 单个石头
│   └── ...
├── Tilemap/            # 精灵图集
│   ├── tilemap.png    # 所有瓦片的合集（203x186）
│   └── tilemap_packed.png
└── Tiled/              # Tiled 编辑器配置
    └── sampleMap.tmx
```

### 1.2 为什么不适合 TileSprite？

**TileSprite 的要求：**
- ✅ 纹理可以无缝平铺（四边完美衔接）
- ✅ 适合：草地、水面、地板等重复纹理
- ❌ 不适合：独立的装饰物、墙壁单元

**Kenney Tiny Dungeon 的特点：**
- 每个 tile 是独立的地图元素（石头、地板、墙壁等）
- 设计用于 Tilemap 系统（拼图式地图编辑）
- 直接平铺会看到明显的重复图案

---

## 二、正确的使用方法

### 方案 A：简单纯色背景（⭐ 推荐 MVP）

最快速的解决方案，无需额外素材：

```javascript
// GameScene.js
class GameScene extends Phaser.Scene {
    create() {
        // 方案 1：使用纯色矩形作为背景
        const bg = this.add.rectangle(
            this.cameras.main.width / 2,
            this.cameras.main.height / 2,
            this.cameras.main.width * 3,
            this.cameras.main.height * 3,
            0x2d4a2b  // 深绿色（草地色）
        );
        bg.setDepth(-1);
        bg.setScrollFactor(0.5); // 视差滚动效果

        // 方案 2：使用渐变色背景（通过 Canvas 生成）
        this.createGradientBackground();
    }

    createGradientBackground() {
        const width = 1280;
        const height = 720;

        const graphics = this.add.graphics();

        // 创建渐变（从深绿到浅绿）
        graphics.fillGradientStyle(0x1a3a1a, 0x1a3a1a, 0x2d4a2b, 0x2d4a2b, 1);
        graphics.fillRect(0, 0, width, height);

        // 生成纹理
        graphics.generateTexture('bg-gradient', width, height);
        graphics.destroy();

        // 使用纹理
        this.background = this.add.tileSprite(
            0, 0, width * 3, height * 3, 'bg-gradient'
        ).setOrigin(0, 0).setScrollFactor(0);
    }
}
```

---

### 方案 B：生成简单可平铺纹理（推荐）

使用代码动态生成草地纹理：

```javascript
class BootScene extends Phaser.Scene {
    create() {
        this.createGrassTileTexture();
        this.scene.start('GameScene');
    }

    createGrassTileTexture() {
        const tileSize = 64;
        const graphics = this.add.graphics();

        // 基础草地颜色
        graphics.fillStyle(0x2d572c, 1);
        graphics.fillRect(0, 0, tileSize, tileSize);

        // 添加随机草点（装饰）
        for (let i = 0; i < 20; i++) {
            const x = Phaser.Math.Between(0, tileSize);
            const y = Phaser.Math.Between(0, tileSize);
            const shade = Phaser.Math.Between(0, 2);

            const colors = [0x3a6f39, 0x224521, 0x1e3f1d];
            graphics.fillStyle(colors[shade], 0.6);
            graphics.fillCircle(x, y, Phaser.Math.Between(1, 3));
        }

        // 生成纹理
        graphics.generateTexture('grass-tile', tileSize, tileSize);
        graphics.destroy();

        console.log('✅ 草地瓦片纹理已生成');
    }
}

// GameScene.js
class GameScene extends Phaser.Scene {
    create() {
        // 使用生成的纹理
        this.background = this.add.tileSprite(
            0, 0,
            this.cameras.main.width * 3,
            this.cameras.main.height * 3,
            'grass-tile'
        );
        this.background.setOrigin(0, 0);
        this.background.setScrollFactor(0);
        this.background.setDepth(-1);
    }

    update() {
        // 滚动背景
        this.background.tilePositionX = this.cameras.main.scrollX;
        this.background.tilePositionY = this.cameras.main.scrollY;
    }
}
```

**效果预览：**
```
原始纹理（64x64）      平铺后的效果
┌────────────┐       ┌────────────────────────┐
│ ░░ ░ ░░    │       │ ░░ ░ ░░    ░░ ░ ░░    │
│  ░  ░  ░   │  -->  │  ░  ░  ░    ░  ░  ░   │
│ ░    ░  ░░ │       │ ░    ░  ░░  ░    ░  ░░│
└────────────┘       └────────────────────────┘
                    （看不出明显接缝）
```

---

### 方案 C：使用 Phaser Tilemap 系统（Phase 2）

如果想使用 Kenney Tiny Dungeon 的精美瓦片，需要使用 Tilemap：

```javascript
// BootScene.js
class BootScene extends Phaser.Scene {
    preload() {
        // 加载瓦片图集
        this.load.image('tiles', 'kenney_tiny-dungeon/Tilemap/tilemap.png');

        // 或者加载 Tiled 地图（.tmx 文件）
        this.load.tilemapTiledJSON('map', 'kenney_tiny-dungeon/Tiled/sampleMap.tmx');
    }
}

// GameScene.js
class GameScene extends Phaser.Scene {
    create() {
        // 创建 Tilemap
        const map = this.make.tilemap({ key: 'map' });
        const tileset = map.addTilesetImage('tilemap', 'tiles');

        // 创建地面层
        const groundLayer = map.createLayer('Ground', tileset, 0, 0);

        // 设置摄像机边界
        this.cameras.main.setBounds(0, 0, map.widthInPixels, map.heightInPixels);

        // 玩家
        this.player = this.physics.add.sprite(400, 300, 'player');
        this.cameras.main.startFollow(this.player);
    }
}
```

**优缺点对比：**

| 方案 | 优点 | 缺点 | 推荐阶段 |
|------|------|------|---------|
| **纯色背景** | 极简单，0 素材 | 视觉单调 | MVP 验证玩法 |
| **生成纹理** | 简单，效果好 | 需要调试参数 | ⭐ MVP 推荐 |
| **Tilemap** | 视觉精美，专业 | 复杂，需学习 | Phase 2 |

---

## 三、推荐工作流

### MVP 阶段（快速验证玩法）

```javascript
// 1. 使用方案 B（生成草地纹理）
class BootScene extends Phaser.Scene {
    create() {
        // 动态生成草地
        this.createGrassTileTexture();

        // 使用 Kenney 素材作为角色和敌人
        this.scene.start('GameScene');
    }

    createGrassTileTexture() {
        const size = 64;
        const g = this.add.graphics();

        // 基础色
        g.fillStyle(0x2d572c, 1);
        g.fillRect(0, 0, size, size);

        // 噪点装饰
        for (let i = 0; i < 30; i++) {
            g.fillStyle(0x3a6f39, 0.3);
            g.fillCircle(
                Phaser.Math.Between(0, size),
                Phaser.Math.Between(0, size),
                Phaser.Math.Between(1, 2)
            );
        }

        g.generateTexture('grass-tile', size, size);
        g.destroy();
    }
}

// 2. 使用 Kenney 的角色和敌人素材
class GameScene extends Phaser.Scene {
    create() {
        // 背景（生成的纹理）
        this.background = this.add.tileSprite(0, 0, 3840, 2160, 'grass-tile')
            .setOrigin(0, 0)
            .setScrollFactor(0)
            .setDepth(-1);

        // 玩家（Kenney 素材）
        this.player = this.physics.add.sprite(640, 360, 'player');

        // 敌人（Kenney 素材）
        this.enemies = this.physics.add.group();
    }
}
```

### Phase 2（内容扩展）

如果想要更精美的地图：
1. 学习使用 [Tiled 编辑器](https://www.mapeditor.org/)
2. 加载 `kenney_tiny-dungeon/Tiled/sampleMap.tmx`
3. 使用 Phaser Tilemap 系统

---

## 四、寻找可平铺纹理的方法

### 4.1 在线生成器（推荐）

**免费工具：**

1. **Seamless Texture Generator**
   - 网址: https://cpetry.github.io/TextureGenerator-Online/
   - 功能：生成草地、石头、沙地等纹理
   - 导出：PNG，可直接用于 TileSprite

2. **Bing Image Creator（AI 生成）**
   - 网址: https://www.bing.com/images/create
   - 提示词：`seamless pixel art grass tile texture, 64x64, top-down view`
   - 后处理：需要检查四边是否无缝

3. **Kenny Assets - Background Elements**
   - 网址: https://kenney.nl/assets/background-elements
   - 包含一些可平铺的背景纹理

### 4.2 检查纹理是否可平铺

```javascript
// 在 Phaser 中快速测试
class TestScene extends Phaser.Scene {
    create() {
        // 加载测试纹理
        this.load.image('test-tile', 'path/to/texture.png');

        this.load.on('complete', () => {
            // 平铺 9 次查看接缝
            const tile = this.add.tileSprite(400, 300, 192, 192, 'test-tile');

            // 如果看到明显的线条或不连续 → 不可平铺
            // 如果看起来是连续的图案 → 可平铺 ✅
        });

        this.load.start();
    }
}
```

---

## 五、Kenney Tiny Dungeon 的正确用途

### ✅ 应该用于：

1. **角色精灵**（`Tilemap/tilemap.png` 中的角色部分）
2. **敌人精灵**（蝙蝠、骷髅等）
3. **装饰物**（宝箱、石头、火把）
4. **UI 元素**（如果有的话）
5. **Tilemap 地图**（使用 Tiled 编辑器设计关卡）

### ❌ 不应该用于：

1. ❌ TileSprite 无限地图背景
2. ❌ 需要大面积平铺的纹理

---

## 六、完整示例代码

**最简 MVP 版本（5分钟可运行）：**

```javascript
// === BootScene.js ===
class BootScene extends Phaser.Scene {
    constructor() {
        super({ key: 'BootScene' });
    }

    preload() {
        // 加载 Kenney 素材（角色和敌人）
        this.load.image('player', 'kenney_tiny-dungeon/Tilemap/tilemap.png');
        // 注意：这里加载的是图集，后续需要用 frame 切割
        // 为了简化，也可以从 Preview.png 中截取单个角色
    }

    create() {
        // 生成草地纹理
        const g = this.add.graphics();
        g.fillStyle(0x2d572c, 1);
        g.fillRect(0, 0, 64, 64);

        for (let i = 0; i < 30; i++) {
            g.fillStyle(0x3a6f39, 0.3);
            g.fillCircle(
                Phaser.Math.Between(0, 64),
                Phaser.Math.Between(0, 64),
                2
            );
        }

        g.generateTexture('grass-tile', 64, 64);
        g.destroy();

        this.scene.start('GameScene');
    }
}

// === GameScene.js ===
class GameScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameScene' });
    }

    create() {
        // 草地背景
        this.bg = this.add.tileSprite(0, 0, 3840, 2160, 'grass-tile')
            .setOrigin(0, 0)
            .setScrollFactor(0)
            .setDepth(-1);

        // 玩家（临时用几何形状）
        this.player = this.add.circle(640, 360, 16, 0x00ff00);
        this.physics.add.existing(this.player);

        // 摄像机跟随
        this.cameras.main.startFollow(this.player);

        // 键盘控制
        this.cursors = this.input.keyboard.createCursorKeys();
    }

    update() {
        // 背景滚动
        this.bg.tilePositionX = this.cameras.main.scrollX;
        this.bg.tilePositionY = this.cameras.main.scrollY;

        // 玩家移动
        const speed = 200;
        this.player.body.setVelocity(0);

        if (this.cursors.left.isDown) {
            this.player.body.setVelocityX(-speed);
        } else if (this.cursors.right.isDown) {
            this.player.body.setVelocityX(speed);
        }

        if (this.cursors.up.isDown) {
            this.player.body.setVelocityY(-speed);
        } else if (this.cursors.down.isDown) {
            this.player.body.setVelocityY(speed);
        }
    }
}

// === main.js ===
const config = {
    type: Phaser.WEBGL,
    width: 1280,
    height: 720,
    physics: {
        default: 'arcade',
        arcade: { debug: false }
    },
    scene: [BootScene, GameScene]
};

const game = new Phaser.Game(config);
```

---

## 七、总结

### 核心要点

1. **Kenney Tiny Dungeon 的 `Tiles/` 不适合 TileSprite**
   - 这些是独立的地图元素，不是可平铺纹理

2. **推荐方案（MVP）**
   - 使用代码动态生成草地纹理
   - 使用 Kenney 素材作为角色和敌人

3. **未来升级（Phase 2）**
   - 学习 Tiled 编辑器
   - 使用 Phaser Tilemap 系统
   - 制作复杂关卡地图

### 快速决策表

| 你的需求 | 推荐方案 |
|---------|---------|
| 快速验证玩法（MVP） | 代码生成草地纹理 ⭐ |
| 视觉要求高 | Tilemap 系统 |
| 完全没素材 | 纯色背景 |
| 想学习地图编辑 | Tiled + Tilemap |

---

*返回指南: [asset_guide.md](asset_guide.md)*
*主文档: [vs_dev_plan.md](vs_dev_plan.md)*

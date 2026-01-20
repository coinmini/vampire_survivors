# 🎨 itch.io 素材下载与使用指南

> 本指南详细说明如何下载和使用 itch.io 的免费像素素材

**适用项目：** Vampire Survivors 复刻
**最后更新：** 2025年1月

> ⚠️ **重要提示：** 如果你下载了 Kenney Tiny Dungeon，请务必阅读 [asset_usage_correction.md](asset_usage_correction.md)
> 该素材包的瓦片不适合直接用作 TileSprite 背景！

---

## 一、推荐素材包

### 1.1 核心推荐（免费）

| 素材包 | 用途 | 下载链接 | 许可证 |
|--------|------|---------|--------|
| **Tiny Dungeon** | 角色、敌人、地面瓦片 | [下载](https://itch.io/game-assets/free/tag-pixel-art) | CC0/MIT |
| **Kenney Roguelike Pack** | 完整游戏素材 | [下载](https://kenney.nl/assets/roguelike-pack) | CC0 |
| **0x72 Dungeon Tileset** | 地牢风格素材 | [下载](https://0x72.itch.io/dungeontileset-ii) | CC0 |
| **Pixel Adventure** | 特效和UI | [下载](https://pixelfrog-assets.itch.io/) | Free |

### 1.2 素材包功能对照表

| 需求 | 推荐素材包 | 备注 |
|------|----------|------|
| 玩家角色（带动画） | Tiny Dungeon, 0x72 | 需要行走动画 |
| 敌人（多种类） | Kenney Roguelike, Tiny Dungeon | 至少3-5种 |
| **地面平铺纹理** | ⚠️ 见特别说明 | **Tiny Dungeon 不适合！** |
| 武器特效 | Pixel Adventure, FX Pack | 飞刀、火球等 |
| UI 元素 | Kenney UI Pack | 血条、按钮 |
| 音效 | Kenney Impact Sounds | 可选 |

> **⚠️ 地面瓦片特别说明：**
> - Kenney Tiny Dungeon 的 `Tiles/` 目录包含 132 个独立瓦片（16x16），**不是可平铺纹理**
> - 这些瓦片适合用于 Tilemap 系统（拼图式地图编辑器），不适合 TileSprite
> - **推荐方案：** 使用代码生成草地纹理（见 [asset_usage_correction.md](asset_usage_correction.md)）

---

## 二、下载步骤（以 Tiny Dungeon 为例）

### 2.1 在 itch.io 搜索免费素材

1. 访问 [itch.io 免费游戏素材](https://itch.io/game-assets/free/tag-pixel-art)
2. 筛选条件：
   - **Tag**: `pixel-art`
   - **Price**: `Free`
   - **Sort by**: `Most Popular` 或 `Top Rated`

### 2.2 下载素材包

```bash
# 示例：下载 Kenney Roguelike Pack
# 1. 访问 https://kenney.nl/assets/roguelike-pack
# 2. 点击 "Download" 按钮（通常是免费的）
# 3. 解压 ZIP 文件到本地

# 推荐目录结构：
~/Downloads/game-assets/
├── kenney-roguelike/
├── tiny-dungeon/
├── 0x72-dungeon/
└── pixel-adventure/
```

### 2.3 查看素材包内容

```bash
# 进入素材包目录
cd ~/Downloads/game-assets/kenney-roguelike/

# 查看文件结构
ls -R

# 典型结构：
# Spritesheet/      # 精灵图集（推荐使用）
# Individual Sprites/  # 单独的 PNG 文件
# Sample.png        # 预览图
# License.txt       # 许可证
```

---

## 三、素材整理与处理

### 3.1 选择需要的素材

**对于 Vampire Survivors 项目，你需要：**

#### 角色素材（Player）
- 文件名示例：`knight_idle.png`, `knight_walk.png`
- 要求：
  - ✅ 至少 4 帧行走动画（上下左右）
  - ✅ 尺寸：16x16 或 32x32
  - ✅ 背景透明（PNG）

#### 敌人素材（Enemies）
- 文件名示例：`bat.png`, `zombie.png`, `skeleton.png`
- 要求：
  - ✅ 至少 3 种不同敌人
  - ✅ 最好有行走动画（2-4帧）
  - ✅ 尺寸统一（推荐 16x16）

#### 地面瓦片（Tilemap）
- 文件名示例：`grass_tile.png`
- 要求：
  - ✅ **可平铺**（四边无缝拼接）
  - ✅ 尺寸：64x64 或 128x128
  - ✅ 单色或简单图案（避免重复感明显）

#### 武器/特效
- 文件名示例：`knife.png`, `fireball.png`, `explosion.png`
- 要求：
  - ✅ 简单几何形状即可（MVP 阶段）
  - ✅ 背景透明

### 3.2 素材重命名规范

```bash
# 将下载的素材重命名为项目规范

# 原文件名（素材包）
tiny-dungeon/Characters/knight_m_idle_anim_f0.png
tiny-dungeon/Characters/knight_m_run_anim_f0.png

# 重命名为（项目规范）
player-idle-0.png
player-walk-0.png

# 批量重命名脚本（Bash）
cd ~/Downloads/game-assets/tiny-dungeon/Characters/

# 重命名玩家素材
for i in knight_m_idle_anim_f*.png; do
    num=$(echo $i | grep -o '[0-9]\+')
    mv "$i" "player-idle-$num.png"
done

for i in knight_m_run_anim_f*.png; do
    num=$(echo $i | grep -o '[0-9]\+')
    mv "$i" "player-walk-$num.png"
done
```

### 3.3 复制到项目目录

```bash
# 项目目录结构（参考 vs_dev_plan.md）
vampire-survivors/
├── assets/
│   ├── sprites/
│   │   ├── player/
│   │   │   ├── player-idle-0.png
│   │   │   ├── player-idle-1.png
│   │   │   ├── player-walk-0.png
│   │   │   └── player-walk-1.png
│   │   ├── enemies/
│   │   │   ├── bat-0.png
│   │   │   ├── bat-1.png
│   │   │   ├── zombie-0.png
│   │   │   └── skeleton-0.png
│   │   ├── weapons/
│   │   │   ├── knife.png
│   │   │   ├── fireball.png
│   │   │   └── garlic.png
│   │   └── effects/
│   │       ├── explosion.png
│   │       └── blood.png
│   └── tilemaps/
│       └── grass-tile.png

# 复制命令
cp ~/Downloads/game-assets/kenney-roguelike/Spritesheet/roguelikeChar_109.png \
   ./assets/sprites/player/player-idle-0.png

cp ~/Downloads/game-assets/kenney-roguelike/Tiles/grass.png \
   ./assets/tilemaps/grass-tile.png
```

---

## 四、在 Phaser 中使用素材

### 4.1 预加载素材（BootScene.js）

```javascript
class BootScene extends Phaser.Scene {
    constructor() {
        super({ key: 'BootScene' });
    }

    preload() {
        // === 方案 A：单张图片加载（简单，适合 MVP）===

        // 玩家
        this.load.image('player', 'assets/sprites/player/player-idle-0.png');

        // 敌人
        this.load.image('bat', 'assets/sprites/enemies/bat-0.png');
        this.load.image('zombie', 'assets/sprites/enemies/zombie-0.png');
        this.load.image('skeleton', 'assets/sprites/enemies/skeleton-0.png');

        // 地面瓦片（用于 TileSprite）
        this.load.image('grass-tile', 'assets/tilemaps/grass-tile.png');

        // 武器
        this.load.image('knife', 'assets/sprites/weapons/knife.png');

        // 经验球（可以用简单形状代替）
        this.load.image('exp-gem', 'assets/sprites/items/gem.png');

        // === 方案 B：精灵图集加载（推荐，Phase 2）===

        // 如果素材包提供了 spritesheet
        this.load.spritesheet('player', 'assets/sprites/player/player-sheet.png', {
            frameWidth: 16,
            frameHeight: 16
        });

        this.load.spritesheet('enemies', 'assets/sprites/enemies/enemies-sheet.png', {
            frameWidth: 16,
            frameHeight: 16
        });
    }

    create() {
        // 启动主游戏场景
        this.scene.start('GameScene');
    }
}
```

### 4.2 创建动画（如果使用 spritesheet）

```javascript
class GameScene extends Phaser.Scene {
    create() {
        // === 创建玩家动画 ===

        // 闲置动画
        this.anims.create({
            key: 'player-idle',
            frames: this.anims.generateFrameNumbers('player', { start: 0, end: 3 }),
            frameRate: 8,
            repeat: -1
        });

        // 行走动画
        this.anims.create({
            key: 'player-walk',
            frames: this.anims.generateFrameNumbers('player', { start: 4, end: 7 }),
            frameRate: 10,
            repeat: -1
        });

        // === 创建玩家 Sprite ===
        this.player = this.physics.add.sprite(400, 300, 'player');
        this.player.play('player-idle');

        // === 创建敌人动画 ===
        this.anims.create({
            key: 'bat-fly',
            frames: this.anims.generateFrameNumbers('enemies', { start: 0, end: 1 }),
            frameRate: 6,
            repeat: -1
        });
    }
}
```

### 4.3 地面瓦片使用（TileSprite）

```javascript
class GameScene extends Phaser.Scene {
    create() {
        // 使用下载的地面瓦片
        const width = this.cameras.main.width;
        const height = this.cameras.main.height;

        this.background = this.add.tileSprite(
            0, 0,
            width * 3, height * 3,
            'grass-tile'  // 对应 preload 中的 key
        );

        this.background.setOrigin(0, 0);
        this.background.setDepth(-1);
        this.background.setScrollFactor(0);
    }

    update() {
        // 滚动背景
        this.background.tilePositionX = this.cameras.main.scrollX;
        this.background.tilePositionY = this.cameras.main.scrollY;
    }
}
```

---

## 五、常见问题与解决方案

### 5.1 素材尺寸不一致

**问题：** 下载的素材尺寸不统一（玩家 32x32，敌人 16x16）

**解决方案 A：使用图像编辑工具统一尺寸**

```bash
# 使用 ImageMagick 批量缩放
# 安装：brew install imagemagick

# 将所有素材缩放到 32x32（最近邻插值保持像素风格）
for file in *.png; do
    convert "$file" -scale 32x32 -interpolate Nearest "$file"
done
```

**解决方案 B：在 Phaser 中动态缩放**

```javascript
// 在创建 Sprite 时设置缩放
this.player = this.physics.add.sprite(400, 300, 'player');
this.player.setScale(2); // 放大2倍

// 或者在 config 中统一设置
const config = {
    // ...
    pixelArt: true,  // 保持像素风格
    roundPixels: true  // 避免模糊
};
```

### 5.2 瓦片无法平铺（有明显接缝）

**问题：** 地面瓦片在 TileSprite 中有明显接缝

**检查方法：**

```javascript
// 在开发模式下放大查看
this.background.setScale(4);
// 如果四边有黑边或颜色不连续 → 非可平铺素材
```

**解决方案 A：使用在线工具生成平铺纹理**

- [Seamless Texture Generator](https://cpetry.github.io/TextureGenerator-Online/)
- 上传素材 → 选择 "Make Seamless" → 下载

**解决方案 B：选择其他素材包**

```bash
# Kenney 素材包的瓦片通常都是可平铺的
# 文件名包含 "tile" 或在 "Tiles" 文件夹中的素材
```

### 5.3 缺少某种素材（如武器特效）

**临时方案 A：使用纯色几何形状**

```javascript
// 在 create() 中动态创建
class GameScene extends Phaser.Scene {
    create() {
        // 创建飞刀图形（临时）
        const knife = this.add.graphics();
        knife.fillStyle(0xaaaaaa);
        knife.fillTriangle(0, 0, 8, 4, 0, 8);
        knife.generateTexture('knife', 8, 8);
        knife.destroy();

        // 现在可以用 'knife' 作为 texture key
        const projectile = this.add.sprite(100, 100, 'knife');
    }
}
```

**临时方案 B：使用 emoji 或文字**

```javascript
// 用文字代替图形（快速原型）
this.player = this.add.text(400, 300, '🧙', { fontSize: '32px' });
this.enemy = this.add.text(200, 200, '🧟', { fontSize: '24px' });
```

### 5.4 动画帧数不足

**问题：** 素材包只有 1-2 帧动画，看起来不流畅

**解决方案：MVP 阶段不需要复杂动画**

```javascript
// 方案 A：静态图片 + 旋转/缩放
this.player = this.add.sprite(400, 300, 'player');

// 用旋转代替动画
this.tweens.add({
    targets: this.player,
    angle: 360,
    duration: 1000,
    repeat: -1
});

// 方案 B：镜像翻转模拟方向
update() {
    if (this.player.body.velocity.x < 0) {
        this.player.setFlipX(true);  // 左
    } else if (this.player.body.velocity.x > 0) {
        this.player.setFlipX(false); // 右
    }
}
```

---

## 六、素材优化建议

### 6.1 性能优化

```bash
# 1. 压缩 PNG 文件（减少加载时间）
# 使用 pngquant
brew install pngquant

pngquant --quality=65-80 --ext .png --force assets/sprites/**/*.png

# 2. 合并为精灵图集（减少 HTTP 请求）
# 使用在线工具：
# - https://www.codeandweb.com/free-sprite-sheet-packer
# - https://www.leshylabs.com/apps/sstool/
```

### 6.2 文件组织

```bash
# 推荐结构（方便维护）
assets/
├── sprites/
│   ├── player.png          # 单张静态图（MVP）
│   ├── player-sheet.png    # 精灵图集（Phase 2）
│   ├── enemies-sheet.png
│   └── items-sheet.png
├── tilemaps/
│   └── grass-tile.png
└── json/                   # 精灵图集配置（Phase 2）
    ├── player.json
    └── enemies.json
```

---

## 七、完整示例：从下载到运行

### 步骤 1：下载 Kenney Roguelike Pack

```bash
# 1. 访问 https://kenney.nl/assets/roguelike-pack
# 2. 下载 ZIP
# 3. 解压到 ~/Downloads/kenney-roguelike/
```

### 步骤 2：选择并复制素材

```bash
# 进入项目目录
cd ~/Documents/vampire-survivors/

# 创建资源目录
mkdir -p assets/sprites/player
mkdir -p assets/sprites/enemies
mkdir -p assets/tilemaps

# 复制素材
cp ~/Downloads/kenney-roguelike/Spritesheet/roguelikeChar_109.png \
   assets/sprites/player.png

cp ~/Downloads/kenney-roguelike/Spritesheet/roguelikeChar_13.png \
   assets/sprites/enemies/bat.png

cp ~/Downloads/kenney-roguelike/Tiles/tile_0000.png \
   assets/tilemaps/grass-tile.png
```

### 步骤 3：在代码中使用

**src/scenes/BootScene.js**

```javascript
class BootScene extends Phaser.Scene {
    preload() {
        this.load.image('player', 'assets/sprites/player.png');
        this.load.image('bat', 'assets/sprites/enemies/bat.png');
        this.load.image('grass-tile', 'assets/tilemaps/grass-tile.png');
    }

    create() {
        this.scene.start('GameScene');
    }
}
```

**src/scenes/GameScene.js**

```javascript
class GameScene extends Phaser.Scene {
    create() {
        // 地面
        this.background = this.add.tileSprite(
            0, 0, 1280 * 3, 720 * 3, 'grass-tile'
        ).setOrigin(0, 0).setScrollFactor(0);

        // 玩家
        this.player = this.physics.add.sprite(640, 360, 'player');
        this.cameras.main.startFollow(this.player);

        // 敌人
        this.enemy = this.physics.add.sprite(200, 200, 'bat');
    }

    update() {
        this.background.tilePositionX = this.cameras.main.scrollX;
        this.background.tilePositionY = this.cameras.main.scrollY;
    }
}
```

### 步骤 4：运行项目

```bash
npm run dev
# 在浏览器中打开 http://localhost:5173
```

---

## 八、快速检查清单

在使用素材前，确保：

- [ ] **许可证检查：** 确认素材可用于商业/非商业项目
- [ ] **格式正确：** PNG 格式，背景透明
- [ ] **尺寸统一：** 所有角色/敌人使用相同尺寸（如 32x32）
- [ ] **可平铺：** 地面瓦片四边无缝拼接
- [ ] **命名规范：** 使用清晰的文件名（避免 `Spritesheet_001.png`）
- [ ] **路径正确：** 确保 `assets/` 目录结构与代码一致
- [ ] **测试加载：** 在 BootScene 中添加加载进度条

---

## 九、推荐工作流

**MVP 阶段（快速原型）：**
1. 使用单张静态图片（无动画）
2. 临时用纯色几何形状代替缺失素材
3. 专注于核心玩法实现

**Phase 2（内容扩展）：**
1. 整理精灵图集（合并多张图片）
2. 添加动画（行走、攻击）
3. 使用专业工具（TexturePacker）

**Phase 3（发布前）：**
1. 压缩所有素材（pngquant）
2. 生成多分辨率版本（@2x, @3x）
3. 优化加载策略（懒加载）

---

*返回主文档: [vs_dev_plan.md](vs_dev_plan.md)*
*技术实现: [vs_tech_impl.md](vs_tech_impl.md)*

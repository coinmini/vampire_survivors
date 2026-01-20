# 🎮 Vampire Survivors 复刻开发方案

> 本文档详细拆解 Vampire Survivors 的核心机制，并提供完整的技术实现方案。

## 📋 文档版本信息

**版本：** 4.0 (修订版)
**最后更新：** 2025年1月
**修订理由：** 基于社区反馈和技术审查，修正了原文档中的性能陷阱和架构缺陷

### 🔴 关键修正内容（必读）

本次修订修正了原文档中的**严重性能隐患**和**架构陷阱**：

1. **伤害数字系统**（4.1.5 章节）
   - ❌ 原方案：使用 `Text` 对象池 → 严重性能问题（FPS 降至 20）
   - ✅ 修正方案：使用 `BitmapText` → 性能提升 10-20 倍

2. **经验球合并逻辑**（4.1.4 章节）
   - ❌ 原方案：每次生成时遍历所有球 → O(n) 性能开销
   - ✅ 修正方案：被动触发合并 + 可选网格分区

3. **武器架构选择**（4.7 章节）
   - ❌ 原方案：Phase 1 用继承，Phase 2 重构 → 浪费 50% 时间
   - ✅ 修正方案：Phase 1 直接用简化组件模式（行为函数）

4. **新增章节：数值平衡系统**（第 13 章）
   - 数值爆炸防护（硬上限 Hard Caps）
   - 冷却缩减、移动速度、敌人数量上限

5. **新增章节：边缘情况处理**（第 14 章）
   - 浏览器挂起问题（delta 时间限制）
   - 内存不足自动降级
   - FPS 过低自动降级

6. **新增章节：性能监控工具**（第 15 章）
   - 开发模式性能面板
   - Chrome DevTools 使用指南
   - 内存泄漏检测方法

### ⚠️ 使用建议

- **MVP 开发者：** 重点阅读 4.1-4.7、第 13-14 章
- **性能优化：** 重点阅读 4.1.5、第 10、15 章
- **架构设计：** 重点阅读 4.7、12.3 章节

---

## 一、游戏核心机制拆解

### 1.1 核心游戏循环

```
┌─────────────────────────────────────────────────────────┐
│                    核心游戏循环                          │
│                                                         │
│   玩家移动 → 武器自动攻击 → 敌人死亡掉落经验            │
│      ↑                                    ↓             │
│      └──────── 升级选择强化 ←─────── 捡经验升级          │
└─────────────────────────────────────────────────────────┘
```

### 1.2 核心特点

| 特性 | 说明 |
|------|------|
| **自动攻击** | 玩家只管移动，武器自己打 |
| **海量敌人** | 屏幕上数百个敌人同时存在 |
| **升级系统** | 捡经验 → 升级 → 选1/3强化 |
| **武器进化** | 武器+配件 = 进化武器 |
| **时间生存** | 撑过30分钟为胜利 |

### 1.3 数值设计框架

#### 🎯 正式版时间轴（30分钟）

```
时间轴:
0:00  - 基础敌人，少量
1:00  - 敌人数量增加
5:00  - 出现新敌人类型
10:00 - 精英怪出现 ⭐ 武器进化解锁（爽点）
15:00 - 敌人密度大幅提升
20:00 - 高级敌人解锁
25:00 - Boss预警
30:00 - 最终Boss / 胜利
```

#### ⚡ MVP 调试时间轴（10-12分钟）⭐ 推荐

**重要：** MVP 阶段使用 30 分钟时长调试效率极低，强烈推荐压缩到 10-12 分钟！

```
MVP 时间轴（10分钟）:
0:00  - 基础敌人，少量
1:00  - 敌人数量翻倍
2:00  - 新敌人类型出现
4:00  - 精英怪 + 武器进化解锁 ⭐
6:00  - 敌人密度暴增（高压）
8:00  - Boss 预警
10:00 - 最终Boss / 胜利
```

**核心节奏设计：**

VS 的核心快感来自 **"压迫感" → "强力提升" → "短暂无敌" → "新压迫感"** 的循环。

关键公式：
```
割草感 = 玩家DPS提升速率 > 敌人血量/数量提升速率
```

**推荐曲线（30分钟版本）：**
- 0-5分钟：玩家持续变强，敌人略微增加（建立信心）
- 5-10分钟：敌人增速加快，玩家开始感到压力
- **10分钟：武器进化解锁，DPS暴增，瞬间"无敌"（重要爽点）**
- 10-15分钟：新的高血量敌人出现，重新建立压力
- 15-20分钟：第二次武器进化机会
- 20-30分钟：持续的高压战斗

**MVP 曲线（10分钟版本）：**
- 0-2分钟：建立基础（玩家熟悉操作）
- 2-4分钟：快速压力提升
- **4分钟：武器进化（核心爽点验证）**
- 4-8分钟：高压战斗测试
- 8-10分钟：Boss 战

---

## 二、技术方案选择

### 2.1 框架对比

| 方案 | 优点 | 缺点 | 推荐度 |
|------|------|------|--------|
| **Phaser 3** | 功能全，性能好 | 学习曲线稍陡 | ⭐⭐⭐⭐⭐ |
| **纯Canvas** | 性能最优 | 所有系统要自己写 | ⭐⭐⭐ |

### 2.2 推荐方案：Phaser 3

**推荐理由：**
1. 内置物理引擎和对象池
2. 大量实体优化好
3. 社区资源丰富
4. AI 生成代码质量高

**引入方式：**

**方式A：快速原型（CDN）**
```html
<script src="https://cdn.jsdelivr.net/npm/phaser@3.70.0/dist/phaser.min.js"></script>
```

**方式B：正式开发（Vite + NPM）⭐推荐**
```bash
npm create vite@latest vampire-survivors -- --template vanilla
cd vampire-survivors
npm install phaser
npm run dev
```

**核心配置（必须）：**
```javascript
const config = {
    type: Phaser.WEBGL,  // ⚠️ 强制 WebGL，不要用 AUTO
    width: 1280,
    height: 720,
    physics: {
        default: 'arcade',
        arcade: {
            debug: false,
            // 启用四叉树优化碰撞检测
            useTree: true
        }
    },
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
    }
};
```

---

## 三、开发计划

### Phase 1: 最小可玩版本（3-5天）

#### 第1天: 基础框架
- [ ] 玩家移动（8方向）
- [ ] 摄像机跟随
- [ ] 无限地图（TileSprite + 代码生成草地纹理，见 [asset_usage_correction.md](asset_usage_correction.md)）

#### 第2天: 敌人系统
- [ ] 敌人生成器（波次）
- [ ] 敌人AI（追踪玩家）
- [ ] ⚠️ 敌人防重叠逻辑（轻量级推力）
- [ ] ⭐ Culling 系统（距离剔除）
- [ ] 敌人死亡 + 掉落经验

#### 第3天: 武器系统 + 反馈感（Juice）⭐ 关键
- [ ] 1个基础武器（如飞刀，使用组件化架构）
- [ ] 自动攻击逻辑
- [ ] 伤害判定
- [ ] ⭐ **伤害数字跳出（Damage Numbers）**
- [ ] ⭐ **击退效果（Knockback）**
- [ ] ⭐ **屏幕震动（Screen Shake）**
- [ ] ⭐ **敌人受伤闪白/红色反馈**

#### 第4天: 升级系统
- [ ] 经验值收集
- [ ] 升级UI（选1/3，使用 Scene 管理）
- [ ] 武器/属性强化
- [ ] 升级音效和特效

#### 第5天: 打磨
- [ ] 受伤反馈完善
- [ ] 音效对象池（避免性能问题）
- [ ] 游戏结束画面
- [ ] MVP 时长调整为 10 分钟

### Phase 2: 内容扩展（1-2周）

#### 武器扩展
- [ ] 环绕型（圣经）
- [ ] 投射型（飞刀、魔杖）
- [ ] 区域型（大蒜、圣水）
- [ ] 武器进化系统

#### 敌人扩展
- [ ] 不同移动模式
- [ ] 精英怪
- [ ] Boss

#### 角色系统
- [ ] 多角色选择
- [ ] 初始武器不同
- [ ] 被动技能不同

### Phase 3: 完善上线（1周）

- [ ] 存档系统（localStorage）
- [ ] 成就系统
- [ ] 解锁系统
- [ ] 移动端适配
- [ ] 音乐/音效完善
- [ ] 发布到 itch.io

---

## 四、关键技术实现

> **📖 独立文档：** 技术实现细节已独立成文档，详见 [vs_tech_impl.md](vs_tech_impl.md)

本章节提供快速索引，详细实现请参考独立文档。

### 4.1 性能优化（最重要！）

**核心要点：**
- ✅ 对象池（敌人、投射物、经验球、伤害数字、特效）
- ✅ 视锥剔除（Culling）
- ✅ 经验球被动合并
- ✅ BitmapText 伤害数字（性能提升 10-20 倍）

**详细实现：** [vs_tech_impl.md - 第1章](vs_tech_impl.md#1-性能优化)

---

### 4.2 碰撞检测优化

**核心要点：**
- ✅ 使用 Phaser 四叉树（config 配置）
- ✅ 音效频率限制

**详细实现：** [vs_tech_impl.md - 第2章](vs_tech_impl.md#2-碰撞检测优化)

---

### 4.3 敌人生成算法

**核心要点：**
- 圆环生成（屏幕外）
- 难度曲线
- 敌人类型解锁

**详细实现：** [vs_tech_impl.md - 第3章](vs_tech_impl.md#3-敌人生成算法)

---

### 4.4 无限地图实现

**核心要点：**
- ✅ 使用 TileSprite（性能提升 100 倍）
- ❌ 避免动态生成瓦片
- ⚠️ MVP 阶段推荐使用代码生成的草地纹理或纯色背景
- ⚠️ Kenney Tiny Dungeon 瓦片需要配合 Tilemap 系统使用（Phase 2）

**详细实现：** [vs_tech_impl.md - 第4章](vs_tech_impl.md#4-无限地图实现)
**背景纹理方案：** [asset_usage_correction.md](asset_usage_correction.md)

---

### 4.5 升级系统

**核心要点：**
- ✅ 使用 Scene 管理（UpgradeScene）
- ❌ 不要用 physics.pause()

**详细实现：** [vs_tech_impl.md - 第5章](vs_tech_impl.md#5-升级系统)

---

### 4.6 反馈感系统（Juice System）⭐ 核心爽感来源

**核心要点：**
- 伤害数字跳出
- 屏幕震动
- 击退效果
- 敌人受伤闪白
- 暴击特效

**详细实现：** [vs_tech_impl.md - 第6章](vs_tech_impl.md#6-反馈感系统juice-system)

---

### 4.7 武器架构选择 ⭐ 关键决策

**核心要点：**
- ✅ Phase 1：简化组件模式（行为函数）
- ✅ Phase 2：完整组件化架构（可选）
- ❌ 不要一开始就过度设计

**详细实现：** [vs_tech_impl.md - 第7章](vs_tech_impl.md#7-武器架构选择)

---

### 4.8 Z-Index 层级管理 ⭐ 必须实现

**核心要点：**
- Y-Sort（玩家和敌人）
- 固定层级（其他对象）
- LAYERS 常量

**详细实现：** [vs_tech_impl.md - 第8章](vs_tech_impl.md#8-z-index-层级管理)

---

### 4.9 内存泄漏防护 ⭐⭐⭐⭐⭐ 极其重要

**核心要点：**
- Scene shutdown 生命周期
- 清理事件、计时器、对象池、音效、Tweens
- 内存泄漏检测方法

**详细实现：** [vs_tech_impl.md - 第9章](vs_tech_impl.md#9-内存泄漏防护)

---

## 五、项目结构

```
vampire-survivors-clone/
├── assets/
│   ├── sprites/
│   │   ├── player.png
│   │   ├── enemies.png          # 精灵图集
│   │   ├── weapons.png
│   │   ├── effects.png
│   │   └── exp-gems.png
│   ├── audio/
│   │   ├── bgm.mp3
│   │   ├── hit.wav
│   │   ├── pickup.wav
│   │   └── levelup.wav
│   └── tilemaps/
│       └── (注意：MVP 阶段使用代码生成纹理，无需此目录)
├── src/
│   ├── main.js                  # 入口 + Phaser配置
│   ├── scenes/
│   │   ├── BootScene.js         # 加载资源
│   │   ├── MenuScene.js         # 主菜单
│   │   ├── GameScene.js         # 主游戏逻辑
│   │   └── GameOverScene.js     # 结算画面
│   ├── entities/
│   │   ├── Player.js            # 玩家类
│   │   ├── Enemy.js             # 敌人基类
│   │   └── ExpGem.js            # 经验宝石
│   ├── weapons/
│   │   ├── Weapon.js            # 武器基类
│   │   ├── KnifeWeapon.js       # 飞刀
│   │   ├── WhipWeapon.js        # 鞭子
│   │   ├── GarlicWeapon.js      # 大蒜（环绕）
│   │   └── BibleWeapon.js       # 圣经（旋转）
│   ├── systems/
│   │   ├── WaveSpawner.js       # 波次生成
│   │   ├── UpgradeSystem.js     # 升级系统
│   │   ├── ObjectPool.js        # 对象池管理器
│   │   ├── InfiniteMap.js       # 无限地图
│   │   ├── JuiceSystem.js       # 反馈感系统 ⭐ 新增
│   │   └── MemoryMonitor.js     # 内存监控（开发用）
│   ├── components/              # 武器组件化 ⭐ 新增（Phase 2）
│   │   ├── emitters/
│   │   │   ├── ProjectileEmitter.js
│   │   │   └── ArcEmitter.js
│   │   └── patterns/
│   │       ├── HomingPattern.js
│   │       └── AreaPattern.js
│   └── ui/
│       ├── HUD.js               # 血量、时间、等级
│       ├── LevelUpUI.js         # 升级选择界面
│       └── DamageNumbers.js     # 伤害数字系统
├── index.html                   # 入口HTML
├── style.css                    # 样式
└── package.json
```

---

## 六、美术资源方案

> **📖 素材使用指南：** 详细的下载和使用教程请参考 [asset_guide.md](asset_guide.md)
>
> ⚠️ **重要提示：** 如果你下载了 Kenney Tiny Dungeon，请务必阅读 [asset_usage_correction.md](asset_usage_correction.md)
> 该素材包的瓦片不适合直接用作 TileSprite 背景！

### 方案A：SDXL + 后处理（适用于 UI/特效）

```
工作流程:
SDXL + 像素LoRA 生成 → Python后处理 → 精灵图集
```

**⚠️ 适用范围：**
- ✅ 静态资源：UI 图标、背景、特效
- ❌ 不推荐：角色动画帧（AI 容易产生不一致的像素密度）

**后处理脚本：**
```python
from PIL import Image
import numpy as np

def clean_pixel_art(img_path, target_size=32, max_colors=16):
    """清理AI生成的像素画"""
    img = Image.open(img_path)
    
    # 1. 缩小到目标尺寸（最近邻插值保持像素感）
    img = img.resize((target_size, target_size), Image.NEAREST)
    
    # 2. 减少颜色数量（量化）
    img = img.quantize(colors=max_colors)
    
    # 3. 转回RGBA处理透明度
    img = img.convert("RGBA")
    
    # 4. 移除背景（简单方式：去除最常见颜色）
    # 或使用 rembg 库
    
    return img

def create_spritesheet(images, cols=4):
    """将多张图片合并为精灵图集"""
    if not images:
        return None
    
    w, h = images[0].size
    rows = (len(images) + cols - 1) // cols
    
    sheet = Image.new('RGBA', (w * cols, h * rows), (0, 0, 0, 0))
    
    for i, img in enumerate(images):
        x = (i % cols) * w
        y = (i // cols) * h
        sheet.paste(img, (x, y))
    
    return sheet
```

### 方案B：免费素材（⭐ 推荐用于角色动画）

| 来源 | 说明 | 推荐资源包 |
|------|------|----------|
| itch.io | 大量免费像素素材 | [Tiny Dungeon](https://itch.io/game-assets/free/tag-pixel-art) 系列 |
| OpenGameArt | CC协议素材 | 搜索 "top-down pixel" |
| Kenney | 高质量免费素材 | [Roguelike Pack](https://kenney.nl/assets) |

**⚠️ Kenney Tiny Dungeon 素材使用说明：**

**重要发现：** `kenney_tiny-dungeon/Tiles/` 目录包含的是 **132 个独立的 16x16 瓦片**（石头、地板、墙壁等），不是可无缝平铺的背景纹理！

**正确用途：**
- ✅ **Tilemap 系统**：使用 Phaser Tilemap + Tiled 编辑器构建关卡地图（Phase 2）
- ✅ **角色和敌人精灵**：从 `Tilemap/tilemap.png` 图集中提取
- ✅ **装饰物**：宝箱、石头、火把等独立元素
- ❌ **不适合 TileSprite 无限背景**：直接平铺会看到明显的重复图案

**MVP 阶段背景方案（推荐）：**
- **方案 A**：纯色背景（30秒，最简单）
- **方案 B**：代码生成草地纹理（5分钟，⭐ 推荐）
- **方案 C**：使用 Tilemap 系统（Phase 2，复杂但精美）

详细代码和实现请参考 → [asset_usage_correction.md](asset_usage_correction.md)

**推荐组合方案（修订版）：**
- 角色和敌人：Kenney Tiny Dungeon 精灵（从图集提取）
- 无限地图背景：代码生成草地纹理（方案 B）或纯色背景
- UI/图标：AI 生成（SDXL + 后处理）
- 特效：AI 生成 + Photoshop 调整
- 关卡地图（Phase 2）：Kenney Tiny Dungeon + Tilemap 系统

### 方案C：开发阶段占位符

```javascript
// 用纯色方块快速原型
createPlaceholders() {
    // 玩家 - 绿色方块
    this.player = this.add.rectangle(400, 300, 32, 32, 0x00ff00);
    
    // 敌人 - 红色方块
    this.enemy = this.add.rectangle(100, 100, 24, 24, 0xff0000);
    
    // 经验 - 蓝色小方块
    this.gem = this.add.rectangle(200, 200, 8, 8, 0x00ffff);
}
```

---

## 七、发布流程

### 7.1 本地测试

```bash
# 使用 Python 快速启动本地服务器
python -m http.server 8080

# 或使用 Node.js
npx serve .
```

### 7.2 发布到 itch.io

1. 将项目打包为 ZIP
2. 在 itch.io 创建新项目
3. 选择 "HTML" 类型
4. 上传 ZIP 文件
5. 设置嵌入尺寸（推荐 960x540 或 1280x720）

### 7.3 后续运营

```
免费网页版 (itch.io)
      ↓
  积累口碑和玩家反馈
      ↓
  Steam 早期体验 ($2.99-$4.99)
      ↓
  正式版 + DLC + 多平台
```

---

## 八、参考资源

### 游戏参考
- [Vampire Survivors (itch.io)](https://poncle.itch.io/vampire-survivors) - 原版免费Demo
- [Brotato](https://store.steampowered.com/app/1942280/Brotato/) - 类似玩法
- [20 Minutes Till Dawn](https://store.steampowered.com/app/1966900/20_Minutes_Till_Dawn/) - 类似玩法

### 技术文档
- [Phaser 3 官方文档](https://phaser.io/docs)
- [Phaser 3 示例](https://phaser.io/examples)

### 教程
- [Make a Vampire Survivors Clone (YouTube)](https://www.youtube.com/results?search_query=vampire+survivors+tutorial+phaser)
- [Phaser 3 对象池教程](https://phaser.io/examples/v3/view/game-objects/group/create-pool)

---

## 九、开发检查清单

### MVP 阶段

**核心玩法：**
- [ ] 玩家移动（WASD/方向键）
- [ ] 摄像机跟随
- [ ] 敌人生成和追踪
- [ ] 至少1种武器自动攻击
- [ ] 敌人受伤和死亡
- [ ] 经验掉落和拾取
- [ ] 升级选择界面（使用 Scene 管理）
- [ ] 基础UI（血量、时间、等级）
- [ ] 游戏结束条件

**⭐ 性能优化（必须实现）：**
- [ ] 强制 WebGL 模式
- [ ] TileSprite 无限地图
- [ ] 对象池（敌人 + 投射物 + 经验球 + **伤害数字** + 特效）
- [ ] Culling 系统（视锥剔除）
- [ ] 敌人防重叠（轻量级推力）
- [ ] 四叉树碰撞检测（config 配置）
- [ ] **内存泄漏防护（Scene shutdown 清理）**

**⭐ 反馈感系统（必须实现）：**
- [ ] 伤害数字跳出（使用对象池）
- [ ] 击退效果
- [ ] 屏幕震动
- [ ] 敌人受伤闪白反馈
- [ ] 暴击特效
- [ ] 敌人死亡动画

**⭐ 层级管理（必须实现）：**
- [ ] 定义 LAYERS 常量
- [ ] 玩家和敌人使用 Y-Sort
- [ ] 其他对象使用固定层级

### 完善阶段
- [ ] 3-5种武器（**推荐使用组件化架构重构**）
- [ ] 3-5种敌人
- [ ] 武器升级系统
- [ ] 被动道具系统
- [ ] 武器进化
- [ ] 多角色
- [ ] 音效和背景音乐（使用音效对象池）
- [ ] 存档系统（localStorage）
- [ ] **30分钟正式模式（MVP 是 10 分钟）**

### 发布阶段
- [ ] 移动端适配（触控）
- [ ] 性能优化
- [ ] Bug修复
- [ ] 成就系统
- [ ] 解锁系统
- [ ] 多语言（可选）

---

## 十、性能优化总结

### 10.1 必须实现的优化（优先级：⭐⭐⭐⭐⭐）

| 优化项 | 原因 | 性能提升 | 实现难度 |
|--------|------|---------|---------|
| **强制 WebGL 模式** | Canvas 2D 处理大量 Sprite 性能极差 | 300% | 极低（改 config） |
| **TileSprite 地图** | 避免创建数百个 Image 对象 | 10000% | 低（15 行代码） |
| **对象池** | 避免频繁 GC | 500% | 中（需要重构对象生命周期） |
| **Culling 剔除** | 避免更新屏幕外的敌人 | 200% | 低（距离判断） |

### 10.2 推荐实现的优化（优先级：⭐⭐⭐⭐）

| 优化项 | 原因 | 性能提升 | 实现难度 |
|--------|------|---------|---------|
| **经验球合并** | 防止数千个经验球导致卡顿 | 150% | 中 |
| **音效对象池** | 避免创建大量音频实例 | 50% | 低 |
| **敌人轻量级分离** | 避免全量碰撞检测 (O(n²)) | 100% | 中 |
| **四叉树碰撞** | 优化投射物碰撞检测 | 300% | 极低（config 开启） |
| **伤害数字对象池** | 频繁创建 Text 对象严重影响性能 | 200% | 低 |
| **Y-Sort 层级管理** | 避免视觉错乱，提升沉浸感 | N/A | 低 |

### 10.3 性能检查清单

在开发过程中，定期检查以下指标：

```javascript
// 在 GameScene 中添加性能监控
class GameScene extends Phaser.Scene {
    create() {
        // 开启 FPS 显示（开发阶段）
        this.fpsText = this.add.text(10, 10, '', {
            fontSize: '16px',
            color: '#00ff00'
        }).setScrollFactor(0).setDepth(1000);
    }

    update() {
        // 显示性能指标
        const fps = Math.round(this.game.loop.actualFps);
        const enemyCount = this.enemies.countActive();
        const bulletCount = this.bullets.countActive();

        this.fpsText.setText([
            `FPS: ${fps}`,
            `Enemies: ${enemyCount}`,
            `Bullets: ${bulletCount}`,
            `Draw Calls: ${this.renderer.drawCount}` // WebGL 专用
        ]);

        // ⚠️ 性能告警
        if (fps < 50) {
            console.warn('⚠️ 性能警告：FPS 低于 50');
        }
    }
}
```

**目标指标：**
- FPS: 稳定 60（桌面）/ 30+（移动端）
- 同屏敌人: 300-500
- Draw Calls: < 100
- 内存: < 300MB

### 10.4 常见性能陷阱

| ❌ 错误做法 | ✅ 正确做法 |
|-----------|-----------|
| 每帧创建新对象 | 使用对象池复用 |
| 动态生成地图瓦片 | TileSprite 平铺 |
| 全量碰撞检测 (O(n²)) | 四叉树 + 距离剔除 |
| `physics.pause()` 暂停游戏 | Scene 管理 |
| 每次伤害播放新音效 | 音效对象池 + 频率限制 |
| 所有敌人都运行 update() | Culling 剔除远距离敌人 |
| `enemies.forEach(e => e.destroy())` | 对象池 `killAndHide()` |

### 10.5 快速性能验证

在开始正式开发前，先实现一个性能测试场景：

```javascript
class PerformanceTestScene extends Phaser.Scene {
    create() {
        // 测试：500 个敌人 + TileSprite 背景
        this.bg = this.add.tileSprite(0, 0, 2560, 1440, 'grass').setScrollFactor(0);

        this.enemies = this.add.group({
            classType: Phaser.Physics.Arcade.Sprite,
            maxSize: 500,
            runChildUpdate: true
        });

        // 生成 500 个敌人
        for (let i = 0; i < 500; i++) {
            const x = Phaser.Math.Between(0, 2560);
            const y = Phaser.Math.Between(0, 1440);
            const enemy = this.enemies.create(x, y, 'enemy');
            enemy.setVelocity(
                Phaser.Math.Between(-100, 100),
                Phaser.Math.Between(-100, 100)
            );
        }

        // FPS 显示
        this.fpsText = this.add.text(10, 10, '', { fontSize: '24px' });
    }

    update() {
        const fps = Math.round(this.game.loop.actualFps);
        this.fpsText.setText(`FPS: ${fps}`);

        // ✅ 如果 FPS 稳定在 55+ 说明基础性能 OK
        // ❌ 如果低于 30 说明配置有问题，需要检查
    }
}
```

**通过标准：**
- 500 敌人 + TileSprite：FPS ≥ 55
- 如果达不到，检查：
  1. 是否强制 WebGL？
  2. 是否开启四叉树？
  3. 浏览器硬件加速是否开启？

---

## 十一、开发路线图（修订版）

### 🚀 阶段 0：技术验证（1 天）

**目标：确保核心性能达标**

```bash
# 创建项目
npm create vite@latest vampire-survivors -- --template vanilla
cd vampire-survivors
npm install phaser
```

**验证清单：**
- [ ] 配置 WebGL + 四叉树
- [ ] TileSprite 无限地图测试
- [ ] 500 敌人性能测试（FPS ≥ 55）
- [ ] 对象池基础实现

**如果性能测试通过 → 进入阶段 1，否则排查问题**

### 📦 阶段 1：MVP（3-5 天）

按照原 Phase 1 计划，但强制实现性能优化：
- 必须使用 TileSprite
- 必须使用对象池
- 必须实现 Culling

### 🎮 阶段 2-3：内容扩展 + 发布

按照原 Phase 2-3 计划。

---

## 十二、容易忽视的关键问题 ⚠️ 必读

### 12.1 MVP 时长设置

❌ **常见错误：** 直接使用 30 分钟时长开发 MVP

✅ **正确做法：** MVP 阶段使用 **10-12 分钟**，调试效率提升 3 倍

**原因：**
- 30 分钟调试一次太慢，无法快速验证数值曲线
- 10 分钟可以快速测试完整游戏循环
- 正式版本再恢复 30 分钟模式

### 12.2 反馈感系统优先级

❌ **常见错误：** 把反馈感放在 Phase 1 最后或 Phase 2

✅ **正确做法：** Phase 1 第 3 天就实现伤害数字、击退、屏幕震动

**原因：**
- 割草游戏的爽感 **50% 来自反馈感**，不是数值
- 没有反馈感，即使数值完美也感觉"不爽"
- 早期实现可以持续调优

### 12.3 武器架构选择

❌ **常见错误：** 一开始就用复杂的组件化架构

✅ **正确做法：**
- **Phase 1（MVP）：** 简单继承，快速验证
- **Phase 2（扩展）：** 重构为组件化架构

**原因：**
- MVP 只需 1-2 种武器，继承足够
- 当武器达到 5+ 种时，重构为组件化
- 过早优化会拖慢开发速度

### 12.4 对象池覆盖范围

❌ **常见错误：** 只对敌人和子弹使用对象池

✅ **正确做法：** 对以下**所有**频繁创建的对象使用对象池：
- ✅ 敌人
- ✅ 子弹/投射物
- ✅ 经验球
- ✅ **伤害数字**（极易被忽视！）
- ✅ **粒子特效**
- ✅ **音效实例**

**性能影响：**
- 不用对象池的伤害数字：每秒创建 100+ Text 对象 → FPS 降至 20
- 使用对象池：FPS 稳定 60

### 12.5 内存泄漏防护

❌ **常见错误：** 忽视 Scene shutdown 生命周期

✅ **正确做法：** 必须在 `shutdown()` 中清理：
```javascript
shutdown() {
    this.events.off();           // 事件
    this.time.removeAllEvents(); // 计时器
    this.pools.clear(true);      // 对象池
    this.sound.stopAll();        // 音效
    this.tweens.killAll();       // 动画
}
```

**测试方法：**
- 重启游戏 10 次，内存应该呈锯齿状（不是持续上升）

### 12.6 层级管理（Z-Index）

❌ **常见错误：** 依赖创建顺序，导致敌人走到树上

✅ **正确做法：**
- 定义 LAYERS 常量
- 玩家和敌人使用 Y-Sort
- 其他对象使用固定层级

---

## 十三、数值平衡系统 ⚠️ 必读（新增章节）

### 13.1 数值爆炸的危险

割草游戏的数值设计有个致命陷阱：**指数增长失控**。

**常见错误示例：**
```javascript
// ❌ 错误：无上限的百分比叠加
player.cooldownReduction += 0.1; // 每次升级 +10%
// 第 10 次升级：冷却缩减 = 100% → 攻击间隔 = 0 → 游戏崩溃
```

### 13.2 数值硬上限（Hard Caps）⭐ 必须实现

```javascript
class Player {
    constructor() {
        this.baseDamage = 10;
        this.damageMult = 1.0;

        this.baseCooldown = 1000; // 1 秒
        this.cooldownReduction = 0; // 冷却缩减（0-1）

        this.baseSpeed = 200;
        this.speedMult = 1.0;
    }

    // ✅ 正确：带硬上限的冷却计算
    getCooldown(weaponBaseCooldown) {
        // 硬上限：冷却缩减最多 90%
        const actualReduction = Math.min(this.cooldownReduction, 0.90);
        const finalCooldown = weaponBaseCooldown * (1 - actualReduction);

        // 硬下限：不能低于一帧（16.67ms @ 60fps）
        return Math.max(finalCooldown, 16.67);
    }

    // ✅ 正确：带硬上限的移动速度
    getSpeed() {
        const finalSpeed = this.baseSpeed * this.speedMult;

        // 硬上限：最大速度 500
        return Math.min(finalSpeed, 500);
    }

    // ✅ 正确：带硬上限的伤害
    getDamage() {
        const finalDamage = this.baseDamage * this.damageMult;

        // 软上限：超过 1000 后收益递减
        if (finalDamage > 1000) {
            return 1000 + Math.sqrt(finalDamage - 1000) * 10;
        }
        return finalDamage;
    }
}
```

### 13.3 敌人数量硬上限

```javascript
class WaveSpawner {
    constructor(scene) {
        this.scene = scene;
        this.timer = 0;
        this.difficulty = 1;
        this.MAX_ENEMIES = 500; // ⚠️ 硬上限：绝对不能超过
    }

    update(delta) {
        this.timer += delta;
        this.difficulty = 1 + Math.floor(this.timer / 30000) * 0.5;

        // ✅ 检查硬上限
        if (this.scene.enemies.countActive() >= this.MAX_ENEMIES) {
            return; // 不再生成
        }

        const spawnRate = 0.5 / this.difficulty;
        if (Math.random() < spawnRate) {
            this.spawnEnemy();
        }
    }
}
```

### 13.4 数值平衡检查清单

在实现升级系统时，务必检查：

- [ ] **冷却缩减** 是否有上限（推荐 90%）？
- [ ] **攻击速度** 是否有下限（推荐 16.67ms）？
- [ ] **移动速度** 是否有上限（推荐 500）？
- [ ] **敌人数量** 是否有硬上限（推荐 500）？
- [ ] **经验球数量** 是否有硬上限（推荐 200）？
- [ ] **投射物穿透** 是否有上限（推荐 10）？
- [ ] **范围伤害** 是否有半径上限（推荐 500px）？

---

## 十四、边缘情况处理 ⚠️ 必读（新增章节）

### 14.1 浏览器挂起问题 ⭐⭐⭐⭐⭐ 极其重要

**问题描述：**

网页游戏有个致命特性：
- 用户切换标签页时，`requestAnimationFrame` 暂停
- 但 `Date.now()` 和 `performance.now()` 继续运行
- 用户回来后，`delta` 时间变得巨大（几秒甚至几分钟）

**崩溃示例：**

```javascript
// ❌ 错误：未限制 delta
class WaveSpawner {
    update(delta) {
        this.timer += delta; // 如果 delta = 60000ms（1 分钟）

        const spawnCount = delta / 100; // 生成 600 个敌人！
        for (let i = 0; i < spawnCount; i++) {
            this.spawnEnemy(); // 💥 游戏崩溃
        }
    }
}
```

**✅ 正确方案：限制 delta 上限**

```javascript
class GameScene extends Phaser.Scene {
    update(time, delta) {
        // ⚠️ 关键：限制 delta 最大值
        const safeDelta = Math.min(delta, 100); // 最多当作 0.1 秒

        // 使用 safeDelta 而不是 delta
        this.waveSpawner.update(safeDelta);
        this.weapons.forEach(w => w.update(time, this, this.player));

        // 对于累计时间，使用真实 delta
        this.gameTime += safeDelta;
    }
}
```

### 14.2 内存不足处理

```javascript
class GameScene extends Phaser.Scene {
    create() {
        // 监听内存警告（仅部分浏览器支持）
        if (performance.memory) {
            this.time.addEvent({
                delay: 5000,
                callback: this.checkMemory,
                callbackScope: this,
                loop: true
            });
        }
    }

    checkMemory() {
        if (!performance.memory) return;

        const used = performance.memory.usedJSHeapSize / 1048576; // MB

        if (used > 800) {
            console.warn('⚠️ 内存使用过高，降低画质');

            // 降级措施
            this.maxEnemies = Math.floor(this.maxEnemies * 0.7); // 减少敌人
            this.maxGems = Math.floor(this.maxGems * 0.7); // 减少经验球

            // 清理粒子特效
            if (this.particlePool) {
                this.particlePool.emitters.forEach(e => e.stop());
            }
        }
    }
}
```

### 14.3 FPS 过低自动降级

```javascript
class GameScene extends Phaser.Scene {
    create() {
        this.lowFpsCount = 0;
        this.qualityLevel = 3; // 3=高, 2=中, 1=低
    }

    update() {
        const fps = Math.round(this.game.loop.actualFps);

        // FPS 低于 30 持续 5 秒
        if (fps < 30) {
            this.lowFpsCount++;

            if (this.lowFpsCount > 300) { // 5 秒 @ 60fps
                this.downgradequality();
                this.lowFpsCount = 0;
            }
        } else {
            this.lowFpsCount = 0;
        }
    }

    downgradeQuality() {
        if (this.qualityLevel <= 1) return;

        this.qualityLevel--;
        console.warn(`⚠️ FPS 过低，降低画质至 ${this.qualityLevel}`);

        switch (this.qualityLevel) {
            case 2: // 中画质
                this.maxEnemies = 300;
                this.cameras.main.setRoundPixels(true); // 关闭抗锯齿
                break;
            case 1: // 低画质
                this.maxEnemies = 150;
                this.tweens.killAll(); // 关闭所有动画
                if (this.particlePool) {
                    this.particlePool.emitters.length = 0; // 停用粒子
                }
                break;
        }
    }
}
```

### 14.4 边缘情况检查清单

- [ ] **Delta 时间限制**：是否限制 `delta` 最大值（100ms）？
- [ ] **内存监控**：是否在内存过高时降级？
- [ ] **FPS 监控**：是否在 FPS 过低时自动降级？
- [ ] **敌人数量保护**：是否防止一帧内生成大量敌人？
- [ ] **除零保护**：所有除法是否检查分母非零？
- [ ] **空指针保护**：访问对象前是否检查存在性？

---

## 十五、性能监控工具 ⭐ 新增章节

### 15.1 开发模式性能面板

```javascript
class PerformancePanel {
    constructor(scene) {
        this.scene = scene;

        // 创建面板背景
        this.panel = scene.add.rectangle(10, 10, 250, 180, 0x000000, 0.7)
            .setOrigin(0, 0)
            .setScrollFactor(0)
            .setDepth(10000);

        // 创建文本
        this.text = scene.add.text(15, 15, '', {
            fontSize: '12px',
            color: '#00ff00',
            fontFamily: 'monospace'
        }).setScrollFactor(0).setDepth(10001);

        // 性能数据
        this.frameCount = 0;
        this.lastFpsUpdate = 0;
        this.avgFps = 60;

        // 定时更新
        scene.time.addEvent({
            delay: 100,
            callback: this.update,
            callbackScope: this,
            loop: true
        });
    }

    update() {
        const scene = this.scene;
        const fps = Math.round(this.scene.game.loop.actualFps);

        // 计算平均 FPS
        this.avgFps = this.avgFps * 0.9 + fps * 0.1;

        // 内存使用
        let memoryText = 'N/A';
        if (performance.memory) {
            const used = (performance.memory.usedJSHeapSize / 1048576).toFixed(1);
            const total = (performance.memory.totalJSHeapSize / 1048576).toFixed(1);
            memoryText = `${used}MB / ${total}MB`;
        }

        // 对象统计
        const enemyCount = scene.enemies ? scene.enemies.countActive() : 0;
        const bulletCount = scene.bullets ? scene.bullets.countActive() : 0;
        const gemCount = scene.gems ? scene.gems.countActive() : 0;

        // Draw Calls (仅 WebGL)
        const drawCalls = scene.renderer.drawCount || 'N/A';

        // 游戏时间
        const gameTime = scene.gameTime ? (scene.gameTime / 1000).toFixed(1) : '0.0';

        // 组装文本
        const lines = [
            `FPS: ${fps} (Avg: ${this.avgFps.toFixed(1)})`,
            `Memory: ${memoryText}`,
            `Draw Calls: ${drawCalls}`,
            `---`,
            `Enemies: ${enemyCount}`,
            `Bullets: ${bulletCount}`,
            `Gems: ${gemCount}`,
            `---`,
            `Game Time: ${gameTime}s`
        ];

        // 性能告警（红色）
        if (fps < 30) {
            this.text.setColor('#ff0000');
        } else if (fps < 50) {
            this.text.setColor('#ffff00');
        } else {
            this.text.setColor('#00ff00');
        }

        this.text.setText(lines.join('\n'));
    }

    destroy() {
        this.panel.destroy();
        this.text.destroy();
    }
}

// === 使用方式 ===
class GameScene extends Phaser.Scene {
    create() {
        // 仅开发模式启用
        const DEBUG_MODE = true; // 或从配置读取

        if (DEBUG_MODE) {
            this.perfPanel = new PerformancePanel(this);
        }
    }
}
```

### 15.2 Chrome DevTools 性能分析

**步骤：**

1. **打开 DevTools** → `Performance` 标签
2. **开始录制** → 玩游戏 30 秒 → 停止
3. **查看关键指标：**
   - **FPS**：Main 线程的帧率图（绿色条）
   - **Scripting（黄色）**：JS 执行时间
   - **Rendering（紫色）**：渲染时间
   - **GC（灰色）**：垃圾回收

**优化目标：**
- ✅ 每帧 < 16.67ms（60 FPS）
- ✅ GC 尖刺 < 50ms
- ✅ Scripting < 10ms/帧
- ⚠️ 如果 Rendering > 10ms → 减少 Draw Calls

### 15.3 内存泄漏检测

**步骤：**

1. **打开 DevTools** → `Memory` 标签
2. **选择 Heap snapshot**
3. **操作流程：**
   - 拍快照 1 → 玩游戏 1 分钟 → 死亡 → 重启
   - 拍快照 2 → 再玩 1 分钟 → 死亡 → 重启
   - 拍快照 3
4. **对比快照 1 和 3：**
   - ✅ 正常：内存大小相近（± 10%）
   - ❌ 泄漏：快照 3 > 快照 1 > 50%

**常见泄漏对象：**
- `Detached HTMLDivElement` → UI 未销毁
- `Scene` 对象 → Scene 未正确 shutdown
- `TimerEvent` → 计时器未清理
- `TweenChain` → Tween 动画未停止

---

*文档版本: 4.0*
*最后更新: 2025年1月*
*基于社区反馈和技术审查的完整修订版*
*新增内容：数值平衡系统、边缘情况处理、性能监控工具、BitmapText 伤害数字、简化武器架构*
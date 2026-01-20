# Vampire Survivors Clone

一个使用 Phaser 3 开发的 Vampire Survivors 克隆版游戏。

## 🎮 当前实现功能

### Phase 1 - MVP（已完成）

- ✅ 玩家移动（WASD/方向键）
- ✅ 摄像机跟随
- ✅ 无限地图系统（TileSprite + 代码生成草地纹理）
- ✅ 敌人生成和追踪 AI
- ✅ 敌人防重叠逻辑
- ✅ 对象池系统（敌人、投射物、经验球、伤害数字）
- ✅ 视锥剔除（Culling）
- ✅ 基础武器系统（飞刀）
- ✅ 经验值和升级系统
- ✅ 反馈感系统：
  - 伤害数字跳出
  - 击退效果
  - 屏幕震动
  - 敌人受伤闪白
- ✅ HUD 界面（血量、经验、时间、击杀数）
- ✅ 升级选择界面
- ✅ 游戏结束画面
- ✅ 性能优化（WebGL、四叉树碰撞检测）

### 待实现功能

- ⏳ 更多武器类型（环绕型、区域型）
- ⏳ 武器升级和进化系统
- ⏳ 更多敌人类型
- ⏳ 音效和背景音乐
- ⏳ 粒子特效
- ⏳ 成就系统
- ⏳ 存档系统

## 🚀 快速开始

### 安装依赖

```bash
npm install
```

### 启动开发服务器

```bash
npm run dev
```

然后在浏览器中打开 [http://localhost:5173/](http://localhost:5173/)

### 构建生产版本

```bash
npm run build
```

## 🎯 游戏玩法

- **移动**：WASD 或方向键
- **目标**：存活 10 分钟（MVP 模式）
- **升级**：拾取经验球升级，选择强化选项
- **武器**：自动攻击最近的敌人

## 📊 性能指标

- FPS: 稳定 60
- 同屏敌人: 最多 500
- 视锥剔除距离: 1200px
- 对象池管理: 所有频繁创建的对象
- WebGL 渲染 + 四叉树碰撞检测

## 🛠 技术栈

- **引擎**: Phaser 3.70.0
- **构建工具**: Vite 5.0.8
- **语言**: JavaScript (ES6 模块)

## 📁 项目结构

```
src/
├── scenes/          # 游戏场景
│   ├── BootScene.js
│   ├── MenuScene.js
│   ├── GameScene.js
│   ├── UpgradeScene.js
│   └── GameOverScene.js
├── entities/        # 游戏实体
│   └── Player.js
├── weapons/         # 武器系统
│   ├── Weapon.js
│   └── KnifeWeapon.js
├── systems/         # 游戏系统
│   ├── InfiniteMap.js
│   ├── WaveSpawner.js
│   ├── ObjectPool.js
│   └── JuiceSystem.js
├── ui/              # UI 组件
│   └── HUD.js
├── constants.js     # 游戏常量
└── main.js          # 入口文件
```

## 📖 开发文档

详细的开发计划和技术实现请参考：

- [开发计划](vs_dev_plan.md)
- [技术实现](vs_tech_impl.md)
- [素材使用指南](asset_usage_correction.md)
- [美术资源集成说明](SPRITE_INTEGRATION.md)
- [精灵图帧数分析与修复](SPRITE_FRAME_ANALYSIS.md) ⭐ 新增

## 🎨 美术资源

**已使用实际像素美术资源：**

- ✅ **玩家**：Soldier 角色（100x100 精灵图集）
  - 待机、行走、攻击、受伤、死亡动画
  - 支持左右翻转

- ✅ **敌人**：Orc 兽人（100x100 精灵图集）
  - 完整动画系统
  - 受伤闪白 + 死亡动画

- ✅ **投射物**：箭矢（32x32）
  - 自动旋转朝向目标

- ✅ **经验球**：青色宝石（16x16）
  - 掉落弹跳效果

**素材来源：** Tiny RPG Character Asset Pack

详细信息请查看 [SPRITE_INTEGRATION.md](SPRITE_INTEGRATION.md)

## 🐛 已知问题

暂无

## 📝 更新日志

### v0.1.0 (当前版本)

- 初始 MVP 版本
- 实现基础游戏循环
- 完成性能优化基础设施

## 📜 许可证

MIT

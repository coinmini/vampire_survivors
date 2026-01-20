# 🎨 美术资源集成完成

## ✅ 已集成的精灵资源

### 1. 玩家角色（Soldier）

**素材来源：** `Tiny_RPG_Character_Asset/Characters(100x100)/Soldier/Soldier/Soldier.png`

**精灵图规格：**
- 图片尺寸：900x700 (9列 x 7行)
- 每帧：100x100 像素

**精灵图布局（实际帧数分析）：**
> ⚠️ **重要**: 精灵图虽然是 9x7 网格，但每行有效帧数不同，很多格子是空白的！详见 [SPRITE_FRAME_ANALYSIS.md](SPRITE_FRAME_ANALYSIS.md)

- 第 1 行 (0-5)：Idle 待机动画（**6帧**）
- 第 2 行 (9-16)：Walk 行走动画（**8帧**）
- 第 3 行 (18-23)：Attack 攻击动画（6帧）
- 第 4 行 (27-32)：Attack2 攻击动画2（6帧）
- 第 5 行 (36-44)：Attack3 攻击动画3（9帧）
- 第 6 行 (45-48)：Hurt 受伤动画（**4帧**）
- 第 7 行 (54-57)：Death 死亡动画（**4帧**）

**已实现动画：**
- ✅ `player_idle` (帧 0-5, 6帧) - 待机循环
- ✅ `player_walk` (帧 9-16, 8帧) - 行走循环
- ✅ `player_attack` (帧 18-23, 6帧) - 攻击（预留）
- ✅ `player_hurt` (帧 45-48, 4帧) - 受伤反馈
- ✅ `player_death` (帧 54-57, 4帧) - 死亡（预留）

**游戏中表现：**
- 缩放至 2.4 倍（240x240 像素）- 清晰可见
- 支持左右翻转（根据移动方向）
- 自动切换待机/行走动画
- 受伤时播放红色闪烁 + Hurt 动画

---

### 2. 敌人角色（Orc）

**素材来源：** `Tiny_RPG_Character_Asset/Characters(100x100)/Orc/Orc/Orc.png`

**精灵图规格：**
- 图片尺寸：800x600 (8列 x 6行)
- 每帧：100x100 像素

**精灵图布局（实际帧数分析）：**
> ⚠️ **重要**: 精灵图虽然是 8x6 网格，但每行有效帧数不同，很多格子是空白的！详见 [SPRITE_FRAME_ANALYSIS.md](SPRITE_FRAME_ANALYSIS.md)

- 第 1 行 (0-5)：Idle 待机动画（**6帧**）
- 第 2 行 (8-15)：Walk 行走动画（**8帧**）
- 第 3 行 (16-21)：Attack 攻击动画（6帧）
- 第 4 行 (24-29)：Attack2 攻击动画2（6帧）
- 第 5 行 (32-35)：Hurt 受伤动画（**4帧**）
- 第 6 行 (40-43)：Death 死亡动画（**4帧**）

**已实现动画：**
- ✅ `orc_idle` (帧 0-5, 6帧) - 待机循环
- ✅ `orc_walk` (帧 8-15, 8帧) - 追踪玩家时播放
- ✅ `orc_attack` (帧 16-21, 6帧) - 攻击（预留）
- ✅ `orc_hurt` (帧 32-35, 4帧) - 受伤反馈
- ✅ `orc_death` (帧 40-43, 4帧) - 死亡动画

**游戏中表现：**
- 缩放至 2.4 倍（240x240 像素）- 与玩家同样大小
- 支持左右翻转（根据追踪方向）
- 默认播放 Walk 动画
- 受伤时：闪白 + Hurt 动画（200ms）→ 恢复 Walk
- 死亡时：播放 Death 动画 → 回收到对象池

---

### 3. 投射物（箭矢）

**素材来源：** `Tiny_RPG_Character_Asset/Characters(100x100)/Soldier/Arrow(projectile)/Arrow01(32x32).png`

**规格：**
- 原始尺寸：32x32 像素
- 游戏中缩放：5.4 倍（172x172 像素）- 清晰可见

**游戏中表现：**
- 自动旋转朝向目标
- 物理碰撞体：20x8 像素
- 支持穿透属性（pierce）

---

### 4. 经验球（宝石）

**素材来源：** 代码生成（Python PIL）

**规格：**
- 原始尺寸：16x16 像素
- 游戏中缩放：4.5 倍（72x72 像素）- 清晰可见
- 样式：青色菱形宝石 + 高光

**游戏中表现：**
- 掉落时轻微弹跳动画
- 磁铁吸引效果（距离 150px）
- 自动拾取范围（50px）

---

## 🎮 动画系统架构

### 动画定义位置
[BootScene.js](src/scenes/BootScene.js) - `createPlayerAnimations()` 和 `createOrcAnimations()`

### 动画播放逻辑

**玩家 ([Player.js](src/entities/Player.js)):**
```javascript
// 移动时 - 只在动画不匹配时切换
if (this.sprite.anims.currentAnim?.key !== 'player_walk') {
    this.sprite.play('player_walk');
}

// 静止时 - 只在动画不匹配时切换
if (this.sprite.anims.currentAnim?.key !== 'player_idle') {
    this.sprite.play('player_idle');
}

// 受伤时 - 强制播放
sprite.play('player_hurt', true);
```

**敌人 ([WaveSpawner.js](src/systems/WaveSpawner.js) + [JuiceSystem.js](src/systems/JuiceSystem.js)):**
```javascript
// 初始化时 - 只在动画不匹配时播放
if (enemy.anims && enemy.anims.currentAnim?.key !== 'orc_walk') {
    enemy.play('orc_walk');
}

// 受伤时 - 强制播放
enemy.play('orc_hurt', true);
// 200ms 后恢复 Walk

// 死亡时 - 强制播放
enemy.play('orc_death', true);
// 动画完成后回收
```

> ⚠️ **关键技巧**: 避免在每帧 update 中调用 `play()`，即使使用了 `ignoreIfPlaying` 参数。正确做法是检查 `currentAnim.key` 是否匹配，只在需要切换时才调用 `play()`。

---

## 📊 性能优化

### 对象池管理
所有精灵都使用 Phaser Group 对象池：
- 敌人：最多 500 个
- 投射物：最多 300 个
- 经验球：最多 200 个

### 纹理复用
对象池中的精灵会检查纹理是否已设置：
```javascript
if (!enemy.texture || enemy.texture.key !== 'orc') {
    enemy.setTexture('orc');
    enemy.setScale(0.35);
}
```

### 动画优化
- **避免频繁重启动画**: 只在动画键不匹配时才切换 (`currentAnim.key !== targetKey`)
- **精确的帧范围**: 使用工具分析精灵图的实际有效帧，避免包含空白帧
- 受伤动画短暂播放后自动恢复
- 死亡动画使用事件回调 + 备用延时

> 📝 **经验教训**: 不要假设精灵图每行都有相同的帧数！使用 [analyze_spritesheet.py](tools/analyze_spritesheet.py) 工具分析实际布局。详见 [SPRITE_FRAME_ANALYSIS.md](SPRITE_FRAME_ANALYSIS.md)

---

## 🚀 下一步扩展

### 可添加的动画效果
1. **玩家攻击动画**
   - 武器发射时播放 Attack 动画
   - 需要同步武器 cooldown

2. **敌人攻击动画**
   - 碰撞玩家时播放 Attack 动画
   - 可作为攻击前摇

3. **粒子特效**
   - 死亡爆炸
   - 经验球闪烁
   - 投射物轨迹

4. **UI 动画**
   - 升级时的光效
   - 伤害数字弹跳
   - 血条平滑过渡

### 可添加的精灵资源
1. **更多敌人类型**
   - 使用 Tiny RPG 素材包中的其他角色
   - 不同敌人有不同的移动速度和血量

2. **不同武器特效**
   - 环绕型武器（圣经）
   - 区域型武器（大蒜光环）
   - 激光/魔法弹

3. **地图装饰**
   - 草丛、石头、树木
   - 使用 Kenney Tiny Dungeon 瓦片

---

## 📝 文件映射

| 游戏对象 | 精灵资源 | 代码位置 | 缩放比例 |
|---------|---------|---------|---------|
| 玩家 | `assets/sprites/player.png` | [Player.js](src/entities/Player.js) | 2.4x (240x240) |
| 敌人 | `assets/sprites/orc.png` | [WaveSpawner.js](src/systems/WaveSpawner.js) | 2.4x (240x240) |
| 投射物 | `assets/sprites/arrow.png` | [KnifeWeapon.js](src/weapons/KnifeWeapon.js) | 5.4x (172x172) |
| 经验球 | `assets/sprites/gem.png` | [GameScene.js](src/scenes/GameScene.js) - `dropGem()` | 4.5x (72x72) |
| 动画定义 | - | [BootScene.js](src/scenes/BootScene.js) | - |
| 帧数分析工具 | - | [tools/analyze_spritesheet.py](tools/analyze_spritesheet.py) | - |

---

## ✨ 视觉效果总结

现在游戏拥有：
- ✅ 完整的角色动画（待机、行走、受伤、死亡）
- ✅ 平滑的朝向切换（左右翻转）
- ✅ 受伤反馈（闪白 + 动画）
- ✅ 死亡动画（敌人消失前播放）
- ✅ 投射物旋转（朝向目标）
- ✅ 经验球弹跳动画
- ✅ 伤害数字跳出（文本 + 淡出）
- ✅ 屏幕震动（暴击时）
- ✅ 击退效果（受伤敌人）

整体视觉效果已经远超占位符方块，游戏具有完整的 Roguelike 风格！🎮✨

# 精灵图帧数分析与修复文档

## 问题描述

在集成 Tiny RPG Character Asset Pack 的精灵图时，出现了严重的动画闪烁问题：

- **现象 1**: 角色移动时画面频繁闪烁
- **现象 2**: 角色静止时偶尔闪烁
- **现象 3**: 敌人（Orc）移动时也会闪烁

## 问题根源

动画闪烁的根本原因是**使用了错误的帧范围**，导致动画包含了：
1. **空白帧** - 精灵图中没有内容的格子
2. **其他动画的帧** - 混入了相邻动画行的帧

### 错误假设

最初错误地假设精灵图的布局是规整的：
- ❌ 假设 Soldier.png 是 9列 x 7行，每行都是 9 帧
- ❌ 假设 Orc.png 是 8列 x 6行，每行都是 8 帧

**实际情况**: 精灵图虽然按网格排列，但**每行的有效帧数不同**，很多格子是空白的。

## 精灵图实际布局分析

### 分析方法

使用 Python PIL 库分析精灵图的实际内容：

```python
from PIL import Image

img = Image.open('assets/sprites/player.png')
frame_width = 100
frame_height = 100

for row in range(rows):
    valid_frames = []
    for col in range(cols):
        x_start = col * frame_width
        y_start = row * frame_height
        frame = img.crop((x_start, y_start, x_start + frame_width, y_start + frame_height))

        # 检查帧是否有内容（通过边界框）
        bbox = frame.getbbox()
        if bbox:
            valid_frames.append(col)

    # 输出每行的有效帧范围
    if valid_frames:
        start_frame = row * cols + min(valid_frames)
        end_frame = row * cols + max(valid_frames)
        print(f"第{row+1}行: 帧 {start_frame}-{end_frame}")
```

### Soldier.png (玩家精灵图)

**图片尺寸**: 900x700 (9列 x 7行)

| 动画类型 | 行号 | 帧范围 | 有效帧数 | 说明 |
|---------|------|--------|---------|------|
| Idle (待机) | 第1行 | 0-5 | 6帧 | ✅ |
| Walk (行走) | 第2行 | 9-16 | 8帧 | ✅ |
| Attack (攻击) | 第3行 | 18-23 | 6帧 | ✅ |
| Attack2 (攻击2) | 第4行 | 27-32 | 6帧 | 未使用 |
| Attack3 (攻击3) | 第5行 | 36-44 | 9帧 | 未使用 |
| Hurt (受伤) | 第6行 | 45-48 | 4帧 | ✅ |
| Death (死亡) | 第7行 | 54-57 | 4帧 | ✅ |

**关键发现**:
- 第1行只有 6 帧，不是 9 帧！帧 6-8 是空白
- 第2行只有 8 帧，不是 9 帧！帧 17 是空白
- 第6行只有 4 帧，不是 9 帧！帧 49-53 是空白
- 第7行只有 4 帧，不是 9 帧！帧 58-62 是空白

### Orc.png (敌人精灵图)

**图片尺寸**: 800x600 (8列 x 6行)

| 动画类型 | 行号 | 帧范围 | 有效帧数 | 说明 |
|---------|------|--------|---------|------|
| Idle (待机) | 第1行 | 0-5 | 6帧 | ✅ |
| Walk (行走) | 第2行 | 8-15 | 8帧 | ✅ |
| Attack (攻击) | 第3行 | 16-21 | 6帧 | ✅ |
| Attack2 (攻击2) | 第4行 | 24-29 | 6帧 | 未使用 |
| Hurt (受伤) | 第5行 | 32-35 | 4帧 | ✅ |
| Death (死亡) | 第6行 | 40-43 | 4帧 | ✅ |

**关键发现**:
- 第1行只有 6 帧，不是 8 帧！帧 6-7 是空白
- 第3行只有 6 帧，不是 8 帧！帧 22-23 是空白
- 第4行只有 6 帧，不是 8 帧！帧 30-31 是空白
- 第5行只有 4 帧，不是 8 帧！帧 36-39 是空白
- 第6行只有 4 帧，不是 8 帧！帧 44-47 是空白

## 修复前后对比

### Soldier (玩家) 帧范围修正

| 动画 | ❌ 错误范围 | ✅ 正确范围 | 问题 |
|-----|-----------|-----------|------|
| Idle | 0-8 (9帧) | 0-5 (6帧) | 包含了 3 个空白帧 |
| Walk | 9-17 (9帧) | 9-16 (8帧) | 包含了 1 个空白帧 |
| Attack | 18-26 (9帧) | 18-23 (6帧) | 包含了 3 个空白帧 |
| Hurt | 45-53 (9帧) | 45-48 (4帧) | 包含了 5 个空白帧 |
| Death | 54-62 (9帧) | 54-57 (4帧) | 包含了 5 个空白帧 |

### Orc (敌人) 帧范围修正

| 动画 | ❌ 错误范围 | ✅ 正确范围 | 问题 |
|-----|-----------|-----------|------|
| Idle | 0-7 (8帧) | 0-5 (6帧) | 包含了 2 个空白帧 |
| Walk | 8-15 (8帧) | 8-15 (8帧) | ✅ 正确 |
| Attack | 16-23 (8帧) | 16-21 (6帧) | 包含了 2 个空白帧 |
| Hurt | 32-39 (8帧) | 32-35 (4帧) | 包含了 4 个空白帧 |
| Death | 40-47 (8帧) | 40-43 (4帧) | 包含了 4 个空白帧 |

## 修复实现

### 代码修改位置

文件: `src/scenes/BootScene.js`

```javascript
// ✅ 修复后的 Soldier 动画配置
createPlayerAnimations() {
    // Idle 动画 - 6帧
    this.anims.create({
        key: 'player_idle',
        frames: this.anims.generateFrameNumbers('player', { start: 0, end: 5 }),
        frameRate: 8,
        repeat: -1
    });

    // Walk 动画 - 8帧
    this.anims.create({
        key: 'player_walk',
        frames: this.anims.generateFrameNumbers('player', { start: 9, end: 16 }),
        frameRate: 10,
        repeat: -1
    });

    // Hurt 动画 - 4帧
    this.anims.create({
        key: 'player_hurt',
        frames: this.anims.generateFrameNumbers('player', { start: 45, end: 48 }),
        frameRate: 10,
        repeat: 0
    });

    // Death 动画 - 4帧
    this.anims.create({
        key: 'player_death',
        frames: this.anims.generateFrameNumbers('player', { start: 54, end: 57 }),
        frameRate: 8,
        repeat: 0
    });
}

// ✅ 修复后的 Orc 动画配置
createOrcAnimations() {
    // Idle 动画 - 6帧
    this.anims.create({
        key: 'orc_idle',
        frames: this.anims.generateFrameNumbers('orc', { start: 0, end: 5 }),
        frameRate: 8,
        repeat: -1
    });

    // Walk 动画 - 8帧
    this.anims.create({
        key: 'orc_walk',
        frames: this.anims.generateFrameNumbers('orc', { start: 8, end: 15 }),
        frameRate: 10,
        repeat: -1
    });

    // Attack 动画 - 6帧
    this.anims.create({
        key: 'orc_attack',
        frames: this.anims.generateFrameNumbers('orc', { start: 16, end: 21 }),
        frameRate: 12,
        repeat: 0
    });

    // Hurt 动画 - 4帧
    this.anims.create({
        key: 'orc_hurt',
        frames: this.anims.generateFrameNumbers('orc', { start: 32, end: 35 }),
        frameRate: 10,
        repeat: 0
    });

    // Death 动画 - 4帧
    this.anims.create({
        key: 'orc_death',
        frames: this.anims.generateFrameNumbers('orc', { start: 40, end: 43 }),
        frameRate: 8,
        repeat: 0
    });
}
```

## 经验教训

### 1. 不要假设精灵图布局

- ❌ 错误: 假设所有行都有相同的帧数
- ✅ 正确: 通过工具分析每一帧的实际内容

### 2. 精灵图帧数分析流程

1. **获取图片尺寸**: 确定网格的列数和行数
2. **逐帧检查内容**: 使用 `getbbox()` 检查每帧是否有内容
3. **记录有效帧范围**: 只记录有内容的帧
4. **验证动画**: 在引擎中测试动画播放效果

### 3. 调试动画闪烁的思路

如果动画闪烁，按以下顺序排查：

1. **帧范围错误** ← 本次问题的根源
   - 检查是否包含空白帧
   - 检查是否混入其他动画的帧

2. **动画切换逻辑错误**
   - 检查是否频繁重启动画
   - 使用 `currentAnim.key` 判断，而不是 `isPlaying`

3. **帧率设置不当**
   - 帧率过高会导致动画播放过快
   - 帧率过低会导致动画卡顿

4. **精灵图本身问题**
   - 帧与帧之间差异过大
   - 动画设计不连贯

## 工具脚本

### 精灵图帧数分析脚本

保存为 `tools/analyze_spritesheet.py`:

```python
#!/usr/bin/env python3
"""
精灵图帧数分析工具
用法: python3 tools/analyze_spritesheet.py <sprite_path> <frame_width> <frame_height>
示例: python3 tools/analyze_spritesheet.py assets/sprites/player.png 100 100
"""

import sys
from PIL import Image

def analyze_spritesheet(image_path, frame_width, frame_height):
    img = Image.open(image_path)
    img_width, img_height = img.size

    cols = img_width // frame_width
    rows = img_height // frame_height

    print(f"精灵图: {image_path}")
    print(f"尺寸: {img_width}x{img_height}")
    print(f"网格: {cols}列 x {rows}行")
    print(f"每帧: {frame_width}x{frame_height}")
    print("=" * 60)

    for row in range(rows):
        valid_frames = []
        for col in range(cols):
            x_start = col * frame_width
            y_start = row * frame_height
            frame = img.crop((x_start, y_start,
                            x_start + frame_width,
                            y_start + frame_height))

            bbox = frame.getbbox()
            if bbox:
                valid_frames.append(col)

        if valid_frames:
            start_frame = row * cols + min(valid_frames)
            end_frame = row * cols + max(valid_frames)
            print(f"第{row+1}行: 帧 {start_frame:2d}-{end_frame:2d} "
                  f"(列 {min(valid_frames)}-{max(valid_frames)}, "
                  f"共 {len(valid_frames)} 帧)")
        else:
            print(f"第{row+1}行: 空")

if __name__ == "__main__":
    if len(sys.argv) != 4:
        print(__doc__)
        sys.exit(1)

    image_path = sys.argv[1]
    frame_width = int(sys.argv[2])
    frame_height = int(sys.argv[3])

    analyze_spritesheet(image_path, frame_width, frame_height)
```

### 使用方法

```bash
# 分析玩家精灵图
python3 tools/analyze_spritesheet.py assets/sprites/player.png 100 100

# 分析敌人精灵图
python3 tools/analyze_spritesheet.py assets/sprites/orc.png 100 100
```

## 测试验证

修复后的动画应该满足：

- ✅ 角色移动时动画流畅，无闪烁
- ✅ 角色静止时动画正常循环播放
- ✅ 敌人移动时动画流畅
- ✅ 受伤动画正常播放
- ✅ 死亡动画完整播放

## 相关文件

- [BootScene.js](src/scenes/BootScene.js) - 动画定义
- [Player.js](src/entities/Player.js) - 玩家动画切换逻辑
- [WaveSpawner.js](src/systems/WaveSpawner.js) - 敌人动画初始化
- [SPRITE_INTEGRATION.md](SPRITE_INTEGRATION.md) - 美术资源集成说明

## 更新日志

- **2026-01-19**: 初始文档创建，记录帧数分析和修复过程
- 修复了 Soldier 和 Orc 的所有动画帧范围
- 创建了精灵图分析工具脚本

---

**维护建议**: 以后添加新的精灵图资源时，务必先使用分析工具确定实际帧范围，再配置动画。

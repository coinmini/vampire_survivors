// 游戏常量配置

// Z-Index 层级管理
export const LAYERS = {
    BACKGROUND: 0,      // 背景层
    GROUND: 10,         // 地面装饰
    GEMS: 20,           // 经验球
    PLAYER: 100,        // 玩家（使用 Y-Sort）
    ENEMIES: 100,       // 敌人（使用 Y-Sort）
    PROJECTILES: 200,   // 投射物
    EFFECTS: 300,       // 特效
    DAMAGE_NUMBERS: 400,// 伤害数字
    UI: 1000            // UI 层
};

// 游戏配置
export const GAME_CONFIG = {
    // MVP 时长（10 分钟）
    GAME_DURATION: 600000, // 600 秒 = 10 分钟

    // 性能限制
    MAX_ENEMIES: 500,
    MAX_GEMS: 200,
    MAX_PROJECTILES: 300,

    // 视锥剔除距离
    CULLING_DISTANCE: 1200,

    // Delta 时间限制
    MAX_DELTA: 100
};

// 玩家配置
export const PLAYER_CONFIG = {
    SPEED: 200,
    MAX_SPEED: 500,
    HP: 100,
    PICKUP_RANGE: 50,
    MAGNET_RANGE: 150
};

// 敌人配置
export const ENEMY_CONFIG = {
    SPAWN_DISTANCE_MIN: 800,
    SPAWN_DISTANCE_MAX: 1000,
    BASE_SPEED: 80,
    BASE_HP: 20,
    BASE_DAMAGE: 10,
    COLLISION_DAMAGE_COOLDOWN: 1000
};

// 升级配置
export const UPGRADE_CONFIG = {
    EXP_BASE: 5,
    EXP_MULTIPLIER: 1.2,
    CHOICES_COUNT: 3
};

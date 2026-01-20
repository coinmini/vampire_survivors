export class BootScene extends Phaser.Scene {
    constructor() {
        super({ key: 'BootScene' });
    }

    preload() {
        // 创建加载进度条
        const width = this.cameras.main.width;
        const height = this.cameras.main.height;

        const progressBar = this.add.graphics();
        const progressBox = this.add.graphics();
        progressBox.fillStyle(0x222222, 0.8);
        progressBox.fillRect(width / 2 - 160, height / 2 - 25, 320, 50);

        const loadingText = this.make.text({
            x: width / 2,
            y: height / 2 - 50,
            text: 'Loading...',
            style: {
                font: '20px monospace',
                fill: '#ffffff'
            }
        });
        loadingText.setOrigin(0.5, 0.5);

        const percentText = this.make.text({
            x: width / 2,
            y: height / 2,
            text: '0%',
            style: {
                font: '18px monospace',
                fill: '#ffffff'
            }
        });
        percentText.setOrigin(0.5, 0.5);

        // 更新进度条
        this.load.on('progress', (value) => {
            percentText.setText(parseInt(value * 100) + '%');
            progressBar.clear();
            progressBar.fillStyle(0x00ff00, 1);
            progressBar.fillRect(width / 2 - 150, height / 2 - 15, 300 * value, 30);
        });

        this.load.on('complete', () => {
            progressBar.destroy();
            progressBox.destroy();
            loadingText.destroy();
            percentText.destroy();
        });

        // 加载精灵图集
        // 玩家精灵（Soldier）- 100x100 每帧
        this.load.spritesheet('player', 'assets/sprites/player.png', {
            frameWidth: 100,
            frameHeight: 100
        });

        // 敌人精灵（Orc）- 100x100 每帧
        this.load.spritesheet('orc', 'assets/sprites/orc.png', {
            frameWidth: 100,
            frameHeight: 100
        });

        // 投射物（箭矢）
        this.load.image('arrow', 'assets/sprites/arrow.png');

        // 经验球（宝石）
        this.load.image('gem', 'assets/sprites/gem.png');

        // 示例：加载音效（后续添加）
        // this.load.audio('hit', 'assets/audio/hit.wav');
        // this.load.audio('pickup', 'assets/audio/pickup.wav');
        // this.load.audio('levelup', 'assets/audio/levelup.wav');
    }

    create() {
        // 创建玩家动画
        this.createPlayerAnimations();

        // 创建敌人动画
        this.createOrcAnimations();

        // 进入菜单场景
        this.scene.start('MenuScene');
    }

    createPlayerAnimations() {
        // 根据精灵图集结构创建动画
        // Soldier.png 实际布局（通过分析得出）：
        // 第1行 (0-5): Idle (6帧)
        // 第2行 (9-16): Walk (8帧)
        // 第3行 (18-23): Attack (6帧)
        // 第4行 (27-32): Attack2 (6帧)
        // 第5行 (36-44): Attack3 (9帧)
        // 第6行 (45-48): Hurt (4帧)
        // 第7行 (54-57): Death (4帧)

        // Idle 动画
        this.anims.create({
            key: 'player_idle',
            frames: this.anims.generateFrameNumbers('player', { start: 0, end: 5 }),
            frameRate: 8,
            repeat: -1
        });

        // Walk 动画
        this.anims.create({
            key: 'player_walk',
            frames: this.anims.generateFrameNumbers('player', { start: 9, end: 16 }),
            frameRate: 10,
            repeat: -1
        });

        // Attack 动画
        this.anims.create({
            key: 'player_attack',
            frames: this.anims.generateFrameNumbers('player', { start: 18, end: 23 }),
            frameRate: 12,
            repeat: 0
        });

        // Hurt 动画
        this.anims.create({
            key: 'player_hurt',
            frames: this.anims.generateFrameNumbers('player', { start: 45, end: 48 }),
            frameRate: 10,
            repeat: 0
        });

        // Death 动画
        this.anims.create({
            key: 'player_death',
            frames: this.anims.generateFrameNumbers('player', { start: 54, end: 57 }),
            frameRate: 8,
            repeat: 0
        });
    }

    createOrcAnimations() {
        // Orc.png 实际布局（通过分析得出）：
        // 第1行 (0-5): Idle (6帧)
        // 第2行 (8-15): Walk (8帧)
        // 第3行 (16-21): Attack (6帧)
        // 第4行 (24-29): Attack2 (6帧)
        // 第5行 (32-35): Hurt (4帧)
        // 第6行 (40-43): Death (4帧)

        // Idle 动画
        this.anims.create({
            key: 'orc_idle',
            frames: this.anims.generateFrameNumbers('orc', { start: 0, end: 5 }),
            frameRate: 8,
            repeat: -1
        });

        // Walk 动画
        this.anims.create({
            key: 'orc_walk',
            frames: this.anims.generateFrameNumbers('orc', { start: 8, end: 15 }),
            frameRate: 10,
            repeat: -1
        });

        // Attack 动画
        this.anims.create({
            key: 'orc_attack',
            frames: this.anims.generateFrameNumbers('orc', { start: 16, end: 21 }),
            frameRate: 12,
            repeat: 0
        });

        // Hurt 动画
        this.anims.create({
            key: 'orc_hurt',
            frames: this.anims.generateFrameNumbers('orc', { start: 32, end: 35 }),
            frameRate: 10,
            repeat: 0
        });

        // Death 动画
        this.anims.create({
            key: 'orc_death',
            frames: this.anims.generateFrameNumbers('orc', { start: 40, end: 43 }),
            frameRate: 8,
            repeat: 0
        });
    }
}

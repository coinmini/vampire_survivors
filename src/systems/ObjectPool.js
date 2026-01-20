// 通用对象池管理器
// Phaser 的 Group 已经提供了对象池功能，这里提供备用方案

export class ObjectPool {
    constructor(scene, classType, maxSize = 100) {
        this.scene = scene;
        this.classType = classType;
        this.maxSize = maxSize;
        this.pool = [];
    }

    get(...args) {
        // 尝试从池中获取非激活对象
        let obj = this.pool.find(o => !o.active);

        // 如果没有可用对象，创建新对象
        if (!obj && this.pool.length < this.maxSize) {
            obj = new this.classType(this.scene, ...args);
            this.pool.push(obj);
        }

        if (obj) {
            obj.setActive(true);
            obj.setVisible(true);
        }

        return obj;
    }

    release(obj) {
        if (obj) {
            obj.setActive(false);
            obj.setVisible(false);
        }
    }

    clear(destroyObjects = false) {
        if (destroyObjects) {
            this.pool.forEach(obj => {
                if (obj.destroy) {
                    obj.destroy();
                }
            });
            this.pool = [];
        } else {
            this.pool.forEach(obj => this.release(obj));
        }
    }

    countActive() {
        return this.pool.filter(o => o.active).length;
    }

    getAll() {
        return this.pool;
    }
}

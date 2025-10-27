/**
 * 渲染缓存管理器 - 优化重复渲染性能
 */

import type { Task } from '../types/task';
import type { Dependency } from '../types/dependency';

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  hits: number; // 命中次数
}

export class RenderCache {
  private taskCache: Map<string, CacheEntry<any>> = new Map();
  private dependencyCache: Map<string, CacheEntry<any>> = new Map();
  private computeCache: Map<string, CacheEntry<any>> = new Map();
  private maxSize = 1000;
  private ttl = 60000; // 缓存时间（毫秒）
  private hitThreshold = 3; // 命中阈值，超过则提高优先级

  /**
   * 缓存任务渲染数据
   */
  cacheTask(taskId: string, data: any): void {
    const entry: CacheEntry<any> = {
      data,
      timestamp: Date.now(),
      hits: 0,
    };

    this.taskCache.set(taskId, entry);
    this.evictIfNeeded(this.taskCache);
  }

  /**
   * 获取任务缓存
   */
  getTaskCache(taskId: string): any | null {
    const entry = this.taskCache.get(taskId);

    if (!entry) return null;

    // 检查是否过期
    if (Date.now() - entry.timestamp > this.ttl) {
      this.taskCache.delete(taskId);
      return null;
    }

    // 更新命中次数
    entry.hits++;
    entry.timestamp = Date.now(); // 更新时间戳（LRU）

    return entry.data;
  }

  /**
   * 缓存依赖渲染数据
   */
  cacheDependency(depId: string, data: any): void {
    const entry: CacheEntry<any> = {
      data,
      timestamp: Date.now(),
      hits: 0,
    };

    this.dependencyCache.set(depId, entry);
    this.evictIfNeeded(this.dependencyCache);
  }

  /**
   * 获取依赖缓存
   */
  getDependencyCache(depId: string): any | null {
    const entry = this.dependencyCache.get(depId);

    if (!entry) return null;

    if (Date.now() - entry.timestamp > this.ttl) {
      this.dependencyCache.delete(depId);
      return null;
    }

    entry.hits++;
    entry.timestamp = Date.now();

    return entry.data;
  }

  /**
   * 缓存计算结果
   */
  cacheCompute(key: string, data: any): void {
    const entry: CacheEntry<any> = {
      data,
      timestamp: Date.now(),
      hits: 0,
    };

    this.computeCache.set(key, entry);
    this.evictIfNeeded(this.computeCache);
  }

  /**
   * 获取计算缓存
   */
  getComputeCache(key: string): any | null {
    const entry = this.computeCache.get(key);

    if (!entry) return null;

    if (Date.now() - entry.timestamp > this.ttl) {
      this.computeCache.delete(key);
      return null;
    }

    entry.hits++;
    entry.timestamp = Date.now();

    return entry.data;
  }

  /**
   * 批量失效任务缓存
   */
  invalidateTasks(taskIds: string[]): void {
    for (const id of taskIds) {
      this.taskCache.delete(id);
    }
  }

  /**
   * 批量失效依赖缓存
   */
  invalidateDependencies(depIds: string[]): void {
    for (const id of depIds) {
      this.dependencyCache.delete(id);
    }
  }

  /**
   * 失效计算缓存
   */
  invalidateCompute(keys: string[]): void {
    for (const key of keys) {
      this.computeCache.delete(key);
    }
  }

  /**
   * 清空所有缓存
   */
  clear(): void {
    this.taskCache.clear();
    this.dependencyCache.clear();
    this.computeCache.clear();
  }

  /**
   * LRU 缓存淘汰策略
   */
  private evictIfNeeded(cache: Map<string, CacheEntry<any>>): void {
    if (cache.size <= this.maxSize) return;

    // 找出最少使用且最旧的项
    let oldestKey = '';
    let oldestTime = Date.now();
    let minScore = Infinity;

    for (const [key, entry] of cache) {
      // 计算优先级分数（命中次数和时间的组合）
      const age = Date.now() - entry.timestamp;
      const score = entry.hits * 1000 - age; // 命中次数权重更高

      if (score < minScore) {
        minScore = score;
        oldestKey = key;
        oldestTime = entry.timestamp;
      }
    }

    if (oldestKey) {
      cache.delete(oldestKey);
    }
  }

  /**
   * 获取缓存统计信息
   */
  getStats(): {
    taskCacheSize: number;
    dependencyCacheSize: number;
    computeCacheSize: number;
    totalSize: number;
    hitRate: number;
  } {
    let totalHits = 0;
    let totalEntries = 0;

    const countHits = (cache: Map<string, CacheEntry<any>>) => {
      for (const entry of cache.values()) {
        totalHits += entry.hits;
        totalEntries++;
      }
    };

    countHits(this.taskCache);
    countHits(this.dependencyCache);
    countHits(this.computeCache);

    return {
      taskCacheSize: this.taskCache.size,
      dependencyCacheSize: this.dependencyCache.size,
      computeCacheSize: this.computeCache.size,
      totalSize: this.taskCache.size + this.dependencyCache.size + this.computeCache.size,
      hitRate: totalEntries > 0 ? totalHits / totalEntries : 0,
    };
  }

  /**
   * 预热缓存
   */
  warmUp(tasks: Task[], dependencies: Dependency[]): void {
    // 预先缓存高优先级和关键路径任务
    for (const task of tasks) {
      if (task.priority === 'critical' || task.isCritical) {
        // 模拟渲染数据
        this.cacheTask(task.id, {
          precomputed: true,
          priority: 'high',
        });
      }
    }

    // 预先缓存关键依赖
    for (const dep of dependencies) {
      if (dep.isCritical) {
        this.cacheDependency(dep.id, {
          precomputed: true,
          critical: true,
        });
      }
    }
  }
}

/**
 * 批量更新管理器
 */
export class BatchUpdateManager {
  private pendingUpdates: Map<string, any> = new Map();
  private updateTimer: NodeJS.Timeout | null = null;
  private batchSize = 100;
  private batchDelay = 16; // 约 60fps
  private onBatchComplete?: (updates: Map<string, any>) => void;

  constructor(onBatchComplete?: (updates: Map<string, any>) => void) {
    this.onBatchComplete = onBatchComplete;
  }

  /**
   * 添加更新
   */
  addUpdate(id: string, data: any): void {
    this.pendingUpdates.set(id, data);

    if (this.pendingUpdates.size >= this.batchSize) {
      this.flush();
    } else {
      this.scheduleFlush();
    }
  }

  /**
   * 调度批量更新
   */
  private scheduleFlush(): void {
    if (this.updateTimer) return;

    this.updateTimer = setTimeout(() => {
      this.flush();
    }, this.batchDelay);
  }

  /**
   * 执行批量更新
   */
  flush(): void {
    if (this.updateTimer) {
      clearTimeout(this.updateTimer);
      this.updateTimer = null;
    }

    if (this.pendingUpdates.size === 0) return;

    const updates = new Map(this.pendingUpdates);
    this.pendingUpdates.clear();

    if (this.onBatchComplete) {
      this.onBatchComplete(updates);
    }
  }

  /**
   * 取消所有待处理的更新
   */
  cancel(): void {
    if (this.updateTimer) {
      clearTimeout(this.updateTimer);
      this.updateTimer = null;
    }

    this.pendingUpdates.clear();
  }

  /**
   * 获取待处理更新数量
   */
  getPendingCount(): number {
    return this.pendingUpdates.size;
  }
}





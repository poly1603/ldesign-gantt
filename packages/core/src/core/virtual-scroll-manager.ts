/**
 * 虚拟滚动管理器 - 优化大数据量渲染性能
 */

import type { Task } from '../types/task';

export interface VirtualScrollOptions {
  containerHeight: number;
  itemHeight: number;
  bufferSize?: number; // 缓冲区大小（渲染可视区域外的项目数）
  scrollTop?: number;
}

export interface VirtualScrollResult {
  visibleItems: Task[];
  startIndex: number;
  endIndex: number;
  totalHeight: number;
  offsetY: number;
}

export class VirtualScrollManager {
  private items: Task[] = [];
  private options: Required<VirtualScrollOptions>;
  private cache: Map<string, any> = new Map();
  private lastScrollTop = 0;
  private scrollDirection: 'up' | 'down' | 'none' = 'none';

  constructor(items: Task[], options: VirtualScrollOptions) {
    this.items = items;
    this.options = {
      containerHeight: options.containerHeight,
      itemHeight: options.itemHeight,
      bufferSize: options.bufferSize || 5,
      scrollTop: options.scrollTop || 0,
    };
  }

  /**
   * 更新滚动位置
   */
  updateScrollPosition(scrollTop: number): void {
    // 检测滚动方向
    if (scrollTop > this.lastScrollTop) {
      this.scrollDirection = 'down';
    } else if (scrollTop < this.lastScrollTop) {
      this.scrollDirection = 'up';
    } else {
      this.scrollDirection = 'none';
    }

    this.lastScrollTop = scrollTop;
    this.options.scrollTop = scrollTop;

    // 清理部分缓存以节省内存
    this.pruneCache();
  }

  /**
   * 获取可视项目
   */
  getVisibleItems(): VirtualScrollResult {
    const { containerHeight, itemHeight, bufferSize, scrollTop } = this.options;

    // 计算可视区域
    const visibleCount = Math.ceil(containerHeight / itemHeight);
    const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - bufferSize);
    const endIndex = Math.min(
      this.items.length,
      startIndex + visibleCount + bufferSize * 2
    );

    // 获取可视项目
    const visibleItems = this.items.slice(startIndex, endIndex);

    // 计算总高度
    const totalHeight = this.items.length * itemHeight;

    // 计算偏移量（用于定位可视项目）
    const offsetY = startIndex * itemHeight;

    return {
      visibleItems,
      startIndex,
      endIndex,
      totalHeight,
      offsetY,
    };
  }

  /**
   * 更新项目列表
   */
  updateItems(items: Task[]): void {
    this.items = items;
    this.cache.clear(); // 清空缓存
  }

  /**
   * 更新容器高度
   */
  updateContainerHeight(height: number): void {
    this.options.containerHeight = height;
  }

  /**
   * 获取项目在视口中的位置
   */
  getItemPosition(index: number): { y: number; visible: boolean } {
    const { itemHeight, scrollTop, containerHeight } = this.options;
    const y = index * itemHeight - scrollTop;
    const visible = y >= -itemHeight && y <= containerHeight;

    return { y, visible };
  }

  /**
   * 滚动到指定项目
   */
  scrollToItem(index: number, position: 'top' | 'center' | 'bottom' = 'top'): number {
    const { itemHeight, containerHeight } = this.options;
    let scrollTop = 0;

    switch (position) {
      case 'top':
        scrollTop = index * itemHeight;
        break;
      case 'center':
        scrollTop = index * itemHeight - containerHeight / 2 + itemHeight / 2;
        break;
      case 'bottom':
        scrollTop = index * itemHeight - containerHeight + itemHeight;
        break;
    }

    scrollTop = Math.max(0, Math.min(scrollTop, this.getTotalHeight() - containerHeight));
    this.updateScrollPosition(scrollTop);

    return scrollTop;
  }

  /**
   * 获取总高度
   */
  getTotalHeight(): number {
    return this.items.length * this.options.itemHeight;
  }

  /**
   * 缓存项目渲染数据
   */
  cacheItemData(itemId: string, data: any): void {
    this.cache.set(itemId, data);
  }

  /**
   * 获取缓存的项目数据
   */
  getCachedItemData(itemId: string): any {
    return this.cache.get(itemId);
  }

  /**
   * 清理缓存（保留可视区域附近的缓存）
   */
  private pruneCache(): void {
    if (this.cache.size > 100) { // 缓存超过100项时清理
      const { startIndex, endIndex } = this.getVisibleItems();
      const visibleIds = new Set(
        this.items.slice(
          Math.max(0, startIndex - 10),
          Math.min(this.items.length, endIndex + 10)
        ).map(item => item.id)
      );

      // 删除不在可视区域附近的缓存
      for (const [key] of this.cache) {
        if (!visibleIds.has(key)) {
          this.cache.delete(key);
        }
      }
    }
  }

  /**
   * 预加载即将进入视口的项目
   */
  preloadItems(direction: 'up' | 'down' = 'down', count: number = 5): Task[] {
    const { startIndex, endIndex } = this.getVisibleItems();

    if (direction === 'down') {
      const preloadStart = endIndex;
      const preloadEnd = Math.min(this.items.length, endIndex + count);
      return this.items.slice(preloadStart, preloadEnd);
    } else {
      const preloadStart = Math.max(0, startIndex - count);
      const preloadEnd = startIndex;
      return this.items.slice(preloadStart, preloadEnd);
    }
  }

  /**
   * 获取滚动方向
   */
  getScrollDirection(): 'up' | 'down' | 'none' {
    return this.scrollDirection;
  }

  /**
   * 重置管理器
   */
  reset(): void {
    this.lastScrollTop = 0;
    this.scrollDirection = 'none';
    this.cache.clear();
    this.options.scrollTop = 0;
  }
}

/**
 * 虚拟滚动 Hook（用于框架集成）
 */
export function useVirtualScroll(
  items: Task[],
  options: VirtualScrollOptions
): {
  manager: VirtualScrollManager;
  visibleItems: Task[];
  handleScroll: (scrollTop: number) => void;
  scrollToItem: (index: number, position?: 'top' | 'center' | 'bottom') => void;
} {
  const manager = new VirtualScrollManager(items, options);
  const result = manager.getVisibleItems();

  return {
    manager,
    visibleItems: result.visibleItems,
    handleScroll: (scrollTop: number) => {
      manager.updateScrollPosition(scrollTop);
    },
    scrollToItem: (index: number, position?: 'top' | 'center' | 'bottom') => {
      manager.scrollToItem(index, position);
    },
  };
}





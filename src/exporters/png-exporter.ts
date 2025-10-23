/**
 * PNG 导出器
 */

import type { GanttChart } from '../core/gantt-chart';
import type { PngExportOptions } from '../types/export';

export class PngExporter {
  async export(gantt: GanttChart, options?: PngExportOptions): Promise<Blob> {
    const renderer = gantt.getRenderer();
    const activeRenderer = renderer.getActiveRenderer();

    // 获取 SVG 或 Canvas
    let canvas: HTMLCanvasElement;

    if ('getSVGElement' in activeRenderer) {
      // SVG 渲染器：转换 SVG 到 Canvas
      const svgElement = (activeRenderer as any).getSVGElement();
      canvas = await this.svgToCanvas(svgElement);
    } else {
      // Canvas 渲染器：直接使用
      canvas = (activeRenderer as any).getCanvas();
    }

    // 转换为 Blob
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        blob => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error('无法生成 PNG'));
          }
        },
        'image/png',
        options?.quality || 1.0
      );
    });
  }

  /**
   * SVG 转 Canvas
   */
  private async svgToCanvas(svgElement: SVGSVGElement): Promise<HTMLCanvasElement> {
    const svgString = new XMLSerializer().serializeToString(svgElement);
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    return new Promise((resolve, reject) => {
      const img = new Image();

      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = svgElement.width.baseVal.value || 800;
        canvas.height = svgElement.height.baseVal.value || 600;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('无法创建 Canvas 上下文'));
          return;
        }

        ctx.drawImage(img, 0, 0);
        URL.revokeObjectURL(url);
        resolve(canvas);
      };

      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('无法加载 SVG'));
      };

      img.src = url;
    });
  }
}


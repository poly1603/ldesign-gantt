/**
 * PDF 导出器（简化版）
 */

import type { GanttChart } from '../core/gantt-chart';
import type { PdfExportOptions } from '../types/export';
import { PngExporter } from './png-exporter';

export class PdfExporter {
  async export(gantt: GanttChart, options?: PdfExportOptions): Promise<Blob> {
    // 简化实现：将 PNG 嵌入到 PDF
    // 实际生产环境可使用 jsPDF 等库
    const pngExporter = new PngExporter();
    const pngBlob = await pngExporter.export(gantt);

    // 这里简化为返回 PNG（实际应该生成 PDF）
    // 可以使用 jsPDF: const pdf = new jsPDF(); pdf.addImage(...)
    return pngBlob;
  }
}


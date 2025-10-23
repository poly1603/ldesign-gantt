/**
 * 导出相关类型定义
 */

/**
 * 导出格式
 */
export type ExportFormat = 'png' | 'pdf' | 'excel' | 'csv' | 'json';

/**
 * 导出选项
 */
export interface ExportOptions {
  /** 导出格式 */
  format: ExportFormat;

  /** 文件名（不含扩展名） */
  fileName?: string;

  /** 是否包含侧边栏 */
  includeSidebar?: boolean;

  /** 是否包含时间轴头部 */
  includeHeader?: boolean;

  /** 自定义宽度 */
  width?: number;

  /** 自定义高度 */
  height?: number;

  /** 图片质量 (0-1，仅PNG/JPEG) */
  quality?: number;

  /** 背景颜色 */
  backgroundColor?: string;

  /** DPI (默认 96) */
  dpi?: number;
}

/**
 * PNG 导出选项
 */
export interface PngExportOptions extends Omit<ExportOptions, 'format'> {
  /** 图片质量 (0-1) */
  quality?: number;

  /** 是否透明背景 */
  transparent?: boolean;
}

/**
 * PDF 导出选项
 */
export interface PdfExportOptions extends Omit<ExportOptions, 'format'> {
  /** 页面方向 */
  orientation?: 'portrait' | 'landscape';

  /** 页面大小 */
  pageSize?: 'A4' | 'A3' | 'Letter' | 'Legal';

  /** 页边距 */
  margin?: {
    top: number;
    right: number;
    bottom: number;
    left: number;
  };

  /** 是否包含页眉 */
  includeHeader?: boolean;

  /** 是否包含页脚 */
  includeFooter?: boolean;

  /** 页眉文本 */
  headerText?: string;

  /** 页脚文本 */
  footerText?: string;
}

/**
 * Excel/CSV 导出选项
 */
export interface ExcelExportOptions extends Omit<ExportOptions, 'format'> {
  /** 是否包含依赖关系列 */
  includeDependencies?: boolean;

  /** 是否包含资源列 */
  includeResources?: boolean;

  /** 是否包含进度列 */
  includeProgress?: boolean;

  /** 是否包含关键路径标记 */
  includeCriticalPath?: boolean;

  /** 自定义列 */
  customColumns?: Array<{
    key: string;
    label: string;
    getValue: (task: any) => string | number;
  }>;
}

/**
 * JSON 导出选项
 */
export interface JsonExportOptions extends Omit<ExportOptions, 'format'> {
  /** 是否格式化 */
  pretty?: boolean;

  /** 缩进空格数 */
  indent?: number;

  /** 是否包含计算字段（关键路径、浮动时间等） */
  includeCalculatedFields?: boolean;
}


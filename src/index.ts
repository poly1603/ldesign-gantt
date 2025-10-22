/**
 * @ldesign/gantt - 甘特图组件
 */
export class GanttChart {
  constructor(private container: HTMLElement) { }
  render() { console.info('Gantt chart rendering') }
}
export function createGantt(container: HTMLElement) { return new GanttChart(container) }


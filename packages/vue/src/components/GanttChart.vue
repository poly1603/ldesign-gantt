<template>
  <div class="ldesign-gantt-wrapper">
    <!-- 工具栏插槽 -->
    <div v-if="$slots.toolbar" class="gantt-toolbar">
      <slot name="toolbar" :gantt="ganttInstance"></slot>
    </div>
    
    <!-- 甘特图容器 -->
    <div 
      ref="ganttContainer"
      class="gantt-container"
      :style="containerStyle"
    ></div>
    
    <!-- 状态栏插槽 -->
    <div v-if="$slots.statusbar" class="gantt-statusbar">
      <slot name="statusbar" :stats="stats"></slot>
    </div>
    
    <!-- 右键菜单 -->
    <Teleport to="body" v-if="showContextMenu">
      <div 
        class="gantt-context-menu"
        :style="contextMenuStyle"
        @click.stop
      >
        <slot name="contextmenu" :task="selectedTask" :close="closeContextMenu">
          <div class="menu-item" @click="handleEdit">✏️ 编辑</div>
          <div class="menu-item" @click="handleDelete">🗑️ 删除</div>
          <div class="menu-divider"></div>
          <div class="menu-item" @click="handleAddChild">➕ 添加子任务</div>
          <div class="menu-item" @click="handleDuplicate">📋 复制</div>
        </slot>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue';
import type { PropType } from 'vue';
import { createGantt, type GanttChart } from '@ldesign/gantt-core';
import type { 
  Task, 
  Dependency, 
  Milestone, 
  Resource, 
  GanttConfig,
  GanttEvents
} from '@ldesign/gantt-core';

// Props
const props = defineProps({
  // 数据
  tasks: {
    type: Array as PropType<Task[]>,
    required: true,
  },
  dependencies: {
    type: Array as PropType<Dependency[]>,
    default: () => [],
  },
  milestones: {
    type: Array as PropType<Milestone[]>,
    default: () => [],
  },
  resources: {
    type: Array as PropType<Resource[]>,
    default: () => [],
  },
  
  // 配置
  config: {
    type: Object as PropType<Partial<GanttConfig>>,
    default: () => ({}),
  },
  
  // 尺寸
  height: {
    type: [Number, String],
    default: 600,
  },
  width: {
    type: [Number, String],
    default: '100%',
  },
  
  // 功能开关
  readonly: {
    type: Boolean,
    default: false,
  },
  enableVirtualScroll: {
    type: Boolean,
    default: true,
  },
  enableDrag: {
    type: Boolean,
    default: true,
  },
  enableResize: {
    type: Boolean,
    default: true,
  },
  enableCriticalPath: {
    type: Boolean,
    default: false,
  },
  enableAutoSchedule: {
    type: Boolean,
    default: false,
  },
  enableUndoRedo: {
    type: Boolean,
    default: true,
  },
  
  // 视图
  timeScale: {
    type: String as PropType<'hour' | 'day' | 'week' | 'month' | 'quarter' | 'year'>,
    default: 'day',
  },
  
  // 主题
  theme: {
    type: String as PropType<'light' | 'dark' | 'auto'>,
    default: 'light',
  },
});

// Emits
const emit = defineEmits<{
  'task-click': [task: Task];
  'task-dblclick': [task: Task];
  'task-update': [task: Task, changes: Partial<Task>];
  'task-create': [task: Task];
  'task-delete': [taskId: string];
  'dependency-create': [dependency: Dependency];
  'dependency-delete': [dependencyId: string];
  'zoom-change': [scale: string];
  'critical-path-change': [tasks: Task[]];
  'ready': [gantt: GanttChart];
}>();

// Refs
const ganttContainer = ref<HTMLElement>();
const ganttInstance = ref<GanttChart | null>(null);
const selectedTask = ref<Task | null>(null);
const showContextMenu = ref(false);
const contextMenuPosition = ref({ x: 0, y: 0 });
const stats = ref({
  totalTasks: 0,
  completedTasks: 0,
  inProgressTasks: 0,
  delayedTasks: 0,
  overallProgress: 0,
  criticalTasks: 0,
  resourceConflicts: 0,
});

// Computed
const containerStyle = computed(() => ({
  height: typeof props.height === 'number' ? `${props.height}px` : props.height,
  width: typeof props.width === 'number' ? `${props.width}px` : props.width,
}));

const contextMenuStyle = computed(() => ({
  position: 'fixed',
  left: `${contextMenuPosition.value.x}px`,
  top: `${contextMenuPosition.value.y}px`,
  zIndex: 9999,
}));

// 创建甘特图配置
const createConfig = (): GanttConfig => {
  return {
    ...props.config,
    tasks: props.tasks,
    dependencies: props.dependencies,
    milestones: props.milestones,
    resources: props.resources,
    readonly: props.readonly,
    enableVirtualScroll: props.enableVirtualScroll,
    enableDrag: props.enableDrag && !props.readonly,
    enableResize: props.enableResize && !props.readonly,
    enableCriticalPath: props.enableCriticalPath,
    enableAutoSchedule: props.enableAutoSchedule,
    enableUndoRedo: props.enableUndoRedo,
    timeScale: props.timeScale,
    theme: props.theme,
    
    // 事件处理
    onTaskClick: (task: Task) => {
      selectedTask.value = task;
      emit('task-click', task);
    },
    
    onTaskDoubleClick: (task: Task) => {
      emit('task-dblclick', task);
    },
    
    onTaskUpdate: (task: Task, changes: Partial<Task>) => {
      emit('task-update', task, changes);
      updateStats();
    },
    
    onTaskCreate: (task: Task) => {
      emit('task-create', task);
      updateStats();
    },
    
    onTaskDelete: (taskId: string) => {
      emit('task-delete', taskId);
      updateStats();
    },
    
    onDependencyCreate: (dependency: Dependency) => {
      emit('dependency-create', dependency);
    },
    
    onDependencyDelete: (dependencyId: string) => {
      emit('dependency-delete', dependencyId);
    },
    
    onZoomChange: (scale: string) => {
      emit('zoom-change', scale);
    },
    
    onCriticalPathChange: (tasks: Task[]) => {
      stats.value.criticalTasks = tasks.length;
      emit('critical-path-change', tasks);
    },
    
    onTaskRightClick: (task: Task, event: MouseEvent) => {
      selectedTask.value = task;
      contextMenuPosition.value = { x: event.clientX, y: event.clientY };
      showContextMenu.value = true;
      event.preventDefault();
    },
  } as GanttConfig;
};

// 初始化甘特图
const initGantt = async () => {
  if (!ganttContainer.value) return;
  
  try {
    // 销毁旧实例
    if (ganttInstance.value) {
      ganttInstance.value.destroy();
    }
    
    // 创建新实例
    const config = createConfig();
    ganttInstance.value = createGantt(ganttContainer.value, config);
    
    // 更新统计
    await nextTick();
    updateStats();
    
    // 触发 ready 事件
    emit('ready', ganttInstance.value);
  } catch (error) {
    console.error('Failed to initialize Gantt chart:', error);
  }
};

// 更新统计信息
const updateStats = () => {
  if (!ganttInstance.value) return;
  
  const tasks = ganttInstance.value.getTasks();
  const now = new Date();
  
  stats.value = {
    totalTasks: tasks.length,
    completedTasks: tasks.filter(t => t.progress === 100).length,
    inProgressTasks: tasks.filter(t => t.progress > 0 && t.progress < 100).length,
    delayedTasks: tasks.filter(t => t.endDate < now && t.progress < 100).length,
    overallProgress: tasks.length > 0 
      ? Math.round(tasks.reduce((sum, t) => sum + t.progress, 0) / tasks.length)
      : 0,
    criticalTasks: stats.value.criticalTasks,
    resourceConflicts: 0, // TODO: 获取资源冲突数
  };
};

// 监听数据变化
watch(() => props.tasks, () => {
  if (ganttInstance.value) {
    ganttInstance.value.updateConfig({ tasks: props.tasks });
    ganttInstance.value.render();
    updateStats();
  }
}, { deep: true });

watch(() => props.dependencies, () => {
  if (ganttInstance.value) {
    ganttInstance.value.updateConfig({ dependencies: props.dependencies });
    ganttInstance.value.render();
  }
}, { deep: true });

watch(() => props.timeScale, (newScale) => {
  if (ganttInstance.value) {
    ganttInstance.value.updateConfig({ timeScale: newScale });
    ganttInstance.value.render();
  }
});

watch(() => props.theme, (newTheme) => {
  if (ganttInstance.value) {
    ganttInstance.value.updateConfig({ theme: newTheme });
    ganttInstance.value.render();
  }
});

// 生命周期
onMounted(() => {
  initGantt();
  
  // 全局点击监听（关闭右键菜单）
  document.addEventListener('click', closeContextMenu);
});

onUnmounted(() => {
  if (ganttInstance.value) {
    ganttInstance.value.destroy();
    ganttInstance.value = null;
  }
  
  document.removeEventListener('click', closeContextMenu);
});

// 方法
const closeContextMenu = () => {
  showContextMenu.value = false;
};

const handleEdit = () => {
  if (selectedTask.value) {
    emit('task-dblclick', selectedTask.value);
  }
  closeContextMenu();
};

const handleDelete = () => {
  if (selectedTask.value && ganttInstance.value) {
    ganttInstance.value.removeTask(selectedTask.value.id);
  }
  closeContextMenu();
};

const handleAddChild = () => {
  if (selectedTask.value && ganttInstance.value) {
    const newTask = ganttInstance.value.addTask({
      name: '新子任务',
      parent: selectedTask.value.id,
      startDate: new Date(selectedTask.value.startDate),
      endDate: new Date(selectedTask.value.startDate.getTime() + 5 * 24 * 60 * 60 * 1000),
      progress: 0,
      duration: 5,
    });
    emit('task-create', newTask);
  }
  closeContextMenu();
};

const handleDuplicate = () => {
  if (selectedTask.value && ganttInstance.value) {
    const newTask = ganttInstance.value.addTask({
      ...selectedTask.value,
      id: undefined as any,
      name: `${selectedTask.value.name} (复制)`,
    });
    emit('task-create', newTask);
  }
  closeContextMenu();
};

// 公开方法
defineExpose({
  gantt: ganttInstance,
  zoomIn: () => ganttInstance.value?.zoomIn(),
  zoomOut: () => ganttInstance.value?.zoomOut(),
  fitToScreen: () => ganttInstance.value?.fitToScreen(),
  getCriticalPath: () => ganttInstance.value?.getCriticalPath(),
  exportToPNG: () => ganttInstance.value?.exportToPNG(),
  exportToPDF: () => ganttInstance.value?.exportToPDF(),
  exportToExcel: () => ganttInstance.value?.exportToExcel(),
  undo: () => ganttInstance.value?.undo(),
  redo: () => ganttInstance.value?.redo(),
  refresh: () => ganttInstance.value?.render(),
  updateStats,
});
</script>

<style scoped>
.ldesign-gantt-wrapper {
  display: flex;
  flex-direction: column;
  height: 100%;
  position: relative;
}

.gantt-toolbar {
  flex-shrink: 0;
  padding: 12px;
  background: var(--gantt-toolbar-bg, #f5f5f5);
  border-bottom: 1px solid var(--gantt-border-color, #e0e0e0);
}

.gantt-container {
  flex: 1;
  overflow: hidden;
  position: relative;
  background: var(--gantt-bg, white);
}

.gantt-statusbar {
  flex-shrink: 0;
  padding: 8px 12px;
  background: var(--gantt-statusbar-bg, #f5f5f5);
  border-top: 1px solid var(--gantt-border-color, #e0e0e0);
  font-size: 12px;
  color: var(--gantt-text-muted, #666);
}

.gantt-context-menu {
  background: white;
  border: 1px solid #d0d0d0;
  border-radius: 4px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  padding: 4px 0;
  min-width: 150px;
}

.menu-item {
  padding: 8px 16px;
  cursor: pointer;
  transition: background 0.2s;
  font-size: 14px;
}

.menu-item:hover {
  background: #f0f0f0;
}

.menu-divider {
  height: 1px;
  background: #e0e0e0;
  margin: 4px 0;
}

/* 深色主题支持 */
:global(.dark) .gantt-context-menu {
  background: #2c2c2c;
  border-color: #444;
}

:global(.dark) .menu-item {
  color: #e0e0e0;
}

:global(.dark) .menu-item:hover {
  background: #3a3a3a;
}

:global(.dark) .menu-divider {
  background: #444;
}
</style>
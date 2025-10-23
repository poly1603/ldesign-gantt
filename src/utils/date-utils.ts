/**
 * 日期工具函数
 */

import {
  addDays,
  addWeeks,
  addMonths,
  addQuarters,
  addYears,
  startOfDay,
  startOfWeek,
  startOfMonth,
  startOfQuarter,
  startOfYear,
  endOfDay,
  endOfWeek,
  endOfMonth,
  differenceInDays,
  format,
  isWeekend,
  isSameDay
} from 'date-fns';

import type { TimeScale } from '../types/config';

/**
 * 添加工作日（跳过周末和节假日）
 */
export function addWorkingDays(
  date: Date,
  days: number,
  workingDays: number[] = [1, 2, 3, 4, 5], // 默认周一到周五
  holidays: Date[] = []
): Date {
  let current = new Date(date);
  let remaining = Math.abs(days);
  const direction = days >= 0 ? 1 : -1;

  while (remaining > 0) {
    current = addDays(current, direction);

    const dayOfWeek = current.getDay();
    const isWorkingDay = workingDays.includes(dayOfWeek);
    const isHoliday = holidays.some(holiday => isSameDay(current, holiday));

    if (isWorkingDay && !isHoliday) {
      remaining--;
    }
  }

  return current;
}

/**
 * 计算工作日天数（跳过周末和节假日）
 */
export function getWorkingDaysBetween(
  startDate: Date,
  endDate: Date,
  workingDays: number[] = [1, 2, 3, 4, 5],
  holidays: Date[] = []
): number {
  let count = 0;
  let current = new Date(startDate);
  const end = new Date(endDate);

  while (current <= end) {
    const dayOfWeek = current.getDay();
    const isWorkingDay = workingDays.includes(dayOfWeek);
    const isHoliday = holidays.some(holiday => isSameDay(current, holiday));

    if (isWorkingDay && !isHoliday) {
      count++;
    }

    current = addDays(current, 1);
  }

  return count;
}

/**
 * 根据时间刻度添加时间
 */
export function addTime(date: Date, amount: number, scale: TimeScale): Date {
  switch (scale) {
    case 'hour':
      return new Date(date.getTime() + amount * 60 * 60 * 1000);
    case 'day':
      return addDays(date, amount);
    case 'week':
      return addWeeks(date, amount);
    case 'month':
      return addMonths(date, amount);
    case 'quarter':
      return addQuarters(date, amount);
    case 'year':
      return addYears(date, amount);
    default:
      return date;
  }
}

/**
 * 根据时间刻度获取开始时间
 */
export function getStartOfPeriod(date: Date, scale: TimeScale): Date {
  switch (scale) {
    case 'hour':
      return new Date(date.getFullYear(), date.getMonth(), date.getDate(), date.getHours(), 0, 0, 0);
    case 'day':
      return startOfDay(date);
    case 'week':
      return startOfWeek(date, { weekStartsOn: 1 }); // 周一开始
    case 'month':
      return startOfMonth(date);
    case 'quarter':
      return startOfQuarter(date);
    case 'year':
      return startOfYear(date);
    default:
      return date;
  }
}

/**
 * 根据时间刻度获取结束时间
 */
export function getEndOfPeriod(date: Date, scale: TimeScale): Date {
  switch (scale) {
    case 'hour':
      return new Date(date.getFullYear(), date.getMonth(), date.getDate(), date.getHours(), 59, 59, 999);
    case 'day':
      return endOfDay(date);
    case 'week':
      return endOfWeek(date, { weekStartsOn: 1 });
    case 'month':
      return endOfMonth(date);
    case 'quarter':
      return endOfDay(addMonths(startOfQuarter(date), 3) as Date);
    case 'year':
      return endOfDay(new Date(date.getFullYear(), 11, 31));
    default:
      return date;
  }
}

/**
 * 格式化日期（根据时间刻度）
 */
export function formatDate(date: Date, scale: TimeScale): string {
  switch (scale) {
    case 'hour':
      return format(date, 'HH:mm');
    case 'day':
      return format(date, 'MM/dd');
    case 'week':
      return format(date, 'ww周');
    case 'month':
      return format(date, 'yyyy/MM');
    case 'quarter':
      return `Q${Math.floor(date.getMonth() / 3) + 1} ${date.getFullYear()}`;
    case 'year':
      return format(date, 'yyyy');
    default:
      return format(date, 'yyyy/MM/dd');
  }
}

/**
 * 检查是否是工作日
 */
export function isWorkingDay(
  date: Date,
  workingDays: number[] = [1, 2, 3, 4, 5],
  holidays: Date[] = []
): boolean {
  const dayOfWeek = date.getDay();
  const isWorking = workingDays.includes(dayOfWeek);
  const isHoliday = holidays.some(holiday => isSameDay(date, holiday));

  return isWorking && !isHoliday;
}

/**
 * 获取两个日期之间的所有日期
 */
export function getDatesBetween(startDate: Date, endDate: Date): Date[] {
  const dates: Date[] = [];
  let current = new Date(startDate);

  while (current <= endDate) {
    dates.push(new Date(current));
    current = addDays(current, 1);
  }

  return dates;
}

/**
 * 检查日期范围是否重叠
 */
export function isDateRangeOverlap(
  start1: Date,
  end1: Date,
  start2: Date,
  end2: Date
): boolean {
  return start1 <= end2 && start2 <= end1;
}

/**
 * 计算日期差（天数）
 */
export function getDaysDifference(startDate: Date, endDate: Date): number {
  return differenceInDays(endDate, startDate);
}


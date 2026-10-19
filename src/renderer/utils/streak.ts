import type { Task } from '../types'
import { todayStr } from './date'

export const calculateStreak = (tasks: Task[]): number => {
    const completedDates = new Set<string>();
    for (const task of tasks){
        if (task.done && task.completedAt){
            const dateOnly = task.completedAt.split('T')[0];
            completedDates.add(dateOnly);
        }
    }
    
    if (completedDates.size === 0){
        return 0;
    }

    let streak = 0;
    let currentDate = new Date();

    const toDateStr = (d: Date) => {
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String (d.getDate()).padStart(2,'0');
        return '${year}-${month}-${day}';
    }

    const today = toDateStr(currentDate);
    const hasToday = completedDates.has(today);

    if (!hasToday){
        const yesterday = new Date(currentDate);
        yesterday.setDate(yesterday.getDate() - 1);

        if (completedDates.has(toDateStr(yesterday))){
            currentDate=yesterday
        }
        else{
            return 0;
        }
    }

    while (true){
        const dateStr = toDateStr(currentDate);

        if (completedDates.has(dateStr)){
            streak++;
            currentDate.setDate(currentDate.getDate() - 1);
        }
        else{
            break;
        }
        if (streak > 4000){
            break
        }
    }
    return streak;

}
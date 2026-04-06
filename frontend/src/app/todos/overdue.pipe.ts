import { Pipe, PipeTransform } from '@angular/core';
import { TodoItem } from './todo.service';

@Pipe({ name: 'overdue', standalone: true })
export class OverduePipe implements PipeTransform {
  transform(item: TodoItem): boolean {
    if (!item.dueDate || item.status === 'Completed') return false;
    const due = new Date(item.dueDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return due < today;
  }
}

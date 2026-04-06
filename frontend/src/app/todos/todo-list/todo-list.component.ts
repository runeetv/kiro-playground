import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TodoItem, TodoService } from '../todo.service';
import { OverduePipe } from '../overdue.pipe';
import { TodoFormComponent } from '../todo-form/todo-form.component';
import { NotificationService } from '../../core/notification.service';
import { AuthService } from '../../auth/auth.service';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-todo-list',
  standalone: true,
  imports: [CommonModule, FormsModule, OverduePipe, TodoFormComponent],
  templateUrl: './todo-list.component.html',
  styleUrl: './todo-list.component.scss'
})
export class TodoListComponent implements OnInit {
  todos: TodoItem[] = [];
  loading = false;
  showForm = false;
  editingTodo: TodoItem | null = null;

  // Filter & search (Task 8.1)
  statusFilter: string = '';
  searchTerm: string = '';

  constructor(
    private todoService: TodoService,
    private auth: AuthService,
    private router: Router,
    private notify: NotificationService
  ) {}

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading = true;
    this.todoService.getAll().subscribe({
      next: (items) => { this.todos = items; this.loading = false; },
      error: (err: HttpErrorResponse) => {
        this.loading = false;
        this.notify.error(err.error?.error ?? 'Failed to load todos');
      }
    });
  }

  get filteredTodos(): TodoItem[] {
    return this.todos.filter(t => {
      const matchesStatus = !this.statusFilter || t.status === this.statusFilter;
      const matchesSearch = !this.searchTerm ||
        t.title.toLowerCase().includes(this.searchTerm.toLowerCase());
      return matchesStatus && matchesSearch;
    });
  }

  openCreate() {
    this.editingTodo = null;
    this.showForm = true;
  }

  openEdit(todo: TodoItem) {
    this.editingTodo = todo;
    this.showForm = true;
  }

  onSaved(item: TodoItem) {
    if (this.editingTodo) {
      this.todos = this.todos.map(t => t.id === item.id ? item : t);
      this.notify.success('Todo updated');
    } else {
      this.todos = [item, ...this.todos];
      this.notify.success('Todo created');
    }
    this.showForm = false;
    this.editingTodo = null;
  }

  onCancelled() {
    this.showForm = false;
    this.editingTodo = null;
  }

  confirmDelete(todo: TodoItem) {
    if (!confirm(`Delete "${todo.title}"?`)) return;
    this.todoService.delete(todo.id).subscribe({
      next: () => {
        this.todos = this.todos.filter(t => t.id !== todo.id);
        this.notify.success('Todo deleted');
      },
      error: (err: HttpErrorResponse) => {
        this.notify.error(err.error?.error ?? 'Failed to delete todo');
      }
    });
  }

  clearFilters() {
    this.statusFilter = '';
    this.searchTerm = '';
  }

  logout() {
    this.auth.logout();
  }
}

import { Component, Input, Output, EventEmitter, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { TodoItem, TodoService } from '../todo.service';
import { NotificationService } from '../../core/notification.service';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-todo-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './todo-form.component.html',
  styleUrl: './todo-form.component.scss'
})
export class TodoFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private todoService = inject(TodoService);
  private notify = inject(NotificationService);

  @Input() todo: TodoItem | null = null;
  @Output() saved = new EventEmitter<TodoItem>();
  @Output() cancelled = new EventEmitter<void>();

  form = this.fb.group({
    title: ['', Validators.required],
    description: [''],
    dueDate: [''],
    status: ['Pending']
  });
  loading = false;

  ngOnInit() {
    if (this.todo) {
      this.form.patchValue({
        title: this.todo.title,
        description: this.todo.description ?? '',
        dueDate: this.todo.dueDate ? this.todo.dueDate.substring(0, 10) : '',
        status: this.todo.status
      });
    }
  }

  submit() {
    if (this.form.invalid) return;
    this.loading = true;
    const { title, description, dueDate, status } = this.form.value;
    const req = {
      title: title!,
      description: description || undefined,
      dueDate: dueDate || undefined,
      status: status || undefined
    };

    const op = this.todo
      ? this.todoService.update(this.todo.id, req)
      : this.todoService.create(req);

    op.subscribe({
      next: (item) => {
        this.loading = false;
        this.saved.emit(item);
      },
      error: (err: HttpErrorResponse) => {
        this.loading = false;
        this.notify.error(err.error?.error ?? 'Failed to save todo');
      }
    });
  }

  cancel() {
    this.cancelled.emit();
  }
}

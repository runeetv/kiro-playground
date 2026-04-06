import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface TodoItem {
  id: string;
  title: string;
  description?: string;
  status: 'Pending' | 'InProgress' | 'Completed';
  dueDate?: string;
  createdAt: string;
}

export interface CreateTodoRequest {
  title: string;
  description?: string;
  dueDate?: string;
}

export interface UpdateTodoRequest {
  title?: string;
  description?: string;
  dueDate?: string;
  status?: string;
}

@Injectable({ providedIn: 'root' })
export class TodoService {
  constructor(private http: HttpClient) {}

  getAll(): Observable<TodoItem[]> {
    return this.http.get<TodoItem[]>('/api/todos');
  }

  create(req: CreateTodoRequest): Observable<TodoItem> {
    return this.http.post<TodoItem>('/api/todos', req);
  }

  update(id: string, req: UpdateTodoRequest): Observable<TodoItem> {
    return this.http.put<TodoItem>(`/api/todos/${id}`, req);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`/api/todos/${id}`);
  }
}

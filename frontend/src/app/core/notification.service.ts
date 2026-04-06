import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

export interface Notification {
  message: string;
  type: 'success' | 'error' | 'info';
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private _notifications = new Subject<Notification>();
  notifications$ = this._notifications.asObservable();

  success(message: string) {
    this._notifications.next({ message, type: 'success' });
  }

  error(message: string) {
    this._notifications.next({ message, type: 'error' });
  }

  info(message: string) {
    this._notifications.next({ message, type: 'info' });
  }
}

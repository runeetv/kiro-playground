import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import { Notification, NotificationService } from '../notification.service';

@Component({
  selector: 'app-notification',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (current) {
      <div class="toast" [class]="'toast-' + current.type">
        {{ current.message }}
      </div>
    }
  `,
  styles: [`
    .toast {
      position: fixed;
      bottom: 1.5rem;
      right: 1.5rem;
      padding: 0.75rem 1.25rem;
      border-radius: 6px;
      font-size: 0.9rem;
      z-index: 999;
      box-shadow: 0 2px 8px rgba(0,0,0,0.15);
      animation: fadeIn 0.2s ease;
    }
    .toast-success { background: #c6f6d5; color: #22543d; }
    .toast-error { background: #fed7d7; color: #742a2a; }
    .toast-info { background: #bee3f8; color: #2a4365; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
  `]
})
export class NotificationComponent implements OnInit, OnDestroy {
  current: Notification | null = null;
  private sub?: Subscription;
  private timer?: ReturnType<typeof setTimeout>;

  constructor(private notify: NotificationService) {}

  ngOnInit() {
    this.sub = this.notify.notifications$.subscribe(n => {
      this.current = n;
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.current = null, 3000);
    });
  }

  ngOnDestroy() {
    this.sub?.unsubscribe();
    clearTimeout(this.timer);
  }
}

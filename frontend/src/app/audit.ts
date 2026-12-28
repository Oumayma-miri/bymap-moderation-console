import { Component, inject, OnInit, signal } from '@angular/core';
import { DatePipe, JsonPipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-audit',
  imports: [DatePipe, JsonPipe],
  template: `
    <main>
      <h1>Audit log</h1>
      @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
      @if (loading()) { <p>Loading entries…</p> }
      @if (list(); as l) {
        <div class="scroll"><table>
          <tr><th>Date</th><th>Actor</th><th>Action</th><th>Entity</th><th>Reason</th><th>Before</th><th>After</th></tr>
          @for (e of l.items; track e._id) {
            <tr>
              <td>{{ e.createdAt | date: 'medium' }}</td>
              <td>{{ e.actor?.username }} ({{ e.actor?.role }})</td>
              <td>{{ e.action }}</td>
              <td>{{ e.entityType }}<br><small>{{ e.entityId }}</small></td>
              <td>{{ e.reason }}</td>
              <td><pre>{{ e.before | json }}</pre></td>
              <td><pre>{{ e.after | json }}</pre></td>
            </tr>
          } @empty { <tr><td colspan="7">No actions recorded yet.</td></tr> }
        </table></div>
        <nav>
          <button [disabled]="l.page <= 1 || loading()" (click)="load(l.page - 1)">Previous</button>
          <span>Page {{ l.page }} of {{ l.pages || 1 }} ({{ l.total }} entries)</span>
          <button [disabled]="l.page >= l.pages || loading()" (click)="load(l.page + 1)">Next</button>
        </nav>
      }
    </main>
  `,
  styles: `
    .scroll { overflow-x:auto; }
    table { width:100%; border-collapse:collapse; background:var(--card); }
    td, th { text-align:left; vertical-align:top; padding:.4rem .6rem; border-bottom:1px solid var(--line); }
    pre { margin:0; font-size:.8rem; }
  `,
})
export class Audit implements OnInit {
  private http = inject(HttpClient);
  list = signal<any>(null);
  loading = signal(false);
  error = signal('');

  ngOnInit() { this.load(1); }

  load(page: number) {
    this.loading.set(true);
    this.error.set('');
    this.http.get<any>('/api/audit-logs', { params: { page, limit: 20 } }).subscribe({
      next: result => { this.list.set(result); this.loading.set(false); },
      error: () => { this.error.set('Could not load the audit log.'); this.loading.set(false); },
    });
  }
}

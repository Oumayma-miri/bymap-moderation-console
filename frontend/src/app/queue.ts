import { Component, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Auth } from './auth';

// Values must match the enums in backend/src/models/Report.js
const REASONS = ['spam', 'scam', 'hateful_content', 'other'];
const ACTIONS = [
  { value: 'dismiss', label: 'Dismiss report' },
  { value: 'remove_post', label: 'Remove post' },
  { value: 'warn_author', label: 'Warn author' },
  { value: 'suspend_author', label: 'Suspend author' },
];

@Component({ selector: 'app-queue', imports: [FormsModule, DatePipe], templateUrl: './queue.html' })
export class Queue implements OnInit {
  private http = inject(HttpClient);
  private auth = inject(Auth);

  reasons = REASONS;
  filters = { status: 'open', reason: '', city: '' };
  cities = signal<{ cityId: string; city: string }[]>([]);
  list = signal<{ items: any[]; total: number; page: number; pages: number } | null>(null);
  selected = signal<any>(null);
  loading = signal(false);
  saving = signal(false);
  message = signal('');
  reason = '';
  pending: { value: string; label: string } | null = null;
  private listRequest = 0;
  private wantedId = '';

  get actions() {
    const isAdmin = this.auth.session()?.user.role === 'admin';
    return ACTIONS.filter(a => isAdmin || a.value !== 'suspend_author');
  }

  ngOnInit() {
    // The statistics API already returns every city that has reports
    this.http.get<any>('/api/statistics').subscribe({
      next: s => this.cities.set(s.received.byCity),
      error: () => this.message.set('Could not load the city filter.'),
    });
    this.load(1);
  }

  load(page: number) {
    const request = ++this.listRequest;
    const params: Record<string, string | number> = { page, limit: 10 };
    for (const [key, value] of Object.entries(this.filters)) if (value) params[key] = value;
    this.loading.set(true);
    this.http.get<any>('/api/reports', { params }).subscribe({
      next: result => {
        if (request !== this.listRequest) return; // ignore out-of-date answers
        // The last page can empty after a decision
        if (!result.items.length && page > 1) return this.load(page - 1);
        this.list.set(result);
        this.loading.set(false);
      },
      error: () => { this.loading.set(false); this.message.set('Could not load reports.'); },
    });
  }

  filter() { this.close(); this.message.set(''); this.load(1); }

  open(id: string) {
    this.close();
    this.wantedId = id;
    this.message.set('');
    this.http.get<any>(`/api/reports/${id}`).subscribe({
      next: report => { if (id === this.wantedId) this.selected.set(report); },
      error: () => this.message.set('Could not open this report.'),
    });
  }

  close() { this.wantedId = ''; this.selected.set(null); this.pending = null; this.reason = ''; }

  confirm() {
    if (!this.pending || !this.reason.trim()) return;
    this.saving.set(true);
    const body = { action: this.pending.value, reason: this.reason.trim() };
    this.http.post<any>(`/api/reports/${this.selected()._id}/decision`, body).subscribe({
      next: r => this.finish(`Decision saved. Reports closed: ${r.closedReports}.`),
      error: e => {
        const text = e.error?.message ?? 'The decision was not saved.';
        if (e.status === 409) this.finish(text);
        else { this.message.set(text); this.saving.set(false); }
      },
    });
  }

  private finish(text: string) {
    this.saving.set(false);
    this.close();
    this.message.set(text);
    this.load(this.list()?.page ?? 1);
  }
}

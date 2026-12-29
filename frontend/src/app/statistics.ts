import { Component, inject, OnInit, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';

type Count = { date?: string; city?: string; count: number };
type Row = { label: string; received: number; handled: number };

function merge(received: Count[], handled: Count[], key: 'date' | 'city'): Row[] {
  const rows = new Map<string, Row>();
  const add = (list: Count[], field: 'received' | 'handled') => {
    for (const item of list) {
      const label = item[key]!;
      const row = rows.get(label) ?? { label, received: 0, handled: 0 };
      row[field] = item.count;
      rows.set(label, row);
    }
  };
  add(received, 'received');
  add(handled, 'handled');
  return [...rows.values()];
}

@Component({
  selector: 'app-statistics',
  template: `
    <main>
      <h1>Statistics</h1>
      @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
      @else if (!data()) { <p>Loading statistics…</p> }
      @if (data(); as d) {
        <div class="cards">
          <p><b>{{ d.received }}</b> reports received</p>
          <p><b>{{ d.handled }}</b> reports handled</p>
          <p><b>{{ d.average }}</b> average handling time (minutes)</p>
        </div>
        <p>Days follow Tunis time.</p>
        @for (chart of d.charts; track chart.title) {
          <h2>{{ chart.title }}</h2>
          <div class="scroll"><table>
            <tr><th>{{ chart.column }}</th><th>Received</th><th>Handled</th></tr>
            @for (row of chart.rows; track row.label) {
              <tr>
                <td>{{ row.label }}</td>
                <td><span class="bar" [style.width.px]="150 * row.received / chart.max"></span> {{ row.received }}</td>
                <td><span class="bar done" [style.width.px]="150 * row.handled / chart.max"></span> {{ row.handled }}</td>
              </tr>
            }
          </table></div>
        }
      }
    </main>
  `,
  styles: `
    .cards { display:flex; flex-wrap:wrap; gap:1rem; }
    .cards p { flex:1 1 200px; background:var(--card); border:1px solid var(--line); padding:1rem; margin:0; }
    .cards b { display:block; font-size:2rem; }
    .scroll { overflow-x:auto; }
    td, th { text-align:left; padding:.2rem 1rem .2rem 0; white-space:nowrap; }
    .bar { display:inline-block; height:.8rem; background:var(--accent); }
    .done { background:var(--ink); }
  `,
})
export class Statistics implements OnInit {
  private http = inject(HttpClient);
  data = signal<any>(null);
  error = signal('');

  ngOnInit() {
    this.http.get<any>('/api/statistics').subscribe({
      next: s => {
        const chart = (title: string, column: string, rows: Row[]) =>
          ({ title, column, rows, max: Math.max(1, ...rows.map(r => Math.max(r.received, r.handled))) });
        this.data.set({
          received: s.received.byDay.reduce((sum: number, d: Count) => sum + d.count, 0),
          handled: s.totalHandled,
      average: s.averageHandlingTimeMinutes >= 1440
      ? (s.averageHandlingTimeMinutes / 1440).toFixed(1) + ' days'
     : s.averageHandlingTimeMinutes >= 60
    ? (s.averageHandlingTimeMinutes / 60).toFixed(1) + ' hours'
    : Math.round(s.averageHandlingTimeMinutes) + ' min',          charts: [
            chart('Per city', 'City', merge(s.received.byCity, s.handled.byCity, 'city')),
            chart('Per day', 'Date', merge(s.received.byDay, s.handled.byDay, 'date')
              .sort((a, b) => a.label.localeCompare(b.label))),
          ],
        });
      },
      error: () => this.error.set('Could not load statistics. Reload the page to try again.'),
    });
  }
}

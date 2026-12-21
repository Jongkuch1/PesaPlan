import {
  Chart as ChartJS, ArcElement, BarElement, CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend, Filler,
} from 'chart.js';
import { Doughnut, Bar, Line } from 'react-chartjs-2';
import { CATEGORY_COLORS, compact, money, monthLabel, dateLabel } from '../format.js';

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend, Filler);
ChartJS.defaults.font.family = "'Inter', system-ui, sans-serif";
ChartJS.defaults.color = '#475569';

const grid = { color: '#eef2f7' };

export function CategoryDoughnut({ data, currency }) {
  return (
    <Doughnut
      data={{
        labels: data.map((d) => d.category),
        datasets: [{ data: data.map((d) => d.total), backgroundColor: data.map((d) => CATEGORY_COLORS[d.category] || '#94a3b8'), borderWidth: 2, borderColor: '#fff' }],
      }}
      options={{
        maintainAspectRatio: false,
        cutout: '62%',
        plugins: {
          legend: { position: 'bottom', labels: { boxWidth: 10, boxHeight: 10, padding: 12 } },
          tooltip: { callbacks: { label: (c) => ` ${c.label}: ${money(c.parsed, currency)}` } },
        },
      }}
    />
  );
}

export function TrendBar({ data, currency }) {
  return (
    <Bar
      data={{
        labels: data.map((d) => monthLabel(d.month, true)),
        datasets: [
          { label: 'Money in', data: data.map((d) => d.income), backgroundColor: '#15803d', borderRadius: 4 },
          { label: 'Money out', data: data.map((d) => d.expenses), backgroundColor: '#f97316', borderRadius: 4 },
        ],
      }}
      options={{
        maintainAspectRatio: false,
        scales: { y: { grid, ticks: { callback: (v) => compact(v) } }, x: { grid: { display: false } } },
        plugins: {
          legend: { position: 'bottom', labels: { boxWidth: 10, boxHeight: 10 } },
          tooltip: { callbacks: { label: (c) => ` ${c.dataset.label}: ${money(c.parsed.y, currency)}` } },
        },
      }}
    />
  );
}

export function DailyLine({ data, month, currency }) {
  const [y, m] = month.split('-').map(Number);
  const inMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  // For the current month, stop the line at today instead of showing empty future days.
  const now = new Date().toISOString();
  const days = now.slice(0, 7) === month ? Number(now.slice(8, 10)) : inMonth;
  const totals = Object.fromEntries(data.map((d) => [d.day, d.total]));
  const labels = Array.from({ length: days }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`);
  return (
    <Line
      data={{
        labels: labels.map(dateLabel),
        datasets: [{ label: 'Spent', data: labels.map((l) => totals[l] || 0), borderColor: '#2563eb', backgroundColor: 'rgba(37,99,235,.08)', fill: true, tension: 0.3, pointRadius: 0, pointHitRadius: 8 }],
      }}
      options={{
        maintainAspectRatio: false,
        scales: { y: { grid, ticks: { callback: (v) => compact(v) } }, x: { grid: { display: false }, ticks: { maxTicksLimit: 8 } } },
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => ` ${money(c.parsed.y, currency)}` } } },
      }}
    />
  );
}

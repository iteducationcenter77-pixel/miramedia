// Fee rules of the Institute Manager (same as public/institutemanager/js/logic.js), used read-only
// by MIRΛ Admin to show an institute's dues and collection.

export interface ImStudent {
  id: string;
  name?: string;
  code?: string;
  photo?: string;
  mobile?: string;
  phone?: string;
  courseId?: string;
  batchId?: string;
  monthlyFee?: number | string;
  admissionFee?: number | string;
  admissionDate?: string;
  durationMonths?: number | string;
  status?: string;
  leftDate?: string;
}
export interface ImPayment {
  id: string;
  studentId?: string;
  date?: string;
  total?: number | string;
  receiptNo?: string;
  mode?: string;
  items?: { type?: string; month?: string; amount?: number | string; full?: boolean }[];
}
export interface ImData {
  settings: Record<string, string | undefined>;
  students: ImStudent[];
  courses: { id: string; name?: string; monthlyFee?: number | string; durationMonths?: number | string }[];
  batches: { id: string; name?: string; time?: string }[];
  payments: ImPayment[];
  expenses: { id: string; date?: string; amount?: number | string; title?: string; category?: string }[];
  attendance: { id: string; date?: string; records?: Record<string, string> }[];
}

const num = (v: unknown) => Number(v) || 0;
export const monthOf = (d?: string) => String(d || "").slice(0, 7);
export function thisMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
export function addMonths(m: string, n: number) {
  const [y, mo] = m.split("-").map(Number);
  const d = new Date(y, mo - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
function monthRange(from: string, to: string) {
  const out: string[] = [];
  if (!from || !to || from > to) return out;
  for (let m = from; m <= to && out.length < 600; m = addMonths(m, 1)) out.push(m);
  return out;
}

export function makeLogic(data: ImData) {
  const paid = new Map<string, Map<string, { amt: number; full: boolean }>>();
  const admission = new Map<string, number>();
  for (const p of data.payments) {
    const sid = p.studentId || "";
    for (const it of p.items || []) {
      const amt = num(it.amount);
      if (it.type === "monthly" && it.month) {
        if (!paid.has(sid)) paid.set(sid, new Map());
        const m = paid.get(sid)!;
        const cur = m.get(it.month) || { amt: 0, full: false };
        cur.amt += amt;
        cur.full = cur.full || !!it.full;
        m.set(it.month, cur);
      } else if (it.type === "admission") {
        admission.set(sid, (admission.get(sid) || 0) + amt);
      }
    }
  }

  function lastBillable(s: ImStudent, upto: string) {
    let last = upto;
    const d = num(s.durationMonths);
    if (d > 0 && s.admissionDate) {
      const end = addMonths(monthOf(s.admissionDate), d - 1);
      if (end < last) last = end;
    }
    if (s.status !== "active" && s.leftDate) {
      const lm = monthOf(s.leftDate);
      if (lm < last) last = lm;
    }
    return last;
  }

  function dues(s: ImStudent, upto = thisMonth()) {
    const fee = num(s.monthlyFee);
    const pm = paid.get(s.id) || new Map();
    const months = s.admissionDate ? monthRange(monthOf(s.admissionDate), lastBillable(s, upto)) : [];
    let monthly = 0;
    let unpaidMonths = 0;
    for (const month of months) {
      const p = pm.get(month) || { amt: 0, full: false };
      const due = p.full ? 0 : Math.max(0, fee - p.amt);
      if (due > 0) unpaidMonths += 1;
      monthly += due;
    }
    const adm = Math.max(0, num(s.admissionFee) - (admission.get(s.id) || 0));
    return { total: monthly + adm, months: unpaidMonths };
  }

  const collectedIn = (m: string) => data.payments.filter((p) => monthOf(p.date) === m).reduce((a, p) => a + num(p.total), 0);
  const receiptsIn = (m: string) => data.payments.filter((p) => monthOf(p.date) === m).length;
  const expensesIn = (m: string) => data.expenses.filter((e) => monthOf(e.date) === m).reduce((a, e) => a + num(e.amount), 0);
  const collectedUpTo = (m: string) => data.payments.filter((p) => monthOf(p.date) <= m).reduce((a, p) => a + num(p.total), 0);
  const expensesUpTo = (m: string) => data.expenses.filter((e) => monthOf(e.date) <= m).reduce((a, e) => a + num(e.amount), 0);

  return { dues, collectedIn, receiptsIn, expensesIn, collectedUpTo, expensesUpTo };
}

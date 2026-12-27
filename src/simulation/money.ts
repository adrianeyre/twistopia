import { monthNumber } from './calendar.ts';
import type { ParkState } from './state.ts';

/** Everything that can change the balance. Money in comes first. */
export const INCOME = ['entry', 'passes', 'rides', 'stalls', 'salvage', 'borrowed'] as const;
export const SPENDING = [
  'building',
  'land',
  'running',
  'wages',
  'stock',
  'research',
  'shows',
  'interest',
  'repaid',
] as const;
export type Category = (typeof INCOME)[number] | (typeof SPENDING)[number];

export const CATEGORY_NAMES: Readonly<Record<Category, string>> = {
  entry: 'Entry tickets',
  passes: 'Fast passes',
  rides: 'Ride tickets',
  stalls: 'Stall sales',
  salvage: 'Sold for scrap',
  borrowed: 'Money borrowed',
  building: 'Building',
  land: 'Shaping the land',
  running: 'Running costs',
  wages: 'Staff wages',
  stock: 'Stock for Stalls',
  research: 'Research',
  shows: 'Fireworks',
  interest: 'Loan interest',
  repaid: 'Loan repaid',
};

/** One month of the income report. Money spent is negative. All amounts are in pennies. */
export interface MonthReport {
  readonly month: number;
  /** The balance when the month began. */
  readonly opening: number;
  readonly totals: Record<Category, number>;
}

export const newMonth = (month: number, opening: number): MonthReport => ({
  month,
  opening,
  totals: Object.fromEntries([...INCOME, ...SPENDING].map((category) => [category, 0])) as Record<
    Category,
    number
  >,
});

/** The only way to change the balance, which is why the report always adds up. */
export function post(state: ParkState, category: Category, pennies: number): void {
  if (!Number.isInteger(pennies)) throw new Error('Money must be a whole number of pennies');
  if (pennies === 0) return;
  const month = monthNumber(state.step);
  let report = state.report.at(-1);
  if (report?.month !== month) {
    report = newMonth(month, state.money);
    state.report.push(report);
  }
  report.totals[category] += pennies;
  state.money += pennies;
}

/** Wages and running costs are always paid, but nothing new can be bought without the money. */
export const canAfford = (
  { money, unlimitedMoney }: Pick<ParkState, 'money' | 'unlimitedMoney'>,
  pennies: number,
): boolean => unlimitedMoney || pennies <= 0 || money >= pennies;

/** Says why something cannot be bought, or undefined if it can. */
export function moneyProblem(
  state: Pick<ParkState, 'money' | 'unlimitedMoney'>,
  pennies: number,
): string | undefined {
  if (canAfford(state, pennies)) return undefined;
  return state.money < 0
    ? 'Your balance is below zero. You cannot buy anything until it recovers.'
    : `You need ${formatMoney(pennies)} for that.`;
}

/** What the park earned in a month. Borrowing is not income, and repaying is not a cost. */
export const monthProfit = (report: MonthReport): number =>
  monthTotal(report) - report.totals.borrowed - report.totals.repaid;

export const monthTotal = ({ totals }: MonthReport): number =>
  Object.values(totals).reduce((sum, amount) => sum + amount, 0);

const POUNDS = new Intl.NumberFormat('en-GB', {
  style: 'currency',
  currency: 'GBP',
  trailingZeroDisplay: 'stripIfInteger',
});
export const formatMoney = (pennies: number): string => POUNDS.format(pennies / 100);

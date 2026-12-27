import { monthName } from '../simulation/calendar.ts';
import { CATEGORY_NAMES, INCOME, SPENDING, formatMoney, monthTotal } from '../simulation/money.ts';
import type { Category } from '../simulation/money.ts';
import { useGame } from '../stores/game.ts';
import { Modal } from './Modal.tsx';

const MONTHS_SHOWN = 6;

/** Money in and out for this month and earlier ones, newest first. */
export function ReportDialog({ onClose }: { readonly onClose: () => void }) {
  const report = useGame((state) => state.report);
  const months = report.slice(-MONTHS_SHOWN).reverse();
  const row = (category: Category) => (
    <tr key={category}>
      <th scope="row">{CATEGORY_NAMES[category]}</th>
      {months.map(({ month, totals }) => (
        <td key={month}>{formatMoney(totals[category])}</td>
      ))}
    </tr>
  );
  const heading = (text: string) => (
    <tr>
      <th scope="colgroup" colSpan={months.length + 1} className="section">
        {text}
      </th>
    </tr>
  );
  return (
    <Modal title="Income report" onClose={onClose} wide>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">Month</th>
              {months.map(({ month }, index) => (
                <th key={month} scope="col">
                  {monthName(month)}
                  {index === 0 && <span className="help"> so far</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {heading('Money in')}
            {INCOME.map(row)}
            {heading('Money out')}
            {SPENDING.map(row)}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">Profit or loss</th>
              {months.map((month) => (
                <td key={month.month}>{formatMoney(monthTotal(month))}</td>
              ))}
            </tr>
            <tr>
              <th scope="row">Balance at the end</th>
              {months.map((month) => (
                <td key={month.month}>{formatMoney(month.opening + monthTotal(month))}</td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
      <button type="button" className="primary" onClick={onClose}>
        Done
      </button>
    </Modal>
  );
}

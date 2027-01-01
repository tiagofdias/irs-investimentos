import { type Cells, hasSameSale, type TaxRow } from "../domain/rows";
import { useMessages } from "../i18n";

interface Props {
  sales: readonly Cells[];
  rows: readonly TaxRow[];
  /** Positions in `sales` of the lines to delete. */
  removed: readonly number[];
  /** Other tables point to these lines by number, so none can be deleted. */
  isLocked: boolean;
  onChange: (removed: number[]) => void;
}

function formatDate(cells: Cells, event: "Realizacao" | "Aquisicao"): string {
  return ["Ano", "Mes", "Dia"]
    .map((part) => (cells[`${part}${event}`] ?? "").padStart(2, "0"))
    .join("-");
}

/** Lists the sales in Anexo G, so that wrongly placed ones can be deleted. */
export function AnnexGSales({
  sales,
  rows,
  removed,
  isLocked,
  onChange,
}: Props) {
  const { messages } = useMessages();
  const text = messages.annexG;

  function toggle(position: number, isRemoved: boolean) {
    onChange(
      isRemoved
        ? [...removed, position]
        : removed.filter((item) => item !== position),
    );
  }

  return (
    <div className="review-table">
      <h3>{text.title}</h3>
      <p className="note">{text.help}</p>
      {isLocked && <p className="problem">{text.locked}</p>}
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">{text.remove}</th>
              <th scope="col">{text.line}</th>
              <th scope="col">{text.issuer}</th>
              <th scope="col">{text.saleDate}</th>
              <th scope="col">{text.saleValue}</th>
              <th scope="col">{text.purchaseDate}</th>
              <th scope="col">{text.purchaseValue}</th>
              <th scope="col">{text.inReport}</th>
            </tr>
          </thead>
          <tbody>
            {sales.map((sale, position) => {
              const isRemoved = removed.includes(position);
              return (
                <tr key={position} className={isRemoved ? "excluded" : ""}>
                  <td>
                    <input
                      type="checkbox"
                      aria-label={`${text.remove} ${sale.NLinha ?? ""}`}
                      checked={isRemoved}
                      disabled={isLocked}
                      onChange={({ target }) =>
                        toggle(position, target.checked)
                      }
                    />
                  </td>
                  <td>{sale.NLinha}</td>
                  <td>{sale.NIF}</td>
                  <td>{formatDate(sale, "Realizacao")}</td>
                  <td>{sale.ValorRealizacao}</td>
                  <td>{formatDate(sale, "Aquisicao")}</td>
                  <td>{sale.ValorAquisicao}</td>
                  <td>
                    {hasSameSale(rows, sale)
                      ? messages.review.yes
                      : messages.review.no}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

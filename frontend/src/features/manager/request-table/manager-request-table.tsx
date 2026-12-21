import Link from "next/link";
import { Leave, labels } from "@/lib/leave";
const date = (value: string | null) =>
  value
    ? new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(value + "T00:00:00Z"))
    : "—";
export default function ManagerRequestTable({ requests }: { requests: Leave[] }) {
  return (
    <div
      className="requests-table-scroll"
      role="region"
      aria-label="Team requests table, scroll horizontally for more columns"
      tabIndex={0}
    >
      <table className="requests-table">
        <caption className="sr-only">Team requests matching selected filters</caption>
        <thead>
          <tr>
            <th scope="col">Request ID</th>
            <th scope="col">Employee</th>
            <th scope="col">Leave category</th>
            <th scope="col">Date range</th>
            <th scope="col" className="numeric">
              Requested days
            </th>
            <th scope="col" className="numeric">
              Approved days
            </th>
            <th scope="col">Status</th>
            <th scope="col">Submitted date</th>
            <th scope="col">Action</th>
          </tr>
        </thead>
        <tbody>
          {requests.length ? (
            requests.map((item) => (
              <tr key={item.id}>
                <th scope="row">#{item.id}</th>
                <td>{item.employee_username}</td>
                <td>{labels[item.category]}</td>
                <td className="request-date-range">
                  {date(item.start_date)}
                  <br />
                  <span>to {date(item.end_date)}</span>
                </td>
                <td className="numeric">{item.total_days}</td>
                <td className="numeric">{item.approved_days}</td>
                <td>
                  <span className={"status status-" + item.status}>{labels[item.status]}</span>
                </td>
                <td>
                  {new Intl.DateTimeFormat("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                    timeZone: "Indian/Mauritius",
                  }).format(new Date(item.submitted_at))}
                </td>
                <td>
                  <Link
                    className="request-row-action"
                    aria-label={
                      (item.status === "PENDING" ? "Review" : "View") + " request #" + item.id
                    }
                    href={"/manager/requests/" + item.id + "/"}
                  >
                    {item.status === "PENDING" ? "Review" : "View"}
                  </Link>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td className="table-empty" colSpan={9}>
                No requests match these filters.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

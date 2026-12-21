"use client";
import { useRequestList } from "./use-request-list";
import Link from "next/link";
import ManagerRequestTable from "@/features/manager/request-table/manager-request-table";
import TeamFilters from "@/features/manager/team-filters/team-filters";
import Summary from "../request-summary/request-summary";
export default function Listing({ manager }: { manager: boolean }) {
  const {
    filter,
    employee,
    category,
    data,
    error,
    retry,
    setEmployee,
    setCategory,
    setData,
    setLink,
    setError,
    setRetry,
    change,
    page,
  } = useRequestList({ manager });
  return (
    <>
      <>{!manager && <h1>My requests</h1>}</>
      <div className={manager ? "request-filters" : ""}>
        {manager && (
          <TeamFilters
            employee={employee}
            category={category}
            onChange={(e, c) => {
              setEmployee(e);
              setCategory(c);
              setData(null);
              setLink("");
              setError("");
            }}
          />
        )}
        {manager ? (
          <label>
            Status
            <select value={filter} onChange={(e) => change(e.target.value)}>
              <option value="pending">Pending</option>
              <option value="processed">Processed</option>
              <option value="all">All requests</option>
            </select>
          </label>
        ) : (
          <Link className="auth-button" href="/employee/requests/new/">
            Request leave
          </Link>
        )}
        {manager && (
          <button
            onClick={() => {
              setEmployee("");
              setCategory("");
              change("pending");
            }}
          >
            Reset filters
          </button>
        )}
      </div>
      {error ? (
        <div role="alert">
          {error}
          <button
            onClick={() => {
              setError("");
              setRetry(retry + 1);
            }}
          >
            Try again
          </button>
        </div>
      ) : !data ? (
        <p role="status">Loading requests...</p>
      ) : (
        <>
          <p role="status">
            {data.count} matching requests; {data.results.length} on this page
          </p>
          {!manager && !data.results.length && <p className="panel">No requests in this view.</p>}
          {manager ? (
            <ManagerRequestTable requests={data.results} />
          ) : (
            data.results.map((item) => (
              <article className="panel" key={item.id}>
                <Summary item={item} />
                <p>
                  Submitted{" "}
                  {new Date(item.submitted_at).toLocaleString("en-GB", {
                    timeZone: "Indian/Mauritius",
                  })}
                </p>
                <Link href={`/${manager ? "manager" : "employee"}/requests/${item.id}/`}>
                  View request #{item.id}
                </Link>
              </article>
            ))
          )}
          <div className="requests-pagination">
            <button disabled={!data.previous} onClick={() => page(data.previous!)}>
              Previous
            </button>
            <button disabled={!data.next} onClick={() => page(data.next!)}>
              Next
            </button>
          </div>
        </>
      )}
    </>
  );
}

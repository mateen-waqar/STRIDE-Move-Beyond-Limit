import { useCallback, useEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { fetchSellerCustomers } from '../../services/sellerService.js';
import { formatPKR } from '../../utils/formatters.js';
import Notice from '../../components/ui/Notice.jsx';

export default function SellerCustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, totalCount: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  // A slow answer to an earlier search must not replace the results of the latest one
  const latestRequest = useRef(0);
  const loadCustomers = useCallback(async () => {
    latestRequest.current += 1;
    const request = latestRequest.current;
    setLoading(true);
    setError('');
    try {
      const res = await fetchSellerCustomers({ search, page, limit: 10 });
      if (request !== latestRequest.current) return;
      setCustomers(res.customers || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, totalCount: 0 });
    } catch (err) {
      if (request !== latestRequest.current) return;
      setError(err.response?.data?.message || 'Unable to load customers.');
    } finally {
      if (request === latestRequest.current) setLoading(false);
    }
  }, [search, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadCustomers();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadCustomers]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="display text-[2.75rem] sm:text-[3.25rem]">Customers</h1>
      </div>

      <div className="panel p-4">
        <div className="relative max-w-sm">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-body" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            aria-label="Search customers"
            placeholder="Name, email or phone"
            className="field pr-3 pl-9"
          />
        </div>
      </div>

      {error && <Notice>{error}</Notice>}

      <div className="overflow-x-auto panel">
        {loading ? (
          <div className="p-12 text-center text-[15px] text-body">Loading customers…</div>
        ) : customers.length === 0 ? (
          <div className="p-12 text-center text-[15px] text-body">No customers match.</div>
        ) : (
          <table className="data-table min-w-[700px]">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Orders</th>
                <th>Spent</th>
                <th>Last order</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c._id}>
                  <td className="font-medium text-ink">{c.name}</td>
                  <td className="text-body">{c.email}</td>
                  <td className="text-body">{c.phone || '—'}</td>
                  <td className="text-ink">{c.totalOrders}</td>
                  <td className="font-semibold text-ink">{formatPKR(c.totalSpending)}</td>
                  <td className="text-body">
                    {c.lastOrderDate
                      ? new Date(c.lastOrderDate).toLocaleDateString('en-PK', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })
                      : 'No orders'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-[15px] text-body">
          <span>
            Page {pagination.page} of {pagination.totalPages} ({pagination.totalCount} customers)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="btn btn-sm"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="btn btn-sm"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { fetchSellerCustomers } from '../../services/sellerService.js';
import { formatPKR } from '../../utils/formatters.js';

export default function SellerCustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, totalCount: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchSellerCustomers({ search, page, limit: 10 });
      setCustomers(res.customers || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, totalCount: 0 });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load customers.');
    } finally {
      setLoading(false);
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
        <p className="text-[11px] font-semibold tracking-[0.2em] text-neutral-500 uppercase">
          Directory
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-neutral-950">Customers</h1>
      </div>

      <div className="border border-neutral-200 bg-white p-4">
        <div className="relative max-w-sm">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search name, email, or phone..."
            className="w-full border border-neutral-300 py-2 pr-3 pl-9 text-xs focus:border-neutral-950 focus:outline-none"
          />
        </div>
      </div>

      {error && (
        <div className="border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-x-auto border border-neutral-200 bg-white">
        {loading ? (
          <div className="p-12 text-center text-xs tracking-[0.16em] text-neutral-500 uppercase">
            Loading customers...
          </div>
        ) : customers.length === 0 ? (
          <div className="p-12 text-center text-xs text-neutral-500">
            No registered customers found.
          </div>
        ) : (
          <table className="w-full min-w-[700px] text-left text-xs">
            <thead className="border-b border-neutral-200 bg-neutral-50 text-[11px] font-semibold tracking-[0.12em] text-neutral-500 uppercase">
              <tr>
                <th className="px-5 py-3.5">Customer</th>
                <th className="px-5 py-3.5">Email</th>
                <th className="px-5 py-3.5">Phone</th>
                <th className="px-5 py-3.5">Total Orders</th>
                <th className="px-5 py-3.5">Total Spending</th>
                <th className="px-5 py-3.5">Last Order</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {customers.map((c) => (
                <tr key={c._id} className="hover:bg-neutral-50/70">
                  <td className="px-5 py-4 font-medium text-neutral-950">{c.name}</td>
                  <td className="px-5 py-4 text-neutral-700">{c.email}</td>
                  <td className="px-5 py-4 text-neutral-600">{c.phone || '—'}</td>
                  <td className="px-5 py-4 text-neutral-900">{c.totalOrders}</td>
                  <td className="px-5 py-4 font-semibold text-neutral-950">
                    {formatPKR(c.totalSpending)}
                  </td>
                  <td className="px-5 py-4 text-neutral-600">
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
        <div className="flex items-center justify-between text-xs text-neutral-600">
          <span>
            Page {pagination.page} of {pagination.totalPages} ({pagination.totalCount} customers)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="border border-neutral-300 bg-white px-3 py-1.5 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="border border-neutral-300 bg-white px-3 py-1.5 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

import React from 'react';
import { useAdminUsersPageController } from '../../controllers/AdminUsersPageController';
import { Users, Search, RefreshCw, Lock, ShieldCheck, ShieldAlert, Trash2, AlertTriangle, X } from 'lucide-react';

export default function AdminUsersPage() {
  const {
    userSearch,
    setUserSearch,
    userConsentFilter,
    setUserConsentFilter,
    consentedUsersCount,
    withheldUsersCount,
    usersLoading,
    fetchRegisteredUsers,
    filteredCustomers,
    deleteModalUser,
    isDeleting,
    openDeleteModal,
    closeDeleteModal,
    handleConfirmDeleteUser
  } = useAdminUsersPageController();

  return (
    <div className="bg-[#0b1b3d] p-3.5 sm:p-6 rounded-2xl sm:rounded-3xl border border-[#142958] shadow-lg space-y-4">
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 pb-3 border-b border-[#142958]">
        <div>
          <h2 className="text-base font-extrabold text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-amber-400" />
            <span>Manage Customers &amp; User Accounts</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Registered accounts, corporate contractors, and customer order profiles with RA 10173 data privacy compliance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={fetchRegisteredUsers}
            disabled={usersLoading}
            className="px-3 py-1.5 bg-[#07132c] hover:bg-[#142958] border border-[#142958] text-xs font-bold text-slate-200 rounded-xl flex items-center gap-1.5 transition-all active:scale-95"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-blue-400 ${usersLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <select
            value={userConsentFilter}
            onChange={(e) => setUserConsentFilter(e.target.value)}
            className="py-1.5 px-3 bg-[#07132c] text-xs font-semibold text-white rounded-xl border border-[#142958] focus:outline-none cursor-pointer"
          >
            <option value="all">All Privacy Statuses</option>
            <option value="consented">Consent Granted</option>
            <option value="withheld">Consent Withheld (Masked)</option>
          </select>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Search customers..."
              className="pl-8 pr-3 py-1.5 bg-[#07132c] text-xs text-white placeholder-slate-400 rounded-xl border border-[#142958] focus:outline-none w-44 sm:w-52"
            />
          </div>
        </div>
      </div>

      {/* Compliance Metric Badges */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="p-3 rounded-xl bg-[#07132c] border border-[#142958] flex items-center justify-between">
          <span className="text-slate-400">Consent Granted (Full Access):</span>
          <span className="font-bold text-emerald-400 font-mono flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{consentedUsersCount}</span>
          </span>
        </div>
        <div className="p-3 rounded-xl bg-[#07132c] border border-[#142958] flex items-center justify-between">
          <span className="text-slate-400">Consent Withheld (Masked Details):</span>
          <span className="font-bold text-rose-400 font-mono flex items-center gap-1">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>{withheldUsersCount}</span>
          </span>
        </div>
      </div>

      {/* Users Table */}
      {filteredCustomers.length === 0 ? (
        <div className="p-8 text-center text-slate-400 text-xs bg-[#07132c] rounded-2xl border border-[#142958]">
          No customer records match your filter criteria.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#142958] bg-[#07132c]">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#142958] bg-[#0b1b3d]/50">
                <th className="p-3 text-[10px] uppercase tracking-wider text-slate-400">Customer Account</th>
                <th className="p-3 text-[10px] uppercase tracking-wider text-slate-400">Personal Contact</th>
                <th className="p-3 text-[10px] uppercase tracking-wider text-slate-400">Site / Delivery Address</th>
                <th className="p-3 text-[10px] uppercase tracking-wider text-slate-400 text-center">RA 10173 Consent</th>
                <th className="p-3 text-[10px] uppercase tracking-wider text-slate-400 text-center">Orders</th>
                <th className="p-3 text-[10px] uppercase tracking-wider text-slate-400 text-right">Lifetime Spend</th>
                <th className="p-3 text-[10px] uppercase tracking-wider text-slate-400">Last Order Date</th>
                <th className="p-3 text-[10px] uppercase tracking-wider text-slate-400 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#142958]">
              {filteredCustomers.map((customer) => (
                <tr key={customer.customerEmail || customer.customerPhone} className="hover:bg-[#0b1b3d]/60 transition-colors">
                  <td className="p-3 text-white">
                    <strong className="block text-slate-100">{customer.customerName}</strong>
                    <span className="text-[10px] text-slate-400">{customer.isRegistered ? 'Registered Customer' : 'Order Client'}</span>
                  </td>
                  <td className="p-3 text-slate-300">
                    {customer.isConsented ? (
                      <>
                        <div className="font-mono text-[11px] text-blue-300">{customer.displayEmail}</div>
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5">{customer.displayPhone}</div>
                      </>
                    ) : (
                      <>
                        <div className="font-mono text-[11px] text-rose-300 flex items-center gap-1">
                          <Lock className="w-3 h-3 text-rose-400 shrink-0" />
                          <span>{customer.displayEmail}</span>
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5">{customer.displayPhone}</div>
                        <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded bg-rose-500/10 border border-rose-500/20 text-[9px] text-rose-300">
                          Masked per RA 10173
                        </span>
                      </>
                    )}
                  </td>
                  <td className="p-3 text-slate-300 max-w-xs text-[11px]">
                    {customer.isConsented ? (
                      customer.displayAddress
                    ) : (
                      <span className="text-slate-400 italic font-mono text-[10px]">
                        {customer.displayAddress}
                      </span>
                    )}
                  </td>
                  <td className="p-3 text-center whitespace-nowrap">
                    {customer.isConsented ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        <ShieldCheck className="w-3 h-3" />
                        <span>Granted</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                        <Lock className="w-3 h-3" />
                        <span>Withheld</span>
                      </span>
                    )}
                  </td>
                  <td className="p-3 text-center font-bold text-white font-mono">
                    {customer.orderCount}
                  </td>
                  <td className="p-3 text-right font-mono font-bold text-emerald-400">
                    {customer.lifetimeSpendFormatted}
                  </td>
                  <td className="p-3 text-slate-400 font-mono text-[11px] whitespace-nowrap">
                    {customer.lastOrderDateFormatted}
                  </td>
                  <td className="p-3 text-center whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openDeleteModal(customer)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-[11px] font-bold transition-all cursor-pointer active:scale-95"
                      title={`Delete ${customer.customerName}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModalUser && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0b1b3d] border border-[#142958] rounded-3xl max-w-md w-full shadow-2xl overflow-hidden flex flex-col text-white animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-[#142958] flex items-center justify-between bg-[#07132c]">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-rose-500/20 border border-rose-500/30 rounded-xl text-rose-400">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-white">Delete User Account</h3>
                  <p className="text-[11px] text-slate-400">Permanent action confirmation</p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeDeleteModal}
                disabled={isDeleting}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-[#142958] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="p-3 bg-rose-500/10 border border-rose-500/25 rounded-xl text-rose-200 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <span className="font-bold block text-rose-300">Are you sure you want to delete this user?</span>
                  <span className="text-slate-300">
                    {deleteModalUser.isRegistered
                      ? 'This will permanently remove the registered account and revoke active sessions. Existing order totals remain intact for accounting history.'
                      : 'This will remove this order client profile from the Manage Users directory.'}
                  </span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#07132c] border border-[#142958] space-y-1.5">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Name:</span>
                  <span className="font-bold text-white">{deleteModalUser.customerName}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Email:</span>
                  <span className="font-mono text-blue-300">{deleteModalUser.displayEmail}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Orders:</span>
                  <span className="font-mono font-bold text-slate-200">{deleteModalUser.orderCount}</span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-[#07132c] border-t border-[#142958] flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={closeDeleteModal}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-300 hover:bg-[#142958] transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteUser}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white shadow-lg transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>{isDeleting ? 'Deleting...' : 'Confirm Delete'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

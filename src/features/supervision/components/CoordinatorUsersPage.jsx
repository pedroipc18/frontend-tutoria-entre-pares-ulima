import React, { useState } from 'react';
import { Search } from 'lucide-react';
import {
  Button,
  Input,
  Select,
  ConfirmDialog,
  Pagination,
  EmptyState,
} from '../../../components/ui';
import { ACCOUNT_STATUS, TUTOR_STATUS, USER_ROLES } from '../../../data/dataContract';
import { formatShortDate } from '../../../utils/dateUtils';
import { useCoordinatorUsers } from '../hooks/useSupervision';

function UserStatusText({ accountStatus, tutorStatus }) {
  if (accountStatus === ACCOUNT_STATUS.BLOQUEADO) {
    return <span className="font-semibold text-ink-muted">Bloqueado</span>;
  }
  if (tutorStatus === TUTOR_STATUS.SUSPENDIDO) {
    return <span className="font-semibold text-ink-muted">Suspendido</span>;
  }
  if (tutorStatus === TUTOR_STATUS.EN_REVISION) {
    return <span className="font-semibold text-warning">En revisión</span>;
  }
  return <span className="font-semibold text-success">Activo</span>;
}

export function CoordinatorUsersPage() {
  const {
    items,
    total,
    page,
    pageSize,
    summary,
    search,
    setSearch,
    role,
    setRole,
    status,
    setStatus,
    setPage,
    loading,
    busyId,
    toggleBlock,
  } = useCoordinatorUsers();

  const [targetUser, setTargetUser] = useState(null);

  return (
    <div className="space-y-5">
      {/* Cabecera y filtros en una sola fila (Screen 7.3) */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="screen-title">Usuarios</h1>
          <p className="text-[13px] text-ink-muted mt-1">
            {summary.totalAccounts} cuentas registradas · {summary.blockedAccounts}{' '}
            {summary.blockedAccounts === 1 ? 'bloqueada' : 'bloqueadas'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar usuario"
            className="sm:w-56"
          />
          <Select
            aria-label="Filtrar por rol"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="Rol: todos"
            options={[
              { value: 'estudiante', label: 'Estudiante' },
              { value: 'tutor', label: 'Estudiante · Tutor' },
              { value: 'coordinador', label: 'Coordinador' },
            ]}
            className="sm:w-44"
          />
          <Select
            aria-label="Filtrar por estado"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            placeholder="Estado: todos"
            options={[
              { value: ACCOUNT_STATUS.ACTIVO, label: 'Activo' },
              { value: ACCOUNT_STATUS.BLOQUEADO, label: 'Bloqueado' },
            ]}
            className="sm:w-40"
          />
        </div>
      </div>

      {loading ? (
        <div className="ulima-card h-72 animate-pulse" />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Search}
          title="Sin usuarios coincidentes"
          description="Prueba limpiando los filtros de rol o búsqueda."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setSearch('');
                setRole('');
                setStatus('');
              }}
            >
              Limpiar filtros
            </Button>
          }
        />
      ) : (
        <>
          <div className="ulima-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[14px]">
                <thead>
                  <tr className="ulima-table-head">
                    <th className="py-3.5 px-5">Usuario</th>
                    <th className="py-3.5 px-4">Rol</th>
                    <th className="py-3.5 px-4">Correo</th>
                    <th className="py-3.5 px-4">Registro</th>
                    <th className="py-3.5 px-4">Estado</th>
                    <th className="py-3.5 px-5 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.map((u) => {
                    const isBlocked = u.accountStatus === ACCOUNT_STATUS.BLOQUEADO;
                    const isCoord = u.role === USER_ROLES.COORDINADOR;
                    return (
                      <tr key={u.id} className="hover:bg-[#FAFAFD] transition-colors">
                        <td className="py-3 px-5 font-bold text-ink">{u.fullName}</td>
                        <td className="py-3 px-4 text-[13px] text-ink">{u.roleLabel}</td>
                        <td className="py-3 px-4 text-[13px] text-ink-muted">{u.email}</td>
                        <td className="py-3 px-4 text-[13px] text-ink-muted">
                          {formatShortDate(u.createdAt)}
                        </td>
                        <td className="py-3 px-4 text-[13px]">
                          <UserStatusText
                            accountStatus={u.accountStatus}
                            tutorStatus={u.tutorStatus}
                          />
                        </td>
                        <td className="py-3 px-5 text-right text-[13px]">
                          {isCoord ? (
                            <span className="text-ink-muted">—</span>
                          ) : (
                            <button
                              type="button"
                              disabled={busyId === u.id}
                              onClick={() => setTargetUser(u)}
                              className={`font-semibold hover:underline disabled:opacity-50 ${
                                isBlocked ? 'text-primary' : 'text-danger'
                              }`}
                            >
                              {isBlocked ? 'Reactivar' : 'Bloquear'}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <Pagination
            currentPage={page}
            totalItems={total}
            pageSize={pageSize}
            onPageChange={setPage}
            itemLabel="usuarios"
          />
        </>
      )}

      <ConfirmDialog
        isOpen={Boolean(targetUser)}
        onClose={() => setTargetUser(null)}
        onConfirm={async () => {
          await toggleBlock(targetUser.id);
          setTargetUser(null);
        }}
        title={
          targetUser
            ? targetUser.accountStatus === ACCOUNT_STATUS.BLOQUEADO
              ? `¿Reactivar la cuenta de ${targetUser.fullName}?`
              : `¿Bloquear la cuenta de ${targetUser.fullName}?`
            : 'Confirmar'
        }
        message={
          targetUser?.accountStatus === ACCOUNT_STATUS.BLOQUEADO
            ? 'El usuario podrá volver a iniciar sesión y usar la plataforma.'
            : 'El usuario no podrá iniciar sesión y, si es tutor, dejará de aparecer en el directorio.'
        }
        confirmLabel={
          targetUser?.accountStatus === ACCOUNT_STATUS.BLOQUEADO
            ? 'Reactivar cuenta'
            : 'Bloquear cuenta'
        }
        variant={targetUser?.accountStatus === ACCOUNT_STATUS.BLOQUEADO ? 'primary' : 'danger'}
        loading={busyId === targetUser?.id}
      />
    </div>
  );
}

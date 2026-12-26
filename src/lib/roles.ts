import type { CustomRole, ServerMemberRole } from '@/types/server-settings'

/**
 * Kullanıcı başına birincil rolü tek geçişte hesaplar.
 * Birincil rol = en yüksek `position`'lı rol; eşitlikte id'ye göre deterministik seçim.
 * Rol listesi haricindeki atamalar yok sayılır (çağıranlar sunucuya göre filtreler).
 * Ek sorgu yok: workspace ile zaten yüklenen roles/memberRoles üzerinde O(R+M).
 */
export function primaryRoleByUser(
  roles: readonly CustomRole[],
  memberRoles: readonly ServerMemberRole[],
): Map<string, CustomRole> {
  const roleById = new Map<string, CustomRole>()
  for (const role of roles) roleById.set(role.id, role)

  const result = new Map<string, CustomRole>()
  for (const row of memberRoles) {
    const role = roleById.get(row.role_id)
    if (!role) continue
    const current = result.get(row.user_id)
    if (
      !current ||
      role.position > current.position ||
      (role.position === current.position && role.id > current.id)
    ) {
      result.set(row.user_id, role)
    }
  }
  return result
}

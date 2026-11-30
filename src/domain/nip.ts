/** True only for exactly 10 digits (StaffMember.nip). */
export function isValidNipFormat(value: string): boolean {
  return /^\d{10}$/.test(value)
}

import { staff } from "@/src/data/seed/staff"
import type { StaffMember } from "@/src/types/entities"

/** Looks up the acting staff member by NIP. The prototype has no sign-in, so the NIP is chosen in the UI. */
export function branchStaffActor(nip: string): StaffMember | undefined {
  return staff.find((member) => member.nip === nip)
}

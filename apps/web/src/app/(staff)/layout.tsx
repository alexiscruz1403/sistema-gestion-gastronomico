import { type ReactNode } from 'react';
import { StaffShell } from './staff-shell';

export default function StaffLayout({ children }: { children: ReactNode }) {
  return <StaffShell>{children}</StaffShell>;
}

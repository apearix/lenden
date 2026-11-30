import type { ReactNode } from "react";
import AuthGuard from "../../components/common/AuthGuard";
import ReminderWatcher from "../../components/common/ReminderWatcher";

export default function MainLayout({ children }: { children: ReactNode }) {
	return (
		<AuthGuard>
			<ReminderWatcher />
			{children}
		</AuthGuard>
	);
}

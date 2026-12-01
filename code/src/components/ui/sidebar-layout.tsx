import type { ReactNode } from "react";
import SidebarNav from "./sidebar";

export default function SidebarLayout({ children }: { children: ReactNode }) {
    return (
        <div className="sidebar-page-layout">
            <SidebarNav />
            {children}
        </div>
    );
}
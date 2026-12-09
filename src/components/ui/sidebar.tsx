"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import type { ReactNode } from "react"
import { getAuth, signOut } from "firebase/auth"
import { Button, Nav, Navbar, Offcanvas } from "react-bootstrap"
import { useAuth } from "@/firebase/authContext"
import { canUseAdminPages, canManageAdmins } from "@/firebase/roles"
import { useLanguage } from "@/components/LanguageContext";

// This component wraps React Bootstrap's Nav.Link with Next.js Link for client-side navigation
const NavLink = ({ href, active, children, className = "", onClick = () => {} }: {
    href: string;
    active?: boolean;
    children: ReactNode;
    className?: string;
    onClick?: () => void;
}) => {
    return (
        <Nav.Link
            as={Link}
            href={href}
            active={active}
            onClick={onClick}
            className={active ? "bg-secondary " + className : className}
            style={{ borderRadius: "5px", padding: "10px 15px" }}
        >
            {children}
        </Nav.Link>
    )
}

 /* Side Bar Navigation*/
export default function SidebarNav() {
    const { language, setLanguage } = useLanguage();
    const [showMobileMenu, setShowMobileMenu] = useState(false);
    const [showDesktopMenu, setShowDesktopMenu] = useState(true);
    const pathname = usePathname();
    
    const { user, loading, role, roleLoading, roleError } = useAuth()
    // wait for the account and role checks before showing private admin pages
    const showAdminPages = !loading && !roleLoading && !roleError && !!user?.emailVerified && canUseAdminPages(role)

    const translations = {
    en: {
        navigation: "Dashboard",
        dashboard: "Demographics",
        insights: "Schools and Libraries",
        summary: "Summary Overview",
        upload: "Upload Raw Data",
        versions: "Manage Versions",
        logout: "Log Out",
        login: "Log In",
        spanish: "Español",
        admins: "Manage Admins",
    },

    es: {
        navigation: "Panel de control",
        dashboard: "Datos demográficos",
        insights: "Escuelas y bibliotecas",
        summary: "Resumen general",
        upload: "Subir Datos sin Procesar",
        versions: "Administrar Versiones",
        logout: "Cerrar Sesión",
        login: "Iniciar Sesión",
        english: "English",
        admins: "Administrar usuarios administradores",
    },



}
   const t = translations[language]

    const publicNavItems = [
        { path: "/dashboard-insights", label: t.insights },
    ]

    const protectedNavItems = [
        { path: "/dashboard", label: t.dashboard },
        { path: "/summary", label: t.summary },
        { path: "/upload", label: t.upload },
        { path: "/manage-versions", label: t.versions },
        ...(canManageAdmins(role) ? [ 
        { path: "/manage-admins", label: t.admins }
    ] : []),
    ]

    // keeps public pages visible and include admin pages where allowed
    const navItems = [
        ...publicNavItems,
        ...(!loading && user?.emailVerified && showAdminPages ? protectedNavItems : []),
    ]

    const handleLogout = async () => {
        const auth = getAuth()
        try {
            await signOut(auth)
            window.location.href = "/"
        } catch (error) {
            console.error("Logout failed:", error)
        }
    }

    return (
        <>
        <Button
            variant="dark"
            className="d-none d-md-block position-fixed top-0 m-2"
            style={{
                left: showDesktopMenu ? "var(--sidebar-width)" : "0px",
                zIndex: 9999,
                /* transition: "left 0.3s ease" */
            }}
            onClick={() => setShowDesktopMenu(!showDesktopMenu)}
            aria-label="Toggle navigation menu"
            aria-expanded={showDesktopMenu}
            aria-controls="desktop-sidebar"
        >
            ☰
        </Button>

            {/* Desktop Sidebar */}
            <div id="desktop-sidebar" hidden={!showDesktopMenu} className={`d-none d-md-block position-fixed top-0 start-0 sidebar-container ${showDesktopMenu ? "sidebar-open" : "sidebar-closed"}`}>
                <Navbar bg="dark" variant="dark" className="flex-column align-items-start" style={{ width: "100%", height: "100%" }}>

                    <Navbar.Brand className="sidebar-navigation-title mb-2 w-100">{t.navigation}</Navbar.Brand>
                    <div className="w-100 text-center">
                        {/*https://www.satisfeed.org/ */}
                        <a href="https://www.satisfeed.org/" target="_blank" rel="noopener noreferrer" className="p-0 flex justify-center item-center">
                            <img
                                src="/Satisfeed logo.svg"
                                alt="Satisfeed logo"
                                className="h-20 w-auto border-2 border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 p-2 rounded-xl shadow-xl shadow-black/20"
                            />
                        </a>
                    </div>
                    <Nav className="flex-column w-100">
                        {navItems.map((item) => (
                            <NavLink key={item.path} href={item.path} active={pathname === item.path}>
                                {item.label}
                            </NavLink>
                        ))}
                        <Button variant="outline-light" className="mt-2" onClick={() => setLanguage(language === "en" ? "es" : "en")} >
                            {language === "en" ? "Español" : "English"}
                        </Button>
                        {!loading && (user ? (
                            <Button variant="outline-light" className="mt-4" onClick={handleLogout}>
                                {t.logout}
                            </Button>
                        ) : (
                            <Button variant="outline-light" className="mt-4" onClick={() => { window.location.href = "/login" }}>
                                {t.login}
                            </Button>
                        ))}
                    </Nav>
                </Navbar>
            </div>

            {/* Mobile Toggle Button */}
            <Button
                variant="dark"
                className="d-md-none position-fixed top-0 start-0 m-2 z-3"
                onClick={() => setShowMobileMenu(true)}
                aria-label="Open navigation menu"
                aria-expanded={showMobileMenu}
                aria-controls="mobile-sidebar"
            >
                ☰
            </Button>

            {/* Mobile Offcanvas Sidebar */}
            <Offcanvas
                id="mobile-sidebar"
                show={showMobileMenu}
                onHide={() => setShowMobileMenu(false)}
                className="bg-dark text-white"
                placement="start"
            >
                <Offcanvas.Header closeButton closeVariant="white" className="gap-3">
                    <img
                        src="/Satisfeed logo.svg"
                        alt="Satisfeed logo"
                        className="satisfeed-sidebar-logo bg-white rounded p-2"
                    />
                    <Offcanvas.Title>{t.navigation}</Offcanvas.Title>
                </Offcanvas.Header>
                <Offcanvas.Body>
                    <Nav className="mobile-sidebar-nav flex-column">
                        {navItems.map((item) => (
                            <NavLink
                                key={item.path}
                                href={item.path}
                                active={pathname === item.path}
                                className="text-white"
                                onClick={() => setShowMobileMenu(false)}
                            >
                                {item.label}
                            </NavLink>
                        ))}
                        <Button variant="outline-light" className="mt-2" onClick={() => setLanguage(language === "en" ? "es" : "en")} >
                            {language === "en" ? "Español" : "English"}
                        </Button>
                        {!loading && (user ? (
                            <Button
                                variant="outline-light"
                                className="mt-4"
                                onClick={() => {
                                    setShowMobileMenu(false)
                                    handleLogout()
                                }}
                            >
                                {t.logout}
                            </Button>
                        ) : (
                            <Button
                                variant="outline-light"
                                className="mt-4"
                                onClick={() => { window.location.href = "/login" }}
                            >
                                {t.login}
                            </Button>
                        ))}
                    </Nav>
                </Offcanvas.Body>
            </Offcanvas>
        </>
    )
}

export function SidebarLayout({ children }: { children: ReactNode }) {
    return (
        <div className="sidebar-page-layout">
            <SidebarNav />
            {children}
        </div>
    );
}
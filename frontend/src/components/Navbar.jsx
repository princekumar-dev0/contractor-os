import React, { useEffect, useRef, useState } from "react";

import {
    Link,
    useLocation,
    useNavigate,
} from "react-router-dom";

import { useAuth } from "../context/AuthContext";


// ============================================================
// CONTRACTOROS NAVBAR
// ============================================================

function Navbar() {

    const location = useLocation();
    const navigate = useNavigate();

    const {
        user,
        logout,
    } = useAuth();

    const [mobileOpen, setMobileOpen] =
        useState(false);

    const [profileOpen, setProfileOpen] =
        useState(false);

    const profileRef = useRef(null);


    // ============================================================
    // CLOSE PROFILE WHEN CLICKING OUTSIDE
    // ============================================================

    useEffect(() => {

        const handleClickOutside = (event) => {

            if (
                profileRef.current &&
                !profileRef.current.contains(event.target)
            ) {

                setProfileOpen(false);

            }

        };

        document.addEventListener(
            "mousedown",
            handleClickOutside
        );

        return () => {

            document.removeEventListener(
                "mousedown",
                handleClickOutside
            );

        };

    }, []);


    // ============================================================
    // CLOSE MENUS WHEN ROUTE CHANGES
    // ============================================================

    useEffect(() => {

        setMobileOpen(false);
        setProfileOpen(false);

    }, [location.pathname]);


    // ============================================================
    // LOGOUT
    // ============================================================

    const handleLogout = async () => {

        try {

            setProfileOpen(false);
            setMobileOpen(false);

            await logout();

        } catch (error) {

            console.error(
                "Logout error:",
                error
            );

        } finally {

            navigate(
                "/login",
                {
                    replace: true,
                }
            );

        }

    };


    // ============================================================
    // DEBUG USER
    // ============================================================

    /*
     * IMPORTANT:
     *
     * This shows us EXACTLY what the backend/session
     * returned for the currently logged-in user.
     *
     * Remove this console.log later if you want.
     */

    console.log(
        "ContractorOS - Current User:",
        user
    );


    // ============================================================
    // USER INFORMATION
    // ============================================================

    /*
     * We intentionally prefer username here.
     *
     * Example:
     *
     * username = "drdildo"
     * name     = "Prince Kumar"
     *
     * Navbar will display:
     *
     * drdildo
     *
     * instead of:
     *
     * Prince Kumar
     */

    const userName =
        user?.username ||
        user?.user_name ||
        user?.login ||
        user?.name ||
        user?.full_name ||
        user?.email ||
        "User";


    // ============================================================
    // EMAIL
    // ============================================================

    const userEmail =
        user?.email ||
        user?.email_address ||
        "";


    // ============================================================
    // ROLE
    // ============================================================

    const userRole =
        String(
            user?.role ||
            "user"
        ).toLowerCase();


    // ============================================================
    // FORMAT ROLE
    // ============================================================

    const roleLabels = {

        admin: "Administrator",

        manager: "Manager",

        accountant: "Accountant",

        driver: "Driver",

        user: "User",

    };


    const formattedRole =
        roleLabels[userRole] ||
        (
            userRole.charAt(0).toUpperCase() +
            userRole.slice(1)
        );


    // ============================================================
    // AVATAR
    // ============================================================

    const avatarLetter =
        String(userName)
            .trim()
            .charAt(0)
            .toUpperCase() ||
        "U";


    // ============================================================
    // NAVIGATION ITEMS
    // ============================================================

    const navigationItems = [

        {
            path: "/dashboard",
            label: "Dashboard",
            icon: "🏠",
            allowedRoles: [
                "admin",
                "manager",
                "accountant",
                "driver",
            ],
        },

        {
            path: "/contracts",
            label: "Contracts",
            icon: "📄",
            allowedRoles: [
                "admin",
                "manager",
            ],
        },

        {
            path: "/vehicles",
            label: "Vehicles",
            icon: "🚛",
            allowedRoles: [
                "admin",
                "manager",
            ],
        },

        {
            path: "/drivers",
            label: "Drivers",
            icon: "👨‍✈️",
            allowedRoles: [
                "admin",
                "manager",
            ],
        },

        {
            path: "/trips",
            label: "Trips",
            icon: "🛣️",
            allowedRoles: [
                "admin",
                "manager",
                "driver",
            ],
        },

        {
            path: "/driver-attendance",
            label: "Attendance",
            icon: "📅",
            allowedRoles: [
                "admin",
                "manager",
                "driver",
            ],
        },

        {
            path: "/admin/maintenance",
            label: "Maintenance",
            icon: "🔧",
            allowedRoles: [
                "admin",
                "manager",
            ],
        },

        {
            path: "/fuel",
            label: "Fuel",
            icon: "⛽",
            allowedRoles: [
                "admin",
                "manager",
                "accountant",
            ],
        },

        {
            path: "/expenses",
            label: "Expenses",
            icon: "💰",
            allowedRoles: [
                "admin",
                "manager",
                "accountant",
            ],
        },

        {
            path: "/salaries",
            label: "Salaries",
            icon: "💵",
            allowedRoles: [
                "admin",
                "accountant",
            ],
        },

        {
            path: "/users",
            label: "Users",
            icon: "👥",
            allowedRoles: ["admin"],
        },

        {
            path: "/reports",
            label: "Reports",
            icon: "📊",
            allowedRoles: [
                "admin",
                "manager",
                "accountant",
            ],
        },

    ];


    // ============================================================
    // FILTER NAVIGATION BY ROLE
    // ============================================================

    const visibleNavigationItems =
        navigationItems.filter(
            (item) =>
                item.allowedRoles.includes(
                    userRole
                )
        );


    // ============================================================
    // ACTIVE ROUTE
    // ============================================================

    const isActive = (path) => {

        if (path === "/dashboard") {

            return (
                location.pathname ===
                    "/dashboard" ||
                location.pathname === "/"
            );

        }

        return (
            location.pathname === path
        );

    };


    // ============================================================
    // MOBILE NAVIGATION
    // ============================================================

    const handleNavigation = () => {

        setMobileOpen(false);
        setProfileOpen(false);

    };


    // ============================================================
    // RENDER
    // ============================================================

    return (

        <>

            {/* ====================================================
                NAVBAR
            ==================================================== */}

            <nav className="contractor-navbar">


                {/* ==================================================
                    LEFT
                ================================================== */}

                <div className="navbar-left">


                    {/* BRAND */}

                    <Link
                        to="/dashboard"
                        className="contractor-brand"
                        onClick={
                            handleNavigation
                        }
                    >

                        <div className="brand-logo">
                            CO
                        </div>

                        <div className="brand-text">

                            <div className="brand-title">
                                ContractorOS
                            </div>

                            <div className="brand-subtitle">
                                Fleet Management
                            </div>

                        </div>

                    </Link>


                    {/* MOBILE BUTTON */}

                    <button
                        type="button"
                        className="mobile-menu-button"
                        onClick={() =>
                            setMobileOpen(
                                !mobileOpen
                            )
                        }
                        aria-label="Toggle navigation"
                        aria-expanded={
                            mobileOpen
                        }
                    >

                        {mobileOpen
                            ? "✕"
                            : "☰"}

                    </button>

                </div>


                {/* ==================================================
                    NAVIGATION
                ================================================== */}

                <div
                    className={
                        mobileOpen
                            ? "contractor-nav-links mobile-open"
                            : "contractor-nav-links"
                    }
                >

                    {visibleNavigationItems.map(
                        (item) => (

                            <Link
                                key={item.path}
                                to={item.path}
                                onClick={
                                    handleNavigation
                                }
                                className={
                                    isActive(
                                        item.path
                                    )
                                        ? "contractor-nav-link active"
                                        : "contractor-nav-link"
                                }
                            >

                                <span className="nav-icon">
                                    {item.icon}
                                </span>

                                <span>
                                    {item.label}
                                </span>

                            </Link>

                        )
                    )}

                </div>


                {/* ==================================================
                    RIGHT / USER
                ================================================== */}

                <div className="navbar-right">

                    <div
                        className="profile-wrapper"
                        ref={profileRef}
                    >


                        {/* USER BUTTON */}

                        <button
                            type="button"
                            className="user-profile-button"
                            onClick={() =>
                                setProfileOpen(
                                    !profileOpen
                                )
                            }
                            aria-expanded={
                                profileOpen
                            }
                        >

                            <div className="user-avatar">

                                {avatarLetter}

                            </div>


                            <div className="user-info">

                                <strong>
                                    {userName}
                                </strong>

                                <small>
                                    {formattedRole}
                                </small>

                            </div>


                            <span className="profile-arrow">

                                {profileOpen
                                    ? "▲"
                                    : "▼"}

                            </span>

                        </button>


                        {/* ==================================================
                            PROFILE DROPDOWN
                        ================================================== */}

                        {profileOpen && (

                            <div className="profile-dropdown">


                                {/* USER HEADER */}

                                <div className="dropdown-user">

                                    <div className="dropdown-avatar">

                                        {avatarLetter}

                                    </div>


                                    <div className="dropdown-user-details">

                                        <strong>
                                            {userName}
                                        </strong>

                                        {userEmail && (

                                            <small>
                                                {userEmail}
                                            </small>

                                        )}

                                    </div>

                                </div>


                                <div className="dropdown-divider" />


                                {/* ACCOUNT STATUS */}

                                <div className="dropdown-status">

                                    <span>

                                        <span className="status-dot">
                                        </span>

                                        Signed in

                                    </span>

                                </div>


                                {/* ROLE */}

                                <div className="dropdown-role">

                                    <span>
                                        🛡️ Role
                                    </span>

                                    <strong>
                                        {formattedRole}
                                    </strong>

                                </div>


                                {/* USERNAME */}

                                <div className="dropdown-role">

                                    <span>
                                        👤 Username
                                    </span>

                                    <strong className="username-value">
                                        {user?.username ||
                                            user?.user_name ||
                                            userName}
                                    </strong>

                                </div>


                                <div className="dropdown-divider" />


                                {/* LOGOUT */}

                                <button
                                    type="button"
                                    className="logout-button"
                                    onClick={
                                        handleLogout
                                    }
                                >

                                    <span>
                                        🚪
                                    </span>

                                    <span>
                                        Logout
                                    </span>

                                </button>

                            </div>

                        )}

                    </div>

                </div>

            </nav>


            {/* ====================================================
                CSS
            ==================================================== */}

            <style>{`

                * {
                    box-sizing: border-box;
                }


                /* ================================================
                   NAVBAR
                ================================================ */

                .contractor-navbar {

                    position: sticky;

                    top: 0;

                    z-index: 9999;

                    width: 100%;

                    min-height: 72px;

                    display: flex;

                    align-items: center;

                    gap: 20px;

                    padding: 10px 22px;

                    background:
                        rgba(255,255,255,0.97);

                    backdrop-filter:
                        blur(16px);

                    -webkit-backdrop-filter:
                        blur(16px);

                    border-bottom:
                        1px solid #e5e7eb;

                    box-shadow:
                        0 4px 18px
                        rgba(15,23,42,0.06);

                }


                /* ================================================
                   LEFT
                ================================================ */

                .navbar-left {

                    display: flex;

                    align-items: center;

                    flex-shrink: 0;

                }


                /* ================================================
                   BRAND
                ================================================ */

                .contractor-brand {

                    display: flex;

                    align-items: center;

                    gap: 10px;

                    text-decoration: none;

                    color: #111827;

                    white-space: nowrap;

                }


                .brand-logo {

                    width: 42px;

                    height: 42px;

                    display: flex;

                    align-items: center;

                    justify-content: center;

                    border-radius: 11px;

                    background:
                        linear-gradient(
                            135deg,
                            #2563eb,
                            #1d4ed8
                        );

                    color: white;

                    font-size: 14px;

                    font-weight: 800;

                    letter-spacing: 0.5px;

                    box-shadow:
                        0 5px 14px
                        rgba(37,99,235,0.25);

                }


                .brand-title {

                    font-size: 17px;

                    font-weight: 800;

                    color: #111827;

                    line-height: 1.2;

                }


                .brand-subtitle {

                    font-size: 11px;

                    color: #64748b;

                    margin-top: 2px;

                }


                /* ================================================
                   NAVIGATION
                ================================================ */

                .contractor-nav-links {

                    flex: 1;

                    display: flex;

                    align-items: center;

                    justify-content: center;

                    gap: 4px;

                    overflow-x: auto;

                    scrollbar-width: none;

                }


                .contractor-nav-links::-webkit-scrollbar {

                    display: none;

                }


                .contractor-nav-link {

                    display: flex;

                    align-items: center;

                    gap: 6px;

                    padding: 9px 10px;

                    border-radius: 8px;

                    text-decoration: none;

                    color: #64748b;

                    font-size: 13px;

                    font-weight: 600;

                    white-space: nowrap;

                    transition:
                        all 0.2s ease;

                }


                .contractor-nav-link:hover {

                    background: #f1f5f9;

                    color: #1d4ed8;

                }


                .contractor-nav-link.active {

                    background: #eff6ff;

                    color: #2563eb;

                }


                .nav-icon {

                    font-size: 15px;

                }


                /* ================================================
                   RIGHT
                ================================================ */

                .navbar-right {

                    display: flex;

                    align-items: center;

                    flex-shrink: 0;

                }


                .profile-wrapper {

                    position: relative;

                }


                /* ================================================
                   USER BUTTON
                ================================================ */

                .user-profile-button {

                    display: flex;

                    align-items: center;

                    gap: 9px;

                    border: none;

                    background: transparent;

                    cursor: pointer;

                    padding: 5px 7px;

                    border-radius: 10px;

                    transition:
                        background 0.2s ease;

                }


                .user-profile-button:hover {

                    background: #f8fafc;

                }


                .user-avatar {

                    width: 38px;

                    height: 38px;

                    border-radius: 50%;

                    display: flex;

                    align-items: center;

                    justify-content: center;

                    background:
                        linear-gradient(
                            135deg,
                            #1d4ed8,
                            #3b82f6
                        );

                    color: white;

                    font-weight: 800;

                    font-size: 15px;

                }


                .user-info {

                    display: flex;

                    flex-direction: column;

                    align-items: flex-start;

                    min-width: 80px;

                }


                .user-info strong {

                    font-size: 13px;

                    color: #111827;

                    max-width: 130px;

                    overflow: hidden;

                    text-overflow: ellipsis;

                    white-space: nowrap;

                }


                .user-info small {

                    margin-top: 2px;

                    font-size: 11px;

                    color: #64748b;

                }


                .profile-arrow {

                    font-size: 9px;

                    color: #64748b;

                }


                /* ================================================
                   DROPDOWN
                ================================================ */

                .profile-dropdown {

                    position: absolute;

                    top: calc(100% + 10px);

                    right: 0;

                    width: 290px;

                    background: white;

                    border:
                        1px solid #e5e7eb;

                    border-radius: 14px;

                    padding: 10px;

                    box-shadow:
                        0 15px 40px
                        rgba(15,23,42,0.15);

                    animation:
                        dropdownIn 0.18s ease;

                }


                @keyframes dropdownIn {

                    from {

                        opacity: 0;

                        transform:
                            translateY(-5px);

                    }

                    to {

                        opacity: 1;

                        transform:
                            translateY(0);

                    }

                }


                /* ================================================
                   DROPDOWN USER
                ================================================ */

                .dropdown-user {

                    display: flex;

                    align-items: center;

                    gap: 10px;

                    padding: 9px;

                }


                .dropdown-avatar {

                    width: 44px;

                    height: 44px;

                    flex-shrink: 0;

                    border-radius: 50%;

                    display: flex;

                    align-items: center;

                    justify-content: center;

                    background: #eff6ff;

                    color: #2563eb;

                    font-weight: 800;

                    font-size: 16px;

                }


                .dropdown-user-details {

                    min-width: 0;

                }


                .dropdown-user strong {

                    display: block;

                    color: #111827;

                    font-size: 14px;

                }


                .dropdown-user small {

                    display: block;

                    color: #64748b;

                    font-size: 11px;

                    margin-top: 3px;

                    max-width: 200px;

                    overflow: hidden;

                    text-overflow: ellipsis;

                    white-space: nowrap;

                }


                /* ================================================
                   DIVIDER
                ================================================ */

                .dropdown-divider {

                    height: 1px;

                    background: #f1f5f9;

                    margin: 6px 0;

                }


                /* ================================================
                   STATUS
                ================================================ */

                .dropdown-status {

                    padding: 7px 9px;

                    font-size: 11px;

                    color: #64748b;

                }


                .dropdown-status > span {

                    display: flex;

                    align-items: center;

                    gap: 7px;

                }


                .status-dot {

                    width: 7px;

                    height: 7px;

                    border-radius: 50%;

                    background: #22c55e;

                    display: inline-block;

                }


                /* ================================================
                   ROLE / USERNAME
                ================================================ */

                .dropdown-role {

                    display: flex;

                    justify-content: space-between;

                    align-items: center;

                    gap: 15px;

                    padding: 9px;

                    font-size: 12px;

                    color: #64748b;

                }


                .dropdown-role strong {

                    color: #2563eb;

                    text-align: right;

                }


                .username-value {

                    max-width: 145px;

                    overflow: hidden;

                    text-overflow: ellipsis;

                    white-space: nowrap;

                }


                /* ================================================
                   LOGOUT
                ================================================ */

                .logout-button {

                    width: 100%;

                    display: flex;

                    align-items: center;

                    gap: 10px;

                    border: none;

                    background: transparent;

                    color: #dc2626;

                    padding: 11px 10px;

                    border-radius: 9px;

                    cursor: pointer;

                    font-size: 13px;

                    font-weight: 700;

                    text-align: left;

                    transition:
                        all 0.2s ease;

                }


                .logout-button:hover {

                    background: #fef2f2;

                }


                /* ================================================
                   MOBILE MENU
                ================================================ */

                .mobile-menu-button {

                    display: none;

                    border: none;

                    background: #f1f5f9;

                    color: #334155;

                    width: 40px;

                    height: 40px;

                    border-radius: 9px;

                    cursor: pointer;

                    font-size: 20px;

                    margin-left: 10px;

                }


                /* ================================================
                   TABLET
                ================================================ */

                @media (max-width: 1250px) {

                    .contractor-navbar {

                        gap: 10px;

                        padding: 10px 15px;

                    }


                    .brand-subtitle {

                        display: none;

                    }


                    .contractor-nav-link {

                        padding: 8px;

                        font-size: 12px;

                    }


                    .nav-icon {

                        font-size: 14px;

                    }


                    .user-info {

                        display: none;

                    }

                }


                /* ================================================
                   MOBILE
                ================================================ */

                @media (max-width: 900px) {

                    .contractor-navbar {

                        flex-wrap: wrap;

                    }


                    .navbar-left {

                        width: 100%;

                        justify-content:
                            space-between;

                    }


                    .mobile-menu-button {

                        display: flex;

                        align-items: center;

                        justify-content: center;

                    }


                    .navbar-right {

                        position: absolute;

                        right: 15px;

                        top: 15px;

                    }


                    .contractor-nav-links {

                        display: none;

                        width: 100%;

                        flex-direction: column;

                        align-items: stretch;

                        justify-content: flex-start;

                        gap: 4px;

                        padding: 10px 0;

                        max-height: 70vh;

                        overflow-y: auto;

                    }


                    .contractor-nav-links.mobile-open {

                        display: flex;

                    }


                    .contractor-nav-link {

                        width: 100%;

                        padding: 12px;

                    }


                    .profile-arrow {

                        display: none;

                    }

                }


                /* ================================================
                   SMALL MOBILE
                ================================================ */

                @media (max-width: 500px) {

                    .contractor-navbar {

                        padding: 9px 12px;

                    }


                    .brand-logo {

                        width: 38px;

                        height: 38px;

                    }


                    .brand-title {

                        font-size: 15px;

                    }


                    .user-avatar {

                        width: 36px;

                        height: 36px;

                    }


                    .profile-dropdown {

                        right: -5px;

                        width:
                            min(
                                290px,
                                calc(100vw - 24px)
                            );

                    }

                }

            `}</style>

        </>

    );

}


export default Navbar;
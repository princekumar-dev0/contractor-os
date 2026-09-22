import React from "react";

import {
    BrowserRouter,
    Routes,
    Route,
    Navigate,
    useLocation
} from "react-router-dom";

import Navbar from "./components/Navbar";

import Dashboard from "./pages/Dashboard";
import Contracts from "./pages/Contracts";
import Vehicles from "./pages/Vehicles";
import Drivers from "./pages/Drivers";
import Trips from "./pages/Trips";
import DriverAttendance from "./pages/DriverAttendance";
import Maintenance from "./pages/Maintenance";
import Fuel from "./pages/Fuel";
import Reports from "./pages/Reports";
import Expenses from "./pages/Expenses";
import Salaries from "./pages/Salaries";
import Users from "./pages/Users";

import Login from "./pages/Login";
import RegisterCompany from "./pages/RegisterCompany";

import ProtectedRoute from "./components/ProtectedRoute";

import {
    AuthProvider,
    useAuth
} from "./context/AuthContext";


// ============================================================
// LANDING PAGE
// ============================================================

function LandingPage() {

    const {
        user,
        loading
    } = useAuth();


    // ------------------------------------------------------------
    // While authentication is being checked
    // ------------------------------------------------------------

    if (loading) {

        return (
            <div
                style={{
                    minHeight: "100vh",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background:
                        "linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)",
                    color: "white",
                    fontSize: "18px"
                }}
            >
                Loading ContractorOS...
            </div>
        );

    }


    // ------------------------------------------------------------
    // Landing page
    // ------------------------------------------------------------

    return (

        <div
            style={{
                minHeight: "100vh",
                background:
                    "linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)",
                color: "white",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "40px",
                boxSizing: "border-box"
            }}
        >

            <div
                style={{
                    width: "100%",
                    maxWidth: "1100px",
                    textAlign: "center"
                }}
            >

                {/* =================================================
                    BRAND
                ================================================= */}

                <div
                    style={{
                        fontSize: "18px",
                        fontWeight: "700",
                        marginBottom: "30px",
                        letterSpacing: "1px"
                    }}
                >
                    🚛 ContractorOS
                </div>


                {/* =================================================
                    HERO
                ================================================= */}

                <h1
                    style={{
                        fontSize:
                            "clamp(42px, 7vw, 76px)",
                        lineHeight: "1.05",
                        margin:
                            "0 auto 25px",
                        fontWeight: "800"
                    }}
                >
                    Manage Your
                    <br />
                    Fleet Smarter.
                </h1>


                <p
                    style={{
                        maxWidth: "650px",
                        margin:
                            "0 auto 40px",
                        fontSize: "18px",
                        lineHeight: "1.7",
                        color: "#cbd5e1"
                    }}
                >
                    ContractorOS helps companies manage
                    vehicles, drivers, contracts, trips,
                    fuel, maintenance, expenses, salaries
                    and daily operations from one powerful
                    platform.
                </p>


                {/* =================================================
                    BUTTONS
                ================================================= */}

                <div
                    style={{
                        display: "flex",
                        gap: "15px",
                        justifyContent: "center",
                        flexWrap: "wrap"
                    }}
                >

                    <a
                        href="/register-company"
                        style={{
                            textDecoration: "none",
                            background: "white",
                            color: "#1e3a8a",
                            padding:
                                "14px 28px",
                            borderRadius: "10px",
                            fontWeight: "700",
                            fontSize: "16px"
                        }}
                    >
                        Create Your Company
                    </a>


                    <a
                        href="/login"
                        style={{
                            textDecoration: "none",
                            border:
                                "1px solid rgba(255,255,255,0.35)",
                            color: "white",
                            padding:
                                "14px 28px",
                            borderRadius: "10px",
                            fontWeight: "700",
                            fontSize: "16px"
                        }}
                    >
                        Login
                    </a>

                </div>


                {/* =================================================
                    FEATURES
                ================================================= */}

                <div
                    style={{
                        marginTop: "70px",
                        display: "grid",
                        gridTemplateColumns:
                            "repeat(auto-fit, minmax(180px, 1fr))",
                        gap: "15px"
                    }}
                >

                    <Feature
                        icon="🚛"
                        title="Fleet"
                        text="Manage vehicles"
                    />

                    <Feature
                        icon="👨‍✈️"
                        title="Drivers"
                        text="Manage your drivers"
                    />

                    <Feature
                        icon="📄"
                        title="Contracts"
                        text="Track contracts"
                    />

                    <Feature
                        icon="💰"
                        title="Finance"
                        text="Expenses & salaries"
                    />

                </div>

            </div>

        </div>

    );

}


// ============================================================
// FEATURE COMPONENT
// ============================================================

function Feature({
    icon,
    title,
    text
}) {

    return (

        <div
            style={{
                background:
                    "rgba(255,255,255,0.08)",
                border:
                    "1px solid rgba(255,255,255,0.12)",
                borderRadius: "14px",
                padding: "22px"
            }}
        >

            <div
                style={{
                    fontSize: "28px",
                    marginBottom: "10px"
                }}
            >
                {icon}
            </div>

            <strong>
                {title}
            </strong>

            <div
                style={{
                    color: "#cbd5e1",
                    marginTop: "5px",
                    fontSize: "14px"
                }}
            >
                {text}
            </div>

        </div>

    );

}


// ============================================================
// UNAUTHORIZED PAGE
// ============================================================

function Unauthorized() {

    return (

        <div
            style={{
                minHeight: "70vh",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                padding: "30px",
                background: "#f5f6fa"
            }}
        >

            <div
                style={{
                    background: "#fff",
                    padding: "40px",
                    borderRadius: "16px",
                    textAlign: "center",
                    maxWidth: "500px",
                    width: "100%",
                    boxShadow:
                        "0 4px 20px rgba(0,0,0,0.08)"
                }}
            >

                <div
                    style={{
                        fontSize: "60px",
                        marginBottom: "15px"
                    }}
                >
                    🔒
                </div>


                <h1
                    style={{
                        margin: "0 0 10px",
                        color: "#111827"
                    }}
                >
                    Access Denied
                </h1>


                <p
                    style={{
                        margin: 0,
                        color: "#6b7280"
                    }}
                >
                    You don't have permission to
                    access this page.
                </p>

            </div>

        </div>

    );

}


// ============================================================
// AUTHENTICATED DEFAULT REDIRECT
// ============================================================

function AuthenticatedRedirect() {

    const {
        user,
        loading
    } = useAuth();


    if (loading) {

        return (
            <div
                style={{
                    minHeight: "100vh",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center"
                }}
            >
                Checking authentication...
            </div>
        );

    }


    if (!user) {

        return (
            <Navigate
                to="/login"
                replace
            />
        );

    }


    return (
        <Navigate
            to="/dashboard"
            replace
        />
    );

}


// ============================================================
// PUBLIC AUTH REDIRECT
//
// Used ONLY for already-authenticated users who try to
// access login/register.
// ============================================================

function PublicAuthRoute({
    children
}) {

    const {
        user,
        loading
    } = useAuth();


    // ------------------------------------------------------------
    // IMPORTANT
    // Do not redirect until authentication check is complete.
    // ------------------------------------------------------------

    if (loading) {

        return (
            <div
                style={{
                    minHeight: "100vh",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "18px",
                    color: "#475569"
                }}
            >
                Checking authentication...
            </div>
        );

    }


    // ------------------------------------------------------------
    // Already logged in
    // ------------------------------------------------------------

    if (user) {

        return (
            <Navigate
                to="/dashboard"
                replace
            />
        );

    }


    // ------------------------------------------------------------
    // Not logged in
    // ------------------------------------------------------------

    return children;

}


// ============================================================
// APPLICATION LAYOUT
// ============================================================

function AppLayout() {

    const location =
        useLocation();


    const {
        user,
        loading
    } = useAuth();


    // ========================================================
    // AUTH LOADING
    // ========================================================

    if (loading) {

        return (

            <div
                style={{
                    minHeight: "100vh",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: "#f8fafc",
                    color: "#475569",
                    fontSize: "18px"
                }}
            >
                Checking authentication...
            </div>

        );

    }


    // ========================================================
    // PUBLIC PAGES
    // ========================================================

    const publicPages = [
        "/",
        "/login",
        "/register-company"
    ];


    const isPublicPage =
        publicPages.includes(
            location.pathname
        );


    return (

        <div className="app">

            {/* =================================================
                NAVBAR
            ================================================= */}

            {!isPublicPage && <Navbar />}


            <main>

                <Routes>

                    {/* =================================================
                        LANDING PAGE

                        ALWAYS accessible.

                        If logged in and user wants to visit "/",
                        we send them to dashboard.
                    ================================================= */}

                    <Route
                        path="/"
                        element={
                            user
                                ? (
                                    <Navigate
                                        to="/dashboard"
                                        replace
                                    />
                                )
                                : (
                                    <LandingPage />
                                )
                        }
                    />


                    {/* =================================================
                        LOGIN

                        If not logged in:
                            show Login

                        If already logged in:
                            dashboard
                    ================================================= */}

                    <Route
                        path="/login"
                        element={
                            <PublicAuthRoute>
                                <Login />
                            </PublicAuthRoute>
                        }
                    />


                    {/* =================================================
                        COMPANY REGISTRATION

                        If not logged in:
                            show registration

                        If already logged in:
                            dashboard
                    ================================================= */}

                    <Route
                        path="/register-company"
                        element={
                            <PublicAuthRoute>
                                <RegisterCompany />
                            </PublicAuthRoute>
                        }
                    />


                    {/* =================================================
                        DASHBOARD

                        ALL COMPANY ROLES

                        admin
                        manager
                        accountant
                        driver
                    ================================================= */}

                    <Route
                        path="/dashboard"
                        element={
                            <ProtectedRoute
                                allowedRoles={[
                                    "admin",
                                    "manager",
                                    "accountant",
                                    "driver"
                                ]}
                            >
                                <Dashboard />
                            </ProtectedRoute>
                        }
                    />


                    {/* =================================================
                        CONTRACTS

                        ADMIN + MANAGER
                    ================================================= */}

                    <Route
                        path="/contracts"
                        element={
                            <ProtectedRoute
                                allowedRoles={[
                                    "admin",
                                    "manager"
                                ]}
                            >
                                <Contracts />
                            </ProtectedRoute>
                        }
                    />


                    {/* =================================================
                        VEHICLES

                        ADMIN + MANAGER
                    ================================================= */}

                    <Route
                        path="/vehicles"
                        element={
                            <ProtectedRoute
                                allowedRoles={[
                                    "admin",
                                    "manager"
                                ]}
                            >
                                <Vehicles />
                            </ProtectedRoute>
                        }
                    />


                    {/* =================================================
                        DRIVERS

                        ADMIN + MANAGER
                    ================================================= */}

                    <Route
                        path="/drivers"
                        element={
                            <ProtectedRoute
                                allowedRoles={[
                                    "admin",
                                    "manager"
                                ]}
                            >
                                <Drivers />
                            </ProtectedRoute>
                        }
                    />


                    {/* =================================================
                        TRIPS

                        ADMIN + MANAGER + DRIVER
                    ================================================= */}

                    <Route
                        path="/trips"
                        element={
                            <ProtectedRoute
                                allowedRoles={[
                                    "admin",
                                    "manager",
                                    "driver"
                                ]}
                            >
                                <Trips />
                            </ProtectedRoute>
                        }
                    />


                    {/* =================================================
                        DRIVER ATTENDANCE

                        ADMIN + MANAGER + DRIVER
                    ================================================= */}

                    <Route
                        path="/driver-attendance"
                        element={
                            <ProtectedRoute
                                allowedRoles={[
                                    "admin",
                                    "manager",
                                    "driver"
                                ]}
                            >
                                <DriverAttendance />
                            </ProtectedRoute>
                        }
                    />


                    {/* =================================================
                        MAINTENANCE

                        ADMIN + MANAGER
                    ================================================= */}

                    <Route
                        path="/admin/maintenance"
                        element={
                            <ProtectedRoute
                                allowedRoles={[
                                    "admin",
                                    "manager"
                                ]}
                            >
                                <Maintenance />
                            </ProtectedRoute>
                        }
                    />


                    {/* =================================================
                        FUEL

                        ADMIN + MANAGER
                    ================================================= */}

                    <Route
                        path="/fuel"
                        element={
                            <ProtectedRoute
                                allowedRoles={[
                                    "admin",
                                    "manager",
                                    "accountant"
                                ]}
                            >
                                <Fuel />
                            </ProtectedRoute>
                        }
                    />


                    {/* =================================================
                        EXPENSES

                        ADMIN + MANAGER + ACCOUNTANT
                    ================================================= */}

                    <Route
                        path="/expenses"
                        element={
                            <ProtectedRoute
                                allowedRoles={[
                                    "admin",
                                    "manager",
                                    "accountant"
                                ]}
                            >
                                <Expenses />
                            </ProtectedRoute>
                        }
                    />


                    {/* =================================================
                        REPORTS

                        ADMIN + MANAGER + ACCOUNTANT
                    ================================================= */}

                    <Route
                        path="/reports"
                        element={
                            <ProtectedRoute
                                allowedRoles={[
                                    "admin",
                                    "manager",
                                    "accountant"
                                ]}
                            >
                                <Reports />
                            </ProtectedRoute>
                        }
                    />


                    {/* =================================================
                        SALARIES

                        ADMIN + ACCOUNTANT
                    ================================================= */}

                    <Route
                        path="/salaries"
                        element={
                            <ProtectedRoute
                                allowedRoles={[
                                    "admin",
                                    "accountant"
                                ]}
                            >
                                <Salaries />
                            </ProtectedRoute>
                        }
                    />


                    <Route
                        path="/users"
                        element={
                            <ProtectedRoute allowedRoles={["admin"]}>
                                <Users />
                            </ProtectedRoute>
                        }
                    />


                    {/* =================================================
                        UNAUTHORIZED
                    ================================================= */}

                    <Route
                        path="/unauthorized"
                        element={
                            <Unauthorized />
                        }
                    />


                    {/* =================================================
                        UNKNOWN URL
                    ================================================= */}

                    <Route
                        path="*"
                        element={
                            <AuthenticatedRedirect />
                        }
                    />

                </Routes>

            </main>

        </div>

    );

}


// ============================================================
// MAIN APP
// ============================================================

function App() {

    return (

        <AuthProvider>

            <BrowserRouter>

                <AppLayout />

            </BrowserRouter>

        </AuthProvider>

    );

}


export default App;
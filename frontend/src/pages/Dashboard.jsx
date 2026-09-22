import { useEffect, useMemo, useState } from "react";
import { getContracts, getDashboardStats } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { Link } from "react-router-dom";

function Dashboard() {
    const { user, isDriver, isManager, isCompanyOwner } = useAuth();
    const canViewContracts = isManager || isCompanyOwner;
    const [stats, setStats] = useState(null);
    const [contracts, setContracts] = useState([]);
    const [loading, setLoading] = useState(true);

    // ============================================================
    // LOAD DATA
    // ============================================================

    useEffect(() => {
        let active = true;
        const loadDashboard = async () => {
            setLoading(true);
            try {
                const [statsData, contractsData] = await Promise.all([
                    getDashboardStats(),
                    canViewContracts ? getContracts() : Promise.resolve({ success: true, contracts: [] }),
                ]);
                if (!active) return;
                if (statsData?.success) setStats(statsData.stats || null);
                if (contractsData?.success) setContracts(contractsData.contracts || []);
            } catch (error) {
                console.error("Dashboard Error:", error);
            } finally {
                if (active) setLoading(false);
            }
        };
        loadDashboard();
        return () => { active = false; };
    }, [canViewContracts]);

    // ============================================================
    // STATISTICS
    // ============================================================

    const activeContracts = contracts.filter(
        (contract) =>
            (contract.status || "active").toLowerCase() === "active"
    );

    const expiredContracts = contracts.filter(
        (contract) =>
            (contract.status || "").toLowerCase() === "expired"
    );

    const completedContracts = contracts.filter(
        (contract) =>
            (contract.status || "").toLowerCase() === "completed"
    );

    const inactiveContracts = contracts.filter(
        (contract) =>
            (contract.status || "").toLowerCase() === "inactive"
    );

    const totalVehicles = contracts.reduce(
        (total, contract) =>
            total + Number(contract.vehicle_count || 0),
        0
    );

    const totalContractValue = contracts.reduce(
        (total, contract) =>
            total + Number(contract.rate || 0),
        0
    );

    // ============================================================
    // UPCOMING EXPIRIES
    // ============================================================

    const upcomingContracts = useMemo(() => {
        const today = new Date();

        return [...contracts]
            .filter((contract) => contract.end_date)
            .map((contract) => {
                const endDate = new Date(contract.end_date);

                const diff =
                    Math.ceil(
                        (endDate - today) /
                            (1000 * 60 * 60 * 24)
                    );

                return {
                    ...contract,
                    daysRemaining: diff
                };
            })
            .filter(
                (contract) =>
                    contract.daysRemaining >= 0 &&
                    contract.daysRemaining <= 30
            )
            .sort(
                (a, b) =>
                    a.daysRemaining -
                    b.daysRemaining
            )
            .slice(0, 4);
    }, [contracts]);

    // ============================================================
    // STATUS PERCENTAGE
    // ============================================================

    const totalForPercentage =
        contracts.length || 1;

    const activePercentage = Math.round(
        (activeContracts.length /
            totalForPercentage) *
            100
    );

    const expiredPercentage = Math.round(
        (expiredContracts.length /
            totalForPercentage) *
            100
    );

    const completedPercentage = Math.round(
        (completedContracts.length /
            totalForPercentage) *
            100
    );

    // ============================================================
    // HELPERS
    // ============================================================

    const formatCurrency = (value) => {
        return Number(value || 0).toLocaleString(
            "en-IN"
        );
    };

    const formatDate = (date) => {
        if (!date) return "—";

        const parsed = new Date(date);

        if (isNaN(parsed.getTime())) {
            return date;
        }

        return parsed.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    const getInitials = (name) => {
        if (!name) return "CL";

        return name
            .split(" ")
            .map((word) => word[0])
            .join("")
            .substring(0, 2)
            .toUpperCase();
    };

    // ============================================================
    // STYLES
    // ============================================================

    const pageStyle = {
        minHeight: "100vh",
        background:
            "linear-gradient(180deg, #f8fafc 0%, #eef2f7 100%)",
        padding: "28px",
        boxSizing: "border-box",
        color: "#111827"
    };

    const containerStyle = {
        maxWidth: "1500px",
        margin: "0 auto"
    };

    const heroStyle = {
        position: "relative",
        overflow: "hidden",
        background:
            "linear-gradient(135deg, #0f172a 0%, #1e293b 55%, #2563eb 100%)",
        borderRadius: "24px",
        padding: "32px",
        marginBottom: "24px",
        color: "#fff",
        boxShadow:
            "0 15px 40px rgba(15,23,42,0.18)"
    };

    const heroGlowOne = {
        position: "absolute",
        width: "220px",
        height: "220px",
        borderRadius: "50%",
        background:
            "rgba(59,130,246,0.18)",
        right: "-60px",
        top: "-80px",
        filter: "blur(5px)"
    };

    const heroGlowTwo = {
        position: "absolute",
        width: "180px",
        height: "180px",
        borderRadius: "50%",
        background:
            "rgba(14,165,233,0.12)",
        right: "180px",
        bottom: "-120px"
    };

    const heroContentStyle = {
        position: "relative",
        zIndex: 2,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: "25px",
        flexWrap: "wrap"
    };

    const eyebrowStyle = {
        margin: "0 0 8px",
        fontSize: "12px",
        fontWeight: "700",
        letterSpacing: "2px",
        color: "#93c5fd"
    };

    const heroTitleStyle = {
        margin: 0,
        fontSize: "32px",
        fontWeight: "800",
        letterSpacing: "-0.7px"
    };

    const heroDescriptionStyle = {
        margin: "10px 0 0",
        color: "#cbd5e1",
        fontSize: "14px",
        maxWidth: "600px",
        lineHeight: "1.6"
    };

    const heroActionsStyle = {
        display: "flex",
        gap: "10px",
        flexWrap: "wrap"
    };

    const heroPrimaryButton = {
        textDecoration: "none",
        background: "#fff",
        color: "#1d4ed8",
        padding: "12px 18px",
        borderRadius: "10px",
        fontSize: "14px",
        fontWeight: "700",
        display: "inline-flex",
        alignItems: "center",
        gap: "7px"
    };

    const heroSecondaryButton = {
        textDecoration: "none",
        background: "rgba(255,255,255,0.10)",
        color: "#fff",
        border: "1px solid rgba(255,255,255,0.2)",
        padding: "12px 18px",
        borderRadius: "10px",
        fontSize: "14px",
        fontWeight: "600",
        display: "inline-flex",
        alignItems: "center",
        gap: "7px"
    };

    const statsGridStyle = {
        display: "grid",
        gridTemplateColumns:
            "repeat(auto-fit, minmax(220px, 1fr))",
        gap: "16px",
        marginBottom: "24px"
    };

    const statCardStyle = {
        background: "#fff",
        border: "1px solid #e5e7eb",
        borderRadius: "18px",
        padding: "20px",
        boxShadow:
            "0 5px 20px rgba(15,23,42,0.05)",
        transition:
            "transform 0.2s ease, box-shadow 0.2s ease"
    };

    const statTopStyle = {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: "17px"
    };

    const iconStyle = {
        width: "44px",
        height: "44px",
        borderRadius: "12px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#eff6ff",
        fontSize: "20px"
    };

    const statLabelStyle = {
        color: "#64748b",
        fontSize: "13px",
        fontWeight: "600"
    };

    const statValueStyle = {
        margin: "5px 0 0",
        fontSize: "28px",
        fontWeight: "800",
        letterSpacing: "-0.5px",
        color: "#0f172a"
    };

    const statFooterStyle = {
        fontSize: "12px",
        color: "#94a3b8"
    };

    const dashboardGridStyle = {
        display: "grid",
        gridTemplateColumns:
            "minmax(0, 1.7fr) minmax(300px, 0.8fr)",
        gap: "20px",
        marginBottom: "20px"
    };

    const cardStyle = {
        background: "#fff",
        border: "1px solid #e5e7eb",
        borderRadius: "18px",
        boxShadow:
            "0 5px 20px rgba(15,23,42,0.05)",
        overflow: "hidden"
    };

    const cardHeaderStyle = {
        padding: "20px 22px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: "15px",
        borderBottom: "1px solid #f1f5f9"
    };

    const cardTitleStyle = {
        margin: 0,
        fontSize: "17px",
        fontWeight: "750",
        color: "#0f172a"
    };

    const cardSubtitleStyle = {
        margin: "4px 0 0",
        color: "#94a3b8",
        fontSize: "12px"
    };

    const viewAllStyle = {
        color: "#2563eb",
        textDecoration: "none",
        fontSize: "13px",
        fontWeight: "700"
    };

    const tableWrapperStyle = {
        overflowX: "auto"
    };

    const tableStyle = {
        width: "100%",
        borderCollapse: "collapse",
        minWidth: "720px"
    };

    const thStyle = {
        textAlign: "left",
        padding: "13px 18px",
        background: "#f8fafc",
        color: "#64748b",
        fontSize: "11px",
        fontWeight: "700",
        textTransform: "uppercase",
        letterSpacing: "0.5px"
    };

    const tdStyle = {
        padding: "15px 18px",
        borderTop: "1px solid #f1f5f9",
        fontSize: "13px",
        color: "#475569"
    };

    const clientStyle = {
        display: "flex",
        alignItems: "center",
        gap: "10px"
    };

    const avatarStyle = {
        width: "34px",
        height: "34px",
        borderRadius: "10px",
        background: "#eff6ff",
        color: "#2563eb",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "11px",
        fontWeight: "800",
        flexShrink: 0
    };

    const statusBaseStyle = {
        display: "inline-flex",
        alignItems: "center",
        gap: "6px",
        padding: "5px 9px",
        borderRadius: "20px",
        fontSize: "11px",
        fontWeight: "700",
        textTransform: "capitalize"
    };

    const quickGridStyle = {
        display: "grid",
        gridTemplateColumns:
            "repeat(2, minmax(0, 1fr))",
        gap: "10px",
        padding: "20px"
    };

    const quickActionStyle = {
        textDecoration: "none",
        border: "1px solid #e5e7eb",
        borderRadius: "12px",
        padding: "14px",
        background: "#fafafa",
        color: "#334155",
        transition: "all 0.2s ease"
    };

    const quickIconStyle = {
        fontSize: "20px",
        marginBottom: "8px"
    };

    const progressContainerStyle = {
        padding: "20px 22px"
    };

    const progressRowStyle = {
        marginBottom: "18px"
    };

    const progressHeaderStyle = {
        display: "flex",
        justifyContent: "space-between",
        marginBottom: "7px",
        fontSize: "12px"
    };

    const progressTrackStyle = {
        height: "8px",
        background: "#eef2f7",
        borderRadius: "20px",
        overflow: "hidden"
    };

    const expiryItemStyle = {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "12px",
        padding: "15px 20px",
        borderBottom: "1px solid #f1f5f9"
    };

    // ============================================================
    // STATUS UI
    // ============================================================

    const getStatusStyle = (status) => {
        const value = (status || "active").toLowerCase();

        if (value === "expired") {
            return {
                ...statusBaseStyle,
                background: "#fef2f2",
                color: "#dc2626"
            };
        }

        if (value === "completed") {
            return {
                ...statusBaseStyle,
                background: "#eff6ff",
                color: "#2563eb"
            };
        }

        if (value === "inactive") {
            return {
                ...statusBaseStyle,
                background: "#f1f5f9",
                color: "#64748b"
            };
        }

        return {
            ...statusBaseStyle,
            background: "#ecfdf5",
            color: "#059669"
        };
    };

    // ============================================================
    // RENDER
    // ============================================================

    return (
        <div style={pageStyle}>
            <div style={containerStyle}>

                {/* ==================================================
                    HERO
                ================================================== */}

                <section style={heroStyle}>
                    <div style={heroGlowOne}></div>
                    <div style={heroGlowTwo}></div>

                    <div style={heroContentStyle}>

                        <div>
                            <p style={eyebrowStyle}>
                                OPERATIONS CENTER
                            </p>

                            <h1 style={heroTitleStyle}>
                                Good morning, {user?.name || "there"} 👋
                            </h1>

                            <p style={heroDescriptionStyle}>
                                Monitor your transportation operations,
                                contracts and fleet activity from one
                                central dashboard.
                            </p>
                        </div>

                        <div style={heroActionsStyle}>
                            {!isDriver && (
                                <Link to="/contracts" style={heroPrimaryButton}>+ New Contract</Link>
                            )}
                            <Link to={isDriver ? "/trips" : "/contracts"} style={heroSecondaryButton}>
                                {isDriver ? "View My Trips →" : "View Operations →"}
                            </Link>
                        </div>

                    </div>
                </section>


                {/* ==================================================
                    KPI CARDS
                ================================================== */}

                <div style={statsGridStyle}>

                    <div style={statCardStyle}>
                        <div style={statTopStyle}>
                            <div>
                                <span style={statLabelStyle}>
                                    {canViewContracts ? "Total Contracts" : isDriver ? "My Trips" : "Total Drivers"}
                                </span>

                                <h2 style={statValueStyle}>
                                    {loading ? "—" : canViewContracts ? (stats?.contracts?.total ?? contracts.length) : isDriver ? (stats?.trips?.total ?? 0) : (stats?.drivers?.total ?? 0)}
                                </h2>
                            </div>

                            <div style={iconStyle}>
                                📄
                            </div>
                        </div>

                        <div style={statFooterStyle}>
                            {canViewContracts ? "All contracts in the system" : isDriver ? "Trips recorded for your driver profile" : "People in your company driver roster"}
                        </div>
                    </div>


                    <div style={statCardStyle}>
                        <div style={statTopStyle}>
                            <div>
                                <span style={statLabelStyle}>
                                    {canViewContracts ? "Active Contracts" : isDriver ? "Today's Trips" : "Active Drivers"}
                                </span>

                                <h2 style={statValueStyle}>
                                    {loading ? "—" : canViewContracts ? (stats?.contracts?.active ?? activeContracts.length) : isDriver ? (stats?.trips?.today ?? 0) : (stats?.drivers?.active ?? 0)}
                                </h2>
                            </div>

                            <div
                                style={{
                                    ...iconStyle,
                                    background: "#ecfdf5"
                                }}
                            >
                                ✓
                            </div>
                        </div>

                        <div style={statFooterStyle}>
                            {canViewContracts ? `${activePercentage}% of total contracts` : isDriver ? "Trips started today" : "Currently active drivers"}
                        </div>
                    </div>


                    <div style={statCardStyle}>
                        <div style={statTopStyle}>
                            <div>
                                <span style={statLabelStyle}>
                                    {canViewContracts ? "Contract Vehicles" : isDriver ? "Assigned Vehicle" : "Fleet Vehicles"}
                                </span>

                                <h2 style={statValueStyle}>
                                    {loading ? "—" : canViewContracts ? (stats?.vehicles?.total ?? totalVehicles) : isDriver ? (stats?.driver_id ? 1 : 0) : (stats?.vehicles?.total ?? 0)}
                                </h2>
                            </div>

                            <div
                                style={{
                                    ...iconStyle,
                                    background: "#fef3c7"
                                }}
                            >
                                🚗
                            </div>
                        </div>

                        <div style={statFooterStyle}>
                            {canViewContracts ? "Vehicles in your company fleet" : isDriver ? "Vehicle assigned to your driver profile" : "Vehicles registered in your company"}
                        </div>
                    </div>


                    <div style={statCardStyle}>
                        <div style={statTopStyle}>
                            <div>
                                <span style={statLabelStyle}>
                                    {canViewContracts ? "Contract Value" : isDriver ? "Today’s KM" : "Total Expenses"}
                                </span>

                                <h2
                                    style={{
                                        ...statValueStyle,
                                        fontSize: "24px"
                                    }}
                                >
                                    {canViewContracts ? <>₹{loading ? "—" : formatCurrency(totalContractValue)}</> : isDriver ? (loading ? "—" : Number(stats?.trips?.today_distance || 0).toLocaleString("en-IN")) : <>₹{loading ? "—" : formatCurrency(stats?.expenses?.amount || 0)}</>}
                                </h2>
                            </div>

                            <div
                                style={{
                                    ...iconStyle,
                                    background: "#f5f3ff"
                                }}
                            >
                                ₹
                            </div>
                        </div>

                        <div style={statFooterStyle}>
                            {canViewContracts ? "Total recorded contract rates" : isDriver ? "Kilometres recorded today" : "All company expenses recorded"}
                        </div>
                    </div>

                </div>


                {/* ==================================================
                    MAIN DASHBOARD GRID
                ================================================== */}

                <div style={dashboardGridStyle}>

                    {/* RECENT CONTRACTS */}

                    <section style={cardStyle}>

                        <div style={cardHeaderStyle}>

                            <div>
                                <h2 style={cardTitleStyle}>
                                    Recent Contracts
                                </h2>

                                <p style={cardSubtitleStyle}>
                                    Latest transportation agreements
                                </p>
                            </div>

                            <Link
                                to="/contracts"
                                style={viewAllStyle}
                            >
                                View all →
                            </Link>

                        </div>


                        {loading ? (

                            <div
                                style={{
                                    padding: "45px",
                                    textAlign: "center",
                                    color: "#94a3b8"
                                }}
                            >
                                Loading operations...
                            </div>

                        ) : contracts.length === 0 ? (

                            <div
                                style={{
                                    padding: "55px 25px",
                                    textAlign: "center"
                                }}
                            >
                                <div
                                    style={{
                                        fontSize: "42px",
                                        marginBottom: "12px"
                                    }}
                                >
                                    📋
                                </div>

                                <h3
                                    style={{
                                        margin: "0 0 7px"
                                    }}
                                >
                                    No contracts yet
                                </h3>

                                <p
                                    style={{
                                        color: "#94a3b8",
                                        fontSize: "13px",
                                        marginBottom: "18px"
                                    }}
                                >
                                    Create your first contract
                                    to start managing operations.
                                </p>

                                <Link
                                    to="/contracts"
                                    className="primary-button"
                                    style={{
                                        textDecoration: "none"
                                    }}
                                >
                                    + Create Contract
                                </Link>
                            </div>

                        ) : (

                            <div style={tableWrapperStyle}>

                                <table style={tableStyle}>

                                    <thead>
                                        <tr>
                                            <th style={thStyle}>
                                                Contract
                                            </th>

                                            <th style={thStyle}>
                                                Client
                                            </th>

                                            <th style={thStyle}>
                                                Period
                                            </th>

                                            <th style={thStyle}>
                                                Vehicles
                                            </th>

                                            <th style={thStyle}>
                                                Status
                                            </th>
                                        </tr>
                                    </thead>

                                    <tbody>

                                        {contracts
                                            .slice(0, 6)
                                            .map((contract) => (

                                                <tr
                                                    key={
                                                        contract.id
                                                    }
                                                >

                                                    <td
                                                        style={{
                                                            ...tdStyle,
                                                            fontWeight:
                                                                "700",
                                                            color:
                                                                "#0f172a"
                                                        }}
                                                    >
                                                        {
                                                            contract.contract_number
                                                        }
                                                    </td>


                                                    <td
                                                        style={tdStyle}
                                                    >
                                                        <div
                                                            style={
                                                                clientStyle
                                                            }
                                                        >

                                                            <div
                                                                style={
                                                                    avatarStyle
                                                                }
                                                            >
                                                                {getInitials(
                                                                    contract.client_name
                                                                )}
                                                            </div>

                                                            <div>
                                                                <div
                                                                    style={{
                                                                        fontWeight:
                                                                            "600",
                                                                        color:
                                                                            "#334155"
                                                                    }}
                                                                >
                                                                    {
                                                                        contract.client_name
                                                                    }
                                                                </div>

                                                                <div
                                                                    style={{
                                                                        fontSize:
                                                                            "11px",
                                                                        color:
                                                                            "#94a3b8",
                                                                        marginTop:
                                                                            "2px"
                                                                    }}
                                                                >
                                                                    {
                                                                        contract.contract_type
                                                                    }
                                                                </div>
                                                            </div>

                                                        </div>
                                                    </td>


                                                    <td
                                                        style={tdStyle}
                                                    >
                                                        <div
                                                            style={{
                                                                fontSize:
                                                                    "12px"
                                                            }}
                                                        >
                                                            {formatDate(
                                                                contract.start_date
                                                            )}
                                                        </div>

                                                        <div
                                                            style={{
                                                                fontSize:
                                                                    "11px",
                                                                color:
                                                                    "#94a3b8",
                                                                marginTop:
                                                                    "3px"
                                                            }}
                                                        >
                                                            to{" "}
                                                            {formatDate(
                                                                contract.end_date
                                                            )}
                                                        </div>
                                                    </td>


                                                    <td
                                                        style={tdStyle}
                                                    >
                                                        <strong>
                                                            {
                                                                contract.vehicle_count
                                                            }
                                                        </strong>
                                                    </td>


                                                    <td
                                                        style={tdStyle}
                                                    >
                                                        <span
                                                            style={getStatusStyle(
                                                                contract.status
                                                            )}
                                                        >
                                                            <span>
                                                                ●
                                                            </span>

                                                            {
                                                                contract.status ||
                                                                    "active"
                                                            }
                                                        </span>
                                                    </td>

                                                </tr>

                                            ))}

                                    </tbody>

                                </table>

                            </div>

                        )}

                    </section>


                    {/* OPERATIONS HEALTH */}

                    <section style={cardStyle}>

                        <div style={cardHeaderStyle}>

                            <div>
                                <h2 style={cardTitleStyle}>
                                    Operations Health
                                </h2>

                                <p style={cardSubtitleStyle}>
                                    Contract portfolio overview
                                </p>
                            </div>

                            <span
                                style={{
                                    width: "10px",
                                    height: "10px",
                                    borderRadius: "50%",
                                    background: "#10b981",
                                    boxShadow:
                                        "0 0 0 5px #d1fae5"
                                }}
                            ></span>

                        </div>


                        <div
                            style={{
                                padding: "24px",
                                textAlign: "center"
                            }}
                        >

                            <div
                                style={{
                                    width: "135px",
                                    height: "135px",
                                    borderRadius: "50%",
                                    margin: "0 auto 20px",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    background: `conic-gradient(
                                        #10b981 0% ${activePercentage}%,
                                        #f59e0b ${activePercentage}% ${
                                            activePercentage +
                                            expiredPercentage
                                        }%,
                                        #3b82f6 ${
                                            activePercentage +
                                            expiredPercentage
                                        }% 100%
                                    )`
                                }}
                            >

                                <div
                                    style={{
                                        width: "105px",
                                        height: "105px",
                                        borderRadius: "50%",
                                        background: "#fff",
                                        display: "flex",
                                        flexDirection: "column",
                                        justifyContent: "center",
                                        alignItems: "center"
                                    }}
                                >

                                    <strong
                                        style={{
                                            fontSize: "26px",
                                            color: "#0f172a"
                                        }}
                                    >
                                        {activePercentage}%
                                    </strong>

                                    <span
                                        style={{
                                            fontSize: "10px",
                                            color: "#94a3b8"
                                        }}
                                    >
                                        ACTIVE
                                    </span>

                                </div>

                            </div>


                            <div
                                style={{
                                    display: "grid",
                                    gap: "13px",
                                    textAlign: "left"
                                }}
                            >

                                <div
                                    style={{
                                        display: "flex",
                                        justifyContent:
                                            "space-between"
                                    }}
                                >
                                    <span
                                        style={{
                                            fontSize: "12px",
                                            color: "#64748b"
                                        }}
                                    >
                                        🟢 Active
                                    </span>

                                    <strong
                                        style={{
                                            fontSize: "12px"
                                        }}
                                    >
                                        {
                                            activeContracts.length
                                        }
                                    </strong>
                                </div>


                                <div
                                    style={{
                                        display: "flex",
                                        justifyContent:
                                            "space-between"
                                    }}
                                >
                                    <span
                                        style={{
                                            fontSize: "12px",
                                            color: "#64748b"
                                        }}
                                    >
                                        🟠 Expired
                                    </span>

                                    <strong
                                        style={{
                                            fontSize: "12px"
                                        }}
                                    >
                                        {
                                            expiredContracts.length
                                        }
                                    </strong>
                                </div>


                                <div
                                    style={{
                                        display: "flex",
                                        justifyContent:
                                            "space-between"
                                    }}
                                >
                                    <span
                                        style={{
                                            fontSize: "12px",
                                            color: "#64748b"
                                        }}
                                    >
                                        🔵 Completed
                                    </span>

                                    <strong
                                        style={{
                                            fontSize: "12px"
                                        }}
                                    >
                                        {
                                            completedContracts.length
                                        }
                                    </strong>
                                </div>

                            </div>

                        </div>

                    </section>

                </div>


                {/* ==================================================
                    SECOND ROW
                ================================================== */}

                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns:
                            "repeat(auto-fit, minmax(280px, 1fr))",
                        gap: "20px"
                    }}
                >

                    {/* QUICK ACTIONS */}

                    <section style={cardStyle}>

    <div style={cardHeaderStyle}>

        <div>
            <h2 style={cardTitleStyle}>
                Quick Actions
            </h2>

            <p style={cardSubtitleStyle}>
                Frequently used operations
            </p>
        </div>

    </div>


    <div style={quickGridStyle}>

        {/* NEW CONTRACT */}
        <Link
            to="/contracts"
            style={quickActionStyle}
        >

            <div style={quickIconStyle}>
                📄
            </div>

            <strong
                style={{
                    display: "block",
                    fontSize: "13px"
                }}
            >
                New Contract
            </strong>

            <span
                style={{
                    display: "block",
                    marginTop: "4px",
                    fontSize: "11px",
                    color: "#94a3b8"
                }}
            >
                Create agreement
            </span>

        </Link>


        {/* FIND CONTRACT */}
        <Link
            to="/contracts"
            style={quickActionStyle}
        >

            <div style={quickIconStyle}>
                🔍
            </div>

            <strong
                style={{
                    display: "block",
                    fontSize: "13px"
                }}
            >
                Find Contract
            </strong>

            <span
                style={{
                    display: "block",
                    marginTop: "4px",
                    fontSize: "11px",
                    color: "#94a3b8"
                }}
            >
                Search contracts
            </span>

        </Link>


        {/* FLEET */}
        <Link
            to="/vehicles"
            style={quickActionStyle}
        >

            <div style={quickIconStyle}>
                🚗
            </div>

            <strong
                style={{
                    display: "block",
                    fontSize: "13px"
                }}
            >
                Fleet Overview
            </strong>

            <span
                style={{
                    display: "block",
                    marginTop: "4px",
                    fontSize: "11px",
                    color: "#94a3b8"
                }}
            >
                View vehicles
            </span>

        </Link>


        {/* REPORTS */}
        <Link
            to="/reports"
            style={quickActionStyle}
        >

            <div style={quickIconStyle}>
                📊
            </div>

            <strong
                style={{
                    display: "block",
                    fontSize: "13px"
                }}
            >
                Reports
            </strong>

            <span
                style={{
                    display: "block",
                    marginTop: "4px",
                    fontSize: "11px",
                    color: "#94a3b8"
                }}
            >
                Analyze operations
            </span>

        </Link>


        {/* EXPENSES */}
        <Link
            to="/expenses"
            style={quickActionStyle}
        >

            <div style={quickIconStyle}>
                💰
            </div>

            <strong
                style={{
                    display: "block",
                    fontSize: "13px"
                }}
            >
                Expenses
            </strong>

            <span
                style={{
                    display: "block",
                    marginTop: "4px",
                    fontSize: "11px",
                    color: "#94a3b8"
                }}
            >
                Track expenses
            </span>

        </Link>

    </div>

</section>

                    {/* EXPIRING SOON */}

                    <section style={cardStyle}>

                        <div style={cardHeaderStyle}>

                            <div>
                                <h2 style={cardTitleStyle}>
                                    Expiring Soon
                                </h2>

                                <p style={cardSubtitleStyle}>
                                    Contracts requiring attention
                                </p>
                            </div>

                            <span
                                style={{
                                    background: "#fff7ed",
                                    color: "#ea580c",
                                    padding: "5px 8px",
                                    borderRadius: "8px",
                                    fontSize: "10px",
                                    fontWeight: "700"
                                }}
                            >
                                NEXT 30 DAYS
                            </span>

                        </div>


                        {upcomingContracts.length === 0 ? (

                            <div
                                style={{
                                    padding: "35px 20px",
                                    textAlign: "center",
                                    color: "#94a3b8"
                                }}
                            >

                                <div
                                    style={{
                                        fontSize: "30px",
                                        marginBottom: "8px"
                                    }}
                                >
                                    🎉
                                </div>

                                <div
                                    style={{
                                        fontSize: "13px",
                                        fontWeight: "600",
                                        color: "#64748b"
                                    }}
                                >
                                    No contracts expiring soon
                                </div>

                            </div>

                        ) : (

                            <div>

                                {upcomingContracts.map(
                                    (contract) => (

                                        <div
                                            key={contract.id}
                                            style={
                                                expiryItemStyle
                                            }
                                        >

                                            <div>

                                                <strong
                                                    style={{
                                                        fontSize:
                                                            "13px",
                                                        color:
                                                            "#334155"
                                                    }}
                                                >
                                                    {
                                                        contract.contract_number
                                                    }
                                                </strong>

                                                <div
                                                    style={{
                                                        fontSize:
                                                            "11px",
                                                        color:
                                                            "#94a3b8",
                                                        marginTop:
                                                            "4px"
                                                    }}
                                                >
                                                    {
                                                        contract.client_name
                                                    }
                                                </div>

                                            </div>


                                            <div
                                                style={{
                                                    textAlign:
                                                        "right"
                                                }}
                                            >

                                                <strong
                                                    style={{
                                                        fontSize:
                                                            "12px",
                                                        color:
                                                            contract.daysRemaining <=
                                                            7
                                                                ? "#dc2626"
                                                                : "#ea580c"
                                                    }}
                                                >
                                                    {contract.daysRemaining ===
                                                    0
                                                        ? "Today"
                                                        : `${contract.daysRemaining} days`}
                                                </strong>

                                                <div
                                                    style={{
                                                        fontSize:
                                                            "10px",
                                                        color:
                                                            "#94a3b8",
                                                        marginTop:
                                                            "3px"
                                                    }}
                                                >
                                                    {formatDate(
                                                        contract.end_date
                                                    )}
                                                </div>

                                            </div>

                                        </div>

                                    )
                                )}

                            </div>

                        )}

                    </section>


                    {/* FLEET SUMMARY */}

                    <section style={cardStyle}>

                        <div style={cardHeaderStyle}>

                            <div>
                                <h2 style={cardTitleStyle}>
                                    Fleet Summary
                                </h2>

                                <p style={cardSubtitleStyle}>
                                    Vehicle allocation
                                </p>
                            </div>

                            <span
                                style={{
                                    fontSize: "20px"
                                }}
                            >
                                🚛
                            </span>

                        </div>


                        <div style={progressContainerStyle}>

                            <div style={progressRowStyle}>

                                <div
                                    style={
                                        progressHeaderStyle
                                    }
                                >

                                    <span
                                        style={{
                                            color: "#64748b"
                                        }}
                                    >
                                        Contract Vehicles
                                    </span>

                                    <strong>
                                        {totalVehicles}
                                    </strong>

                                </div>

                                <div
                                    style={
                                        progressTrackStyle
                                    }
                                >

                                    <div
                                        style={{
                                            height: "100%",
                                            width:
                                                totalVehicles >
                                                0
                                                    ? "100%"
                                                    : "0%",
                                            background:
                                                "#2563eb",
                                            borderRadius:
                                                "20px"
                                        }}
                                    ></div>

                                </div>

                            </div>


                            <div style={progressRowStyle}>

                                <div
                                    style={
                                        progressHeaderStyle
                                    }>

                                    <span
                                        style={{
                                            color: "#64748b"
                                        }}
                                    >
                                        Active Contract Share
                                    </span>

                                    <strong>
                                        {activePercentage}%
                                    </strong>

                                </div>

                                <div
                                    style={
                                        progressTrackStyle
                                    }
                                >

                                    <div
                                        style={{
                                            height: "100%",
                                            width: `${activePercentage}%`,
                                            background:
                                                "#10b981",
                                            borderRadius:
                                                "20px"
                                        }}
                                    ></div>

                                </div>

                            </div>


                            <div
                                style={{
                                    background: "#f8fafc",
                                    borderRadius: "12px",
                                    padding: "13px",
                                    fontSize: "11px",
                                    color: "#64748b",
                                    lineHeight: "1.5"
                                }}
                            >
                                💡{" "}
                                <strong
                                    style={{
                                        color: "#334155"
                                    }}
                                >
                                    Fleet insight:
                                </strong>{" "}
                                {totalVehicles > 0
                                    ? `${totalVehicles} vehicles are currently associated with your contract portfolio.`
                                    : "Add contracts with vehicle assignments to see fleet insights."}
                            </div>

                        </div>

                    </section>

                </div>

            </div>


            {/* ==================================================
                RESPONSIVE CSS
            ================================================== */}

            <style>
                {`
                    @media (max-width: 1000px) {
                        .dashboard-main-grid {
                            grid-template-columns: 1fr !important;
                        }
                    }

                    @media (max-width: 700px) {
                        .dashboard-page {
                            padding: 15px !important;
                        }

                        .dashboard-hero-title {
                            font-size: 25px !important;
                        }
                    }

                    a {
                        transition:
                            transform 0.2s ease,
                            opacity 0.2s ease,
                            box-shadow 0.2s ease,
                            background 0.2s ease;
                    }

                    a:hover {
                        opacity: 0.9;
                    }

                    button {
                        font-family: inherit;
                    }
                `}
            </style>

        </div>
    );
}

export default Dashboard;
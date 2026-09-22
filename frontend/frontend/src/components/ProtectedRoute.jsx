import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function ProtectedRoute({
    children,
    allowedRoles = []
}) {

    const {
        user,
        loading,
        hasRole
    } = useAuth();

    const location = useLocation();


    // ============================================================
    // WAIT FOR AUTHENTICATION CHECK
    // ============================================================

    if (loading) {

        return (
            <div
                style={{
                    minHeight: "100vh",
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    background: "#f5f6fa",
                    color: "#374151",
                    fontSize: "16px"
                }}
            >
                Checking authentication...
            </div>
        );

    }


    // ============================================================
    // NOT LOGGED IN
    // ============================================================

    if (!user) {

        return (
            <Navigate
                to="/login"
                replace
                state={{
                    from: location
                }}
            />
        );

    }


    // ============================================================
    // ROLE AUTHORIZATION
    // ============================================================

    if (
        allowedRoles.length > 0 &&
        !hasRole(allowedRoles)
    ) {

        return (
            <Navigate
                to="/unauthorized"
                replace
            />
        );

    }


    // ============================================================
    // AUTHORIZED
    // ============================================================

    return children;

}


export default ProtectedRoute;
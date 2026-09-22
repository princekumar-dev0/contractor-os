import React, { useState } from "react";

import {
    useNavigate
} from "react-router-dom";

import {
    useAuth
} from "../context/AuthContext";


function Login() {

    const navigate = useNavigate();

    const {
        login
    } = useAuth();


    const [email, setEmail] =
        useState("");

    const [password, setPassword] =
        useState("");

    const [error, setError] =
        useState("");

    const [loading, setLoading] =
        useState(false);

    const [showPassword, setShowPassword] =
        useState(false);


    // ============================================================
    // LOGIN
    // ============================================================

    const handleSubmit = async (e) => {

        e.preventDefault();

        setError("");
        setLoading(true);


        try {

            const data = await login(
                email.trim(),
                password
            );


            if (
                !data ||
                !data.user
            ) {

                throw new Error(
                    "Invalid login response from server."
                );

            }


            // ====================================================
            // AUTHENTICATION SUCCESS
            // ====================================================

            /*
             * Login is successful.
             *
             * AuthContext now contains:
             *
             * user.id
             * user.name
             * user.email
             * user.role
             * user.company_id
             * user.phone
             * user.status
             *
             */


            console.log(
                "Logged in user:",
                data.user
            );


            // ====================================================
            // COMPANY DASHBOARD
            // ====================================================

            /*
             * Every authenticated company user
             * goes to the company dashboard.
             *
             * ProtectedRoute will decide whether
             * they are allowed to access other pages.
             */

            navigate(
                "/dashboard",
                {
                    replace: true
                }
            );


        } catch (err) {

            console.error(
                "Login Error:",
                err
            );


            setError(
                err.message ||
                "Invalid email or password."
            );


        } finally {

            setLoading(false);

        }

    };


    // ============================================================
    // STYLES
    // ============================================================

    const pageStyle = {

        minHeight: "100vh",

        display: "flex",

        alignItems: "center",

        justifyContent: "center",

        padding: "20px",

        boxSizing: "border-box",

        background:
            "linear-gradient(135deg, #eef2ff 0%, #f8fafc 50%, #e0f2fe 100%)"

    };


    const cardStyle = {

        width: "100%",

        maxWidth: "430px",

        background: "#ffffff",

        borderRadius: "18px",

        padding: "38px",

        boxSizing: "border-box",

        boxShadow:
            "0 15px 45px rgba(0,0,0,0.10)"

    };


    const logoStyle = {

        width: "64px",

        height: "64px",

        borderRadius: "16px",

        background:
            "linear-gradient(135deg, #2563eb, #1d4ed8)",

        color: "#ffffff",

        display: "flex",

        alignItems: "center",

        justifyContent: "center",

        fontSize: "28px",

        fontWeight: "800",

        margin: "0 auto 18px"

    };


    const titleStyle = {

        margin: 0,

        textAlign: "center",

        fontSize: "27px",

        fontWeight: "700",

        color: "#111827"

    };


    const subtitleStyle = {

        margin: "8px 0 28px",

        textAlign: "center",

        color: "#6b7280",

        fontSize: "14px"

    };


    const fieldStyle = {

        marginBottom: "18px"

    };


    const labelStyle = {

        display: "block",

        marginBottom: "7px",

        fontSize: "13px",

        fontWeight: "600",

        color: "#374151"

    };


    const inputStyle = {

        width: "100%",

        padding: "12px 13px",

        border: "1px solid #d1d5db",

        borderRadius: "9px",

        outline: "none",

        boxSizing: "border-box",

        fontSize: "14px",

        color: "#111827",

        background: "#ffffff"

    };


    const passwordWrapperStyle = {

        position: "relative"

    };


    const passwordInputStyle = {

        ...inputStyle,

        paddingRight: "75px"

    };


    const showButtonStyle = {

        position: "absolute",

        right: "10px",

        top: "50%",

        transform: "translateY(-50%)",

        border: "none",

        background: "transparent",

        color: "#2563eb",

        fontSize: "12px",

        fontWeight: "600",

        cursor: "pointer"

    };


    const loginButtonStyle = {

        width: "100%",

        border: "none",

        borderRadius: "9px",

        padding: "13px",

        background:
            loading
                ? "#93c5fd"
                : "#2563eb",

        color: "#ffffff",

        fontSize: "15px",

        fontWeight: "700",

        cursor:
            loading
                ? "not-allowed"
                : "pointer",

        marginTop: "5px"

    };


    const errorStyle = {

        background: "#fef2f2",

        border: "1px solid #fecaca",

        color: "#b91c1c",

        padding: "11px 13px",

        borderRadius: "8px",

        fontSize: "13px",

        marginBottom: "18px"

    };


    const registerTextStyle = {

        marginTop: "20px",

        textAlign: "center",

        fontSize: "13px",

        color: "#6b7280"

    };


    const registerButtonStyle = {

        border: "none",

        background: "transparent",

        color: "#2563eb",

        fontWeight: "700",

        cursor: "pointer",

        marginLeft: "5px"

    };


    const footerStyle = {

        marginTop: "25px",

        textAlign: "center",

        fontSize: "12px",

        color: "#9ca3af"

    };


    // ============================================================
    // UI
    // ============================================================

    return (

        <div style={pageStyle}>

            <div style={cardStyle}>


                {/* =================================================
                    LOGO
                ================================================= */}

                <div style={logoStyle}>

                    C

                </div>


                {/* =================================================
                    TITLE
                ================================================= */}

                <h1 style={titleStyle}>

                    Welcome Back

                </h1>


                <p style={subtitleStyle}>

                    Sign in to your ContractorOS
                    company account

                </p>


                {/* =================================================
                    ERROR
                ================================================= */}

                {error && (

                    <div style={errorStyle}>

                        ⚠️ {error}

                    </div>

                )}


                {/* =================================================
                    FORM
                ================================================= */}

                <form
                    onSubmit={handleSubmit}
                >


                    {/* EMAIL */}

                    <div style={fieldStyle}>

                        <label
                            style={labelStyle}
                        >

                            Email Address

                        </label>


                        <input
                            type="email"

                            placeholder="Enter your email"

                            value={email}

                            onChange={(e) =>
                                setEmail(
                                    e.target.value
                                )
                            }

                            style={inputStyle}

                            autoComplete="email"

                            required

                        />

                    </div>


                    {/* PASSWORD */}

                    <div style={fieldStyle}>

                        <label
                            style={labelStyle}
                        >

                            Password

                        </label>


                        <div
                            style={
                                passwordWrapperStyle
                            }
                        >

                            <input

                                type={
                                    showPassword
                                        ? "text"
                                        : "password"
                                }

                                placeholder="Enter your password"

                                value={password}

                                onChange={(e) =>
                                    setPassword(
                                        e.target.value
                                    )
                                }

                                style={
                                    passwordInputStyle
                                }

                                autoComplete="current-password"

                                required

                            />


                            <button

                                type="button"

                                style={
                                    showButtonStyle
                                }

                                onClick={() =>
                                    setShowPassword(
                                        prev =>
                                            !prev
                                    )
                                }

                            >

                                {
                                    showPassword
                                        ? "Hide"
                                        : "Show"
                                }

                            </button>

                        </div>

                    </div>


                    {/* =================================================
                        LOGIN BUTTON
                    ================================================= */}

                    <button

                        type="submit"

                        disabled={loading}

                        style={
                            loginButtonStyle
                        }

                    >

                        {
                            loading
                                ? "Signing in..."
                                : "Sign In"
                        }

                    </button>

                </form>


                {/* =================================================
                    REGISTRATION
                ================================================= */}

                <div
                    style={registerTextStyle}
                >

                    Don't have a company account?

                    <button

                        type="button"

                        style={
                            registerButtonStyle
                        }

                        onClick={() =>
                            navigate(
                                "/register-company"
                            )
                        }

                    >

                        Create Company

                    </button>

                </div>


                {/* =================================================
                    FOOTER
                ================================================= */}

                <div style={footerStyle}>

                    ContractorOS

                    <br />

                    Fleet & Contractor
                    Management System

                </div>

            </div>

        </div>

    );

}


export default Login;
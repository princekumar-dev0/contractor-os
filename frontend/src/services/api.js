// ContractorOS API service. All authenticated requests use the PHP session cookie.
const BASE_URL = "/backend/api";

const handleResponse = async (response) => {
    const text = await response.text();
    let data = {};
    if (text.trim()) {
        try { data = JSON.parse(text); }
        catch { throw new Error("Server returned invalid JSON."); }
    }
    if (!response.ok || data?.success === false) {
        throw new Error(data?.message || `Request failed (HTTP ${response.status}).`);
    }
    return data;
};

const request = async (url, options = {}) => {
    try {
        const response = await fetch(url, {
            credentials: "include",
            headers: { Accept: "application/json", ...(options.body ? { "Content-Type": "application/json" } : {}) },
            ...options,
        });
        return await handleResponse(response);
    } catch (error) {
        console.error("ContractorOS API error:", error);
        return { success: false, message: error?.message || "Unable to connect to ContractorOS API." };
    }
};

const getRequest = (url) => request(url, { method: "GET" });
const postRequest = (url, data) => request(url, { method: "POST", body: JSON.stringify(data) });
const putRequest = (url, data) => request(url, { method: "PUT", body: JSON.stringify(data) });
const deleteRequest = (url, id) => request(`${url}?id=${encodeURIComponent(id)}`, { method: "DELETE" });

// Contracts
export const getContracts = () => getRequest(`${BASE_URL}/contracts/list.php`);
export const createContract = (data) => postRequest(`${BASE_URL}/contracts/create.php`, data);
export const updateContract = (data) => putRequest(`${BASE_URL}/contracts/update.php`, data);
export const deleteContract = (id) => deleteRequest(`${BASE_URL}/contracts/delete.php`, id);

// Vehicles
export const getVehicles = () => getRequest(`${BASE_URL}/vehicles/list.php`);
export const getVehicle = (id) => getRequest(`${BASE_URL}/vehicles/get.php?id=${encodeURIComponent(id)}`);
export const createVehicle = (data) => postRequest(`${BASE_URL}/vehicles/create.php`, data);
export const updateVehicle = (data) => putRequest(`${BASE_URL}/vehicles/update.php`, data);
export const deleteVehicle = (id) => deleteRequest(`${BASE_URL}/vehicles/delete.php`, id);

// Drivers
export const getDrivers = () => getRequest(`${BASE_URL}/drivers/list.php`);
export const getDriver = (id) => getRequest(`${BASE_URL}/drivers/get.php?id=${encodeURIComponent(id)}`);
export const createDriver = (data) => postRequest(`${BASE_URL}/drivers/create.php`, data);
export const updateDriver = (id, data) => putRequest(`${BASE_URL}/drivers/update.php`, { id: Number(id), ...data });
export const deleteDriver = (id) => deleteRequest(`${BASE_URL}/drivers/delete.php`, id);

// Driver attendance
export const getDriverAttendance = () => getRequest(`${BASE_URL}/driver_attendance/list.php`);
export const getDriverAttendanceRecord = (id) => getRequest(`${BASE_URL}/driver_attendance/get.php?id=${encodeURIComponent(id)}`);
export const createDriverAttendance = (data) => postRequest(`${BASE_URL}/driver_attendance/create.php`, data);
export const updateDriverAttendance = (data) => putRequest(`${BASE_URL}/driver_attendance/update.php`, data);
export const deleteDriverAttendance = (id) => deleteRequest(`${BASE_URL}/driver_attendance/delete.php`, id);
export const getDriverAttendanceSummary = () => getRequest(`${BASE_URL}/driver_attendance/summary.php`);
export const getDriverAttendanceReport = ({ driver_id = "", from_date = "", to_date = "" } = {}) => {
    const params = new URLSearchParams();
    if (driver_id) params.set("driver_id", driver_id);
    if (from_date) params.set("from_date", from_date);
    if (to_date) params.set("to_date", to_date);
    const query = params.toString();
    return getRequest(`${BASE_URL}/driver_attendance/report.php${query ? `?${query}` : ""}`);
};

// Trips
export const getTrips = () => getRequest(`${BASE_URL}/trips/list.php`);
export const getTrip = (id) => getRequest(`${BASE_URL}/trips/get.php?id=${encodeURIComponent(id)}`);
export const createTrip = (data) => postRequest(`${BASE_URL}/trips/create.php`, data);
export const updateTrip = (data) => putRequest(`${BASE_URL}/trips/update.php`, data);
export const deleteTrip = (id) => deleteRequest(`${BASE_URL}/trips/delete.php`, id);

// Fuel
export const getFuelRecords = () => getRequest(`${BASE_URL}/fuel_records/list.php`);
export const getFuelRecord = (id) => getRequest(`${BASE_URL}/fuel_records/get.php?id=${encodeURIComponent(id)}`);
export const createFuelRecord = (data) => postRequest(`${BASE_URL}/fuel_records/create.php`, data);
export const updateFuelRecord = (data) => putRequest(`${BASE_URL}/fuel_records/update.php`, data);
export const deleteFuelRecord = (id) => deleteRequest(`${BASE_URL}/fuel_records/delete.php`, id);

// Expenses
export const getExpenses = () => getRequest(`${BASE_URL}/expenses/list.php`);
export const getExpense = (id) => getRequest(`${BASE_URL}/expenses/get.php?id=${encodeURIComponent(id)}`);
export const createExpense = (data) => postRequest(`${BASE_URL}/expenses/create.php`, data);
export const updateExpense = (data) => putRequest(`${BASE_URL}/expenses/update.php`, data);
export const deleteExpense = (id) => deleteRequest(`${BASE_URL}/expenses/delete.php`, id);

// Maintenance
export const getMaintenance = () => getRequest(`${BASE_URL}/maintenance/list.php`);
export const getMaintenanceRecord = (id) => getRequest(`${BASE_URL}/maintenance/get.php?id=${encodeURIComponent(id)}`);
export const createMaintenance = (data) => postRequest(`${BASE_URL}/maintenance/create.php`, data);
export const updateMaintenance = (data) => putRequest(`${BASE_URL}/maintenance/update.php`, data);
export const deleteMaintenance = (id) => deleteRequest(`${BASE_URL}/maintenance/delete.php`, id);

// Salaries
export const getSalaries = () => getRequest(`${BASE_URL}/salaries/list.php`);
export const getSalary = (id) => getRequest(`${BASE_URL}/salaries/get.php?id=${encodeURIComponent(id)}`);
export const createSalary = (data) => postRequest(`${BASE_URL}/salaries/create.php`, data);
export const updateSalary = (data) => putRequest(`${BASE_URL}/salaries/update.php`, data);
export const deleteSalary = (id) => deleteRequest(`${BASE_URL}/salaries/delete.php`, id);

// Dashboard / reports
export const getDashboardStats = () => getRequest(`${BASE_URL}/dashboard/stats.php`);
export const getReportsSummary = () => getRequest(`${BASE_URL}/reports/summary.php`);
export const testConnection = () => getRequest(`${BASE_URL}/test.php`);

// Authentication
export const loginUser = (email, password) => postRequest(`${BASE_URL}/login.php`, { email, password });
export const logoutUser = () => postRequest(`${BASE_URL}/logout.php`, {});
export const getCurrentUser = () => getRequest(`${BASE_URL}/me.php`);
export const registerCompany = (data) => postRequest(`${BASE_URL}/register_company.php`, data);

// Company users
export const getUsers = () => getRequest(`${BASE_URL}/users/list.php`);
export const createUser = (data) => postRequest(`${BASE_URL}/users/create.php`, data);
export const updateUser = (data) => putRequest(`${BASE_URL}/users/update.php`, data);
export const deleteUser = (id) => deleteRequest(`${BASE_URL}/users/delete.php`, id);

export default {
    getContracts, createContract, updateContract, deleteContract,
    getVehicles, getVehicle, createVehicle, updateVehicle, deleteVehicle,
    getDrivers, getDriver, createDriver, updateDriver, deleteDriver,
    getDriverAttendance, getDriverAttendanceRecord, createDriverAttendance,
    updateDriverAttendance, deleteDriverAttendance, getDriverAttendanceSummary,
    getDriverAttendanceReport, getTrips, getTrip, createTrip, updateTrip,
    deleteTrip, getFuelRecords, getFuelRecord, createFuelRecord, updateFuelRecord,
    deleteFuelRecord, getExpenses, getExpense, createExpense, updateExpense,
    deleteExpense, getMaintenance, getMaintenanceRecord, createMaintenance,
    updateMaintenance, deleteMaintenance, getSalaries, getSalary, createSalary,
    updateSalary, deleteSalary, getDashboardStats, getReportsSummary,
    testConnection, loginUser, logoutUser, getCurrentUser, registerCompany,
    getUsers, createUser, updateUser, deleteUser,
};

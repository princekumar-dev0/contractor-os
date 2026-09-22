ContractorOS - Corrected Backend

Main repair:
company_auth.php now loads config/db.php at file scope instead of inside
requireCompanyUser(). In PHP, including db.php inside the function creates
$conn in that function's local scope. Because require_once then considers the
file already loaded, endpoint-level require_once calls could not create the
global $conn. That produced PHP 500 responses and React's "Server returned
invalid JSON" errors across many modules.

Also preserved/fixed:
- requireRoles() and requireAnyRole()
- company/session isolation using the authenticated session company_id
- role authorization
- same-company related-record validation
- driver ownership checks
- JSON/CORS helper functions
- existing dashboard, reports and CRUD endpoints
- vehicle update status bind type fix already present in the source

Frontend endpoint compatibility:
The supplied current frontend uses /fuel_records/*.php, and that backend
folder is retained unchanged.

Install:
Replace only your existing D:\\Xampp\\htdocs\\CONTRACTOROS\\backend folder
with the backend folder from this ZIP. Do not recreate the database.

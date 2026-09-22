# ContractorOS — Live Deployment Checklist

This release keeps the existing React + PHP API structure and adds the final backend security fixes prepared for deployment.

## 1. Database

Create a production MySQL database named `contractoros` (or another name configured through environment variables) and import the project's current ContractorOS schema/data SQL.

Production environment variables:

- `CONTRACTOROS_DB_HOST`
- `CONTRACTOROS_DB_NAME`
- `CONTRACTOROS_DB_USER`
- `CONTRACTOROS_DB_PASSWORD`
- `CONTRACTOROS_FRONTEND_ORIGIN` — exact HTTPS origin of the React application, e.g. `https://app.example.com`

Local XAMPP defaults still work when these variables are not set.

## 2. Backend

Upload the `backend` directory so the API is available at:

`https://YOUR-DOMAIN/backend/api/`

The API derives `company_id` from the authenticated PHP session. Client-supplied company IDs are not trusted for tenant access.

## 3. Frontend

From `frontend`:

```bash
npm install
npm run build
```

Deploy the generated `dist` contents to the public web directory while keeping `/backend` available at the same site origin.

The frontend API base remains `/backend/api`, so same-origin deployment avoids cross-site session-cookie problems.

## 4. HTTPS

Use HTTPS in production. Do not expose the application over plain HTTP.

## 5. Session / CORS

`CONTRACTOROS_FRONTEND_ORIGIN` must match the browser origin exactly. The API uses credentialed requests because authentication is session-cookie based.

## 6. Security

- Do not expose database credentials in source control.
- Do not expose development/test endpoints publicly.
- Keep `create_admin.php` and `reset_admin.php` out of the deployed API package; they are intentionally excluded from this release.
- Use a dedicated production MySQL user with only the privileges ContractorOS needs.
- Keep regular database backups.

## 7. Final smoke test

After deployment test, in order:

1. Register company.
2. Log in as company administrator.
3. Confirm `/me.php` returns the correct company ID.
4. Create/read/update/delete a contract.
5. Create/read/update/delete a vehicle.
6. Create/read/update/delete a driver.
7. Test attendance.
8. Test trips.
9. Test fuel.
10. Test expenses.
11. Test maintenance.
12. Test salaries.
13. Open dashboard and reports.
14. Create a second company and verify that its account cannot see or modify the first company's records.
15. Test driver login and confirm a driver can access only the records permitted to the driver role.

## Important

The source package's copied `node_modules` directory is intentionally excluded from the release archive. Run `npm install` on the deployment/build machine so Vite installs the correct native optional dependencies for that machine/OS.

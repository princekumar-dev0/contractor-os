<?php
require_once __DIR__ . '/../company_auth.php';
cors(['GET','OPTIONS']);
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') jsonResponse(['success'=>false,'message'=>'Only GET requests are allowed.'],405);
$ctx = requireRoles(['admin']);
require_once __DIR__ . '/../config/db.php';
try {
    $stmt=$conn->prepare('SELECT id,name,email,role,phone,status,created_at FROM users WHERE company_id=? ORDER BY id DESC');
    $stmt->bind_param('i',$ctx['company_id']); $stmt->execute();
    $rows=$stmt->get_result()->fetch_all(MYSQLI_ASSOC); $stmt->close();
    foreach($rows as &$r){$r['id']=(int)$r['id'];}
    jsonResponse(['success'=>true,'count'=>count($rows),'users'=>$rows]);
} catch(Throwable $e){ error_log('Users list: '.$e->getMessage()); jsonResponse(['success'=>false,'message'=>'Unable to load users.'],500); }

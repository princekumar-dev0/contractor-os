<?php
require_once __DIR__ . '/../company_auth.php';
cors(['DELETE','OPTIONS']);
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'DELETE') jsonResponse(['success'=>false,'message'=>'Only DELETE requests are allowed.'],405);
$ctx = requireRoles(['admin']);
require_once __DIR__ . '/../config/db.php';
try {
    $id=(int)($_GET['id']??0); if($id<=0){$in=json_decode(file_get_contents('php://input'),true);$id=(int)($in['id']??0);} if($id<=0) jsonResponse(['success'=>false,'message'=>'Valid user ID is required.'],400);
    assertCompanyRecord($conn,'users',$id,$ctx['company_id']);
    if($id===$ctx['id']) jsonResponse(['success'=>false,'message'=>'You cannot delete your own account.'],400);
    $stmt=$conn->prepare("SELECT role,status FROM users WHERE id=? AND company_id=? LIMIT 1"); $stmt->bind_param('ii',$id,$ctx['company_id']); $stmt->execute(); $u=$stmt->get_result()->fetch_assoc(); $stmt->close();
    if(($u['role']??'')==='admin' && ($u['status']??'')==='active'){
        $stmt=$conn->prepare("SELECT COUNT(*) c FROM users WHERE company_id=? AND role='admin' AND status='active'");$stmt->bind_param('i',$ctx['company_id']);$stmt->execute();$count=(int)$stmt->get_result()->fetch_assoc()['c'];$stmt->close();
        if($count<=1) jsonResponse(['success'=>false,'message'=>'You cannot delete the last active company administrator.'],400);
    }
    $stmt=$conn->prepare('DELETE FROM users WHERE id=? AND company_id=?');$stmt->bind_param('ii',$id,$ctx['company_id']);$stmt->execute();$stmt->close();
    jsonResponse(['success'=>true,'message'=>'User deleted successfully.']);
} catch(Throwable $e){error_log('Users delete: '.$e->getMessage());jsonResponse(['success'=>false,'message'=>'Unable to delete user.'],500);}

<?php
require_once __DIR__ . '/../company_auth.php';
cors(['PUT','OPTIONS']);
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'PUT') jsonResponse(['success'=>false,'message'=>'Only PUT requests are allowed.'],405);
$ctx = requireRoles(['admin']);
require_once __DIR__ . '/../config/db.php';
try {
    $in=readJsonBody(); $id=(int)($in['id']??0); if($id<=0) jsonResponse(['success'=>false,'message'=>'Valid user ID is required.'],400);
    $companyId=(int)$ctx['company_id'];
    assertCompanyRecord($conn,'users',$id,$companyId);
    $name=trim((string)($in['name']??'')); $email=strtolower(trim((string)($in['email']??''))); $role=strtolower(trim((string)($in['role']??'')));
    $phone=trim((string)($in['phone']??'')); $status=strtolower(trim((string)($in['status']??'active'))); $password=(string)($in['password']??'');
    if($name===''||!filter_var($email,FILTER_VALIDATE_EMAIL)) jsonResponse(['success'=>false,'message'=>'Valid name and email are required.'],400);
    validateEnum($role,['admin','manager','accountant','driver'],'role'); validateEnum($status,['active','inactive'],'status');
    if($role==='driver' && $phone==='') jsonResponse(['success'=>false,'message'=>'Phone is required for a driver account.'],400);
    if($id===$ctx['id'] && ($status!=='active'||$role!=='admin')) jsonResponse(['success'=>false,'message'=>'You cannot deactivate or remove administrator access from your own account.'],400);
    $check=$conn->prepare('SELECT id FROM users WHERE email=? AND id<>? LIMIT 1'); $check->bind_param('si',$email,$id); $check->execute();
    if($check->get_result()->num_rows){$check->close();jsonResponse(['success'=>false,'message'=>'Another account already uses this email.'],409);} $check->close();
    if($password!==''){
        if(strlen($password)<6) jsonResponse(['success'=>false,'message'=>'Password must be at least 6 characters.'],400);
        $hash=password_hash($password,PASSWORD_DEFAULT);
        $stmt=$conn->prepare('UPDATE users SET name=?,email=?,password=?,role=?,phone=?,status=? WHERE id=? AND company_id=?');
        $stmt->bind_param('ssssssii',$name,$email,$hash,$role,$phone,$status,$id,$companyId);
    } else {
        $stmt=$conn->prepare('UPDATE users SET name=?,email=?,role=?,phone=?,status=? WHERE id=? AND company_id=?');
        $stmt->bind_param('sssssii',$name,$email,$role,$phone,$status,$id,$companyId);
    }
    $stmt->execute(); $stmt->close();
    if ($id === $ctx['id']) {
        $_SESSION['user']['name'] = $name;
        $_SESSION['user']['email'] = $email;
        $_SESSION['user']['role'] = $role;
        $_SESSION['user']['phone'] = $phone;
        $_SESSION['user']['status'] = $status;
    }
    jsonResponse(['success'=>true,'message'=>'User updated successfully.']);
} catch(Throwable $e){error_log('Users update: '.$e->getMessage());jsonResponse(['success'=>false,'message'=>'Unable to update user.'],500);}

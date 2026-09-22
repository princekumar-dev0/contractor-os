<?php
require_once __DIR__ . '/../company_auth.php';
cors(['POST','OPTIONS']);
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') jsonResponse(['success'=>false,'message'=>'Only POST requests are allowed.'],405);
$ctx = requireRoles(['admin']);
require_once __DIR__ . '/../config/db.php';
try {
    $in=readJsonBody();
    $name=trim((string)($in['name']??'')); $email=strtolower(trim((string)($in['email']??'')));
    $password=(string)($in['password']??''); $role=strtolower(trim((string)($in['role']??'')));
    $phone=trim((string)($in['phone']??'')); $status=strtolower(trim((string)($in['status']??'active')));
    if($name===''||$email===''||$password==='') jsonResponse(['success'=>false,'message'=>'Name, email and password are required.'],400);
    if(!filter_var($email,FILTER_VALIDATE_EMAIL)) jsonResponse(['success'=>false,'message'=>'Invalid email address.'],400);
    if(strlen($password)<6) jsonResponse(['success'=>false,'message'=>'Password must be at least 6 characters.'],400);
    validateEnum($role,['admin','manager','accountant','driver'],'role'); validateEnum($status,['active','inactive'],'status');
    if($role==='driver' && $phone==='') jsonResponse(['success'=>false,'message'=>'Phone is required for a driver account.'],400);
    $check=$conn->prepare('SELECT id FROM users WHERE email=? LIMIT 1'); $check->bind_param('s',$email); $check->execute();
    if($check->get_result()->num_rows){$check->close();jsonResponse(['success'=>false,'message'=>'An account with this email already exists.'],409);} $check->close();
    $hash=password_hash($password,PASSWORD_DEFAULT);
    $companyId=(int)$ctx['company_id'];
    $stmt=$conn->prepare('INSERT INTO users(company_id,name,email,password,role,phone,status) VALUES(?,?,?,?,?,?,?)');
    $stmt->bind_param('issssss',$companyId,$name,$email,$hash,$role,$phone,$status); $stmt->execute(); $id=$stmt->insert_id; $stmt->close();
    jsonResponse(['success'=>true,'message'=>'User created successfully.','user_id'=>(int)$id]);
} catch(Throwable $e){error_log('Users create: '.$e->getMessage());jsonResponse(['success'=>false,'message'=>$e->getCode()===1062?'Email already exists.':'Unable to create user.'],500);}

<?php
require_once __DIR__ . '/../company_auth.php';
cors(['GET','OPTIONS']);
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') jsonResponse(['success'=>false,'message'=>'Only GET requests are allowed.'],405);
$ctx=requireCompanyUser();
require_once __DIR__ . '/../config/db.php';
try {
    $companyId=(int)$ctx['company_id']; $role=$ctx['role'];
    $stats=[
        'role'=>$role,
        'vehicles'=>['total'=>0,'active'=>0,'maintenance'=>0],
        'drivers'=>['total'=>0,'active'=>0],
        'contracts'=>['total'=>0,'active'=>0],
        'trips'=>['today'=>0,'today_distance'=>0,'total'=>0,'total_distance'=>0],
        'fuel'=>['records'=>0,'amount'=>0,'litres'=>0],
        'maintenance'=>['records'=>0,'cost'=>0],
        'expenses'=>['records'=>0,'amount'=>0,'pending'=>0],
        'salaries'=>['month_amount'=>0,'pending'=>0]
    ];
    if($role==='driver'){
        $driverId=getCurrentDriverId($conn,$companyId,$ctx['user']);
        $stmt=$conn->prepare('SELECT COUNT(*) total, COALESCE(SUM(distance),0) distance, COALESCE(SUM(CASE WHEN DATE(start_time)=CURDATE() THEN distance ELSE 0 END),0) today_distance, SUM(CASE WHEN DATE(start_time)=CURDATE() THEN 1 ELSE 0 END) today FROM trips WHERE company_id=? AND driver_id=?');$stmt->bind_param('ii',$companyId,$driverId);$stmt->execute();$r=$stmt->get_result()->fetch_assoc();$stmt->close();
        $stats['trips']=['today'=>(int)$r['today'],'today_distance'=>(float)$r['today_distance'],'total'=>(int)$r['total'],'total_distance'=>(float)$r['distance']];
        $stmt=$conn->prepare("SELECT COUNT(*) total, SUM(status='present') present, SUM(status='absent') absent, SUM(status='leave') leave_count FROM driver_attendance WHERE company_id=? AND driver_id=? AND attendance_date=CURDATE()");$stmt->bind_param('ii',$companyId,$driverId);$stmt->execute();$r=$stmt->get_result()->fetch_assoc();$stmt->close();
        $stats['attendance']=['today_marked'=>(int)$r['total'],'present'=>(int)$r['present'],'absent'=>(int)$r['absent'],'leave'=>(int)$r['leave_count']];
        $stats['driver_id']=$driverId;
    } else {
        $queries=[
          'vehicles'=>"SELECT COUNT(*) total,SUM(status='active') active,SUM(status='maintenance') maintenance FROM vehicles WHERE company_id=?",
          'drivers'=>"SELECT COUNT(*) total,SUM(status='active') active FROM drivers WHERE company_id=?",
          'contracts'=>"SELECT COUNT(*) total,SUM(status='active') active FROM contracts WHERE company_id=?",
          'trips'=>"SELECT COUNT(*) total,COALESCE(SUM(distance),0) total_distance,SUM(CASE WHEN DATE(start_time)=CURDATE() THEN 1 ELSE 0 END) today,COALESCE(SUM(CASE WHEN DATE(start_time)=CURDATE() THEN distance ELSE 0 END),0) today_distance FROM trips WHERE company_id=?",
          'fuel'=>"SELECT COUNT(*) records,COALESCE(SUM(amount),0) amount,COALESCE(SUM(litres),0) litres FROM fuel_records WHERE company_id=?",
          'maintenance'=>"SELECT COUNT(*) records,COALESCE(SUM(cost),0) cost FROM maintenance WHERE company_id=?",
          'expenses'=>"SELECT COUNT(*) records,COALESCE(SUM(amount),0) amount,COALESCE(SUM(CASE WHEN status='pending' THEN amount ELSE 0 END),0) pending FROM expenses WHERE company_id=?",
          'salaries'=>"SELECT COALESCE(SUM(CASE WHEN month=DATE_FORMAT(CURDATE(),'%Y-%m') THEN net_salary ELSE 0 END),0) month_amount,COALESCE(SUM(CASE WHEN payment_status='pending' THEN net_salary ELSE 0 END),0) pending FROM salaries WHERE company_id=?"
        ];
        foreach($queries as $key=>$sql){$stmt=$conn->prepare($sql);$stmt->bind_param('i',$companyId);$stmt->execute();$r=$stmt->get_result()->fetch_assoc();$stmt->close();foreach($r as $k=>$v){$r[$k]=is_numeric($v)?(strpos((string)$v,'.')!==false?(float)$v:(int)$v):$v;}$stats[$key]=$r;}
    }
    jsonResponse(['success'=>true,'stats'=>$stats]);
} catch(Throwable $e){error_log('Dashboard stats: '.$e->getMessage());jsonResponse(['success'=>false,'message'=>'Unable to load dashboard statistics.'],500);}

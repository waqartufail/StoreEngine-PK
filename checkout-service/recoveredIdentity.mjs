// Customer tracking and deduplicated marketing use the original historic identity.
// A remap is store-local and only authorized by transactional recovery.
export function historicOrderId(shop,order){return (shop.recoveryIdRemaps||[]).find(r=>r.kind==="orders"&&r.to===order.id)?.from??order.id;}
export function matchesRecoveredOrderId(shop,order,id){return order.id===id||historicOrderId(shop,order)===id;}

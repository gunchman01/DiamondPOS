export interface MechanicDevice {id:number;name:string;mechanicName:string;createdAt:string;lastSeenAt:string|null;expiresAt:string;revokedAt:string|null}
export interface MechanicPairing {code:string;expiresAt:string}
export interface MobileWorkOrder {id:number;number:string;customerName:string;unitLabel:string;serial:string;stage:string;mechanicName:string|null;problem:string;diagnosis:string;workDone:string;closed:boolean}

/** Required only for existing-customer contact verification, not marketing permission. */
export function validationContactProblem(contact:{mobile?:unknown;email?:unknown}):string|null{
 const mobile=String(contact.mobile??'').trim(),email=String(contact.email??'').trim()
 if(!mobile||!email)return 'Please enter both a mobile phone number and an email address before confirming your details.'
 const digits=mobile.replace(/\D/g,'')
 if(mobile.length>30||digits.length<7||digits.length>15||!/^[+\d\s().-]+$/.test(mobile))return 'Please enter a valid mobile phone number.'
 if(email.length>100||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return 'Please enter a valid email address.'
 return null
}

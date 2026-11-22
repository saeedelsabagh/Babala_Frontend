export const passwordHint='٨ خانات على الأقل، تشمل حرفًا ورقمًا، وبحد أقصى ٧٢ بايت'
export function passwordError(value){
 return [...value].length<8||!/[\p{L}]/u.test(value)||!/[\p{Nd}]/u.test(value)||new TextEncoder().encode(value).length>72?'كلمة المرور لازم تكون ٨ خانات على الأقل وتشمل حرفًا ورقمًا، ولا تتجاوز ٧٢ بايت':''
}

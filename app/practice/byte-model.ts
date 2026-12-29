export function byteBits(value:number):number[]{
  if(!Number.isInteger(value)||value<0||value>255)throw new Error("Expected an integer between 0 and 255");
  return Array.from({length:8},(_,i)=>(value>>(7-i))&1);
}
export function byteValue(bits:readonly number[]):number{
  if(bits.length!==8||bits.some(b=>b!==0&&b!==1))throw new Error("Expected eight bits");
  return bits.reduce((value,bit)=>2*value+bit,0);
}

export type TransportMode = 'reliable'|'datagram';
export type Loss = 0|1|2|3;
export type Frame = {sequence:number;kind:'sent'|'lost'|'ack'|'retry'|'delivered'};
/** Small stop-and-wait teaching model. No sockets; this is not a TCP implementation. */
export function simulateTransport(mode:TransportMode,loss:Loss){
 const frames:Frame[]=[];const received:number[]=[];
 for(const sequence of [1,2,3]){
  frames.push({sequence,kind:'sent'});
  if(sequence===loss){
   frames.push({sequence,kind:'lost'});
   if(mode==='datagram')continue;
   frames.push({sequence,kind:'retry'});
  }
  received.push(sequence);frames.push({sequence,kind:'delivered'});
  if(mode==='reliable')frames.push({sequence,kind:'ack'});
 }
 return {frames,received};
}
export function gradeTransport(mode:TransportMode,loss:Loss,items:string,retries:string){
 const result=simulateTransport(mode,loss);
 const expected=result.received.join(',');
 return items.replace(/\s/g,'')===expected&&retries.trim()===String(result.frames.filter(f=>f.kind==='retry').length);
}

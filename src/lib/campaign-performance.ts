export type PerformanceKind = "up" | "stable" | "down" | "none";
type ScoredCampaign = { id: string; name: string; date: string; score: number };
export type CampaignPerformance = { kind: Exclude<PerformanceKind,"none">; score: number; average: number; delta: number; prior: ScoredCampaign[] };

function civilEpoch(date: string) {
 const m=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(date);
 if(!m)return NaN;
 const value=Date.UTC(Number(m[3]),Number(m[2])-1,Number(m[1]));
 if(new Date(value).toISOString().slice(0,10)!==[m[3],m[2],m[1]].join("-"))return NaN;
 return value;
}
export function compareCampaignScores(items: readonly ScoredCampaign[]) {
 const sorted=items.map(x=>({...x,epoch:civilEpoch(x.date)})).filter(x=>Number.isFinite(x.epoch)&&Number.isFinite(x.score)).sort((a,b)=>b.epoch-a.epoch);
 const results=new Map<string,CampaignPerformance>();
 for(const item of sorted){
  const weekday=new Date(item.epoch).getUTCDay();
  const prior=sorted.filter(x=>x.epoch<item.epoch&&new Date(x.epoch).getUTCDay()===weekday).slice(0,3);
  if(!prior.length)continue;
  const average=prior.reduce((s,x)=>s+x.score,0)/prior.length;
  const delta=item.score-average;
  const kind:CampaignPerformance["kind"]=delta>1?"up":delta< -1?"down":"stable";
  results.set(item.id,{kind,score:item.score,average,delta,prior});
 }
 return results;
}

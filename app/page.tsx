import {cookies,headers} from 'next/headers';
import cfg from '../config/alderpath.json';
import Demo from './demo';
import {ArrowUpRight, ChartNoAxesCombined, Route, ClipboardCheck} from 'lucide-react';

function Terrain(){
  function point(i:number,j:number){
    const x=i*10, z=j/60;
    const peak=(center:number,width:number)=>Math.exp(-Math.pow((x-center)/width,2));
    const y=215+z*260-158*peak(465+245*z,148)*Math.pow(1-z,0.6)
      -109*peak(20+130*z,145)-48*Math.sin(x/100+z*5)-28*Math.cos(x/52-z*3);
    return x+','+y.toFixed(1);
  }
  const line=(n:number,f:(i:number)=>string)=>Array.from({length:n},(_,i)=>f(i)).join(' ');
  return <svg className="terrain" viewBox="0 0 1000 425" aria-hidden="true">
    <defs><linearGradient id="ridge" x2="0" y2="1"><stop stopColor="#caff88"/><stop offset=".55" stopColor="#48dbac"/><stop offset="1" stopColor="#135958"/></linearGradient></defs>
    <g stroke="url(#ridge)" fill="none" strokeWidth=".85">
      {Array.from({length:61},(_,j)=><polyline key={j} points={line(101,i=>point(i,j))}/>)}
    </g>
    <g stroke="#76e5b4" opacity=".35" fill="none" strokeWidth=".65">
      {Array.from({length:99},(_,i)=><polyline key={i} points={line(61,j=>point(i+1,j))}/>)}
    </g>
  </svg>
}
export default async function Page(){
  const operator=(await headers()).get('host')===cfg.publicHost&&(await cookies()).has('__Host-alderpath');
  const preview=process.env.VERCEL==='1'&&process.env.VERCEL_ENV==='preview';
  return <><header className="wrap flex items-center justify-between">
    <div className="flex items-center gap-3 font-semibold text-2xl tracking-tight"><span className="logo" aria-hidden="true"><i/><i/><i/></span>Alderpath</div>
    <a className="flex items-center gap-2 text-sm" href="#demo">Request a demo <ArrowUpRight size={17}/></a>
  </header>
  <main><Terrain/><div className="wrap grid items-center hero">
    <section><p className="eyebrow flex items-center gap-3"><span/>Procurement automation</p>
    <h1>Keep purchases<br/>moving <em>forward.</em></h1>
    <p className="intro">Alderpath gives finance and operations teams one place to review purchase requests, check budgets and issue purchase orders.</p>
    <ul className="grid gap-4">
      <li className="flex gap-3 items-center"><Route size={19}/>Route requests by department and amount</li>
      <li className="flex gap-3 items-center"><ChartNoAxesCombined size={19}/>See remaining budget before you approve</li>
      <li className="flex gap-3 items-center"><ClipboardCheck size={19}/>Turn approved requests into purchase orders</li>
    </ul></section>
    <Demo connected={operator||(preview||process.env.NODE_ENV==='development') && process.env.ALDERPATH_INTAKE==='connected'} rehearsal={process.env.NODE_ENV==='development' && process.env.ALDERPATH_INTAKE==='fixture'}/>
  </div></main></>
}

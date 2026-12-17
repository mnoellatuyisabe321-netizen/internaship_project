import {useEffect,useState} from 'react';
import {Moon,Sun} from 'lucide-react';
export default function ThemeToggle({className=''}:{className?:string}){
 const [dark,setDark]=useState(()=>{const stored=localStorage.getItem('findinternship-theme');const enabled=stored==='dark';document.documentElement.dataset.theme=enabled?'dark':'light';return enabled});
 useEffect(()=>{const theme=dark?'dark':'light';document.documentElement.dataset.theme=theme;localStorage.setItem('findinternship-theme',theme)},[dark]);
 return <button type="button" className={'theme-toggle '+className} aria-label={dark?'Switch to light mode':'Switch to dark mode'} title={dark?'Switch to light mode':'Switch to dark mode'} onClick={()=>setDark(value=>!value)}>{dark?<Sun size={17}/>:<Moon size={17}/>}</button>;
}

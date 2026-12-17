import {useEffect,useState,type Dispatch,type SetStateAction} from 'react';
export function readDemoCollection<T>(key:string,fallback:T[]):T[]{try{const value=localStorage.getItem(key);if(value){const parsed=JSON.parse(value);if(Array.isArray(parsed))return parsed}}catch{}return [...fallback]}
export function writeDemoCollection<T>(key:string,items:T[]){try{localStorage.setItem(key,JSON.stringify(items))}catch{console.warn('This demo browser storage is full.')}}
export function useDemoCollection<T>(key:string,fallback:T[]):[T[],Dispatch<SetStateAction<T[]>>]{const [items,setItems]=useState<T[]>(()=>readDemoCollection(key,fallback));useEffect(()=>{writeDemoCollection(key,items)},[key,items]);return [items,setItems]}
export type DemoUser={email:string;password:string;role:'student'|'company';name:string;phone?:string;companyName?:string;industry?:string;status:'Active'|'Pending'};
const usersKey='findinternship-demo-users';
export function readDemoUsers():DemoUser[]{try{const value=localStorage.getItem(usersKey);if(value){const parsed=JSON.parse(value);if(Array.isArray(parsed))return parsed}}catch{}return []}
export function saveDemoUser(user:DemoUser){const users=readDemoUsers().filter(x=>x.email.toLowerCase()!==user.email.toLowerCase());users.push(user);try{localStorage.setItem(usersKey,JSON.stringify(users))}catch{console.warn('Could not save demo account in this browser.')}}

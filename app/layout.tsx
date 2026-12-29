import type { Metadata } from 'next'
import './globals.css'
export const metadata: Metadata = {title:'Veilcrest · Guardian Duel',description:'Lead ten elemental creatures in a tactical duel. Build formations, trap rivals and defend your Guardian.',icons:{icon:'/favicon.svg'}}
export default function Layout({children}:{children:React.ReactNode}){
 return <html lang="en"><body>{children}</body></html>
}

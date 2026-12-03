import {defineConfig} from 'vite';import react from '@vitejs/plugin-react';import {VitePWA} from 'vite-plugin-pwa';
// base './' supaya jalan di GitHub Pages; 'prompt' = tampil pesan "Versi baru tersedia"
export default defineConfig({base:'./',plugins:[react(),VitePWA({registerType:'prompt',manifest:{name:'Checker Entry FG',short_name:'Checker FG',lang:'id',
start_url:'./',scope:'./',display:'standalone',background_color:'#F3F4F1',theme_color:'#1D2530',
icons:[{src:'icon-192.png',sizes:'192x192',type:'image/png'},{src:'icon-512.png',sizes:'512x512',type:'image/png',purpose:'any maskable'}]}})]});

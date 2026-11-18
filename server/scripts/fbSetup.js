import { openFacebookLoginSession } from '../agents/fbMarketplace.js';

console.log('================================================================');
console.log('  Agency OS - Configuración de Sesión de Facebook Marketplace');
console.log('================================================================');
console.log('1. Se abrirá una ventana de Chrome/Edge con el perfil persistente.');
console.log('2. Inicia sesión en tu cuenta de Facebook (y acepta 2FA si te lo pide).');
console.log('3. Cuando veas las publicaciones de Marketplace, cierra la ventana del navegador.');
console.log('   La sesión quedará guardada en server/.browser-profile/fb-marketplace.');
console.log('================================================================\n');

openFacebookLoginSession()
  .then((context) => {
    context.on('close', () => {
      console.log('\n✅ Sesión guardada correctamente. Ya puedes activar "Caza oportunidades".');
      process.exit(0);
    });
  })
  .catch((err) => {
    console.error('❌ Error al abrir el navegador:', err.message);
    process.exit(1);
  });

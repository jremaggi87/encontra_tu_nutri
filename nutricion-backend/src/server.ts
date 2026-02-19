import app from './app';

const PORT = process.env.PORT || 3001;
const hasSupabaseConfig = Boolean(
  process.env.SUPABASE_URL &&
    process.env.SUPABASE_SERVICE_ROLE_KEY &&
    !process.env.SUPABASE_URL.includes('YOUR_PROJECT_REF') &&
    !process.env.SUPABASE_SERVICE_ROLE_KEY.includes('YOUR_SERVICE_ROLE_KEY')
);

app.listen(PORT, () => {
  console.log(`✅ Backend corriendo en: http://localhost:${PORT}`);
  console.log(`📡 Modo: ${process.env.NODE_ENV || 'development'}`);
  if (!hasSupabaseConfig) {
    console.log(
      '⚠️  Falta configurar SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en .env'
    );
  }
  if ((process.env.NODE_ENV || 'development') === 'development' && !process.env.DEV_SEED_TOKEN) {
    console.log('⚠️  DEV_SEED_TOKEN no configurado. /dev/seed y /dev/geocode/nutritionists quedarán bloqueados.');
  }
});

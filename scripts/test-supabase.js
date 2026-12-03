const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceKey);

async function testConnection() {
  try {
    const { data, error } = await supabase.from('categories').select('*').limit(1);
    console.log('Result:', { data, error });
  } catch (err) {
    console.error('Catch Error:', err);
  }
}

testConnection();

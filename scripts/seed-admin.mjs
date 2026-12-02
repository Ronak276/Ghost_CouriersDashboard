import fs from 'node:fs'
import path from 'node:path'

const envPath = path.resolve(process.cwd(), '.env')
if (!fs.existsSync(envPath)) {
  console.error('Missing .env file in project root')
  process.exit(1)
}

const env = Object.fromEntries(
  fs
    .readFileSync(envPath, 'utf8')
    .split(/\r?\n/)
    .filter((l) => l && !l.trim().startsWith('#') && l.includes('='))
    .map((l) => {
      const idx = l.indexOf('=')
      return [l.slice(0, idx).trim(), l.slice(idx + 1).trim()]
    })
)

const supabaseUrl = env.VITE_SUPABASE_URL
const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !serviceRoleKey) {
  console.error('VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required in .env')
  process.exit(1)
}

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL || 'admin@ghostcouriers.com'
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'GhostAdmin@2026'

async function seedAdmin() {
  const listRes = await fetch(`${supabaseUrl}/auth/v1/admin/users`, {
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
    },
  })
  const listData = await listRes.json()
  const users = Array.isArray(listData?.users) ? listData.users : []
  const existing = users.find(
    (u) => String(u.email).toLowerCase() === ADMIN_EMAIL.toLowerCase()
  )

  if (existing) {
    const updateRes = await fetch(`${supabaseUrl}/auth/v1/admin/users/${existing.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
      },
      body: JSON.stringify({
        password: ADMIN_PASSWORD,
        email_confirm: true,
        user_metadata: { full_name: 'Super Admin', role: 'SUPER ADMIN' },
      }),
    })
    if (!updateRes.ok) {
      throw new Error(`Failed updating existing admin: ${await updateRes.text()}`)
    }
    console.log(`Updated existing Supabase admin user: ${ADMIN_EMAIL}`)
    return
  }

  const createRes = await fetch(`${supabaseUrl}/auth/v1/admin/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
    },
    body: JSON.stringify({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      email_confirm: true,
      user_metadata: { full_name: 'Super Admin', role: 'SUPER ADMIN' },
    }),
  })
  if (!createRes.ok) {
    throw new Error(`Failed creating admin user: ${await createRes.text()}`)
  }
  const created = await createRes.json()
  console.log(`Seeded Supabase admin user: ${created.email} (id: ${created.id})`)
}

seedAdmin().catch((err) => {
  console.error(err)
  process.exit(1)
})

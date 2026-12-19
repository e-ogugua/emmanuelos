import { NextResponse } from 'next/server'
import { createAdminToken, verifyAdminPassword } from '@/lib/adminAuth'

export async function POST(request: Request) {
  try {
    const { password } = await request.json()
    if (!verifyAdminPassword(password)) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 })
    }
    const token = createAdminToken()
    if (!token) {
      return NextResponse.json({ error: 'Admin auth not configured' }, { status: 503 })
    }
    return NextResponse.json({ token })
  } catch {
    return NextResponse.json({ error: 'Bad request' }, { status: 400 })
  }
}

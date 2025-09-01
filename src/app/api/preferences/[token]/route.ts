import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// PUBLIC ROUTE - No authentication required
export async function GET(
  request: NextRequest,
  { params }: { params: { token: string } }
) {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const token = params.token;

  // Find family member by preference token
  const { data: member, error } = await supabase
    .from('family_members')
    .select(`
      *,
      family:families(name)
    `)
    .eq('preference_token', token)
    .single();

  if (error || !member) {
    return NextResponse.json({ error: 'Invalid preference token' }, { status: 404 });
  }

  return NextResponse.json({ 
    member: {
      id: member.id,
      name: member.name,
      email: member.email,
      family_name: member.family.name,
      notification_preferences: member.notification_preferences || {}
    }
  });
}

// PUBLIC ROUTE - No authentication required
export async function PUT(
  request: NextRequest,
  { params }: { params: { token: string } }
) {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const token = params.token;
  const body = await request.json();
  const { notification_preferences } = body;

  // Find family member by preference token
  const { data: member, error: memberError } = await supabase
    .from('family_members')
    .select('*')
    .eq('preference_token', token)
    .single();

  if (memberError || !member) {
    return NextResponse.json({ error: 'Invalid preference token' }, { status: 404 });
  }

  // Update notification preferences
  const { data: updatedMember, error } = await supabase
    .from('family_members')
    .update({
      notification_preferences,
      updated_at: new Date().toISOString()
    })
    .eq('preference_token', token)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ 
    message: 'Preferences updated successfully',
    member: {
      id: updatedMember.id,
      name: updatedMember.name,
      email: updatedMember.email,
      notification_preferences: updatedMember.notification_preferences
    }
  });
}

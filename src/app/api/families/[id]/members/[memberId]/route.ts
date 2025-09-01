import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string; memberId: string } }
) {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  // Get the user from the auth header
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id: familyId, memberId } = params;
  const body = await request.json();
  const { notification_preferences, relationship, name } = body;

  // Verify user has access to this family
  const { data: family, error: familyError } = await supabase
    .from('families')
    .select('*')
    .eq('id', familyId)
    .eq('user_id', user.id)
    .single();

  if (familyError || !family) {
    return NextResponse.json({ error: 'Family not found' }, { status: 404 });
  }

  // Update member preferences
  const { data: member, error } = await supabase
    .from('family_members')
    .update({
      notification_preferences,
      relationship,
      name,
      updated_at: new Date().toISOString()
    })
    .eq('id', memberId)
    .eq('family_id', familyId)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ member });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string; memberId: string } }
) {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  // Get the user from the auth header
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id: familyId, memberId } = params;

  // Verify user has access to this family
  const { data: family, error: familyError } = await supabase
    .from('families')
    .select('*')
    .eq('id', familyId)
    .eq('user_id', user.id)
    .single();

  if (familyError || !family) {
    return NextResponse.json({ error: 'Family not found' }, { status: 404 });
  }

  // Remove family member
  const { error } = await supabase
    .from('family_members')
    .delete()
    .eq('id', memberId)
    .eq('family_id', familyId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ message: 'Member removed successfully' });
}

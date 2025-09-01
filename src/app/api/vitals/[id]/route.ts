import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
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

  const vitalId = params.id;
  const body = await request.json();
  const { value, unit, notes, recorded_at } = body;

  // Get the vital to check 24hr limit and ownership
  const { data: vital, error: vitalError } = await supabase
    .from('vitals')
    .select('*, family_member:family_members(family_id)')
    .eq('id', vitalId)
    .single();

  if (vitalError || !vital) {
    return NextResponse.json({ error: 'Vital not found' }, { status: 404 });
  }

  // Check if user owns the family
  const { data: family, error: familyError } = await supabase
    .from('families')
    .select('*')
    .eq('id', vital.family_member.family_id)
    .eq('user_id', user.id)
    .single();

  if (familyError || !family) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  // Check 24hr limit
  const createdAt = new Date(vital.created_at);
  const now = new Date();
  const hoursDiff = (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60);

  if (hoursDiff > 24) {
    return NextResponse.json({ 
      error: 'Cannot update vital after 24 hours' 
    }, { status: 403 });
  }

  // Update vital
  const { data: updatedVital, error } = await supabase
    .from('vitals')
    .update({
      value,
      unit,
      notes,
      recorded_at,
      updated_at: new Date().toISOString()
    })
    .eq('id', vitalId)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ vital: updatedVital });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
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

  const vitalId = params.id;

  // Get the vital to check 24hr limit and ownership
  const { data: vital, error: vitalError } = await supabase
    .from('vitals')
    .select('*, family_member:family_members(family_id)')
    .eq('id', vitalId)
    .single();

  if (vitalError || !vital) {
    return NextResponse.json({ error: 'Vital not found' }, { status: 404 });
  }

  // Check if user owns the family
  const { data: family, error: familyError } = await supabase
    .from('families')
    .select('*')
    .eq('id', vital.family_member.family_id)
    .eq('user_id', user.id)
    .single();

  if (familyError || !family) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  // Check 24hr limit
  const createdAt = new Date(vital.created_at);
  const now = new Date();
  const hoursDiff = (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60);

  if (hoursDiff > 24) {
    return NextResponse.json({ 
      error: 'Cannot delete vital after 24 hours' 
    }, { status: 403 });
  }

  // Delete vital
  const { error } = await supabase
    .from('vitals')
    .delete()
    .eq('id', vitalId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ message: 'Vital deleted successfully' });
}
